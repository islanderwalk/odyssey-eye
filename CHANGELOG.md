# Changelog
## Unreleased — 2026-12-29
- 阿富汗地圖所有照片和文章的出處都改成短連結「作者・日期」，直接放在照片
  下面，卡片底部再列一次；過境步驟、吃飯花費、民族肖像也一樣。小紅書 20 篇、
  YouTube 9 支影片（連到截圖那一秒）、Wikimedia Commons 17 張（作者、日期、
  授權逐張核對）。
  修正：烏茲別克肖像的攝影者是 Julian-G. Albert；赫拉特 Musalla 找到原作者
  Chamula。只剩兩張旅館照查不到作者，照實寫，附同一棟的另一個來源。
- 阿富汗地圖打開要下載的量從 1,207 KB 減到 356 KB（壓縮後）：
  - 過境步驟的 18 張照片展開才下載：先載正在看的那一步，其餘在背景補齊，
    斷線會自己重試；照片位置先佔好，載到時畫面不跳。
  - 六種外語拆成 `docs/afghanistan/lang/` 六個檔，點了那個語言才下載；
    網路斷掉會提示再點一次。網頁本身從 292 KB 減到 110 KB。
  - 慢網（300 kbps）可以操作的時間從 8.4 秒變成 3.6 秒，全部載完從 34 秒
    變成 11 秒。
- 追蹤程式跟著網頁一起啟動：慢網的第一筆紀錄從 33 秒提早到 5 秒，一打開
  就看的區塊也記得到。
- 從 Instagram 打開不再誤跳「檔案預覽、請用 Safari」的提示；程式還沒載完
  時點的按鈕會記住，載完自動執行。
- 統計連結（`?stats`、`#stats`）打開後直接停在統計最上面；舊的點擊紀錄
  接進路徑圖；「是你自己嗎」按手機分組，一次問完。
- 阿富汗地圖的「訪問統計」整套重做，後端換成 `analytics-worker/`（Cloudflare
  Worker + D1）。記錄每次來訪的路徑、每一站停多久、設備、來源和 IP；
  GPS、輸入內容、複製到的文字不收。
- 公開版七種語言，只有加總；IP 和單一訪客的資料只有站主登入後看得到。
  訪客可以按「不要記錄我」。
- 站主版：六個指標、走勢、四層路徑圖、景點排行、來源比較與分源連結、
  世界地圖、設備、訪客時間軸、在地圖上重播、點擊熱區、時段、可搜尋的
  動作紀錄、CSV／JSON 匯出。篩選寫在網址裡，可以存成連結。
- 統計畫面展開才下載；追蹤程式 5.7 KB，不影響地圖開啟速度。
- 阿富汗地圖新增 8 個喀布爾景點：謝瓦基佛塔、游泳池山、納迪爾沙陵、
  帖木兒沙陵、雙劍王清真寺、蘇聯糧倉、通訊大樓、雞街。每張卡有歷史、
  Google Maps 座標、實地遊記與史料連結，七語同步。
- 鳥市、蘇聯理工學院補上座標（原本只能用名稱搜尋）。
- 喀布爾 17 個景點重新拆散：西邊的排西側、東邊的排東側，由北到南照
  真實緯度，七種語言的標籤互不重疊。全圖另用一組偏移，點不再飛到鄰省。
- 點名稱也能打開照片卡，不必對準圓點。
- 8 個景點都有照片，共 17 張：1 張是原有的跳台照，16 張新加，每張標明
  作者、年份與授權（Wikimedia Commons 14 張、Flickr 2 張）。蘇聯糧倉
  那 2 張是 CC BY-NC-ND 2.0，只能非商業使用，也不能裁改。
- 多圖卡片的照片列高度跟著目前這張走，橫圖直圖混排時不再留大片空白
  （Herat、國家博物館、杜尚別上車點一併改善），照片仍照原比例完整顯示。
- 阿富汗地圖版面重做：
  - 新增「喀布爾」市區圖：真實的河、湖、山和主要道路（描自 OpenStreetMap），
    17 個景點照真實座標放，擠在一起的才推開一點並畫線指回原位。七種語言、
    各種手機寬度都會重新排名稱。網址加 `#kabul` 可直接打開。
  - 全國圖上喀布爾畫成放大鏡，17 個點都看得到，點一下進市區圖。
  - 地圖下面多一列照片，跟著地圖走；景點、交通、住宿三個圖層都有，住宿直接
    看照片和價格。縮圖在 `thumb/`，由 `img/` 的原圖縮成。
  - 點位卡重做：標題在上、「上一個／Google Maps／下一個」固定在下；照片整張
    顯示不裁切，點一下全螢幕；資料與照片來源收在最下面。下滑、點旁邊、手機
    返回鍵都能關。
  - 改成點一下才開卡，手指滑過地圖捲動頁面不會誤開。
  - 交通和住宿圖層補上城市名；全圖的點收回各自城市。
- 補 12 個點的 Google Maps 座標：Kunduz 辦證處、邊境、上車點、巴士站沿用過境
  手冊的座標；Mazar、Balkh、Takht-e Rostam、Surkh Kotal、Bamiyan、Band-e
  Amir、Ghazni、Bimaran 查自 Wikipedia 並對照 Google Maps。
