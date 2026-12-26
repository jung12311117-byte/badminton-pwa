# PROJECT_STATUS.md

羽球管理系統的專案現況與 AI 協作交接紀錄。本文以 GitHub 可查證的程式碼與 PR 狀態為準；正式部署、線上資料與執行狀態若未實測，一律標示為「待確認」。

> 最近更新：2026-12-26  
> 主要紀錄位置：`badminton-pwa/docs/PROJECT_STATUS.md`

## 1. 專案概覽

目前系統由三個 GitHub repositories 及雲端服務組成：

| Repository | 角色 | 主要內容 |
|---|---|---|
| [badminton-pwa](https://github.com/jung12311117-byte/badminton-pwa) | 前端 PWA | 導航首頁、報名/管理/報到/排場頁、統一 API 層、PWA manifest 與 Service Worker |
| [badmintonsystem-appsscript](https://github.com/jung12311117-byte/badmintonsystem-appsscript) | Google Apps Script 後端及相關頁面 | `code.gs`、活動管理、報名表單、排場及報到頁面 |
| [badminton-worker](https://github.com/jung12311117-byte/badminton-worker) | Cloudflare Worker 原始碼備份 | `worker.js`、API 路由及環境變數說明 |

GitHub 程式碼合併不等於正式環境已部署。GitHub Pages 發布版本、Apps Script Web App 部署版本、Cloudflare Worker 部署版本與環境設定，必須分別查證。

## 2. 系統架構與 API 契約

### 前端：badminton-pwa

- `app.js` 的 API endpoint 指向 Cloudflare Worker：`https://badminton-api.jung12311117.workers.dev/`。
- 前端以 HTTP POST、`Content-Type: text/plain;charset=utf-8` 傳送 JSON。
- Apps Script 函式呼叫格式為 `fn` / `args`。
- PWA 的頁面程式透過 `app.js` 統一呼叫 API。

### 中介層：badminton-worker

- GitHub `main` 已保存 Worker 原始碼：[`worker.js`](https://github.com/jung12311117-byte/badminton-worker/blob/main/worker.js)。
- Worker 處理 OPTIONS CORS 預檢，並將請求轉送至環境變數指定的 Apps Script URL。
- 預設使用 `APPS_SCRIPT_URL`；POST JSON 的 `target` 為 `"store"` 時改用 `STORE_APPS_SCRIPT_URL`。
- 已核對的環境變數名稱：`APPS_SCRIPT_URL`、`STORE_APPS_SCRIPT_URL`、`ALLOW_ORIGIN`。文件不保存實際秘密值。
- Worker 原始碼已合併至 GitHub `main`，不代表 Cloudflare 正式環境已部署相同版本。

### 後端：badmintonsystem-appsscript

已檢查 `code.gs` 的 `doPost(e)`，程式碼使用 `body.fn` 與 `body.args`，並透過 `ALLOW` 白名單限制可呼叫函式。成功回應格式為 `{ ok: true, result: ... }`，錯誤回應格式為 `{ ok: false, error: ... }`。

### API 契約結論

目前 GitHub main 的前端 `app.js` 與後端 `code.gs` 都採用 `fn` / `args`；PWA README 亦已更新此格式。Worker 的 `target: "store"` 是轉送路由選擇欄位，不是 Apps Script 函式呼叫格式。

以上是原始碼檢查結論，不能單憑程式碼證明正式 endpoint 的線上呼叫成功。

## 3. AI 與 GitHub 協作分工

| 工具 | 主要責任 |
|---|---|
| GPT（ChatGPT） | 需求釐清、規劃、拆解任務、解釋操作、審查變更、整理交接 |
| Codex | 依明確任務檢查/修改程式碼、執行測試、提出可審查變更 |
| Sentia | 依已配置的整合與權限協助自動化；每次執行需確認觸發條件、權限與結果 |
| GitHub | 保存程式碼、文件、分支、Commit、PR、Issue 與可追溯進度 |

協作原則：
- 開始操作前確認 repository、branch、檔案與 PR 狀態。
- 優先使用分支與 PR。
- 未經使用者明確同意，不合併 PR、不刪除分支、不部署、不變更正式資料。
- GitHub 合併、正式部署與正式資料操作是不同事項，回報時必須清楚區分。

詳細規範見 [AI_WORKFLOW.md](https://github.com/jung12311117-byte/badminton-pwa/blob/main/docs/AI_WORKFLOW.md)。

## 4. 已完成且可查證的程式碼工作

### 協作與文件

- [x] `docs/AI_WORKFLOW.md` 已合併至 PWA main（PR #2）。
- [x] `docs/PROJECT_STATUS.md` 已建立並合併至 PWA main（PR #3）；本次更新透過新 PR 提交。
- [x] PWA README API 格式已更新為 `fn` / `args`（PR #4）。

### 系統原始碼與日期邏輯

- [x] Cloudflare Worker 原始碼已備份至 `badminton-worker/main`（PR #1）；這不代表已部署至 Cloudflare。
- [x] PWA 與 Apps Script 的活動日期欄位、時間格式及舊資料相容邏輯已多次修正並合併。
- [x] 報名、管理、報到、排場及歷史統計涉及的日期判斷已統一以台灣 UTC+8 為基準。
- [x] 日期明確空白或無效時，不再以活動名稱猜日期；只有舊資料缺少 `event_date` 欄位時，才使用活動名稱日期作相容推算。
- [x] 重複的 `sessionEventTime()` 定義已清理，避免舊函式覆蓋新邏輯。
- [x] 歷史統計呼叫日期 helper 時已傳入 `event_date` 與欄位存在資訊，並使用台灣日期比較。
- [x] 最新報名頁修正已合併：只有日期/結束時間可解析且尚未結束的活動才會顯示；日期無法解析的活動不再出現在公開報名清單。管理設定中的活動管理清單仍保留修正入口。

### 最新報名頁修正 PR

| Repository | PR | 狀態 |
|---|---|---|
| badminton-pwa | [PR #11](https://github.com/jung12311117-byte/badminton-pwa/pull/11) | 已合併，merge commit `7a15984cf6c230bf948fa66460395cbd4be752d4` |
| badmintonsystem-appsscript | [PR #8](https://github.com/jung12311117-byte/badmintonsystem-appsscript/pull/8) | 已合併，merge commit `0f1d7d5c3c0c3d0e5c804df03ec22b95e67ff1ba` |

其他日期修正 PR 已陸續合併至兩個 Repository 的 main；接手時仍應重新查詢 GitHub PR 與檔案，不應只依賴本摘要。

## 5. 正式環境目前已知狀態

### Apps Script Web App

- 使用者提供正式 Web App URL，並確認手機與電腦都可以開啟。
- 使用者表示目前報名頁沒有活動，且目前沒有新增活動。
- 因目前沒有可供測試的新活動，尚不能驗證有效日期、過期日期、空白/無效日期的顯示行為。
- 網址可開啟只證明 Web App 可連線，不能證明目前部署版本已包含 GitHub main 最新程式碼。
- Apps Script 部署版本、部署日期、版本號與程式碼是否同步，仍待確認。

### Cloudflare Worker

- 使用者先前確認環境變數名稱已設定。
- GitHub main 有 Worker 原始碼備份。
- Cloudflare 正式部署版本、目前環境變數指向、線上轉送結果仍待獨立查證。

### PWA / GitHub Pages

- GitHub main 有最新前端程式碼。
- GitHub Pages 實際發布 commit、Service Worker 快取是否已更新，仍待確認。

## 6. 尚待完成與風險

| 項目 | 狀態 | 下一步 |
|---|---|---|
| Apps Script 部署版本 | 待確認 | 檢查正式 Web App 部署版本是否包含最新 main 程式碼 |
| Cloudflare Worker 部署 | 待確認 | 對照正式部署版本與 GitHub `worker.js` |
| GitHub Pages 發布 | 待確認 | 確認正式發布 commit 與快取更新狀態 |
| 正式 API 唯讀測試 | 尚未執行 | 先選定無副作用且不依賴不存在活動 ID 的唯讀函式，再測試正式 endpoint |
| 新活動日期驗證 | 等待新活動 | 建立新活動後測試報名頁、排場頁及管理頁 |
| 核心流程測試 | 尚未完整驗證 | 依序驗證登入、活動管理、報名、排場、報到與收費 |
| 資料結構與觸發器 | 待確認 | 盤點 Google Sheets 工作表、欄位、Apps Script 觸發器及授權 |
| Codex / Sentia 權限 | 待確認 | 確認連線、授權範圍與實際執行結果 |

### 正式 API 測試安全提醒

先前程式碼審查發現部分看似讀取的函式仍可能建立工作表、同步收費或更新快取/分級資料。因此不得只憑函式名稱判定安全。測試前必須讀取函式本體與其呼叫鏈，確認沒有寫入副作用。

先前曾評估 `getBadmintonPlayBoardData(sessionId)` 可能適合唯讀測試，但當時沒有可用的有效活動 ID，故尚未呼叫。需重新確認函式本體及參數需求後再決定。

## 7. 建議執行順序

1. 先查證 Apps Script 正式部署版本，不先部署或修改設定。
2. 查證 Cloudflare Worker 正式部署版本與轉送設定，不變更正式環境。
3. 確認 GitHub Pages 發布 commit 及 Service Worker 更新狀態。
4. 選定確定無副作用的 API，執行正式 endpoint 唯讀測試。
5. 有新活動後，驗證報名頁與排場頁日期顯示。
6. 逐步測試登入、報名、排場、報到及收費等核心流程。
7. 更新本文件與 AI 交接紀錄。

## 8. 任務交接紀錄格式

每次重要任務結束時，更新以下資訊：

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

**維護原則：** 本文件是專案狀態快照，不是永久規格。每次接手工作都要重新查詢 GitHub 與實際部署狀態；未經查證的資訊維持「待確認」。
