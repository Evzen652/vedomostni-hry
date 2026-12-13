-- Vítěz dne (2026-12-13). JEN PŘIDÁVÁ dva sloupce, spouští se jednou, PO 2026-12-14-denni.sql.
--   npx wrangler d1 execute zemekviz --remote --file=migrations/2026-12-15-vitez-dne.sql
-- cas_ms = součet časů deseti odpovědí, při stejných bodech rozhoduje (bez tipu = celý limit).
ALTER TABLE denni_hraci ADD COLUMN cas_ms INTEGER NOT NULL DEFAULT 300000;
-- soutez = 1, když měl hráč profil dřív, než se den vyhlásil. Pozdější přihlášení hosta už
-- vyhlášené pořadí nezmění.
ALTER TABLE denni_hraci ADD COLUMN soutez INTEGER NOT NULL DEFAULT 0;
UPDATE denni_hraci SET soutez = 1 WHERE user_id IS NOT NULL;
