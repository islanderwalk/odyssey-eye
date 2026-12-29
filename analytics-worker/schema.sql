-- 阿富汗地圖統計 v2。每張表一列代表什麼寫在最前面。
-- 拿不到的欄位一律留 NULL，畫面顯示「未收集」，不補假值。

-- 一個瀏覽器（同一個人用 IG 內建瀏覽器和 Safari 會算兩個）
CREATE TABLE IF NOT EXISTS visitors(
  id TEXT PRIMARY KEY, first_at INTEGER, last_at INTEGER, visits INTEGER NOT NULL DEFAULT 1,
  kind TEXT NOT NULL DEFAULT 'visitor'            -- visitor｜owner（站主自己）｜bot｜test
) WITHOUT ROWID;

-- 一次來訪（30 分鐘沒有動作就算下一次）
CREATE TABLE IF NOT EXISTS sessions(
  id TEXT PRIMARY KEY, vid TEXT, n INTEGER, v INTEGER NOT NULL DEFAULT 2,
  t0 INTEGER NOT NULL, t1 INTEGER NOT NULL, ms INTEGER, ev INTEGER NOT NULL DEFAULT 0, nodes INTEGER,
  entry TEXT, exit TEXT, path TEXT,               -- path：[[節點, 停留毫秒], …]
  flags INTEGER NOT NULL DEFAULT 0,               -- 1 動過地圖、2 看過點位、4 複製或外連、8 看照片或影片
  src TEXT, ref TEXT, utm TEXT, qs TEXT,
  cc TEXT, region TEXT, city TEXT, lat REAL, lon REAL,      -- 由 IP 推得，城市級
  ip TEXT, asn INTEGER, org TEXT, colo TEXT, tls TEXT, http TEXT,
  dev TEXT, model TEXT, os TEXT, osv TEXT, br TEXT, brv TEXT, engine TEXT, app TEXT, ua TEXT,
  lang TEXT, langs TEXT, tz TEXT, tzo INTEGER,
  d TEXT,                                         -- JSON：螢幕、像素比、觸控、核心、記憶體、電量、網路、深淺色
  perf TEXT,                                      -- JSON：ttfb、dcl、load、fcp、lcp、rerr
  kind TEXT NOT NULL DEFAULT 'visitor', dc INTEGER NOT NULL DEFAULT 0
) WITHOUT ROWID;
CREATE INDEX IF NOT EXISTS sessions_t0 ON sessions(t0);
CREATE INDEX IF NOT EXISTS sessions_vid ON sessions(vid, t0);

-- 一個動作。seq 是這次來訪裡的序號，prev 是上一個節點，兩者就能還原整條路徑
CREATE TABLE IF NOT EXISTS events(
  sid TEXT NOT NULL, seq INTEGER NOT NULL, ts INTEGER NOT NULL, type TEXT NOT NULL,
  node TEXT, prev TEXT, ms INTEGER, val TEXT,
  PRIMARY KEY(sid, seq)
) WITHOUT ROWID;
CREATE INDEX IF NOT EXISTS events_ts ON events(ts);

-- 一天一個維度的加總（每天凌晨算前一天），公開頁只讀這張
CREATE TABLE IF NOT EXISTS daily(
  day TEXT NOT NULL, k TEXT NOT NULL, v TEXT NOT NULL,
  visits INTEGER, visitors INTEGER, ms INTEGER, timed INTEGER,
  PRIMARY KEY(day, k, v)
) WITHOUT ROWID;

-- 計數與設定
CREATE TABLE IF NOT EXISTS meta(k TEXT PRIMARY KEY, v INTEGER) WITHOUT ROWID;

-- 站主登入：密碼、一次性代碼、通行證、輸錯次數。全部只存雜湊
CREATE TABLE IF NOT EXISTS auth(k TEXT PRIMARY KEY, v TEXT, exp INTEGER) WITHOUT ROWID;

-- 舊版統計搬進來前的原始備份，只存不改
CREATE TABLE IF NOT EXISTS legacy(id TEXT PRIMARY KEY, raw TEXT) WITHOUT ROWID;
