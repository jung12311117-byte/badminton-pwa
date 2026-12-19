// 羽球管理 PWA - Service Worker v2
// 策略總覽：
//   - HTML 頁面：網路優先（network-first）→ 永遠先問網路，拿到最新版就更新快取；
//     離線或網路失敗時才退回快取。這樣用戶每次開頁面都能自動拿到最新內容，不需清快取。
//   - 靜態資源（JS / CSS / 圖示 / manifest）：快取優先（cache-first）→ 先讀快取，
//     命中就直接回傳，省流量也快；沒命中才抓網路並存入快取。
//   - 後端 API（Apps Script / googleusercontent）：完全不快取，一律直接走網路，
//     確保報名、報到、分級等即時資料永遠是最新的。

const VERSION = 'v2';
const CACHE_NAME = 'badminton-pwa-' + VERSION;

// 安裝時預先快取的檔案清單
const PRECACHE = [
  './',
  './index.html',
  './player.html',
  './checkin.html',
  './admin.html',
  './play.html',
  './store.html',
  './ranks.html',
  './app.js',
  './manifest.json',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/maskable-512.png',
  './icons/apple-touch-icon.png'
];

// 安裝事件：逐個加入預快取清單，單一檔案失敗不影響整體安裝，完成後跳過等待
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => Promise.allSettled(
        PRECACHE.map((url) => cache.add(url))
      ))
      .then(() => self.skipWaiting())
  );
});

// 啟動事件：刪除所有非本版快取，並接管所有已開啟的客戶端
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  );
});

// 判斷是否為後端請求（Apps Script 與 googleusercontent）→ 這些一律不進快取
function isBackend(url) {
  return url.href.includes('script.google.com') ||
         url.href.includes('googleusercontent.com');
}

// 判斷是否為 HTML 頁面請求 → 這些採網路優先
function isHTML(req) {
  if (req.mode === 'navigate') return true;
  if (req.destination === 'document') return true;
  if (/\.html?(\?|$)/i.test(urlPath(req.url))) return true;
  if (req.url.endsWith('/')) return true;
  return false;
}

// 取出 URL 的路徑部分（不含 query），供 .html 副檔名比對使用
function urlPath(href) {
  try {
    return new URL(href).pathname;
  } catch (e) {
    return href;
  }
}

// 攔截請求事件
self.addEventListener('fetch', (event) => {
  const req = event.request;

  // 1. 只處理 GET；POST 等非 GET 請求直接放行走網路
  if (req.method !== 'GET') return;

  const url = new URL(req.url);

  // 2. 後端 API：不快取，直接讓它走網路
  if (isBackend(url)) return;

  // 3. HTML 頁面：網路優先
  if (isHTML(req)) {
    event.respondWith(
      fetch(req)
        .then((resp) => {
          // 成功取得最新版 → 複製一份存入快取後回傳
          if (resp && resp.status === 200) {
            const clone = resp.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(req, clone));
          }
          return resp;
        })
        .catch(() => {
          // 網路失敗 → 退回快取；快取也沒有則回傳本體
          return caches.match(req);
        })
    );
    return;
  }

  // 4. 其他靜態資源：快取優先
  event.respondWith(
    caches.match(req)
      .then((cached) => {
        if (cached) return cached;
        return fetch(req).then((resp) => {
          if (resp && resp.status === 200) {
            const clone = resp.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(req, clone));
          }
          return resp;
        });
      })
  );
});
