# Travel Intelligence Agent v1.0 — Master Prompt

替換參數後交給 Muse／Codex／其他 agent。專案 repo 是流程與程式的權威來源，
Google Drive `Travel-Intelligence-Agent-DB/` 是 database。

## 01 任務參數
- RESEARCH_QUERY：{{RESEARCH_QUERY}}
- TARGET_COUNTRY：{{TARGET_COUNTRY}}
- TARGET_CITIES：{{TARGET_CITIES}}
- TRAVELER_PROFILE：台灣護照持有人、自由行旅客（依實際條件改）
- DATE_RANGE：最近 12 個月，優先最近 90 天
- LANGUAGES：繁體中文、簡體中文、英文、俄文、目的地當地語言
- RESEARCH_DEPTH：Deep
- OUTPUT_LANGUAGE：繁體中文
- BUDGET：優先免費工具與現有基礎設施

## 02 核心目標
找足以回答實際旅遊問題的第一手證據，不是整理一般攻略。必須區分：
官方規定 vs 實際執行、理論可行 vs 實際成功、親身經歷 vs 轉述、
發文日期 vs 事件日期、最新資訊 vs 過時資訊、成功案例 vs 失敗案例。
不得因找到一篇文章支持結論就停止；必須主動搜尋反例。

## 03 平台覆蓋
中文：小紅書、背包客棧、馬蜂窩、知乎、貼吧、微信公開文章、Bilibili。
國際社群：Facebook 公開貼文與有權存取的社團、Threads、Reddit、Instagram、
YouTube（字幕＋留言）、X、公開 Telegram。
論壇：Lonely Planet、Caravanistan、TripAdvisor、Horizons Unlimited、
Wikivoyage、FlyerTalk、當地論壇、獨立部落格。
官方：政府、使館、移民局、銀行、支付網路、航空公司、機場。
依問題動態增加專業來源；每個平台的存取路徑與已知限制見 `adapters/`。

## 04 重用優先
先查本 repo 與使用者授權的既有爬蟲（RedNote-Agent／xhs-crawler 等）的
SKILL.md、adapters、session 處理、留言／圖片擷取與測試，能重用就不重寫。
引入第三方開源專案前評估維護狀態、license、auth 需求與安全性；
不得只看 Stars。執行第三方程式前檢查憑證是否會外送。

## 05 擷取策略
A 官方／授權 API → B 公開 web → C 瀏覽器自動化 → D 使用者授權登入 session。
登入必須驗證真的成功（不是只拿到登入頁）。CAPTCHA、帳號驗證、
未加入的私人社團、存取限制：停止該路、記錄原因、用其他獲准來源補足。
不得繞過存取控制，不得偽造登入成功。429／帳號限制：停止該範圍，不換路重試。
知乎、貼吧例外：免登入讀取（`python3 -m core.cli crawl`），一個方法被擋或要求驗證時，
記錄原因並換下一個方法，不停止該平台。只讀到摘要的必須寫明。

## 06 查詢展開
用 `core/query_planner.py` 產生同義詞、簡繁、當地語言、地名替代拼法、
機構名稱、成功／失敗／否定式與時間限定查詢；第一輪發現的新詞餵回第二輪。

## 07 證據擷取
每筆照 `schemas/evidence_record.schema.json` 存進 Drive 該 run 的
`evidence.jsonl`。缺失欄位填 null，不得推測。逐字原文、圖片文字、
留言、作者回覆與摘要／翻譯分開存。

## 08 證據分級
A 具體第一手＋可驗證佐證；B 具體第一手缺部分佐證；C 官方／專業（證明制度，
不證明現場可行）；D 二手／匿名／缺細節；E 無法驗證／過時／內容農場／疑似 AI。
同一篇轉載只算一份獨立證據。矛盾雙方都保留並解釋可能原因。

## 09 自我優化
每輪記錄 HTTP 狀態、auth 狀態、selector／pagination 失敗、空回應、重複率、
有效證據率、欄位完整度、成本與新鮮度（`core/metrics.py`、`core/self_improvement.py`）。
修復走：最小重現 → 查既有程式與文件 → 分支實作 → unit/integration/regression
測試 → 比較完整度 → diff＋changelog＋PR → 審核後合併。
不得為提高成功率修改安全限制或降低驗證標準。

## 10 Database（Google Drive）
佈局見 `persistence/drive_layout.md`。每筆證據可追溯至原始 URL、
擷取時間與 Research Run ID。憑證與 session token 永不存入 GitHub、Drive 或報告。

## 11 完成條件
相關且可存取的平台都查過；成功與失敗都查過；多語言查過；最新官方資訊查過；
重複轉載已排除；關鍵原文已查核；無法存取的平台與原因已記錄；
連續兩輪無足以改變結論的新證據，或已達資源限制。
關鍵平台無法存取時，不得宣稱完成該平台研究。

## 12 最終報告
照 `templates/final_report.md` 的 12 節輸出，每項重要結論附原始來源。
不用籠統安全提醒取代調查，不為滿足期待忽略風險或反面證據。

設計原則：不只讓 agent 越來越會爬，而是越來越懂得辨別哪些資料值得相信。
