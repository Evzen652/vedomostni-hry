"use strict";
/**
 * Zdrojové dávky pro překladatele: z data/i18n/pilot.json vybere otázky a jen pole,
 * která se překládají. Výstup data/i18n/_zdroj/{davka}.json (pole objektů), po 50.
 * Spuštění: node scripts/i18n/zdroj.js
 */
const fs = require("fs");
const path = require("path");
const KOREN = path.resolve(__dirname, "..", "..");
const POLE = ["question", "answer", "distractors", "quip_correct", "quip_wrong", "explanation", "more_fact", "about"];
const PO = 50;

const pilot = JSON.parse(fs.readFileSync(path.join(KOREN, "data/i18n/pilot.json"), "utf8"));
const podleId = {};
for (const f of fs.readdirSync(path.join(KOREN, "data/questions"))) {
  for (const q of JSON.parse(fs.readFileSync(path.join(KOREN, "data/questions", f), "utf8"))) podleId[q.id] = q;
}
const ids = [...pilot.kviz, ...pilot.rychla];
const dir = path.join(KOREN, "data/i18n/_zdroj");
fs.mkdirSync(dir, { recursive: true });
const davky = [];
for (let i = 0; i < ids.length; i += PO) {
  const jmeno = "d" + String(i / PO + 1);
  const data = ids.slice(i, i + PO).map(id => {
    const q = podleId[id];
    if (!q) throw new Error("chybí otázka " + id);
    const o = { id, country: q.country, section: q.section };
    for (const p of POLE) if (q[p] != null) o[p] = q[p];
    return o;
  });
  fs.writeFileSync(path.join(dir, jmeno + ".json"), JSON.stringify(data, null, 1) + "\n");
  davky.push(jmeno + " (" + data.length + ")");
}
console.log("dávky:", davky.join(", "));
