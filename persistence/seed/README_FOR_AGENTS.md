# Odyssey Eye — Travel Intelligence Database

Agent 入口：先讀本檔，再讀 index.jsonl 找 run。
- 01_runs/<run_id>/ 每 run 一資料夾：run.json、queries.json、route.json、
  coverage.json、evidence.jsonl、conflicts.json、metrics.json、
  crawler_logs.jsonl、report.md
- evidence 一行一筆，schema 在 GitHub repo islanderwalk/odyssey-eye
  schemas/evidence_record.schema.json；分級 A-E，缺欄位 null。
- 狀態誠實標示：scaffolded_not_executed 不得當已研究；
  summary_only 不得改名 full_text。憑證永不入庫。
- 寫入規則見 repo persistence/drive_layout.md。
