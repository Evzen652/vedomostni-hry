"use strict";
/**
 * Vytáhne klíče UI ze zdrojů (volání T("…") a N(n, "a", "b", "c")) a porovná je se slovníky
 * i18n/ui-{lang}.js. Výstup:
 *   i18n/klice.json      — seznam klíčů (T: řetězec, N: "a|b|c") s počtem výskytů
 *   chybějící / přebývající překlady po jazycích na konzoli
 * Návratový kód 1, když v některém jazyce klíč chybí (použij v testech).
 *
 * Spuštění: node scripts/i18n/klice.js [--zapis]   (bez --zapis jen kontrola)
 */
const fs = require("fs");
const path = require("path");
const vm = require("vm");
const KOREN = path.resolve(__dirname, "..", "..");
const ZDROJE = ["kviz.js", "quiz.js"];
const JAZYKY = ["sk", "pl", "de", "en", "es"];

// Řetězcový literál JS ("…" nebo '…' nebo `…` bez ${}).
const STR = String.raw`("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|` + "`(?:[^`\\\\$]|\\\\.)*`)";
const reT = new RegExp(String.raw`(?<![\w.$])T\(\s*` + STR, "g");
const reN = new RegExp(String.raw`(?<![\w.$])N\(\s*[^,()]+(?:\([^()]*\))?[^,()]*,\s*` + STR + String.raw`\s*,\s*` + STR + String.raw`\s*,\s*` + STR, "g");
const lit = s => vm.runInNewContext(s);

// Klíče, které se do T() dostávají jako PROMĚNNÁ (T(section)) — regex je nenajde.
const DYNAMICKE = ["Cestokvíz — vědomostní hra o zemích světa", "Lehká", "Střední", "Těžká", "Místa", "Příroda", "Lidé", "Kultura & tradice", "Jídlo", "Historie", "Sport", "Umění", "Jazyk & slova"];

function klice() {
  const k = {};
  for (const d of DYNAMICKE) k[d] = 1;
  for (const f of ZDROJE) {
    const src = fs.readFileSync(path.join(KOREN, f), "utf8").replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
    for (const m of src.matchAll(reT)) { const key = lit(m[1]); k[key] = (k[key] || 0) + 1; }
    for (const m of src.matchAll(reN)) { const key = [lit(m[1]), lit(m[2]), lit(m[3])].join("|"); k[key] = (k[key] || 0) + 1; }
  }
  return k;
}

function slovnik(lang) {
  const f = path.join(KOREN, "i18n", `ui-${lang}.js`);
  let s = null;
  const ctx = { window: { ZKJazyk: { pridej: (l, d) => { s = d; } } } };
  vm.runInNewContext(fs.readFileSync(f, "utf8"), ctx);
  return s || {};
}

if (require.main === module) {
  const k = klice();
  const seznam = Object.keys(k).sort();
  console.log(`klíčů: ${seznam.length} (T ${seznam.filter(x => !x.includes("|")).length}, N ${seznam.filter(x => x.includes("|")).length})`);
  if (process.argv.includes("--zapis")) {
    fs.writeFileSync(path.join(KOREN, "i18n/klice.json"), JSON.stringify(seznam, null, 1) + "\n");
    console.log("→ i18n/klice.json");
  }
  let chybi = 0;
  for (const l of JAZYKY) {
    const s = slovnik(l);
    const miss = seznam.filter(x => s[x] == null);
    const navic = Object.keys(s).filter(x => !k[x] && !x.startsWith("_"));
    chybi += miss.length;
    console.log(`${l}: chybí ${miss.length}, navíc ${navic.length}`);
    if (process.argv.includes("-v")) miss.slice(0, 30).forEach(x => console.log("   - " + x.slice(0, 90)));
  }
  process.exit(chybi ? 1 : 0);
}
module.exports = { klice, slovnik };
