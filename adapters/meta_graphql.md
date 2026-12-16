# Adapter：Meta 平台 GraphQL 擷取（FB／IG／Threads，整合自 Q）
技術（Q q6 history-crawl `crawl_deep.py`、meta-login）：用自己的帳號登入、
持久化瀏覽器 profile、只讀不互動；頁面正常載入一次，等它自己發出時間軸
分頁的 GraphQL 請求，再在頁面 context 內只換 cursor 重送分頁。
憑證紀律：帳密由操作者手動輸入，程式不讀不輸入密碼；登入狀態只看
cookie 名稱，cookie 值只留 sha256 前綴與長度，永不入庫。
欄位紀律（Q q2 F12 evidence）：post_id、page_id、creation_time、message、
reaction/share/comment count 等欄位逐項驗證來源，不從畫面猜。
限制：未登入只露少量貼文與欄位；登入擷取仍只限自己有權存取的內容，
私人社團未加入不繞過；429／帳號限制停止該範圍。留言級證據通常 C/D 級。
