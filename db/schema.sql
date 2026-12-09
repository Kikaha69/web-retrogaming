-- Schéma de la base Turso (extrait de la base en production).
-- À conserver comme référence : permet de recréer la base ou d'en monter une de test.

CREATE TABLE IF NOT EXISTS brands (
  id      INTEGER PRIMARY KEY AUTOINCREMENT,
  name    TEXT NOT NULL UNIQUE,
  country TEXT
);

CREATE TABLE IF NOT EXISTS platforms (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  brand_id     INTEGER REFERENCES brands(id),
  name         TEXT NOT NULL,
  type         TEXT,
  release_year INTEGER
);

CREATE TABLE IF NOT EXISTS hardware (
  id                INTEGER PRIMARY KEY AUTOINCREMENT,
  platform_id       INTEGER REFERENCES platforms(id),
  name              TEXT,
  serial_number     TEXT,
  region            TEXT,
  condition         TEXT,
  version           TEXT DEFAULT '',
  type              TEXT,
  release_year      INTEGER,
  is_tested         INTEGER DEFAULT 0,
  is_boxed          INTEGER DEFAULT 0,
  has_manual        INTEGER DEFAULT 0,
  modifications     TEXT,
  accessories       TEXT,
  location          TEXT,
  acquisition_date  TEXT,
  acquisition_price REAL,
  estimated_value   REAL,
  notes             TEXT,
  status            TEXT DEFAULT 'Collection',
  photo_front       TEXT,
  photo_back        TEXT,
  photo_detail      TEXT,
  rotation_front    INTEGER DEFAULT 0,
  rotation_back     INTEGER DEFAULT 0,
  rotation_detail   INTEGER DEFAULT 0,
  created_at        NUMERIC DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS games (
  id                INTEGER PRIMARY KEY AUTOINCREMENT,
  platform_id       INTEGER REFERENCES platforms(id),
  title             TEXT NOT NULL,
  publisher         TEXT,
  developer         TEXT,
  release_year      INTEGER,
  region            TEXT,
  genre             TEXT,
  support_type      TEXT,
  version           TEXT,
  language          TEXT,
  sku_code          TEXT,
  barcode           TEXT,
  is_cib            INTEGER DEFAULT 0,
  is_boxed          INTEGER DEFAULT 0,
  has_manual        INTEGER DEFAULT 0,
  is_tested         INTEGER DEFAULT 0,
  condition_detail  TEXT,
  rarity            TEXT,
  source            TEXT,
  acquisition_date  TEXT,
  acquisition_price REAL,
  estimated_value   REAL,
  location          TEXT,
  notes             TEXT,
  status            TEXT DEFAULT 'Collection',
  photo_front       TEXT,
  photo_back        TEXT,
  photo_detail      TEXT,
  condition         TEXT,
  modification      TEXT,
  rotation_front    INTEGER DEFAULT 0,
  rotation_back     INTEGER DEFAULT 0,
  rotation_detail   INTEGER DEFAULT 0,
  created_at        NUMERIC DEFAULT CURRENT_TIMESTAMP
);