- Tapa Shotor 的歷史與尋寶故事補上六種外文；塔吉克段超出邊緣的外文標籤縮短。
- 修正：iPhone 內建瀏覽器裡，直照片兩側的柔和底色沒有顯示。改成每張照片事先做好
  一小塊柔化底圖寫進頁面（67 張共 8 KB），不靠 canvas 和 filter，照片載入前也先看到顏色。
- 納迪爾沙陵墓補上「2012年修復」（Wikivoyage），免得 2005 年的照片讓人以為現在還是廢墟。
- 謝瓦基佛塔重做：
  - 新畫三張 3D 圖：現在的外觀、剖面圖、舍利罐。尺寸照 ACHCO 2020–22 修復報告，舍利罐照
    1836 年的原圖（Errington 2017，CC BY 4.0）。剖面圖和舍利罐圖上有字，七種語言各一張
    （`img/shewaki-cut-<語言>.jpg.txt`、`img/shewaki-relic-<語言>.jpg.txt`）。
  - 換上較大的 1841 年版畫（美國國會圖書館）和 1939 年照片，新增 1836 年的舍利罐原圖。
  - 歷史重寫，並更正兩處：塔高約 20 米（實測 20.41 米，原寫 27 米）；塔身建於 3 到 5 世紀，
    裡面包著更早的小塔。座標查過 Google 地圖，沒有變。
  - 最前面換成站主 2026 年 12 月自己拍的兩張雪景（正面大階梯、從西面看），縮圖也改用實拍。
  - 剖面圖和 3D 圖的石頭顏色照實拍改成深灰褐色，原本畫得太黃。
- 卡片可以放影片：封面圖上有「播放影片」，點了在全螢幕檢視裡播，滑走或關閉就停；沒點不會下載。
  第一段是謝瓦基佛塔（`video/shewaki-2026.mp4`，720p、1 分 04 秒、6.9 MB，沒有聲音）。
- 卡片照片第三張以後滑到才下載，照片多的卡片開得比較快。
- 第一張很寬、後面多半較方的卡片，每張照片用自己的比例，寬照片上下不留底色。

## Unreleased — 2026-12-28
- 知乎、貼吧免登入接進爬蟲路由：core/tieba.py（貼吧搜尋、整串含樓中樓、
  吧內列表，移植自 aiotieba，只用標準庫）、core/no_login.py（知乎專欄全文
  ＋兩站搜尋摘要）、`python3 -m core.cli crawl`、MCP 工具
  odyssey_crawl_no_login、雲端搜尋同步加入兩站。長文整篇存在
  `topic_fields.text`，`excerpt_original` 只放關鍵詞前後 1,500 字。
- 知乎、貼吧不再「遇到驗證就停」：記錄原因並換下一個方法；其他平台規則不變。
- 阿富汗地圖的民族頁重做：點臉選民族，人像旁邊直接看分布小地圖，一張表看
  人數、分布、語言、宗教；加上一族／下一族、其他 12 個民族、資料來源；
  哈扎拉補「是不是清末回民後代」的查證。五族改依人數排，預設仍是哈扎拉。
  網址加 `#ethnic-acc` 或 `#eth-uzbek` 可直接打開。七語同步。
- 俄文圖例在手機上不再把整頁撐寬。

## Unreleased — 2026-12-18
- 影片區塊預設開：口播轉寫進證據管線。小紅書（及 Bilibili/YouTube）
  搜尋同時爬視頻分頁，影片下載音軌、字幕三層（平台手動→自動→
  faster-whisper 本地轉寫）、轉寫稿全文搜關鍵詞附時間戳，覆蓋表
  新增 video_section 欄位。新增 core/video_transcript.py、
  tests/test_video_transcript.py、docs/VIDEO_SECTION.md；前端小紅書
  勾選旁加「含影片口播」開關預設開。原始影片/轉寫不進 repo。

## v1.0.0 — 2026-12-16
- 初版：Master Prompt、平台註冊表與 adapters、query planner、
  evidence schema 與 A–E 分級、9 項 metrics、self-improvement loop、
  CLI scaffold/validate/metrics、Drive database 佈局、12 節報告模板。
- 架構決策：GitHub repo 存流程與程式；Google Drive 存 database；
  Supabase 不採用（專案暫停且 Drive 為使用者指定）。
- 專案定名 odyssey-eye（旅行天眼），GitHub 公開 repo islanderwalk/odyssey-eye。

## v1.1.0 — 2026-12-16
- 整合 Rednote-agent 與 Q 的既有爬蟲技術：queue_state、search_ledger、
  telemetry（自適應節流）、verify 閘門、Meta GraphQL 與 PTT adapters、
  整合地圖、客製化文件與 config 範例。個人資料與原始資料集未進 repo。
- 加 MIT 授權。
- 前端查詢產生器 docs/index.html（GitHub Pages）＋受限 Issue Form。
- MCP server（stdio，6 工具）＋ agent 串接文件；前端加 MCP 安裝與 ChatGPT/Claude 深連結。
- 一鍵安裝 install.sh＋示範驗證 docs/DEMO.md（模擬 agent 實測輸出）。
- 前端改 AI 深度搜尋按鈕＋即時進度 console；本機 bridge（core/bridge.py）串接使用者 agent queue。
- 前端一鍵安裝：Cursor 深連結、macOS/Windows 雙擊安裝檔、agent 自動安裝按鈕。
- Cloudflare Worker 上線 odyssey-eye.islanderwalk-tools.workers.dev；前端雲端搜尋改接 API 即時串流，使用者免 GitHub。
