-- D1 database "odyssey-clips": posts the user saved from Safari on the phone (worker/src/clip.js).
CREATE TABLE IF NOT EXISTS clips (
  id TEXT PRIMARY KEY,                    -- ig-<shortcode>
  url TEXT NOT NULL,
  kind TEXT NOT NULL,                     -- photo | carousel | video (a video keeps its cover only)
  author TEXT NOT NULL DEFAULT '',
  author_name TEXT NOT NULL DEFAULT '',
  posted_at TEXT NOT NULL DEFAULT '',     -- UTC, ISO 8601; a bare date when only the date is known
  place TEXT NOT NULL DEFAULT '',
  text TEXT NOT NULL DEFAULT '',
  how TEXT NOT NULL DEFAULT '',           -- where the script read it: page, again, screen, meta, code
  images TEXT NOT NULL DEFAULT '[]',      -- JSON: name, url, small, w, h, alt, video, in the order of the post
  saved_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS clip_images (
  clip_id TEXT NOT NULL,
  name TEXT NOT NULL,                     -- file name on Instagram's picture server, without extension
  w INTEGER, h INTEGER,
  mime TEXT NOT NULL,
  size INTEGER NOT NULL,
  via TEXT NOT NULL,                      -- cloud | phone: who fetched it
  saved_at TEXT NOT NULL,
  data TEXT NOT NULL,                     -- base64
  PRIMARY KEY (clip_id, name)
);
CREATE INDEX IF NOT EXISTS clips_updated ON clips (updated_at);
