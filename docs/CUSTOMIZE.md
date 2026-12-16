# 客製化：給其他旅人

Odyssey Eye 設計成極度客製化：流程與證據紀律共用，
帳號、database、旅客條件、語言與平台全部換成你自己的。

## 1. 你的 database
在自己的 Google Drive 建 `Travel-Intelligence-Agent-DB/`，
照 persistence/drive_layout.md 建子資料夾與 index 種子檔。
不想用 Drive 也可換本機資料夾或自己的物件儲存，檔案佈局不變。

## 2. 你的旅客條件
複製 config/traveler_profile.example.json 改成你的：
護照、發卡國家與卡別、常用語言、家鄉貨幣、風險容忍度、
常走路線。證據適用性判斷會逐項對照這些條件。

## 3. 你的平台與帳號
複製 config/platforms.example.json，勾選你要查的平台。
需要登入的平台用你自己的帳號與持久化 profile，帳密手動輸入，
程式不讀密碼、cookie 不入庫。沒帳號的平台標 inaccessible，
不要借帳號、不要繞私人社團。

## 4. 你的語言與詞典
query planner 預設中／英／俄；加你的母語與目的地語言，
並維護自己的地名替代拼法、機構名稱、成功／失敗關鍵字。
中文分詞選配 jieba＋自訂詞典（Q q6 segmenter 經驗）。

## 5. 排程與自動化（選配）
Rednote-agent 的 workflows 模式可參考：auth runner（定期驗證登入）、
archive（定期歸檔）、queue CI（佇列與測試）、smoke test（擷取健康檢查）。
排程只做你授權的研究；被 429／帳號限制就停，不換路續爬。

## 6. 極度客製化點
- 新平台：加 adapters/<platform>.md＋core/crawler_router.py 註冊，
  否則不得宣稱覆蓋。
- 新主題欄位：evidence topic_fields 動態擴充，缺失填 null。
- 新分級判準：改 core/evidence.py 並在報告註明版本。
- 自己的 seed 線索：登記 seed_unverified，上限 D 級，查核後才升級。
