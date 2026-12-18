"use strict";
/**
 * Překlady z data/i18n/{lang}.json → data/d1-preklady.sql (INSERT … ON CONFLICT DO UPDATE).
 * Bez DROP a DELETE, stejně jako npm run db:sync. Vyřazené otázky se nevkládají.
 *
 * Spuštění: npm run db:preklady   (lokálně; vygeneruje SQL a pošle ho do lokální D1)
 */
const fs = require("fs");
const path = require("path");
const KOREN = path.resolve(__dirname, "..", "..");
const JAZYKY = ["sk", "pl", "de", "en", "es"];
const POLE = ["question", "answer", "distractors", "quip_correct", "quip_wrong", "explanation", "more_fact", "about"];
const sql = v => v == null ? "NULL" : "'" + String(v).replace(/'/g, "''") + "'";

const radky = [];
for (const lang of JAZYKY) {
  const f = path.join(KOREN, "data/i18n", lang + ".json");
  if (!fs.existsSync(f)) continue;
  for (const [id, t] of Object.entries(JSON.parse(fs.readFileSync(f, "utf8")))) {
    if (t.vyrazeno) continue;
    const hod = POLE.map(p => sql(p === "distractors" ? JSON.stringify(t[p]) : t[p]));
    radky.push(`INSERT INTO question_i18n (id, lang, ${POLE.join(", ")}) VALUES (${sql(id)}, ${sql(lang)}, ${hod.join(", ")})
  ON CONFLICT(id, lang) DO UPDATE SET ${POLE.map(p => `${p} = excluded.${p}`).join(", ")}
  WHERE ${POLE.map(p => `question_i18n.${p} IS NOT excluded.${p}`).join(" OR ")};`);
  }
}
const out = path.join(KOREN, "data/d1-preklady.sql");
fs.writeFileSync(out, "-- GENEROVÁNO scripts/i18n/sync-d1.js, needitovat.\n" +
  fs.readFileSync(path.join(KOREN, "migrations/2026-12-09-preklady.sql"), "utf8") + "\n" + radky.join("\n") + "\n");
console.log(`${radky.length} překladů → data/d1-preklady.sql`);
console.log("na web: npm run db:nahraj -- zemekviz-test data/d1-preklady.sql, po schválení zemekviz");
