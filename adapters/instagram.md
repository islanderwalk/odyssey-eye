# Adapter：Instagram（使用者用手機存的貼文）
使用者在 iPhone 的 Safari 打開貼文按「存」，內容進 Cloudflare D1 `odyssey-clips`
（做法見 `docs/PHONE_NODE.md`）。要某篇貼文的原文或照片時先查這裡；沒有就請使用者
打開那篇按一下，不要在雲端登入 Instagram，雲端的 IP 會被要求驗證。

- `clips`：一篇一筆。`id`＝`ig-<貼文代碼>`，`url`、`author`、`posted_at`（UTC）、
  `place`、`text`（原文逐字）、`images`（JSON，照貼文順序）。
- `clip_images`：一張一筆，`data` 是 base64，`mime`、`w`、`h`、`size`。
- `how` 寫是從哪裡讀到的：`page`／`again` 是貼文的完整資料；`screen` 只有畫面上看得到的，
  可能少照片；`meta` 只有封面和文字；`code` 表示發文時間是從貼文代碼算的。
- 影片只有封面，口播要另外走 `docs/VIDEO_SECTION.md`。

```sql
SELECT url, author, posted_at, place, text, how FROM clips ORDER BY updated_at DESC LIMIT 20;
SELECT name, mime, w, h, data FROM clip_images WHERE clip_id = 'ig-…';
```

照片的著作權在作者。存下來是給自己查證；要放上網頁，先看授權，並寫出作者、日期和原文連結。
轉貼的帳號不等於攝影者。
