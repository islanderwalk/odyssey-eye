# 示範：別人的 agent 從零使用 Odyssey Eye

安裝（一行指令）：
```sh
curl -fsSL https://raw.githubusercontent.com/islanderwalk/odyssey-eye/master/install.sh | bash
```

模擬 agent 實際執行輸出（`python3 examples/demo_agent.py`，2026-12-16 實測）：

```text
使用者：爬蟲查：台灣發行的 Visa 卡能否在阿富汗 ATM 提款？
Agent 連上 MCP server：{'name': 'odyssey-eye', 'version': '1.1.0'}
Agent 取得工具： odyssey_create_run, odyssey_expand_queries, odyssey_route_platforms, odyssey_validate_evidence, odyssey_compute_metrics, odyssey_verify_run

Agent 自動開 run：topic=atm，展開 93 組查詢
平台路由：
  - xiaohongshu: 策略 D/C，session=user session
  - facebook: 策略 D/C，session=user session
  - threads: 策略 D/C/B，session=user session
  - reddit: 策略 A/B，session=none/api
  - lonely_planet: 策略 B，session=none
  - caravanistan: 策略 B，session=none
  - official: 策略 B/A，session=none

下一步（agent 自動執行）：
  crawl in 3 parallel lanes (chinese / meta social / forums+official)
  record every query in search ledger
  store evidence.jsonl in user's Drive run folder
  verify with odyssey_verify_run before reporting

示範完成：使用者只說一句話，agent 自己呼叫工具箱。
```
