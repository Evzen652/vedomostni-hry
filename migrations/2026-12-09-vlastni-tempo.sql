-- Kolo živého kvízu vlastním tempem (2026-12-09). JEN PŘIDÁVÁ, nic nemaže.
-- Hráč si otázky kola projde svým tempem; stopky každé otázky běží od chvíle, kdy si ji
-- otevřel (dřív od společného otevření pro všechny). Tady se ten okamžik pamatuje.
--
--   npx wrangler d1 execute zemekviz --local  --file=migrations/2026-12-09-vlastni-tempo.sql
--   npx wrangler d1 execute zemekviz --remote --file=migrations/2026-12-09-vlastni-tempo.sql
CREATE TABLE IF NOT EXISTS kviz_otevreno (
  kviz_id     TEXT NOT NULL,
  user_id     TEXT NOT NULL,
  q_index     INTEGER NOT NULL,
  otevreno_at INTEGER NOT NULL,
  PRIMARY KEY (kviz_id, user_id, q_index)
);
