# PROJECT_STATUS.md

羽球管理系統的專案現況與 AI 協作交接紀錄。本文記錄目前可由 GitHub 檔案直接確認的資訊；未查證的部署、資料與執行狀態會明確標示為「待確認」，不可視為已完成。

> 最近更新：2026-12-26  
> 主要紀錄位置：`badminton-pwa/docs/PROJECT_STATUS.md`

## 1. 專案概覽

目前可確認，羽球管理系統由兩個 GitHub repositories 組成：

| Repository | 可確認的角色 | 主要內容 |
|---|---|---|
| [badminton-pwa](https://github.com/jung12311117-byte/badminton-pwa) | 前端 PWA | 導航首頁、報到頁、管理頁、統一 API 層、PWA manifest 與 Service Worker |
| [badmintonsystem-appsscript](https://github.com/jung12311117-byte/badmintonsystem-appsscript) | Google Apps Script 後端及相關頁面 | `code.gs`、管理頁、活動/球友相關頁面、報到頁及表單頁 |

兩個 repository 的實際部署版本、正式環境連線與資料來源，尚未在本次文件建立前完整查證。

## 2. 系統架構（依目前文件可確認的資訊）

### 前端：badminton-pwa

- 使用 GitHub Pages 提供前端頁面，並以 PWA 方式運作。
- `index.html`：導航首頁。
- `checkin.html`：報到收費頁；README 標示為佔位頁，待貼入原版。
- `admin.html`：主揪管理頁。
- `app.js`：統一 API 層，並提供 `google.script.run` 相容層。
- `manifest.json`：PWA 設定。
- `sw.js`：Service Worker；README 說明靜態資源會快取，API 不快取。

README 描述的前後端呼叫方式：
- 前端透過 POST 呼叫 Apps Script Web App API。
- 請求格式：`{ "action": "函數名", "params": 參數 }`。
- README 描述的回應格式：`{ "ok": true, "result": ... }`。
- `API_URL` 需在 `app.js` 設定；目前正式使用的 URL 尚未核實。

### 後端：badmintonsystem-appsscript

目前 main 根目錄可確認有：
- `code.gs`：主要 Apps Script 程式碼。
- `badminton_admin.html`：管理頁。
- `badminton_play.html`：羽球活動/使用頁面。
- `checkin.html`：報到頁。
- `flex_badminton_form.html`：表單頁。
- `管理碼全域化_patch.gs`：程式碼修補檔。

本次只確認 repository 檔案清單，尚未逐一審查後端函式、資料表結構、權限、觸發器及部署設定。因此不在此推定各頁面的完整功能或正式環境狀態。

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
- [x] AI 工作流程文件的 PR #2 已合併。
- [x] PR #2 合併 Commit：`c135a70c58070e0db68cf274b1aaf2edf191a4d1`。
- [x] 本次檢查時，`badminton-pwa` 沒有查到開啟中的 PR。
- [x] 已建立本專案狀態文件的工作分支：`docs/project-status`。

## 5. 尚待確認的現況

以下項目目前沒有足夠資料，不應標記為已完成：

- [ ] GitHub Pages 正式網址與目前發布的 commit。
- [ ] Apps Script Web App 正式部署網址、部署版本及存取權限。
- [ ] 前端 `app.js` 的正式 `API_URL` 是否已設定且可正常連線。
- [ ] 前後端 API action 清單及參數/回傳格式是否一致。
- [ ] Google Sheets 或其他資料來源的結構、工作表及資料關聯。
- [ ] Apps Script 觸發器、授權與執行帳號狀態。
- [ ] 報到、收費、管理、活動等主要流程的最新測試結果。
- [ ] Codex、Sentia 的目前連線、權限及自動化設定。
- [ ] 兩個 repository 是否有未提交的本機修改或其他未推送工作。

## 6. 建議的下一步

依序查證，不一次改動多個系統：

1. **確認正式環境**：核對 GitHub Pages 網址、Apps Script Web App 部署版本及前端 API_URL。
2. **確認 API 串接**：比對前端 `app.js` 與後端 `doPost`/action 處理方式。
3. **盤點核心功能**：列出報到收費、活動管理、球友/管理等主要流程與對應後端函式。
4. **建立測試基準**：記錄每個主要流程的測試步驟、預期結果及實際結果。
5. **更新本文件**：每次重要工作完成後，更新已完成、進行中、待確認與相關 Commit/PR。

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
