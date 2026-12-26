# PROJECT_STATUS.md

羽球管理系統的專案現況與 AI 協作交接紀錄。本文記錄目前可由 GitHub 檔案及已核對的系統設定確認的資訊；未查證的部署、資料與執行狀態會明確標示為「待確認」，不可視為已完成。

> 最近更新：2026-12-26  
> 主要紀錄位置：`badminton-pwa/docs/PROJECT_STATUS.md`

## 1. 專案概覽

目前可確認，羽球管理系統由三個 GitHub repositories 及相關雲端服務組成：

| Repository | 可確認的角色 | 主要內容 |
|---|---|---|
| [badminton-pwa](https://github.com/jung12311117-byte/badminton-pwa) | 前端 PWA | 導航首頁、報到頁、管理頁、統一 API 層、PWA manifest 與 Service Worker |
| [badmintonsystem-appsscript](https://github.com/jung12311117-byte/badmintonsystem-appsscript) | Google Apps Script 後端及相關頁面 | `code.gs`、管理頁、活動/球友相關頁面、報到頁及表單頁 |
| [badminton-worker](https://github.com/jung12311117-byte/badminton-worker) | Cloudflare Worker 原始碼備份 | `worker.js`、Worker 路由及環境變數說明；目前作為原始碼備份與審查用途，不代表會自動部署至 Cloudflare |

Cloudflare Worker 正式環境、Apps Script 部署版本、GitHub Pages 發布版本及實際資料來源，仍須分別查證，不能只由 GitHub 原始碼推定。

## 2. 系統架構（依目前檔案及已核對設定）

### 前端：badminton-pwa

- 使用 GitHub Pages 提供前端頁面，並以 PWA 方式運作。
- `index.html`：導航首頁。
- `checkin.html`：報到收費頁；README 標示為佔位頁，待貼入原版。
- `admin.html`：主揪管理頁。
- `app.js`：統一 API 層，並提供 `google.script.run` 相容層。
- `manifest.json`：PWA 設定。
- `sw.js`：Service Worker；README 說明靜態資源會快取，API 不快取。

**API 呼叫現況：**

- README 仍描述舊格式 `{ "action": "函數名", "params": 參數 }`；但目前前端程式碼實際送出的是 `{ "fn": "函數名", "args": [參數...] }`。README 的請求格式描述已過時，需要另行修正。
- `app.js` 目前設定的 `API_URL` 是 Cloudflare Workers endpoint：`https://badminton-api.jung12311117.workers.dev/`。
- `app.js` 以 POST、`Content-Type: text/plain;charset=utf-8` 傳送 JSON 字串，並設定 `redirect: 'follow'`。
- 前端程式碼可確認 endpoint 設定及送出格式；不能單靠這些程式碼確認正式部署版本或線上請求成功。

### 中介層：badminton-worker（Cloudflare Worker）

- GitHub `main` 已保存目前核對過的 Worker 原始碼：[`worker.js`](https://github.com/jung12311117-byte/badminton-worker/blob/main/worker.js)。
- Worker 處理 OPTIONS CORS 預檢，並將一般請求轉送至環境變數指定的 Apps Script URL。
- 預設使用 `APPS_SCRIPT_URL`；若 POST JSON 內容中的 `target` 為 `"store"`，則改用 `STORE_APPS_SCRIPT_URL`。
- 轉送時使用 `text/plain;charset=utf-8`，並跟隨上游 redirect；回傳上游 response body 與 status，並附加 CORS headers。
- 已核對的環境變數名稱為 `APPS_SCRIPT_URL`、`STORE_APPS_SCRIPT_URL`、`ALLOW_ORIGIN`。文件只記錄名稱與用途，不記錄任何實際值或秘密。
- Worker 原始碼已透過 PR #1 合併至 GitHub `main`；這是原始碼備份，不會自動部署或修改 Cloudflare 正式環境。
- Cloudflare 正式部署版本、目前設定值、線上可用性及實際轉送結果仍待獨立驗證。

### 後端：badmintonsystem-appsscript

目前 main 根目錄可確認有：
- `code.gs`：主要 Apps Script 程式碼。
- `badminton_admin.html`：管理頁。
- `badminton_play.html`：羽球活動/使用頁面。
- `checkin.html`：報到頁。
- `flex_badminton_form.html`：表單頁。
- `管理碼全域化_patch.gs`：程式碼修補檔。

已檢查 `code.gs` 的 `doPost(e)`，可確認：
- 後端從 `e.postData.contents` 解析 JSON。
- 從 `body.fn` 取得函式名稱，從 `body.args` 取得參數陣列。
- 使用 `ALLOW` 白名單限制可呼叫函式，並以 `apply(null, args)` 執行。
- 成功時回傳 `{ ok: true, result: ... }`；例外時回傳 `{ ok: false, error: ... }`。

**程式碼層級的 API 契約結論：** 前端 `app.js` 的 `fn` / `args` 格式，與後端 `code.gs` 的 `doPost(e)` 接收格式一致；後端成功回應的 `ok` / `result` 外層格式也有明確實作。已核對的 Worker 原始碼會將請求轉送至環境變數指定的 Apps Script URL，且不改寫 POST body；但這些程式碼檢查仍不能證明正式部署可用，或實際線上請求成功。

本次尚未完整審查後端函式、資料表結構、權限、觸發器及部署設定，不推定其正式環境狀態。

## 3. AI 與 GitHub 協作分工

依據 [AI_WORKFLOW.md](./AI_WORKFLOW.md)：

| 工具 | 分工 |
|---|---|
| GPT（ChatGPT） | 需求釐清、規劃、任務拆解、操作解釋、變更審查、交接整理 |
| Codex | 依明確任務檢查/修改程式碼、執行測試、提出可審查變更 |
| Sentia | 依已配置的整合與權限協助自動化；每次執行須確認觸發條件、權限與結果 |
| GitHub | 保存程式碼、文件、分支、Commit、PR、Issue 與可追溯進度 |

基本原則：
- 動手前確認 repository、branch、目標檔案及修改範圍。
- 優先在分支修改，透過 PR 審查。
- 未經使用者明確同意，不合併 PR、不刪除分支、不變更正式部署。
- 以 GitHub 可驗證的現況為準，不以聊天內容代替實際狀態。

## 4. 已完成且可查證的事項

- [x] `badminton-pwa/docs/AI_WORKFLOW.md` 已合併至 `main`。
- [x] AI 工作流程文件的 PR #2 已合併；合併 Commit：`c135a70c58070e0db68cf274b1aaf2edf191a4d1`。
- [x] 已建立本專案狀態文件的工作分支：`docs/project-status`，並建立 PR #3 供審查；PR #3 目前仍開啟，尚未合併。
- [x] 已比對前端 `app.js` 與後端 `code.gs`：兩端程式碼使用 `fn` / `args`，後端成功回應使用 `ok` / `result`。
- [x] 已將 Cloudflare Worker 原始碼保存至 `badminton-worker` 的 `main`，PR #1 已合併。
- [x] Worker PR #1 合併 Commit：`d91227aea1c26352c30cb5098dd6990b1f88c9ee`。
- [x] 已將 GitHub `worker.js` 與使用者提供的 Cloudflare Worker 程式碼比對一致；此項僅代表原始碼一致，不代表已驗證正式部署版本。

## 5. 尚待確認的現況

以下項目目前沒有足夠資料，不應標記為已完成：

- [ ] GitHub Pages 正式網址與目前發布的 commit。
- [ ] Cloudflare Worker 正式部署版本、線上可用性，以及正式環境設定是否與已備份的原始碼相符。
- [ ] Worker 環境變數所指向的 Apps Script Web App 部署版本、存取權限及實際執行狀態。
- [ ] 透過正式 endpoint 實際發送安全的唯讀請求，驗證 Worker 轉送、Apps Script 回應及瀏覽器端讀取是否成功。
- [ ] README 的 API 請求格式說明與 `app.js` 現況不一致，需更新文件。
- [ ] `app.js` 中 Apps Script URL / CORS 的註解是否仍適用於目前 Cloudflare Worker 架構。
- [ ] Google Sheets 或其他資料來源的結構、工作表及資料關聯。
- [ ] Apps Script 觸發器、授權與執行帳號狀態。
- [ ] 報到、收費、管理、活動等主要流程的最新測試結果。
- [ ] Codex、Sentia 的目前連線、權限及自動化設定。
- [ ] 三個 repository 是否有其他未提交的本機修改或未推送工作。

## 6. 建議的下一步

依序查證，不一次改動多個系統：

1. **確認正式部署**：對照 Cloudflare Worker 正式部署版本與 GitHub `worker.js`，並確認環境變數指向正確的 Apps Script Web App；不在此步驟修改正式設定。
2. **驗證正式 API**：在不修改正式資料的前提下，選擇安全的唯讀函式測試正式 endpoint，確認 Worker 轉送、Apps Script 回應及瀏覽器端讀取。
3. **修正文檔**：更新 PWA README 中過時的 `action` / `params` 格式，並釐清 `app.js` 註解與 Worker 架構的關係。
4. **盤點核心功能**：列出報到收費、活動管理、球友/管理等主要流程與對應後端函式。
5. **建立測試基準**：記錄每個主要流程的測試步驟、預期結果及實際結果，並更新本文件。

## 7. 任務交接紀錄

每次重要任務結束時，依下列格式追加或更新資訊：

```text
日期：
Repository：
Branch：
任務目標：

已完成：
- 

進行中：
- 

待確認：
- 

測試結果：
- 

相關 Commit / PR / 檔案：
- 

下一步：
- 
```

---

**維護原則：** 本文件是專案狀態快照，不是永久不變的規格。每次接手工作都要重新查詢 GitHub 與實際部署狀態；資訊未查證前，維持「待確認」。
