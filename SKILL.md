# Travel Intelligence Agent

跨平台旅遊情報查證：小紅書、背包客棧、Facebook 社團、Threads、Reddit、
Lonely Planet、Caravanistan、論壇與官方來源，找第一手正反案例，
分級、去重、交叉驗證，附原始連結、平台覆蓋率與爬蟲優化報告。

## 何時啟動
使用者說「爬蟲查／用我習慣的爬蟲技巧查／執行 Travel Intelligence Agent」，
或問 consequential 旅遊問題（現金與 ATM、邊境口岸、簽證資格、轉機登機、
強制導遊、換匯）且答案取決於現場實務而非書面規定時。
一般景點、餐廳推薦不啟動完整管線，但仍分真人實測與商家文。

## 流程
1. 參數化：RESEARCH_QUERY、國家、城市、旅客條件、時間範圍、語言。
   `python3 -m core.cli new ...` 建 run scaffold（查詢展開＋平台路由）。
2. 三路平行爬：中文平台／Meta 社群／論壇＋官方。每路只回結構化證據
   （schemas/evidence_record.schema.json），不回散文摘要冒充原文。
3. Pilot 小批次先驗證擷取品質（逐字原文、URL 可追溯、圖片 URL 齊全），
   通過才放大；編造 token、摘要冒充全文整批退回。
4. 合併去重、標衝突、算 9 項 metrics、寫 coverage（inaccessible 要寫原因）。
5. 第二輪查詢：第一輪新發現的機構、地名、錯誤訊息餵回；連續兩輪無
   能改變結論的新證據才算完成。
6. 報告照 templates/final_report.md 12 節；存 Drive
   Travel-Intelligence-Agent-DB/01_runs/<run_id>/，更新 global index。
7. 自我優化：run log 產 issue 清單；修 adapter 走分支＋測試＋changelog。

## 硬規則
- 正反案例都找；官方（C 級）與現場實測分開；發文日與事件日分開；
  部分符合只是背景，不是證明；缺欄位 null，不推測。
- 平台存取照 adapters/ 與 core/crawler_router.py；小紅書裸連結缺
  xsec_token 被擋不等於掉登入。CAPTCHA、私人社團、429：停並記錄。
  Instagram：先查使用者用手機存進 D1 的貼文（`adapters/instagram.md`）。
  知乎、貼吧例外：跑 `python3 -m core.cli crawl`（免登入），
  一個方法被擋就記錄並換下一個方法，不停下來。
- 憑證不進 repo／Drive／報告。查不到明說查不到，不用印象補。
- 先給結論與規劃判斷（能不能靠它、備援是什麼），再給證據表。


## 影片區塊（預設開，不用提醒）

爬取預設含影片：視頻分頁同時爬，影片下載音軌、字幕三層、faster-whisper 轉寫，關鍵詞在轉寫稿全文搜。覆蓋表記錄影片標題數、轉寫數、命中數、失敗原因。未跑必須明說。
