# Adapter：PTT（整合自 Q q2/q3/q6）
公開頁面擷取：從最新 index 頁往回翻到目標日期（列表），再依新到舊抓內文與推文。
已知 invariant（Q q3）：index 每頁 20 槽、置底文干擾最新頁、刪文回 404、
nrec 與實際推文數可不一致、截斷文要標記。over18 gate 依站方流程處理。
文章 ID 含時間戳可交叉驗證發文時間。台灣旅客第一手串價值高，
但推文是留言級證據，缺條件細節上限 D 級。
節流與 checkpoint：自適應節流、續跑 checkpoint、頭部增量（core/telemetry.py）。
