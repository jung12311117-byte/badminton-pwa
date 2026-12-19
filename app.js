/*
 * app.js — 羽球管理 PWA 統一資料層
 *
 * 這個檔案把原本跑在 Apps Script Web App 裡的 google.script.run 呼叫，
 * 透明地換成對後端 Web App URL 的 fetch(POST)。
 *
 * 重點：前端 HTML 裡所有 google.script.run.xxx().withSuccessHandler(...)
 * 的寫法「完全不用改」。我們用一個 Proxy 攔截 google.script.run，
 * 把它翻譯成 fetch。UI 跟互動邏輯保持一模一樣。
 *
 * 使用方式：每個 HTML 頁面在「其他 script 之前」加入
 *   <script src="app.js"></script>
 */

/* ===================================================================
 * 1) 後端設定（唯一需要你自己填的地方）
 * ===================================================================
 * 把你的 Apps Script Web App 的 /exec URL 貼在下面。
 * 取得方式見「部署步驟.md」第 3 步。
 * 範例：https://script.google.com/macros/s/AKfycb.../exec
 */
const API_URL = 'https://badminton-api.jung12311117.workers.dev/';

/* 是否顯示除錯訊息（要除錯時改成 true） */
const DEBUG = false;

/* ===================================================================
 * 1b) 導航頁用的外部 Apps Script Web App 網址
 *     「報名」「自主排場」這類頁面目前仍是 Apps Script Web App，
 *     導航頁點卡片時會開這些網址。之後要搬成 PWA 再改成本地頁。
 *     沒有就留空字串 ''，卡片會顯示「即將上線」。
 * =================================================================== */
const LINKS = {
  signup: 'signup.html',    // 報名（本地 PWA 頁 signup.html）
  selfCourt: '', // 自主排場（Apps Script Web App URL）
  venue: '',     // 羽球館查找（Google 地圖或網頁 URL，可留空）
  records: '',   // 打球紀錄（若之後做成本地頁就填 'records.html'）
};

/* ===================================================================
 * 2) 核心：呼叫後端
 *    callBackend(action, params) -> Promise(result)
 *    - action：要呼叫的 Apps Script 函數名稱（ex: 'getState'）
 *    - params：傳給該函數的參數陣列（沒有就傳空陣列 []）
 *    成功 resolve 後端回傳的資料；失敗 reject 一個 Error。
 * =================================================================== */
async function callBackend(action, params) {
  // 離線偵測：沒有網路時直接給明確錯誤，不要讓畫面卡住
  if (!navigator.onLine) {
    throw new Error('目前離線，請連線後再試。');
  }
  if (!API_URL || API_URL.indexOf('你的APP_ID') !== -1) {
    throw new Error('尚未設定後端網址（app.js 裡的 API_URL）。');
  }

  const payload = { fn: action };
  if (params && params.length > 0) payload.args = params;

  let resp;
  try {
    // 用 text/plain 送出可避免瀏覽器對 Apps Script 觸發 CORS 預檢（preflight）失敗。
    // Apps Script 端用 e.postData.contents 讀這段 JSON 字串。
    resp = await fetch(API_URL, {
      method: 'POST',
      // 注意：不要手動設 Content-Type: application/json，會觸發 preflight。
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(payload),
      redirect: 'follow', // Apps Script 會 302 到 googleusercontent，跟隨它
    });
  } catch (netErr) {
    throw new Error('連線失敗：' + netErr.message);
  }

  if (!resp.ok) {
    throw new Error('後端回應錯誤（HTTP ' + resp.status + '）');
  }

  const text = await resp.text();
  if (DEBUG) console.log('[callBackend]', action, text);

  let data;
  try {
    data = JSON.parse(text);
  } catch (e) {
    // 後端沒回 JSON（通常是權限/部署問題，回傳了 HTML 登入頁）
    throw new Error('後端回應不是 JSON，請確認 Web App 已設為「任何人」可存取。');
  }

  // 後端統一封裝格式：{ ok: true, result: ... } 或 { ok: false, error: '...' }
  if (data && data.ok === false) {
    throw new Error(data.error || '後端處理失敗');
  }
  return (data && Object.prototype.hasOwnProperty.call(data, 'result')) ? data.result : data;
}

/* ===================================================================
 * 3) google.script.run 相容層（shim）
 *    讓舊的 google.script.run 寫法不改一行就能跑。
 *
 *    舊寫法：
 *      google.script.run
 *        .withSuccessHandler(fn)
 *        .withFailureHandler(fn)
 *        .函數名(參數);
 *
 *    翻譯後：
 *      callBackend('函數名', 參數) 成功→successHandler(結果)
 *                                    失敗→failureHandler(Error)
 * =================================================================== */
