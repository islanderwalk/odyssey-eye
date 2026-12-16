# ODYSSEY EYE 產品化架構

## 一句話
前端按「AI 深度搜尋」→ 雲端自動跨平台查證 → 即時進度 → 分級報告。

## 兩層執行（關鍵邊界）
| 層 | 跑在哪 | 平台 | 為什麼 |
|---|---|---|---|
| 雲端版 | 產品後端 | Reddit、論壇、官方、YouTube、PTT、背包客棧等公開來源 | 不需登入，可規模化 |
| 本機 agent 版 | 使用者自己的 agent | 小紅書、Facebook 社團、Threads、Instagram | 需使用者自己的 session；產品不代管帳號密碼、不代登入 |

這條邊界同時是產品信任賣點：我們永遠不碰你的帳號。

## 現在的 MVP（已上線）
- 前端：GitHub Pages（ODYSSEY EYE 動畫版）
- 雲端執行器：GitHub Actions（`.github/workflows/research.yml`）
  研究請求 issue 觸發 → 展開查詢、平台路由 → 進度回貼 issue、run.json artifact
- 本機版：MCP server＋bridge＋一鍵安裝

## 正式產品後端（下一步）
```
前端 (Pages/自有域名)
  │  POST /runs
  ▼
API (Cloudflare Workers / Fly.io / Render)
  │  queue
  ▼
Worker 池：公開平台爬蟲 + LLM 證據分級與報告
  │  SSE/WebSocket 進度串流
  ▼
前端即時 console → 報告頁（可分享連結）
```
需要決策：後端平台、LLM API key 與成本、使用者登入（GitHub OAuth 最快）、
免費額度與付費方案、報告儲存（使用者 Drive 或產品 DB）。

## 定價假設（待驗證）
- Free：雲端公開平台、每月 N 次、Quick 深度
- Pro：Deep、優先佇列、本機 agent 串接、報告匯出
- 本機版永遠免費開源（MIT），雲端賣便利與算力
