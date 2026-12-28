# 整合地圖：既有爬蟲技術 → Odyssey Eye

原則：抽取可重用技術與紀律，不搬個人資料、原始資料集、截圖證據或憑證。
每個旅人用自己的帳號 session、自己的 Drive database。

## Rednote-agent（private，小紅書管線）→ 本 repo
| 來源 | 整合到 | 說明 |
|---|---|---|
| xhs/browser_acquisition.py、Dockerfile.browser、seccomp | adapters/rednote.md | Playwright persistent context、官方 matched-version Docker、non-root、sandbox；no custom stealth browser |
| xhs/discovery.py | core/query_planner.py＋adapters/rednote.md | 站內搜尋取得帶 xsec_token 連結再進筆記 |
| xhs/queue_state.py | core/queue_state.py | 通用佇列：pending/running/done/blocked/failed、id 去重、blocked 終止不繞 |
| xhs/search_ledger.py | core/search_ledger.py | 每查詢每平台留痕，證明 coverage |
| xhs/date_registry.py | evidence schema＋verify | 發文日 vs 事件日分開登記 |
| xhs/kb.py | persistence/drive_layout.md | 知識庫索引；summary_only 誠實標示 |
| xhs/hosted_auth.py、runner_session.py、authorize_hosted.py | adapters/rednote.md | 授權登入流程紀律；憑證不入庫 |
| xhs/workflows（.github/workflows） | docs/CUSTOMIZE.md | 排程與 CI 模式：auth runner、archive、queue CI、smoke test |
| xhs/UPSTREAM.md | 本文件 | 上游授權審查：GPL 專案只作設計參考不 vendoring；Playwright Apache-2.0 |

未整合：xhs/state/afghanistan.json（個人研究狀態）、job.json（個人任務）、
任何 session／cookie。

## Q（公開，研究 repo q1–q6）→ 本 repo
| 來源 | 整合到 | 說明 |
|---|---|---|
| q6 history-crawl crawl_deep.py | adapters/meta_graphql.md | FB/IG/Threads 登入後頁面內換 GraphQL cursor 分頁 |
| q6 meta-login | adapters/meta_graphql.md | 手動輸入帳密、只看 cookie 名稱、值只留 hash 前綴 |
| q6 history-crawl telem.py | core/telemetry.py | 自適應節流＋遙測；401/403/429 停該範圍 |
| q6 history-crawl watchdog/backfill | core/queue_state.py＋docs/CUSTOMIZE.md | checkpoint 續跑、頭部增量、回補 |
| q2/q3/q6 PTT 爬蟲 | adapters/ptt.md | index 回翻、20 槽 invariant、刪文 404、nrec 不一致 |
| q2 F12 evidence | adapters/meta_graphql.md | 欄位逐項驗證來源 |
| q1 checks、q3 verify | core/verify.py | 報告出貨前 claim 驗證閘門 |
| q5 backfill／ES、q6 stack | persistence/drive_layout.md | evidence_index.ndjson 與 ES bulk 相容；回補不改寫舊行 |
| q6 segmenter（jieba） | docs/CUSTOMIZE.md | 中文分詞與詞典客製化（選配） |
| q4 Threads measure | adapters/threads.md | Threads 欄位與 docid 漂移注意 |

未整合：q1–q6 的原始資料集、截圖 evidence、答案文件、GCP/Terraform
基礎設施、個人頻道清單。那些是研究成果，不是 pipeline。

## 開源專案 → 本 repo
| 來源 | 整合到 | 說明 |
|---|---|---|
| lumina37/aiotieba（Unlicense，公有領域） | core/tieba.py | 貼吧搜尋、讀整串、吧內列表的請求與回覆格式，改寫成標準庫版；只留讀取，不含帳號、發文與管理功能 |
| DIYgod/RSSHub（AGPL-3.0） | core/no_login.py | 只參考「知乎專欄介面不必登入」這件事，未複製程式碼 |

## 客製化入口
見 docs/CUSTOMIZE.md 與 config/*.example.json。
