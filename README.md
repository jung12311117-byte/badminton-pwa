# 羽球管理 PWA

羽球管理系統的前端（GitHub Pages + PWA）。
後端仍是 Apps Script Web App（透過 `app.js` 的 fetch 路由呼叫）。

## 檔案

| 檔案 | 說明 |
|---|---|
| `index.html` | 導航首頁（6 卡片） |
| `checkin.html` | 報到收費（佔位，待貼入原版） |
| `admin.html` | 主揪管理（已轉換，google.script.run 自動走 fetch） |
| `app.js` | 統一 API 層 + google.script.run 相容層（**API_URL 在這裡填**） |
| `manifest.json` | PWA 清單 |
| `sw.js` | Service Worker（靜態快取，API 不快取） |
| `icons/` | 圖標（綠底白「羽」） |
| `部署步驟.md` | 從零部署教學（照著做） |
| `code.gs 修改說明.md` | Apps Script 要加的 doPost 路由 |

## 原理

頁面裡原本的 `google.script.run.函數名(參數).withSuccessHandler(...)`
由 `app.js` 的相容層自動翻譯成：

```
POST API_URL  body:{"action":"函數名","params":參數}
回傳: {"ok":true,"result":...}
```

所以 HTML 的 UI 和邏輯一行都不用改，只加一行 `<script src="app.js"></script>`。
