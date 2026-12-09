"use strict";
/**
 * Pilotní výběr otázek k překladu (2026-12-09). Deterministický: stejná data = stejný výběr.
 *
 *  - kviz:   200 otázek pro živý kvíz (bez dětských, s ilustrací, mimo rychlou hru) =
 *            5 mezinárodních večerů po 40.
 *  - rychla: 100 otázek z rychlé hry = 10 her po 10 pro hráče z ciziny.
 *
 * Rozložení: po zemích round-robin (ať každá země přijde na řadu), uvnitř země střídavě sekce.
 * VYNECHÁNO „Jazyk & slova“: otázky o češtině (vyjmenovaná slova, pády) se přeložit nedají
 * a u cizích jazyků je riziko, že překlad prozradí odpověď. Překladatel může vyřadit i jinou
 * otázku jako nepřeložitelnou — viz docs/vicejazycnost.md.
 *
 * Spuštění: node scripts/i18n/vyber-pilot.js  → data/i18n/pilot.json
 */
const fs = require("fs");
const path = require("path");
const { maIlustraci } = require("../hratelne.js");

const KOREN = path.resolve(__dirname, "..", "..");
const all = [];
for (const f of fs.readdirSync(path.join(KOREN, "data/questions")).sort()) {
  all.push(...JSON.parse(fs.readFileSync(path.join(KOREN, "data/questions", f), "utf8")));
}
const rychlaIds = JSON.parse(fs.readFileSync(path.join(KOREN, "data/rychla-hra.json"), "utf8")).map(q => q.id);
const rh = new Set(rychlaIds);

// Jednoduchý deterministický hash na promíchání uvnitř země.
function h(s) { let x = 2166136261; for (const c of s) { x ^= c.charCodeAt(0); x = Math.imul(x, 16777619); } return x >>> 0; }

function vyber(kandidati, pocet, stropZeme) {
  const podleZeme = {};
  for (const q of kandidati) (podleZeme[q.cc] = podleZeme[q.cc] || []).push(q);
  for (const cc in podleZeme) {
    // uvnitř země: seřadit podle hashe, pak prokládat sekce
    const qs = podleZeme[cc].sort((a, b) => h(a.id) - h(b.id));
    const sek = {};
    qs.forEach(q => (sek[q.section] = sek[q.section] || []).push(q));
    const fronty = Object.keys(sek).sort().map(k => sek[k]);
    const out = [];
    while (fronty.some(f => f.length)) for (const f of fronty) if (f.length) out.push(f.shift());
    podleZeme[cc] = out;
  }
  const zeme = Object.keys(podleZeme).sort();
  const vybrano = [], pocty = {};
  while (vybrano.length < pocet) {
    let pridano = false;
    for (const cc of zeme) {
      if (vybrano.length >= pocet) break;
      if ((pocty[cc] || 0) >= (stropZeme[cc] ?? Infinity)) continue;
      const q = podleZeme[cc].shift();
      if (!q) continue;
      vybrano.push(q.id); pocty[cc] = (pocty[cc] || 0) + 1; pridano = true;
    }
    if (!pridano) break;
  }
  return vybrano;
}

const jeJazyk = q => q.section === "Jazyk & slova";
const kviz = vyber(all.filter(q => !q.kids && maIlustraci(q) && !rh.has(q.id) && !jeJazyk(q)), 200, { cz: 6 });
const rychla = vyber(all.filter(q => rh.has(q.id) && !jeJazyk(q)), 100, { cz: 3 });

fs.mkdirSync(path.join(KOREN, "data/i18n"), { recursive: true });
fs.writeFileSync(path.join(KOREN, "data/i18n/pilot.json"), JSON.stringify({ kviz, rychla }, null, 1) + "\n");
console.log(`kviz ${kviz.length}, rychla ${rychla.length} → data/i18n/pilot.json`);
