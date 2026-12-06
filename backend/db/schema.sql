-- ================================================================
--  schema.sql — Raunak Karn Portfolio database (SQLite)
--  Tables:
--    users              — Google-signed-in visitors
--    contact_messages   — submissions from the contact form
--    study_materials    — PDFs, photos, videos the admin uploads
--    download_logs      — who downloaded what, and when
--    visitor_entries    — generic page-view log (lightweight)
-- ================================================================

CREATE TABLE IF NOT EXISTS users (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  google_id   TEXT    UNIQUE NOT NULL,
  email       TEXT    NOT NULL,
  name        TEXT,
  picture     TEXT,
  created_at  DATETIME DEFAULT CURRENT_TIMESTAMP,
  last_login  DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS contact_messages (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  name          TEXT NOT NULL,
  email         TEXT NOT NULL,
  project_type  TEXT,
  budget        TEXT,
  message       TEXT NOT NULL,
  ip_address    TEXT,
  user_agent    TEXT,
  created_at    DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS study_materials (
  id             INTEGER PRIMARY KEY AUTOINCREMENT,
  title          TEXT NOT NULL,
  description    TEXT,
  category       TEXT,
  file_type      TEXT NOT NULL,              -- 'pdf' | 'image' | 'video'
  file_path      TEXT NOT NULL,              -- relative path under /uploads
  file_size      INTEGER,
  mime_type      TEXT,
  thumbnail      TEXT,
  requires_auth  INTEGER DEFAULT 1,
  downloads      INTEGER DEFAULT 0,
  created_at     DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS download_logs (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id       INTEGER,
  material_id   INTEGER,
  downloaded_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id)     REFERENCES users(id)           ON DELETE SET NULL,
  FOREIGN KEY (material_id) REFERENCES study_materials(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS visitor_entries (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  path        TEXT,
  referrer    TEXT,
  user_agent  TEXT,
  ip_address  TEXT,
  visited_at  DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_users_email            ON users(email);
CREATE INDEX IF NOT EXISTS idx_messages_created       ON contact_messages(created_at);
CREATE INDEX IF NOT EXISTS idx_materials_type         ON study_materials(file_type);
CREATE INDEX IF NOT EXISTS idx_downloads_material     ON download_logs(material_id);
