# Database：Google Drive

Drive 是檔案型 database，不是關聯式資料庫。設計原則：
每筆證據一行 JSON（JSONL）、每 run 一個資料夾、global index 可重建、
所有檔案可追溯、憑證永不入庫。

## 資料夾佈局（My Drive 根目錄）

Travel-Intelligence-Agent-DB/
├── 00_index/
│   ├── README_FOR_AGENTS.md      # agent 入口：先讀這份
│   ├── index.jsonl               # 全部 run 一行一筆
│   ├── evidence_index.ndjson     # 全部證據一行一筆（Elasticsearch bulk 相容）
│   └── source_registry.json      # 平台／來源登記與存取狀態
├── 01_runs/
│   └── YYYY-MM-DD_<slug>/        # 每 run 一資料夾
│       ├── run.json              # 參數與狀態
│       ├── queries.json          # 展開後的查詢清單（含輪次）
│       ├── route.json            # 平台與策略路由
│       ├── coverage.json         # 每平台 searched/inaccessible + 數量
│       ├── evidence.jsonl        # 證據（schema 見 repo schemas/）
│       ├── conflicts.json        # 矛盾證據對
│       ├── metrics.json          # 9 項量化指標
│       ├── crawler_logs.jsonl    # 每平台擷取 log（自我優化輸入）
│       └── report.md             # 12 節最終報告
├── 02_evidence/                  # 跨 run 去重後的證據快照（由 index 重建）
├── 03_raw/                       # 獲准儲存的原始截圖、HTML 快照（標明是否原始）
├── 04_images/                    # 文章圖片，依 evidence_id 分資料夾 + 索引 JSON
├── 05_reports/                   # 對外版報告
├── 06_manifests/                 # 每批上傳的 manifest 與成功/失敗數量
└── 99_archive/

## 寫入規則
- 新 run：先建資料夾與 run.json（status=scaffolded_not_executed），
  執行後逐項回填；狀態誠實標示，summary_only 不得改名 full_text。
- evidence.jsonl 只 append 新證據；修正用新行 + verification_status 標記，
  不靜默改寫舊行。global index 由各 run 重建，不手改。
- 上傳後驗證檔案數與大小，manifest 記成功/失敗；失敗不宣稱完成。
- Drive 資料夾 ID 與連結只存在本機設定與 agent 記憶，不寫進公開 repo；
  private repo 也不放憑證、cookie、session token。
- 併發限制：Drive 無交易機制，同一 run 同時間只允許一個寫入者；
  多 agent 平行爬時各寫各的 lane 檔（evidence_lane_<name>.jsonl），
  最後由 orchestrator 合併去重。
