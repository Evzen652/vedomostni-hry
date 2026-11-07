-- Přihlášení přes Google a odkazem e-mailem (2026-11-06). JEN PŘIDÁVÁ, nic nemaže
-- (CLAUDE.md: návrat k původní verzi musí zůstat možný, databáze jen přírůstkově).
--   npx wrangler d1 execute zemekviz --local  --file=migrations/2026-11-06-prihlaseni.sql
--   npx wrangler d1 execute zemekviz --remote --file=migrations/2026-11-06-prihlaseni.sql

-- Kdo se přihlásil čím. provider = 'google' | 'email' (později 'facebook'),
-- subject = neměnné ID účtu u poskytovatele (u e-mailu sama adresa malými písmeny).
-- Jméno ani fotku od poskytovatele NEUKLÁDÁME — v pořadí se ukazuje jen přezdívka.
CREATE TABLE IF NOT EXISTS user_identities (
  provider   TEXT NOT NULL,
  subject    TEXT NOT NULL,
  user_id    TEXT NOT NULL,
  email      TEXT,
  created_at INTEGER NOT NULL,
  PRIMARY KEY (provider, subject)
);
CREATE INDEX IF NOT EXISTS idx_identities_user ON user_identities(user_id);

-- Jednorázové přihlašovací odkazy poslané e-mailem. Ukládá se jen otisk tokenu.
CREATE TABLE IF NOT EXISTS login_links (
  token_hash TEXT PRIMARY KEY,
  email      TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  expires_at INTEGER NOT NULL,
  used_at    INTEGER
);
CREATE INDEX IF NOT EXISTS idx_login_links_email ON login_links(email, created_at);
