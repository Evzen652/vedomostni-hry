-- (2026-12-16) Vítěz dne na facebookové stránce a na Instagramu: co už se zveřejnilo. Jen CREATE.
-- Řádek se zapisuje PŘED odesláním (zámek proti dvojímu příspěvku), viz functions/_lib/fb-vitez.js.
-- Každý kanál (fb, ig) má vlastní řádek, takže výpadek jednoho neblokuje druhý.
-- Totéž je v schema.sql, při změně uprav oboje.
CREATE TABLE IF NOT EXISTS fb_prispevky (
  den     TEXT NOT NULL,             -- 'RRRR-MM-DD', den, jehož vítěz se zveřejňuje
  kanal   TEXT NOT NULL,             -- fb | ig
  stav    TEXT NOT NULL,             -- odesilam | ok | chyba
  pokusy  INTEGER NOT NULL DEFAULT 1,
  post_id TEXT,
  chyba   TEXT,
  at      INTEGER NOT NULL,
  PRIMARY KEY (den, kanal)
);
