"use strict";
/**
 * Sestaví dist/ — jen to, co má být veřejné.
 *
 * Proč to existuje: Cloudflare Pages nahraje CELÝ výstupní adresář a `.assetsignore`
 * ignoruje (ověřeno 2026-08-25 — CLAUDE.md, schema.sql i 2,8MB data/d1-seed.sql
 * skončily veřejně na webu). Jediná spolehlivá cesta je nedat je do výstupu vůbec.
 *
 * Pozor: functions/ sem NEPATŘÍ. Pages je bere z kořene projektu zvlášť.
 */
const fs = require("fs");
const path = require("path");

const KOREN = process.cwd();
const OUT = path.join(KOREN, "dist");

// VEŘEJNÁ ADRESA APPKY — jediné místo, kde se mění při přechodu na vlastní doménu.
// Dosazuje se za {{WEB}} v HTML (náhledy pro sdílení potřebují absolutní URL, relativní
// cestu scrapery neberou). Bez koncového lomítka.
const WEB = "https://cestokviz.cz";

// Co jde ven. Cokoli tu není, se na web nedostane.
// `_headers` MUSÍ být v kořeni nasazené složky, jinak si ho Pages nevšimnou a appka
// zůstane bez CSP — pravidla v něm se nikde jinde neuplatní. (2026-09-01)
// Právní stránky (2026-09-10) jsou samostatné statické soubory BEZ JS — musí jít
// otevřít i z obchodu s aplikacemi nebo z vyhledávače, bez spuštění hry.
// `manifest.json` a `sw.js` MUSÍ ležet v kořeni nasazení. U service workeru to není
// kosmetika: jeho rozsah je dán jeho umístěním, takže odjinud než z kořene by neobsloužil
// celou appku. (2026-09-25)
const SOUBORY = ["hra.html", "landing.html", "quiz.js", "quiz.css", "online.js", "kviz.js", "i18n.js", "_headers",
  "podminky.html", "soukromi.html", "smazani-uctu.html", "pravni.css",
  "manifest.json", "sw.js", "favicon.ico"];
// ŽIVÝ KVÍZ (2026-11-05): když je v kviz.js zapnutý přepínač AKTIVNI, appka je jen kvíz
// a sólo/párty/škola jsou schované. Jejich data (data/questions se SPRÁVNÝMI ODPOVĚĎMI
// a data/cards) se pak na web NENAHRÁVAJÍ — kvíz bere otázky ze serveru po jedné, takže
// odpovědi nejsou veřejně ke stažení. Návrat k původní verzi: AKTIVNI = false a nový build.
const KVIZ_AKTIVNI = /var AKTIVNI = true;/.test(fs.readFileSync(path.join(KOREN, "kviz.js"), "utf8"));
const SLOZKY = KVIZ_AKTIVNI ? ["assets", "img", "i18n"] : ["assets", "img", "i18n", "data/questions", "data/cards"];
// data/rychla-hra.json = rychlá hra v režimu živého kvízu (2026-11-09): ~500 otázek, které
// jsou veřejně schválně a server je z kvízu vynechává (scripts/build-rychla-hra.js).
const JEDNOTLIVE = ["data/fondy.json", "data/questions-index.json", "data/konflikty.json", "data/bez-ilustrace.json",
  "data/rychla-hra.json",
  // Vícejazyčnost (2026-12-09, docs/vicejazycnost.md): veřejné jsou jen překlady RYCHLÉ HRY a hlášek
  // hostitele. Překlady otázek živého kvízu (data/i18n/) jsou tajné stejně jako české a jdou jen do D1.
  ...["sk", "pl", "de", "en", "es"].flatMap(l => [`data/rychla-hra.${l}.json`, `data/fondy.${l}.json`])];

function kopiruj(zdroj, cil) {
  fs.mkdirSync(path.dirname(cil), { recursive: true });
  fs.copyFileSync(zdroj, cil);
}

function kopirujStrom(rel) {
  const zdroj = path.join(KOREN, rel);
  if (!fs.existsSync(zdroj)) { console.warn("  ! chybí, přeskakuji: " + rel); return 0; }
  let n = 0;
  for (const polozka of fs.readdirSync(zdroj, { withFileTypes: true })) {
    const dilRel = path.join(rel, polozka.name);
    if (polozka.isDirectory()) { n += kopirujStrom(dilRel); }
    else { kopiruj(path.join(KOREN, dilRel), path.join(OUT, dilRel)); n++; }
  }
  return n;
}

fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });

let celkem = 0;
for (const f of [...SOUBORY, ...JEDNOTLIVE]) {
  const zdroj = path.join(KOREN, f);
  if (!fs.existsSync(zdroj)) { console.warn("  ! chybí, přeskakuji: " + f); continue; }
  kopiruj(zdroj, path.join(OUT, f)); celkem++;
}
for (const s of SLOZKY) celkem += kopirujStrom(s);

// SERVEROVÉ OTÁZKY SE NA WEB NEDOSTANOU (2026-09-06). Fond je společný pro offline
// i online hru, takže správné odpovědi musely být v prohlížeči — a tím pádem si je
// kdokoli mohl dohledat i pro HODNOCENOU online partii. Otázky s `online_only: true`
// se proto z veřejných dat vyhazují tady, na jednom místě, až při sestavení výstupu:
// v repu i v databázi zůstávají, jen ven nejdou.
//
// Index počtů se musí přepočítat ZE ZBYLÝCH otázek, jinak by dlaždice offline hry
// slibovaly víc, než kolik jich appka doopravdy má.
const { hratelnaOffline } = require("./hratelne.js");
let vyhozeno = 0;
const indexDist = {};
const QDIR = path.join(OUT, "data", "questions");
if (fs.existsSync(QDIR)) {
  for (const f of fs.readdirSync(QDIR).filter(f => f.endsWith(".json"))) {
    const cesta = path.join(QDIR, f);
    const qs = JSON.parse(fs.readFileSync(cesta, "utf8"));
    // Bez ilustrace ven nejde ani veřejná otázka (2026-10-13, scripts/hratelne.js).
    const verejne = qs.filter(hratelnaOffline);
    vyhozeno += qs.length - verejne.length;
    indexDist[f.replace(/\.json$/, "")] = verejne.length;
    // Formát fondu je 1 mezera + CRLF (CLAUDE.md) — dist není místo, kde to měnit.
    fs.writeFileSync(cesta, JSON.stringify(verejne, null, 1).replace(/\n/g, "\r\n"), "utf8");
  }
  fs.writeFileSync(path.join(OUT, "data", "questions-index.json"),
    JSON.stringify(indexDist, null, 2) + "\n", "utf8");
}

// Kořen webu musí appku podat taky — kdo napíše holou doménu, nesmí dostat 404.
// hra.html je podle CLAUDE.md domovská stránka, tak z ní uděláme i index.html.
fs.copyFileSync(path.join(KOREN, "hra.html"), path.join(OUT, "index.html"));
celkem++;

// Dosazení adresy do HTML. Běží až tady, tedy i na index.html zkopírovaný o řádek výš.
// Pojistka na konci je podstatná: zapomenutý {{WEB}} by se projevil až tím, že by odkaz
// na sociální síti neměl náhled — a to se na nasazení nepozná.
let dosazeno = 0;
for (const f of fs.readdirSync(OUT).filter(f => f.endsWith(".html"))) {
  const cesta = path.join(OUT, f);
  const puvodni = fs.readFileSync(cesta, "utf8");
  if (!puvodni.includes("{{WEB}}")) continue;
  fs.writeFileSync(cesta, puvodni.split("{{WEB}}").join(WEB), "utf8");
  dosazeno++;
}
for (const f of fs.readdirSync(OUT).filter(f => f.endsWith(".html"))) {
  if (fs.readFileSync(path.join(OUT, f), "utf8").includes("{{WEB}}")) {
    console.error("CHYBA: v dist/" + f + " zůstal nedosazený {{WEB}}");
    process.exit(1);
  }
}

console.log("dist/ hotov: " + celkem + " souborů" +
  (vyhozeno ? " (serverových otázek vynecháno: " + vyhozeno + ")" : "") +
  (KVIZ_AKTIVNI ? " · REŽIM ŽIVÝ KVÍZ: data/questions a data/cards se nenahrávají" : "") +
  (dosazeno ? " · adresa " + WEB + " dosazena v " + dosazeno + " HTML" : ""));
