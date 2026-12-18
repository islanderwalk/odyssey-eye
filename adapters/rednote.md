# Adapter：小紅書 RedNote / Xiaohongshu
策略：D（使用者授權 session）→ C（瀏覽器）。重用既有 xhs-crawler 管線與
xiaohongshu_note_extraction skill，不重寫。
已知限制（2026-12-15 實測）：裸 note ID 連結缺 xsec_token 時新筆記回安全限制，
必須從站內搜尋／主頁／動態點入取得帶 token 連結；被擋不等於掉登入或刪文，
先在首頁／主頁驗證登入狀態。未登入 fetch 只有 JS 空殼或登入牆，不是原文。
擷取：逐字正文、圖片 URL 逐張、留言與作者回覆分開；pilot 小批次驗證後才放大；
摘要冒充全文或編造 token 整批退回。商家／行銷帳號與真人實測分開標記。

## 整合自 Rednote-agent 的管線紀律
Playwright persistent context、官方 matched-version Docker、non-root、
Chromium sandbox 與上游 seccomp profile；no custom stealth browser。
Discovery 先行（站內搜尋拿 token 連結）、queue 狀態機管理逐篇擷取
（core/queue_state.py）、search ledger 留痕（core/search_ledger.py）、
date registry 分開發文日與事件日、kb 索引誠實標示 summary_only。
上游授權：GPL 專案只作設計參考不 vendoring（見 docs/INTEGRATION_MAP.md）。


## 影片區塊（預設開）
搜尋同時爬圖文與視頻分頁，不用等使用者提醒。影片筆記下載音軌
（最小流即可，重點是音軌）、字幕三層（平台手動字幕→自動字幕→
faster-whisper 本地轉寫）、關鍵詞在轉寫稿全文搜（不只標題/正文/
留言），命中附時間戳，低信心段標 uncertain。口播證據預設 D 級
（content_kind=video_spoken），覆蓋表填 VideoCoverage 欄位
（搜幾組詞、看多少影片標題、轉寫幾支、命中幾支、失敗原因）。
雲端爬不了登入型小紅書時標 phone_node_required：手機節點做影片
發現、轉寫在本機跑，不假裝雲端能跑 Whisper。詳見
docs/VIDEO_SECTION.md 與 core/video_transcript.py。
