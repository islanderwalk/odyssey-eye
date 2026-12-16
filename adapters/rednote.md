# Adapter：小紅書 RedNote / Xiaohongshu
策略：D（使用者授權 session）→ C（瀏覽器）。重用既有 xhs-crawler 管線與
xiaohongshu_note_extraction skill，不重寫。
已知限制（2026-12-15 實測）：裸 note ID 連結缺 xsec_token 時新筆記回安全限制，
必須從站內搜尋／主頁／動態點入取得帶 token 連結；被擋不等於掉登入或刪文，
先在首頁／主頁驗證登入狀態。未登入 fetch 只有 JS 空殼或登入牆，不是原文。
擷取：逐字正文、圖片 URL 逐張、留言與作者回覆分開；pilot 小批次驗證後才放大；
摘要冒充全文或編造 token 整批退回。商家／行銷帳號與真人實測分開標記。
