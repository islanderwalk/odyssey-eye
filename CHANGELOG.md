# Changelog
## Unreleased — 2026-12-18
- 影片區塊預設開：口播轉寫進證據管線。小紅書（及 Bilibili/YouTube）
  搜尋同時爬視頻分頁，影片下載音軌、字幕三層（平台手動→自動→
  faster-whisper 本地轉寫）、轉寫稿全文搜關鍵詞附時間戳，覆蓋表
  新增 video_section 欄位。新增 core/video_transcript.py、
  tests/test_video_transcript.py、docs/VIDEO_SECTION.md；前端小紅書
  勾選旁加「含影片口播」開關預設開。原始影片/轉寫不進 repo。

## v1.0.0 — 2026-12-16
- 初版：Master Prompt、平台註冊表與 adapters、query planner、
  evidence schema 與 A–E 分級、9 項 metrics、self-improvement loop、
  CLI scaffold/validate/metrics、Drive database 佈局、12 節報告模板。
- 架構決策：GitHub repo 存流程與程式；Google Drive 存 database；
  Supabase 不採用（專案暫停且 Drive 為使用者指定）。
- 專案定名 odyssey-eye（旅行天眼），GitHub 公開 repo islanderwalk/odyssey-eye。

## v1.1.0 — 2026-12-16
- 整合 Rednote-agent 與 Q 的既有爬蟲技術：queue_state、search_ledger、
  telemetry（自適應節流）、verify 閘門、Meta GraphQL 與 PTT adapters、
  整合地圖、客製化文件與 config 範例。個人資料與原始資料集未進 repo。
- 加 MIT 授權。
- 前端查詢產生器 docs/index.html（GitHub Pages）＋受限 Issue Form。
- MCP server（stdio，6 工具）＋ agent 串接文件；前端加 MCP 安裝與 ChatGPT/Claude 深連結。
- 一鍵安裝 install.sh＋示範驗證 docs/DEMO.md（模擬 agent 實測輸出）。
- 前端改 AI 深度搜尋按鈕＋即時進度 console；本機 bridge（core/bridge.py）串接使用者 agent queue。
- 前端一鍵安裝：Cursor 深連結、macOS/Windows 雙擊安裝檔、agent 自動安裝按鈕。
- Cloudflare Worker 上線 odyssey-eye.islanderwalk-tools.workers.dev；前端雲端搜尋改接 API 即時串流，使用者免 GitHub。
