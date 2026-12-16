-- (2026-12-16) Vítěz dne na facebookové stránce: co už se zveřejnilo. Jen CREATE, nic nemaže.
-- Řádek se zapisuje PŘED odesláním (zámek proti dvojímu příspěvku), viz functions/_lib/fb-vitez.js.
-- Totéž je v schema.sql, při změně uprav oboje.
CREATE TABLE IF NOT EXISTS fb_prispevky (
  den     TEXT PRIMARY KEY,          -- 'RRRR-MM-DD', den, jehož vítěz se zveřejňuje
  stav    TEXT NOT NULL,             -- odesilam | ok | chyba
  pokusy  INTEGER NOT NULL DEFAULT 1,
  post_id TEXT,
  chyba   TEXT,
  at      INTEGER NOT NULL
);
