# code.gs 修改說明（加一個 doPost 路由）

PWA 前端（GitHub Pages）會用 `fetch(POST)` 打你的 Apps Script。
你的 `code.gs` 目前只有 `doGet`（負責開網頁），**只要再加一個 `doPost`**，
把前端送來的 `{action, params}` 對應到現有函數即可。

> 重點：**所有業務邏輯（分級、報到、收費、RegistrationSnapshot）完全不用改。**
> 只是多一層「翻譯」，把 action 名字轉成呼叫你現有的函數。

---

## 一次到位：把下面整段貼到 code.gs 最下面

```javascript
// ============== PWA / fetch 用的 API 路由 ==============
function doPost(e) {
  var result, ok = true, error = '';
  try {
    var body = {};
    if (e && e.postData && e.postData.contents) {
      body = JSON.parse(e.postData.contents);
    }
    var action = body.action;
    var p = body.params;              // 前端傳的單一參數（可能沒有）

    // 這裡把 action 對到你「現有的函數」。左邊是前端送的名字，右邊是實際呼叫。
    var ROUTES = {
      // --- 主揪管理頁 admin.html 用到 ---
      getState:            function () { return getState(); },
      verifyAdminCode:     function () { return verifyAdminCode(p); },
      getAdminCodes:       function () { return getAdminCodes(); },
      addAdminCode:        function () { return addAdminCode(p); },
      removeAdminCode:     function () { return removeAdminCode(p); },
      syncBadmintonPlayers:function () { return syncBadmintonPlayers(p); },
      allocateBadmintonCourts: function () { return allocateBadmintonCourts(p); },
      forceResetBadmintonSession: function () { return forceResetBadmintonSession(p); },
      getPlayerRanks:      function () { return getPlayerRanks(p); },
      setPlayerRank:       function () { return setPlayerRank(p); },
      togglePlayerLineGroup: function () { return togglePlayerLineGroup(p); },

      // --- 報到收費頁 checkin.html 會用到（放進 checkin.html 後，
      //     看它呼叫哪些就把對應的加進來）---
      getCheckInRoster:    function () { return getCheckInRoster(p); },
      getCheckInManagementData: function () { return getCheckInManagementData(p); },
      syncCheckInFeeAmounts: function () { return syncCheckInFeeAmounts(p); },
      syncCheckInFeeRoster:  function () { return syncCheckInFeeRoster(p); },
      updateCheckInFeeStatus:function () { return updateCheckInFeeStatus(p); },
      updateCheckInFeePriceType: function () { return updateCheckInFeePriceType(p); },
      addToRoster:         function () { return addToRoster(p); },
      removeFromRoster:    function () { return removeFromRoster(p); },

      // --- 報名頁（如果之後也搬成 PWA）---
      signupFullSession:   function () { return signupFullSession(p); },

      // --- 排場看板 play.html（如果之後也搬）---
      getBadmintonPlayBoardData: function () { return getBadmintonPlayBoardData(p); },
      startBadmintonMatch: function () { return startBadmintonMatch(p); },
      endBadmintonMatch:   function () { return endBadmintonMatch(p); },
      autoAllocateNextMatch: function () { return autoAllocateNextMatch(p); },
      updateBadmintonPlayerStatus: function () { return updateBadmintonPlayerStatus(p); }
    };

    if (!ROUTES[action]) {
      ok = false; error = '未知的 action：' + action;
    } else {
      result = ROUTES[action]();
    }
  } catch (err) {
    ok = false; error = (err && err.message) ? err.message : String(err);
  }

  return ContentService
    .createTextOutput(JSON.stringify({ ok: ok, result: result, error: error }))
    .setMimeType(ContentService.MimeType.JSON);
}
```

---

## 你只需要做三件事

1. **貼上**上面那段 `doPost`。
2. **對照 checkin.html**：把 checkin.html 放進 PWA 後，用編輯器搜尋
   `google.script.run`，看它呼叫了哪些函數名。上面 ROUTES 已先放常見的報到函數；
   如果 checkin.html 呼叫了 ROUTES 裡沒有的名字，就照格式補一行：
   ```javascript
   函數名: function () { return 函數名(p); },
   ```
3. **重新部署 Web App**（見「部署步驟.md」第 2 步），並把「誰可以存取」設為
   **「任何人」**（否則外部 fetch 會被擋，前端會報「回應不是 JSON」）。

---

## 為什麼用 text/plain 送、JSON 回？

- 前端用 `Content-Type: text/plain` 送，可以**避開瀏覽器對 Apps Script 的
  CORS 預檢（preflight）**，這是 Apps Script 當後端最穩的做法。
- 後端一律回 `{ ok, result, error }` 的 JSON。前端 `app.js` 會自動拆：
  `ok:true` 就把 `result` 交回原本的成功處理函數；`ok:false` 就進失敗處理。
- 你現有的函數「回傳什麼」都不用改，doPost 會自動幫你包一層。

---

## 安全性提醒

設成「任何人可存取」後，任何人都能 POST 打你的 action。目前系統靠
`verifyAdminCode` / `adminCode` 做管理權限，前端每個管理動作都會先驗證。
若要更穩，之後（Step 2 Firebase 階段）可加 token 驗證。现阶段維持你現有的
adminCode 機制即可，與原本 Apps Script Web App 的暴露程度相同。
