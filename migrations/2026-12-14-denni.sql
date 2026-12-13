-- Denní desítka (2026-12-13): každý den stejných 10 otázek pro všechny, hraje se kdykoli
-- během dne a jde to i bez přihlášení. Logika: functions/_lib/denni.js. JEN PŘIDÁVÁ.
--   npx wrangler d1 execute zemekviz --local  --file=migrations/2026-12-14-denni.sql
--   npx wrangler d1 execute zemekviz --remote --file=migrations/2026-12-14-denni.sql

-- Sada jednoho dne (pražského). Zakládá se sama při prvním dotazu toho dne.
CREATE TABLE IF NOT EXISTS denni (
  den          TEXT PRIMARY KEY,      -- 'RRRR-MM-DD'
  question_ids TEXT NOT NULL,
  orders       TEXT NOT NULL,
  created_at   INTEGER NOT NULL
);

-- Kdo ten den hraje. `hrac` = id profilu, nebo 'h:' + náhodné číslo prohlížeče (host bez
-- profilu). Po přihlášení se řádky hosta přepíšou na profil (denni.js → prevezmi).
CREATE TABLE IF NOT EXISTS denni_hraci (
  den          TEXT NOT NULL,
  hrac         TEXT NOT NULL,
  user_id      TEXT,                  -- NULL = host, do pořadí se jménem nepatří
  score        INTEGER NOT NULL DEFAULT 0,
  spravne      INTEGER NOT NULL DEFAULT 0,
  zdroj        TEXT,
  zacatek_at   INTEGER NOT NULL,
  dokonceno_at INTEGER,
  PRIMARY KEY (den, hrac)
);
CREATE INDEX IF NOT EXISTS idx_denni_hraci_hrac ON denni_hraci(hrac, den);

-- Otevření otázky (od něj běží stopky) a odpověď v jednom řádku. pick NULL = bez tipu.
CREATE TABLE IF NOT EXISTS denni_odpovedi (
  den         TEXT NOT NULL,
  hrac        TEXT NOT NULL,
  q_index     INTEGER NOT NULL,
  otevreno_at INTEGER NOT NULL,
  pick        INTEGER,
  ms          INTEGER,
  correct     INTEGER NOT NULL DEFAULT 0,
  points      INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (den, hrac, q_index)
);

-- Úspěšnost otázek dne jako počítadlo. Počítat ji z odpovědí by při tisíci hráčích přečetlo
-- deset tisíc řádků na KAŽDÉHO, kdo dohraje, a to by vyčerpalo denní limit D1.
CREATE TABLE IF NOT EXISTS denni_stat (
  den        TEXT NOT NULL,
  q_index    INTEGER NOT NULL,
  odpovedelo INTEGER NOT NULL DEFAULT 0,
  trefilo    INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (den, q_index)
);
