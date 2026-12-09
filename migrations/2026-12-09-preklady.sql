-- Překlady otázek do dalších jazyků (2026-12-09, docs/vicejazycnost.md).
-- Jen přírůstek: nová tabulka, nic se nemaže ani nemění. Bez proměnné KVIZ_JAZYKY ji
-- appka nečte vůbec, takže migrace je bezpečná i v produkci.
CREATE TABLE IF NOT EXISTS question_i18n (
  id           TEXT NOT NULL,          -- questions.id
  lang         TEXT NOT NULL,          -- sk | pl | de | en | es
  question     TEXT NOT NULL,
  answer       TEXT NOT NULL,
  distractors  TEXT NOT NULL,          -- JSON pole tří řetězců, STEJNÉ POŘADÍ jako v questions
  quip_correct TEXT,
  quip_wrong   TEXT,
  explanation  TEXT,
  more_fact    TEXT,
  about        TEXT,
  PRIMARY KEY (id, lang)
);
