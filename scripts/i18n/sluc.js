"use strict";
/**
 * Sloučí části od překladatelů (data/i18n/_casti/{lang}-{davka}.json) do data/i18n/{lang}.json
 * a zkontroluje strukturu. Mechanická kontrola NENAHRAZUJE recenzi rodilým mluvčím —
 * hlídá jen to, co jde poznat strojově.
 *
 * Spuštění: node scripts/i18n/sluc.js [--kontrola]   (s --kontrola jen kontroluje hotové {lang}.json)
 * Návratový kód 1 = aspoň jedna CHYBA.
 */
const fs = require("fs");
const path = require("path");
const KOREN = path.resolve(__dirname, "..", "..");
const DIR = path.join(KOREN, "data/i18n");
const JAZYKY = ["sk", "pl", "de", "en", "es"];
const TEXTY = ["question", "answer", "quip_correct", "quip_wrong", "explanation", "more_fact"];
const jenKontrola = process.argv.includes("--kontrola");

const zdroj = {};
for (const f of fs.readdirSync(path.join(DIR, "_zdroj")).sort()) {
  for (const q of JSON.parse(fs.readFileSync(path.join(DIR, "_zdroj", f), "utf8"))) zdroj[q.id] = q;
}
const ids = Object.keys(zdroj);

let chyb = 0;
const chyba = (lang, id, t) => { chyb++; console.log(`CHYBA ${lang} ${id}: ${t}`); };
const upoz = (lang, id, t) => console.log(`  upozornění ${lang} ${id}: ${t}`);
// První písmeno (po ¿ ¡ „ “ « ( a číslicích se nekontroluje).
const malym = s => { const m = String(s).match(/^[¿¡„“”«"'(\s]*(\p{L})/u); return m && m[1] !== m[1].toUpperCase(); };

const vyrazene = {}, hotove = {};
const P = String.raw`\s*[.!,:–-]+\s*(?:[–-]\s*)?`;
const ZDVOJENY_OK = {
  en: new RegExp(String.raw`^(?:Correct|Right)` + P), de: new RegExp(String.raw`^(?:Richtig)` + P),
  es: new RegExp(String.raw`^(?:¡?Correcto)` + P), sk: new RegExp(String.raw`^(?:Správne)` + P),
  pl: new RegExp(String.raw`^(?:Dobrze|Poprawnie)` + P),
};
const ZDVOJENY_VEDLE = {
  en: new RegExp(String.raw`^(?:Not this time|Wrong)` + P), de: new RegExp(String.raw`^(?:Diesmal daneben|Daneben)` + P),
  es: new RegExp(String.raw`^(?:Esta vez no|Incorrecto)` + P), sk: new RegExp(String.raw`^(?:Tentoraz vedľa|Vedľa)` + P),
  pl: new RegExp(String.raw`^(?:Tym razem obok|Pudło)` + P),
};
let zdvojeno = 0;
for (const lang of JAZYKY) {
  let data = {};
  if (jenKontrola) {
    const f = path.join(DIR, lang + ".json");
    if (!fs.existsSync(f)) { console.log(`${lang}: chybí ${lang}.json`); chyb++; continue; }
    data = JSON.parse(fs.readFileSync(f, "utf8"));
  } else {
    const casti = fs.existsSync(path.join(DIR, "_casti"))
      ? fs.readdirSync(path.join(DIR, "_casti")).filter(f => f.startsWith(lang + "-") && f.endsWith(".json")).sort() : [];
    for (const f of casti) Object.assign(data, JSON.parse(fs.readFileSync(path.join(DIR, "_casti", f), "utf8")));
  }
  const out = {};
  vyrazene[lang] = [];
  for (const id of ids) {
    const t = data[id], z = zdroj[id];
    if (!t) { chyba(lang, id, "chybí překlad"); continue; }
    if (t.vyrazeno) { vyrazene[lang].push(id); out[id] = { vyrazeno: t.vyrazeno }; continue; }
    for (const p of TEXTY) {
      if (p === "more_fact" && !z.more_fact) continue;
      if (typeof t[p] !== "string" || !t[p].trim()) { chyba(lang, id, `prázdné pole ${p}`); continue; }
      if (malym(t[p])) chyba(lang, id, `${p} začíná malým písmenem: ${t[p].slice(0, 40)}`);
      if (/(^|\s)"|"(\s|$|[.,!?])/.test(t[p])) upoz(lang, id, `${p} má rovné uvozovky`);
    }
    if (typeof t.about !== "string" || !t.about.trim()) chyba(lang, id, "prázdné about");
    if (!Array.isArray(t.distractors) || t.distractors.length !== 3 || t.distractors.some(d => typeof d !== "string" || !d.trim())) {
      chyba(lang, id, "distractors nejsou 3 neprázdné řetězce"); continue;
    }
    t.distractors.forEach((d, i) => { if (malym(d)) chyba(lang, id, `distractor ${i} začíná malým písmenem: ${d}`); });
    const moznosti = [t.answer, ...t.distractors].map(s => s.trim().toLowerCase());
    if (new Set(moznosti).size !== 4) chyba(lang, id, "dvě možnosti jsou stejné");
    const nejdelsi = Math.max(...t.distractors.map(d => d.length));
    if (t.answer.length > 1.5 * nejdelsi && t.answer.length - nejdelsi > 12) upoz(lang, id, "odpověď vyčnívá délkou");
    // Verdikt („Correct!“, „Diesmal daneben.“) píše appka tučně sama a hláška stojí hned za ním.
    // Recenze en/de nahradila české úvody slovem „Correct.“/„Richtig.“, takže vycházelo
    // „Correct! Correct – veal…“. Úvodní slovo verdiktu (jen s interpunkcí za ním) se proto odstraní.
    for (const [p, re] of [["quip_correct", ZDVOJENY_OK[lang]], ["quip_wrong", ZDVOJENY_VEDLE[lang]]]) {
      const m = typeof t[p] === "string" && t[p].match(re);
      if (m && t[p].length > m[0].length + 10) {
        const zbytek = t[p].slice(m[0].length);
        t[p] = zbytek.charAt(0).toUpperCase() + zbytek.slice(1);
        zdvojeno++;
      }
    }
    out[id] = {};
    for (const p of ["question", "answer", "distractors", "quip_correct", "quip_wrong", "explanation", "more_fact", "about"]) {
      if (t[p] != null && !(p === "more_fact" && !z.more_fact)) out[id][p] = t[p];
    }
  }
  hotove[lang] = new Set(Object.keys(out).filter(id => !out[id].vyrazeno));
  const hotovo = hotove[lang].size;
  console.log(`${lang}: ${hotovo} přeloženo, ${vyrazene[lang].length} vyřazeno, chybí ${ids.length - Object.keys(out).length}`);
  if (!jenKontrola) fs.writeFileSync(path.join(DIR, lang + ".json"), JSON.stringify(out, null, 1) + "\n");
}
const vsude = ids.filter(id => JAZYKY.every(l => hotove[l] && hotove[l].has(id)));
console.log(`Přeloženo do všech jazyků: ${vsude.length} z ${ids.length}; odstraněno zdvojených verdiktů: ${zdvojeno}`);
process.exit(chyb ? 1 : 0);
