# 影片區塊（Video Section）— 預設開

## 為什麼
關鍵事實常只在影片口播裡，標題/正文/留言搜不到。實例：Wen 在小紅書
短影音聽到「巴米揚路上鐵桿綁外國人要贖金、不給就吊死」，10 組文字
關鍵詞＋視頻分頁 8 組×20 標題全查無——話藏在音軌裡。所以勾選平台 =
同時爬圖文與視頻分頁，預設開，不用使用者提醒（前端可關閉，預設開）。

## 管線（core/video_transcript.py）
1. 發現：站內搜尋視頻分頁，逐組關鍵詞，記錄標題瀏覽數；從搜尋/主頁
   點入取得帶 xsec_token 連結（裸連結被擋 ≠ 掉登入/刪文）。
2. 解析：讀筆記頁 SSR 嵌入的 `window.__INITIAL_STATE__`，取最低可用
   視頻流（只要音軌，低畫質即可）與平台字幕軌。解析不到 = 登入牆/
   安全頁，記 blocked 原因，不寫成「沒有影片」。
3. 字幕三層：平台手動字幕 → 平台自動字幕 → faster-whisper 本地轉寫
   （ffmpeg 抽 mono 16kHz WAV）。全免費、無付費 API。
4. 搜尋：關鍵詞在轉寫稿全文搜，命中附時間戳與前後文；Whisper 低信心
   段落標 `uncertain`，不冒充逐字原文。
5. 證據：口播命中建 evidence record，`topic_fields.content_kind=
   video_spoken`、附 timestamp；預設 D 級（口頭說法不是證明），
   獨立交叉驗證後才依 A–E 規則升級。去重沿用既有 dedupe_key。

## 架構分工（誠實標示，不假裝）
| 層 | 做什麼 | 限制 |
|---|---|---|
| Cloudflare Worker | 記錄影片覆蓋狀態 | 登入型平台爬不了、免費額度跑不了 Whisper → 標 `phone_node_required` |
| 手機節點（使用者 IP/session；還沒做完，見 [PHONE_NODE.md](PHONE_NODE.md)） | 視頻分頁發現、回傳帶 token 連結與 metadata；可選抓平台字幕 | 不在手機跑 Whisper：small 模型約 488MB 下載、約 1.2GB RAM，耗電發熱；tiny/base 也只作使用者自選 |
| 本機 agent 管線 | 下載低畫質流、抽音軌、字幕/Whisper 轉寫、全文搜、建證據 | 模型快取在本機，不進 repo；下載僅供轉寫查證，不重新散布 |

Whisper 模型：tiny 75MB / base 145MB / small 488MB（預設）/ medium
1.5GB（自選）。CPU int8 即可，11 分鐘影片 base 模型約數分鐘。
依賴注意（2026-12-18 實測）：faster-whisper 1.2.1 與新版 PyAV 不相容
（`av.open(metadata_errors=...)` 已移除），venv 需 pin `av==14.2.0`；
不 pin 會在 decode_audio 直接 TypeError，覆蓋表要記 failed 原因。

## 覆蓋表影片欄位（每平台必填）
`video_section: {enabled_by_default, status, query_groups_run,
video_titles_reviewed, videos_downloaded, videos_transcribed,
subtitle_hits, whisper_hits, keyword_hits, failed, failure_reasons}`
status：searched / phone_node_required / blocked / skipped_disabled。
沒跑影片就明說沒跑，不宣稱該平台查完。

## 合規
只爬公開內容與使用者自己 session 能看的內容；不繞登入牆/付費牆；
限速、被擋（CAPTCHA/429）停並記錄；影片下載僅供轉寫查證。
個人資料、cookie、原始轉寫資料集不進公開 repo，只留去識別化統計。