function makeScriptRunShim() {
  // 每次取用 google.script.run 都回傳一個新的 builder，避免 handler 殘留
  return {
    _success: null,
    _failure: null,
    withSuccessHandler: function (fn) { this._success = fn; return this; },
    withFailureHandler: function (fn) { this._failure = fn; return this; },
  };
}

// 用 Proxy 攔截「任意方法名」→ 當成 action 去 callBackend
function buildGoogleScriptRun() {
  return new Proxy(makeScriptRunShim(), {
    get: function (target, prop) {
      // 已定義的屬性（withSuccessHandler / withFailureHandler / _success / _failure）照原樣回傳
      if (prop in target) return target[prop];
      // 其他任何名字，都當成要呼叫的後端函數
      if (typeof prop === 'string') {
        return function () {
          const action = prop;
          const args = Array.prototype.slice.call(arguments);
          const success = target._success;
          const failure = target._failure;
          // 傳所有參數（多參數函數需要）
          const allArgs = args.length > 0 ? args : [];
          callBackend(action, allArgs)
            .then(function (result) {
              if (typeof success === 'function') success(result);
            })
            .catch(function (err) {
              const e = (err instanceof Error) ? err : new Error(String(err));
              if (typeof failure === 'function') failure(e);
              else if (DEBUG) console.error('[google.script.run shim]', action, e);
            });
        };
      }
      return undefined;
    },
  });
}

// 安裝 shim：只在不是跑在 Apps Script 環境（沒有原生 google.script.run）時才裝
(function installShim() {
  const isAppsScript = (typeof google !== 'undefined' &&
                        google.script && google.script.run &&
                        typeof google.script.run.withSuccessHandler === 'function' &&
                        // Apps Script 原生 run 沒有我們的 Proxy 標記
                        !google.script.run.__pwaShim);
  if (isAppsScript) {
    // 真的跑在 Apps Script 裡，保留原生行為，不做任何事
    return;
  }
  // GitHub Pages / 瀏覽器環境：建立 google.script.run 相容層
  if (typeof google === 'undefined') {
    window.google = {};
  }
  if (!window.google.script) window.google.script = {};
  const shim = buildGoogleScriptRun();
  shim.__pwaShim = true;
  // 每次存取 google.script.run 都要拿到「新的 builder」，否則 handler 會串味。
  // 用 getter 實作。
  Object.defineProperty(window.google.script, 'run', {
    configurable: true,
    get: function () {
      const b = buildGoogleScriptRun();
      b.__pwaShim = true;
      return b;
    },
  });
})();

/* ===================================================================
 * 4) 離線狀態提示（全域）
 *    在頁面下方顯示一條小橫幅，斷線/復線時提示。
 * =================================================================== */
(function offlineBanner() {
  function ensureBanner() {
    let el = document.getElementById('pwa-offline-banner');
    if (!el) {
      el = document.createElement('div');
      el.id = 'pwa-offline-banner';
      el.style.cssText =
        'position:fixed;left:0;right:0;bottom:0;z-index:99999;' +
        'padding:8px 12px;text-align:center;font-size:14px;color:#fff;' +
        'background:#c62828;display:none;font-family:system-ui,sans-serif;';
      (document.body || document.documentElement).appendChild(el);
    }
    return el;
  }
  function update() {
    const el = ensureBanner();
    if (navigator.onLine) {
      el.style.display = 'none';
    } else {
      el.textContent = '⚠ 目前離線，資料無法更新（仍可查看已快取的頁面）';
      el.style.display = 'block';
    }
  }
  window.addEventListener('online', update);
  window.addEventListener('offline', update);
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', update);
  } else {
    update();
  }
})();

/* ===================================================================
 * 5) Service Worker 註冊（PWA 安裝 + 離線快取）
 * =================================================================== */
if ('serviceWorker' in navigator) {
  window.addEventListener('load', function () {
    navigator.serviceWorker.register('sw.js').catch(function (err) {
      if (DEBUG) console.warn('Service Worker 註冊失敗：', err);
    });
  });
}

/* 對外暴露，方便頁面直接用（也可不用，shim 已自動接管 google.script.run） */
/* callGAS 是 callBackend 的別名，讓 play.html 等頁面可以直接用 callGAS(fn, ...args) */
window.callGAS = function(action) {
  const args = Array.prototype.slice.call(arguments, 1);
  return callBackend(action, args);
};

window.PWA = { callBackend: callBackend, API_URL: API_URL, LINKS: LINKS };
window.LINKS = LINKS;
