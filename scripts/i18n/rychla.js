"use strict";
/**
 * Rychlá hra v cizím jazyce: data/rychla-hra.{lang}.json = otázky z data/rychla-hra.json,
 * které mají v data/i18n/{lang}.json překlad (ne vyřazený), s přeloženými texty.
 * Ostatní pole (id, cc, country, section, difficulty…) zůstávají; název země a sekci
 * překládá klient (ZKJazyk.zeme, T). Otázky rychlé hry jsou veřejné i česky, takže
 * zveřejnit jejich překlad nic neprozradí.
 *
 * Spuštění: node scripts/i18n/rychla.js
 */
const fs = require("fs");
const path = require("path");
const KOREN = path.resolve(__dirname, "..", "..");
const JAZYKY = ["sk", "pl", "de", "en", "es"];
const POLE = ["question", "answer", "distractors", "quip_correct", "quip_wrong", "explanation", "more_fact", "about"];

const rh = JSON.parse(fs.readFileSync(path.join(KOREN, "data/rychla-hra.json"), "utf8"));
for (const lang of JAZYKY) {
  const f = path.join(KOREN, "data/i18n", lang + ".json");
  if (!fs.existsSync(f)) { console.log(`${lang}: chybí ${lang}.json`); continue; }
  const tr = JSON.parse(fs.readFileSync(f, "utf8"));
  const out = [];
  for (const q of rh) {
    const t = tr[q.id];
    if (!t || t.vyrazeno) continue;
    const o = { ...q };
    for (const p of POLE) {
      if (t[p] != null) o[p] = t[p];
      else if (p === "more_fact") delete o[p];   // český fakt v cizí hře by trčel
    }
    // Pole, která nikdo nepřeložil a hráč je vidět může, pryč (jinak by vyskočila česky).
    delete o.source_card;
    out.push(o);
  }
  fs.writeFileSync(path.join(KOREN, `data/rychla-hra.${lang}.json`), JSON.stringify(out, null, 1) + "\n");
  console.log(`${lang}: ${out.length} otázek → data/rychla-hra.${lang}.json`);
}
