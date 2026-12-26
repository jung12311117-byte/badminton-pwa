# 羽球管理 PWA

羽球管理系統的前端（GitHub Pages + PWA）。
後端為 Google Apps Script Web App，前端透過 `app.js` 呼叫 Cloudflare Worker，再由 Worker 轉送至 Apps Script。

## 檔案

| 檔案 | 說明 |
|---|---|
| `index.html` | 導航首頁（6 卡片） |
| `checkin.html` | 報到收費（佔位，待貼入原版） |
| `admin.html` | 主揪管理（已轉換，google.script.run 自動走 fetch） |
| `app.js` | 統一 API 層 + google.script.run 相容層（API_URL 在這裡設定） |
| `manifest.json` | PWA 清單 |
| `sw.js` | Service Worker（靜態快取，API 不快取） |
| `icons/` | 圖標（綠底白「羽」） |
| `部署步驟.md` | 從零部署教學 |
| `code.gs 修改說明.md` | Apps Script 的 doPost 路由說明 |

## API 呼叫方式

頁面原本的 `google.script.run.函數名(參數)`，由 `app.js` 的相容層轉成 POST 請求。

目前前端送出的 JSON 格式為：

```json
{
  "fn": "AppsScript函式名稱",
  "args": ["參數1", "參數2"]
}
```

- `fn`：要呼叫的 Apps Script 函式名稱。
- `args`：傳給該函式的參數陣列；沒有參數時，前端可省略此欄位。
- 請求使用 HTTP POST，Content-Type 為 `text/plain;charset=utf-8`；本文內容是 JSON 字串。

Apps Script 的 `doPost(e)` 會依 `fn` 查核允許呼叫的函式，並以 `args` 作為函式參數。

### 回應格式

成功時：

```json
{
  "ok": true,
  "result": {}
}
```

發生錯誤時：

```json
{
  "ok": false,
  "error": "錯誤訊息"
}
```

前端會在 `ok === false` 時以錯誤處理，不會把錯誤回應當成成功資料。

## 請求轉送

`app.js` 的 `API_URL` 指向 Cloudflare Worker。Worker 再依其環境設定將請求轉送至 Apps Script Web App。Worker 的 `target: "store"` 是額外的轉送選擇欄位，與 Apps Script 的 `fn` / `args` 函式呼叫格式不同；只有請求明確帶有該欄位時，Worker 才會改走 store 端點。

## 原理

HTML 頁面可沿用 `google.script.run` 的呼叫方式，由 `app.js` 相容層攔截並透過 fetch 呼叫 API，讓前端頁面不必逐一改寫成 fetch。
