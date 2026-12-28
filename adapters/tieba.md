# Adapter：百度貼吧（免登入，本 repo 自己的讀取程式）
執行：`python3 -m core.cli crawl --platforms tieba --query "阿富汗 民族"`
單獨使用：`python3 -m core.tieba search|thread|forum "<關鍵字｜帖號｜吧名>"`
程式：core/tieba.py，只用標準庫，不必安裝套件。搜全吧、讀整串（含樓中樓、
日期、樓主標記）、列出一個吧的帖子。格式移植自 aiotieba（Unlicense，公有領域）。
讀得到：公開帖。每串只讀第 1 頁（最多 30 樓），`pages` 會寫總頁數；
要後面的樓層用 `core.tieba.thread(帖號, page=2)`。
讀不到：已刪除的帖（回「贴子可能已被删除」）、圖片裡的字。
主帖太長時 `excerpt_original` 只放關鍵詞前後 1,500 字，整篇在 `topic_fields.text`。
被拒絕或要求驗證：記進 coverage，改用搜尋引擎摘要，不停止這個平台。
預設等級 D、來源未判斷：讀過內容、確認是本人經歷才能升級。
關鍵字用簡體較多結果，繁體也要跑；日期一律北京時間。
