# 串接使用者自己的 Agent（自動化，不是複製貼上）

架構：**MCP server 是主串接面**。使用者把 Odyssey Eye 加進自己的 agent
一次，之後 agent 自動呼叫工具開 run、展開查詢、路由平台、驗證證據、
算 metrics。前端表單只是入口與設定產生器，不是執行方式。

```
使用者 agent (Claude Code / Codex / Cursor / 其他 MCP client)
   │  MCP (stdio)
   ▼
odyssey-eye/mcp_server.py ── core/ (query planner, router, evidence,
   │                          metrics, verify, queue, ledger, telemetry)
   ├─ adapters/   每平台存取策略與 session 類型
   └─ 使用者自己的 Google Drive database + 自己的帳號 session
```

## 安裝（擇一）
先取得 repo：
```sh
git clone https://github.com/islanderwalk/odyssey-eye.git
```

Claude Code：
```sh
claude mcp add odyssey-eye -- python3 /path/to/odyssey-eye/mcp_server.py
```

Codex（~/.codex/config.toml）：
```toml
[mcp_servers.odyssey-eye]
command = "python3"
args = ["/path/to/odyssey-eye/mcp_server.py"]
```

Cursor／其他 MCP client（mcp.json）：
```json
{"mcpServers": {"odyssey-eye": {
  "command": "python3",
  "args": ["/path/to/odyssey-eye/mcp_server.py"]}}}
```

再把 `SKILL.md` 放進 agent 的 skill／instructions 目錄，
agent 就知道何時啟動管線、三路平行爬、證據怎麼存。

## MCP 工具
| 工具 | 用途 |
|---|---|
| odyssey_create_run | 開 run：查詢展開＋平台路由＋coverage 骨架＋下一步 |
| odyssey_expand_queries | 中英俄成功／失敗／否定式查詢展開 |
| odyssey_route_platforms | 平台策略 A–D、adapter、session 類型 |
| odyssey_crawl_no_login | 知乎、貼吧免登入擷取：貼吧主帖與第 1 頁回覆、知乎專欄全文、其餘摘要 |
| odyssey_validate_evidence | 證據 A–E 分級 schema 驗證 |
| odyssey_compute_metrics | 9 項量化指標 |
| odyssey_verify_run | 報告出貨前驗證閘門 |

## 執行模型
1. 使用者對自己的 agent 說「爬蟲查 X」或在前端填表產生 run.json。
2. Agent 呼叫 odyssey_create_run，依 route 三路平行爬
   （中文／Meta 社群／論壇＋官方），登入型平台用使用者自己的 session。
3. 每查詢寫 search ledger；證據存使用者 Drive 的 run 資料夾。
4. Agent 呼叫 odyssey_verify_run 與 odyssey_compute_metrics，
   通過才產 12 節報告。

## 為什麼不是純前端直連
靜態網頁（GitHub Pages）不能直接指揮使用者本機的 agent：
瀏覽器安全模型擋跨站呼叫本機程序，使用者的帳號 session 也不該
交給任何網站。正確邊界是：網站產生 run 設定，agent 在使用者
自己的環境執行，session 與 database 都留在使用者手上。

## 進階（選配）
- GitHub-native：使用者 fork 後用 Issue Form 開研究請求，
  GitHub Actions 觸發 agent（用使用者自己的 API key secrets），
  結果回 issue／PR。登入型平台在 CI 無法用個人 session，
  該路標 inaccessible。
- 本機 daemon：watch Drive／本機 queue 資料夾，新 run.json 出現
  就自動執行，適合排程監控型研究。
