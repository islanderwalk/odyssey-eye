# 用手機存 Instagram 貼文（iPhone Safari）

在 iPhone 的 Safari 打開一篇貼文，按右下角的「存」，照片、文字、作者、日期、地點就存進你自己的 Cloudflare 資料庫。用的是手機自己的網路和你平常的登入，不用電腦，也不用裝自簽 App。

- 腳本：[`app/safari/odyssey.user.js`](../app/safari/odyssey.user.js)
- 雲端：[`worker/src/clip.js`](../worker/src/clip.js)，資料表在 [`worker/schema.sql`](../worker/schema.sql)

## 第一次安裝（只做一次）

用 Safari 打開自己的清單頁 `https://<你的 Worker>/s/<CLIP_KEY>/`，頁面上就有這四步：

1. App Store 裝免費的 [Userscripts](https://apps.apple.com/app/id1463298887)（iOS 15.1 以上），裝好打開一次。
2. 設定 → App → Safari → 延伸功能 → Userscripts：打開，網站權限選「允許」。
3. 按清單頁上的「安裝腳本」，會看到一整頁文字。點網址列旁邊的按鈕 → Userscripts → Tap to install → Install。
4. 在 Safari 打開 Instagram 貼文，按「存」。

貼文在 Instagram App 裡看到的：分享 → 複製連結 → 貼到 Safari 的網址列。

## 按下去會看到什麼

| 訊息 | 意思 |
|---|---|
| 存好了：13 張照片和文字 | 全部存到了 |
| 存了 4 張，還差 1 張。再按一次會補 | 那一張沒抓到，再按一次只補缺的 |
| 往右滑到最後一張，再按一次 | 這一頁只讀得到畫面上的照片，滑過的才算 |
| 文字只有開頭，點「更多」展開 | 這一頁把長文收起來了 |
| 先點開一篇貼文 | 現在的畫面不是一篇貼文 |
| 連不上你的雲端 | 手機的網路或 VPN 斷了 |
| 安裝連結已經失效 | `CLIP_KEY` 換過了，用新的清單頁重裝 |

存過的都在清單頁，按作者可以回到原文。同一篇再按一次不會重複，只補缺的。

## 做得到和做不到的

- 一次存你正在看的那一篇。不會自己搜尋、翻頁，也不按讚、不留言、不追蹤。
- 影片只存封面和文字。
- 沒有登入時，公開的照片貼文可以整篇存；Reels 通常只給封面和文字。
- 登入頁、私訊、限時動態不會出現按鈕。
- 送上雲端的只有貼文內容。腳本不讀 cookie 和密碼。
- 照片先由 Cloudflare 向 Instagram 的圖片伺服器拿，拿不到才由手機傳，省手機流量。
- 免費的 D1 一個資料庫 500 MB，大約 900 張照片。

2026-12-31 在 Instagram 的公開貼文上測過（雲端瀏覽器，沒有登入）：13 張照片的輪播 3 秒存完，每張 1440 px 寬，文字、時間、地點都在；Reels 存到封面和全文。真的 iPhone 加上登入狀態，還沒有測試紀錄。每筆資料的 `how` 欄會寫是從哪裡讀到的，出問題時先看它。

## 架一套自己的

需要免費的 Cloudflare 帳號。

```sh
cd worker
npm i @cloudflare/puppeteer wrangler
npx wrangler login
npx wrangler d1 create odyssey-clips          # 把印出來的 database_id 填進 wrangler.toml
npx wrangler d1 execute odyssey-clips --remote --file schema.sql
openssl rand -hex 16                          # 產生一串鑰匙
npx wrangler secret put CLIP_KEY              # 貼上那串（20 到 80 個英數字、- 或 _）
npx wrangler deploy
```

網址裡的 `CLIP_KEY` 就是鑰匙，拿到的人可以看、也可以存。不要公開，不要放進這個 repo。外流時重設一次 `CLIP_KEY`，舊網址馬上失效，手機重裝一次腳本。

## 怎麼讀到一篇貼文

依序試，前面讀到就不用後面：

1. `page`：頁面裡的 `<script type="application/json">`。沒登入叫 `xig_polaris_media`，登入叫 `xdt_api__v1__media…`，欄位一樣。照片選最大、沒有裁過的那一張。
2. `again`：在 Instagram 裡面一頁一頁點過來的，頁面裡沒有這篇的資料，就把同一個網址再讀一次。
3. `screen`：畫面上看得到的照片和文字。
4. `meta`：網頁標頭（`og:`），有封面和全文。
5. `code`：發文時間缺的時候，從貼文網址那串代碼算回來。

測試：`python3 -m unittest tests.test_clipper`（函式的部分需要 node）。

## 為什麼不是 App

這份文件原本寫的是 App 版：手機 App 開各平台、把結果傳回雲端。那個版本沒有做完，也沒有能裝的檔案：

- `app/ios` 只把勾選的平台名單傳出去，沒有打開任何平台；「登入中心」的按鈕在 iPhone 上沒有作用。`app/android` 打得開登入頁，一樣只傳名單。
- 這裡沒有打包 IPA 的流程，也沒有發布過檔案，所以 [IOS_SIDELOAD.md](IOS_SIDELOAD.md) 做到最後一步沒有東西可以裝。
- 網頁按「用手機 IP 爬」會顯示「已交給手機節點爬取」，其實沒有爬。「登入中心」、這個按鈕和「安裝真 App」在 2026-12-31 從網頁拿掉了。

雲端也借不到手機的 IP。這一版反過來：手機自己讀，讀完再送上去。

`app/ios`、`app/android`、`app/src` 的程式留著當參考，沒有維護。
