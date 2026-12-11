-- Oznámení ze serveru, tzv. web push (2026-12-09). JEN PŘIDÁVÁ, nic nemaže.
-- Hráč povolí oznámení → prohlížeč dá adresu zařízení (endpoint) a dva klíče; server na ni
-- 15 minut před večerem a při startu pošle zašifrované oznámení (functions/_lib/webpush.js).
--
--   npx wrangler d1 execute zemekviz --local  --file=migrations/2026-12-09-push.sql
--   npx wrangler d1 execute zemekviz --remote --file=migrations/2026-12-09-push.sql

-- Odběry. Endpoint je adresa u push služby prohlížeče (Google, Mozilla, Apple) a je jedinečná
-- pro zařízení. `lang` = jazyk appky, ve kterém se oznámení napíše.
CREATE TABLE IF NOT EXISTS push_odbery (
  endpoint   TEXT PRIMARY KEY,
  user_id    TEXT NOT NULL,
  p256dh     TEXT NOT NULL,
  auth       TEXT NOT NULL,
  lang       TEXT NOT NULL DEFAULT 'cs',
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_push_user ON push_odbery(user_id);

-- Co už odešlo. Řádek se zapíše PŘED odesláním (INSERT OR IGNORE = zámek), takže dvě
-- souběžná spuštění budíku nepošlou totéž dvakrát a rozesílka po dávkách ví, kde pokračovat.
CREATE TABLE IF NOT EXISTS push_odeslano (
  kviz_id     TEXT NOT NULL,
  druh        TEXT NOT NULL,
  endpoint    TEXT NOT NULL,
  odeslano_at INTEGER NOT NULL,
  PRIMARY KEY (kviz_id, druh, endpoint)
);
