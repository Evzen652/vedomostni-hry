"use strict";
/**
 * Kontrola offline části hry (quiz.js × data/questions).
 *
 * Proč vznikl: `test:api` hlídá server, `validate` data a `sim-online` model ratingu —
 * ale samotná hra, 3 400 řádků quiz.js, neměla nic. Není náhoda, že všechna slepá místa
 * z průchodu appkou (2026-08-30) byla právě tady.
 *
 * Netestuje kopii logiky, ale SKUTEČNÝ zdroj: konstanty a čisté funkce se vytáhnou
 * z quiz.js a spustí ve `vm`. Celý soubor načíst nejde — sahá na DOM hned na 6. řádku.
 *
 * Každá kontrola odpovídá chybě, která se v projektu opravdu stala:
 *   - sekce mimo SECTION_ORDER → 536 otázek nedosažitelných přes výběr tématu (2026-08-30)
 *   - fond menší než nabídka → hra by slíbila víc, než dá
 *
 * Spuštění:  npm run test:offline
 */
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const SRC = fs.readFileSync(path.join(process.cwd(), "quiz.js"), "utf8");
// Online klient se sem přidal 2026-09-02 kvůli vokativ(). `sim-online` testuje model
// ratingu a `test:api` server — samotný online.js do té doby nekontroloval nikdo.
const SRC_ONLINE = fs.readFileSync(path.join(process.cwd(), "online.js"), "utf8");
// Živý kvíz (2026-11-05) — stejná pravidla UI jako online.js (šipky, rod, komentáře v šabloně).
const SRC_KVIZ = fs.readFileSync(path.join(process.cwd(), "kviz.js"), "utf8");

/** Vytáhne `const NAME = …;` ze zdroje a vyhodnotí. Pro jednořádkové i víceřádkové literály. */
function konstanta(jmeno) {
  // `\s*` je nutné: v quiz.js jsou deklarace zarovnané a mají různý počet mezer před "="
  const m = new RegExp("const\\s+" + jmeno + "\\s*=").exec(SRC);
  if (!m) throw new Error("v quiz.js chybí konstanta " + jmeno);
  const zac = m.index;
  // najdi konec deklarace: první ";" na úrovni 0 závorek
  let hloubka = 0, i = SRC.indexOf("=", zac) + 1, vRetezci = null;
  for (; i < SRC.length; i++) {
    const c = SRC[i];
    if (vRetezci) { if (c === "\\") i++; else if (c === vRetezci) vRetezci = null; continue; }
    if (c === '"' || c === "'" || c === "`") { vRetezci = c; continue; }
    if ("[{(".includes(c)) hloubka++;
    else if ("]})".includes(c)) hloubka--;
    else if (c === ";" && hloubka === 0) break;
  }
  const vyraz = SRC.slice(SRC.indexOf("=", zac) + 1, i);
  return vm.runInNewContext("(" + vyraz + ")");
}

/** Vytáhne čistou funkci (bez DOM) a vrátí ji volatelnou. */
function funkce(jmeno, zavislosti, zdroj) {
  const src = zdroj || SRC;
  const zac = src.indexOf("function " + jmeno + "(");
  if (zac < 0) throw new Error("ve zdroji chybí funkce " + jmeno);
  let hloubka = 0, i = src.indexOf("{", zac);
  for (; i < src.length; i++) {
    if (src[i] === "{") hloubka++;
    else if (src[i] === "}") { hloubka--; if (!hloubka) break; }
  }
  const kod = src.slice(zac, i + 1);
  const ctx = Object.assign({}, zavislosti || {});
  vm.runInNewContext(kod + "; __f = " + jmeno + ";", ctx);
  return ctx.__f;
}

// ---- co se testuje --------------------------------------------------------------
let chyb = 0, ok = 0;
const kontrola = (podminka, popis, detail) => {
  if (podminka) { ok++; return; }
  chyb++;
  console.log("  CHYBA  " + popis + (detail ? "\n         " + detail : ""));
};
const sekce = t => console.log("\n" + t);

// ---- zdroje musí být syntakticky platné (2026-09-08) ----
// Celý zbytek testu čte quiz.js jako TEXT (regulární výrazy, vytahování konstant do vm),
// takže rozbitý soubor projde vším a chybu první uvidí až prohlížeč — bílá stránka.
// Stalo se to přesně takhle: do HTML komentáře UVNITŘ template literalu se dostal zpětný
// apostrof (`hintAkce`), ten utnul řetězec a appka se nevykreslila vůbec, zatímco test
// hlásil 819 kontrol v pořádku. `new Function` soubor jen zparsuje, nespustí — nesahá
// tedy na DOM, kterého se quiz.js dotýká hned na šestém řádku.
for (const [jmeno, zdroj] of [["quiz.js", SRC], ["online.js", SRC_ONLINE], ["kviz.js", SRC_KVIZ]]) {
  let chyba = null;
  try { new Function(zdroj); } catch (e) { chyba = e.message; }
  kontrola(!chyba, jmeno + " není platný JavaScript — appka se v prohlížeči nevykreslí", chyba);
}

const COUNTRY_BY_CC = konstanta("COUNTRY_BY_CC");
const COUNTRY_FLAG = konstanta("COUNTRY_FLAG");
const COUNTRY_CONT = konstanta("COUNTRY_CONT");
const CONTINENTS = konstanta("CONTINENTS");
const SECTION_ORDER = konstanta("SECTION_ORDER");
const SECTION_EMOJI = konstanta("SECTION_EMOJI");
const SECTION_SLUG = konstanta("SECTION_SLUG");
const plur = (n, a, b, c) => (n === 1 ? a : (n >= 2 && n <= 4 ? b : c));
const qLimitOptions = funkce("qLimitOptions", { plur });

const dir = path.join(process.cwd(), "data", "questions");
const otazky = [];
for (const f of fs.readdirSync(dir)) {
  if (!f.endsWith(".json")) continue;
  for (const q of JSON.parse(fs.readFileSync(path.join(dir, f), "utf8"))) otazky.push(q);
}
// stejná pravidla jako bandPool() v quiz.js
const fond = (cc, band) => otazky.filter(q => q.cc === cc &&
  (band === "deti" ? q.kids : band === "starsi" ? (!q.kids && (q.difficulty || 1) <= 2) : !q.kids));

sekce("Země: čtyři mapy musí sedět na sebe");
const ccs = Object.keys(COUNTRY_BY_CC);
for (const cc of ccs) {
  // Vlajka je u otázky hlavní obrázek rámu (2026-12-13).
  kontrola(fs.existsSync(path.join(process.cwd(), "assets", "country-" + cc + ".jpg")), "země " + cc + " nemá malovanou vlajku assets/country-" + cc + ".jpg");
  kontrola(COUNTRY_FLAG[cc], "země " + cc + " nemá vlajkové emoji");
  kontrola(COUNTRY_CONT[cc], "země " + cc + " nemá kontinent");
  kontrola(!COUNTRY_CONT[cc] || CONTINENTS.some(k => k.id === COUNTRY_CONT[cc]),
    "země " + cc + " míří na neznámý kontinent " + COUNTRY_CONT[cc]);
}

sekce("Sekce: co je v datech, musí jít vybrat");
const vDatech = [...new Set(otazky.map(q => q.section).filter(Boolean))];
for (const s of vDatech)
  kontrola(SECTION_ORDER.includes(s),
    "sekce „" + s + "\" je v datech, ale výběr témat ji nenabízí",
    otazky.filter(q => q.section === s).length + " otázek by šlo potkat jen přes „Vybrat vše\"");
for (const s of SECTION_ORDER) {
  kontrola(SECTION_EMOJI[s], "sekce „" + s + "\" nemá emoji (dlaždice by byla prázdná)");
  kontrola(SECTION_SLUG[s], "sekce „" + s + "\" nemá slug pro ilustraci");
}

sekce("Fond: hra nesmí slíbit víc, než dá");
for (const cc of ccs) {
  for (const band of ["deti", "starsi", "dospeli"]) {
    const n = fond(cc, band).length;
    if (!n) continue;   // prázdné pásmo řeší jiná kontrola níž
    const max = Math.max(...qLimitOptions(n).map(o => o.n));
    kontrola(max <= n, "u " + cc + "/" + band + " nabídne appka " + max + " otázek, ale fond má jen " + n);
  }
}

sekce("Dostupnost: každá nabízená země musí mít co hrát");
const prazdne = [];
for (const cc of ccs) {
  const celkem = otazky.filter(q => q.cc === cc).length;
  kontrola(celkem > 0, "země " + cc + " (" + COUNTRY_BY_CC[cc] + ") je v nabídce, ale nemá žádnou otázku");
  for (const band of ["deti", "starsi", "dospeli"])
    if (celkem && !fond(cc, band).length) prazdne.push(cc + "/" + band);
}
// Prázdné pásmo není chyba (bandPool spadne na celý fond), ale je to dluh v obsahu.
if (prazdne.length) console.log("  pozn.  " + prazdne.length + " kombinací země/pásmo je bez otázek: " + prazdne.slice(0, 8).join(", ") + (prazdne.length > 8 ? " …" : ""));

// Podlaha fondu. Párty nabízí nejvýš 8 kol, takže pod osmi otázkami se hráči začnou
// otázky opakovat (buildPartyOrder fond domíchá znovu) a v sólu je hra kratší, než by
// měla být. Dorovnáno 2026-08-31 na minimum 10 — tenhle výpis hlídá, ať to zase nespadne.
// Schválně jen POZNÁMKA, ne chyba: nová země se rozepisuje postupně a padající test
// by nutil buď dopsat 10 otázek naráz, nebo zemi z nabídky dočasně vyhodit.
const PARTY_MAX_KOL = 8;
const tenke = [];
for (const cc of ccs) {
  if (!otazky.some(q => q.cc === cc)) continue;
  for (const band of ["deti", "starsi", "dospeli"]) {
    const n = fond(cc, band).length;
    if (n && n < PARTY_MAX_KOL) tenke.push(cc + "/" + band + " (" + n + ")");
  }
}
console.log(tenke.length
  ? "  pozn.  " + tenke.length + " kombinací pod " + PARTY_MAX_KOL + " otázkami — v párty se budou opakovat: " + tenke.join(", ")
  : "  pozn.  podlaha drží: každá kombinace země/pásmo má aspoň " + PARTY_MAX_KOL + " otázek");

sekce("Ilustrace dlaždic: chybějící obrázek spadne na emoji, ale ať o něm víme");
const chybiObr = [];
for (const cc of ccs) if (!fs.existsSync(path.join("assets", "country-" + cc + ".jpg"))) chybiObr.push("country-" + cc);
for (const k of CONTINENTS) if (!fs.existsSync(path.join("assets", "cont-" + k.id + ".jpg"))) chybiObr.push("cont-" + k.id);
for (const s of SECTION_ORDER) if (!fs.existsSync(path.join("assets", "section-" + SECTION_SLUG[s] + ".jpg"))) chybiObr.push("section-" + SECTION_SLUG[s]);
if (chybiObr.length) console.log("  pozn.  " + chybiObr.length + " dlaždic bez ilustrace (emoji fallback): " + chybiObr.join(", "));

// ---- párty: pořadí otázek a bodování -------------------------------------------
// Tohle je nejkřehčí kus offline logiky a zároveň ten, kde se už jednou stala tichá chyba:
// do 2026-08-24 se v párty losovalo z jednoho společného balíku, takže dítě u stolu
// dostávalo ~41 % otázek psaných pro dospělé. Nikde to nespadlo — jen to bylo špatně.
sekce("Párty: každý hráč hraje ve svém pásmu a za stejné body");

const shuffle = konstanta("shuffle");
const PARTY_POINTS = konstanta("PARTY_POINTS");
const S = { players: [], totalRounds: 5, mode: "party" };
const dataObj = { questions: otazky };
const bandPool = funkce("bandPool", { data: dataObj });
// `data` sem patří, i když ho dnešní buildPartyOrder nepoužívá: přesně tímhle balíkem
// se před 2026-08-24 losovalo pro všechny hráče najednou. Bez něj v kontextu by se návrat
// k té chybě projevil jako ReferenceError, tedy pádem testu z nesouvisejícího důvodu —
// a nikdo by z hlášky nepoznal, že jde o dítě dostávající otázky pro dospělé.
const buildPartyOrder = funkce("buildPartyOrder", { S, shuffle, bandPool, Math, data: dataObj });
const qPoints = funkce("qPoints", { S, PARTY_POINTS });

// Předpis pásma musí odpovídat bandPool() — kdyby se rozešly, test by kontroloval sám sebe.
const patriDo = (q, band) => band === "deti" ? !!q.kids
  : band === "starsi" ? (!q.kids && (q.difficulty || 1) <= 2)
  : !q.kids;

kontrola(bandPool("deti").every(q => q.kids), "bandPool(deti) pouští otázky, které nejsou dětské");
kontrola(bandPool("dospeli").every(q => !q.kids), "bandPool(dospeli) pouští dětské otázky");
kontrola(bandPool("starsi").every(q => !q.kids && (q.difficulty || 1) <= 2), "bandPool(starsi) pouští otázky mimo pásmo");
// „starší" je podmnožina „dospělých" — pár otázek proto smí padnout do obou fondů, ale
// dětský fond musí zůstat oddělený, jinak by hráč viděl tutéž otázku ve dvou pásmech.
const idDeti = new Set(bandPool("deti").map(q => q.id));
kontrola(!bandPool("dospeli").some(q => idDeti.has(q.id)), "dětský a dospělácký fond se překrývají");

for (const sestava of [["deti", "dospeli"], ["deti", "starsi", "dospeli"], ["dospeli"], ["deti", "deti", "dospeli", "starsi"]]) {
  for (const kol of [3, 5, 8]) {
    S.players = sestava.map(b => ({ band: b }));
    S.totalRounds = kol;
    const poradi = buildPartyOrder();
    const P = sestava.length;
    // Zarovnání pásem stojí a padá s tím, že délka je násobek počtu hráčů: `qCurrent()`
    // přetéká přes `% S.order.length`, takže při jiné délce by se hráčům pásma prohodila.
    kontrola(poradi.length === kol * P,
      "párty " + P + " hráčů × " + kol + " kol: pořadí má " + poradi.length + " otázek, ne " + kol * P);
    kontrola(poradi.every(Boolean), "párty " + P + "×" + kol + ": v pořadí je prázdné místo");
    const spatne = poradi.filter((q, i) => q && !patriDo(q, sestava[i % P]));
    kontrola(!spatne.length, "párty " + P + "×" + kol + ": " + spatne.length + " otázek mimo pásmo hráče na tahu",
      spatne[0] ? "např. " + spatne[0].id + " u hráče v pásmu " + sestava[poradi.indexOf(spatne[0]) % P] : "");
  }
}

// Malý fond: appka na opakování upozorní (partyOpakovaniNote), ale nesmí kvůli němu
// vrátit kratší frontu ani díru — fond se domíchá znovu.
const maly = { questions: otazky.filter(q => q.kids).slice(0, 4).concat(otazky.filter(q => !q.kids).slice(0, 40)) };
const bandPoolMaly = funkce("bandPool", { data: maly });
const buildMaly = funkce("buildPartyOrder", { S, shuffle, bandPool: bandPoolMaly, Math, data: maly });
S.players = [{ band: "deti" }, { band: "dospeli" }];
S.totalRounds = 8;
const maleP = buildMaly();
kontrola(maleP.length === 16, "malý fond: fronta má " + maleP.length + " otázek místo 16");
kontrola(maleP.every(Boolean), "malý fond: fronta má prázdné místo (domíchání selhalo)");
kontrola(maleP.filter((_, i) => i % 2 === 0).every(q => q.kids), "malý fond: dítě dostalo otázku mimo své pásmo");

// Do 2026-09-11 se hra losovala naslepo, takže vedle „Který panovník založil roku 1348
// univerzitu?" mohla padnout otázka, v jejímž zadání stojí „…kterou Karel IV. založil".
// Mapu staví scripts/build-konflikty.js; výběr ji musí dodržet v sólu, škole i párty.
sekce("Výběr: otázky ve hře si navzájem neprozrazují odpověď");
{
  const syn = n => [...Array(n)].map((_, i) => ({ id: "q" + i }));
  const K = { q0: ["q1"], q1: ["q0"] };
  const kolize = (poradi, m) => { const ids = new Set(poradi.map(q => q.id)); return poradi.find(q => (m[q.id] || []).some(id => ids.has(id))); };

  // Syntetický fond: 20 otázek, jediná dvojice. Naslepo by obě padly do desetiotázkové
  // hry ve ~24 % losů, takže 300 losů chybu chytí s jistotou.
  const bez = funkce("bezKonfliktu", { shuffle, data: { konflikty: K } });
  let spatne = 0;
  for (let i = 0; i < 300; i++) if (kolize(bez(syn(20), 10), K)) spatne++;
  kontrola(!spatne, "bezKonfliktu: dvojice, která si prozrazuje odpověď, padla do jedné hry " + spatne + "× z 300");
  kontrola(bez(syn(20), 10).length === 10, "bezKonfliktu: hra nemá požadovanou délku");
  // Malý fond: dvojice je všechno, co je. Hra se nesmí zkrátit.
  kontrola(bez(syn(2), 2).length === 2, "bezKonfliktu: při malém fondu se hra zkrátila místo dobrání odložené otázky");

  // Skutečná mapa na skutečných otázkách: otázka s nejvíc konflikty, všichni její
  // „sourozenci" a výplň bez konfliktů. Hlídá i to, že id v mapě sedí na id ve fondu.
  const mapa = JSON.parse(fs.readFileSync(path.join(process.cwd(), "data", "konflikty.json"), "utf8"));
  const podleId = new Map(otazky.map(q => [q.id, q]));
  const neznama = Object.keys(mapa).filter(id => !podleId.has(id));
  kontrola(!neznama.length, "data/konflikty.json odkazuje na otázky, které ve fondu nejsou", neznama.slice(0, 3).join(", "));
  const stred = Object.keys(mapa).sort((a, b) => mapa[b].length - mapa[a].length)[0];
  const vypln = otazky.filter(q => q.cc === podleId.get(stred).cc && !mapa[q.id]).slice(0, 15);
  const fondReal = [stred, ...mapa[stred]].map(id => podleId.get(id)).concat(vypln);
  const bezReal = funkce("bezKonfliktu", { shuffle, data: { konflikty: mapa } });
  spatne = 0;
  for (let i = 0; i < 300; i++) if (kolize(bezReal(fondReal, 10), mapa)) spatne++;
  kontrola(!spatne, "skutečná mapa: do hry padla dvojice z data/konflikty.json " + spatne + "× z 300 (kolem " + stred + ")");

  // Zapojení: sólo i škola losují přes bezKonfliktu a mapa se stahuje a nasazuje.
  const telo = jmeno => {
    const zac = SRC.indexOf("function " + jmeno + "(");
    let h = 0, i = SRC.indexOf("{", zac);
    for (; i < SRC.length; i++) { if (SRC[i] === "{") h++; else if (SRC[i] === "}" && !--h) break; }
    return SRC.slice(zac, i + 1);
  };
  for (const f of ["startGame", "startSchool"])
    // `pevne ||` je hotové pořadí z výzvy kamaráda (2026-10-13) — losuje se jen bez něj.
    kontrola(/S\.order\s*=\s*(?:pevne\s*\|\|\s*)?bezKonfliktu\(/.test(telo(f)), f + " nelosuje přes bezKonfliktu — otázky si můžou prozradit odpověď");
  kontrola(telo("ensureQuestionsFor").includes('"data/konflikty.json"'), "ensureQuestionsFor nestahuje data/konflikty.json");
  // Otázky bez ilustrace se nehrají (2026-10-13): klient je vyřadí podle seznamu,
  // build je nepustí na web. Bez jednoho z toho by se lokálně nebo na webu objevily.
  kontrola(telo("ensureQuestionsFor").includes('"data/bez-ilustrace.json"') && /bezIlustrace\.has\(q\.id\)/.test(telo("ensureQuestionsFor")),
    "ensureQuestionsFor nevyřazuje otázky bez ilustrace");
  {
    const bp = fs.readFileSync(path.join(process.cwd(), "scripts", "build-public.js"), "utf8");
    kontrola(/qs\.filter\(hratelnaOffline\)/.test(bp) && bp.includes('"data/bez-ilustrace.json"'),
      "build-public.js pouští na web otázky bez ilustrace nebo nekopíruje data/bez-ilustrace.json");
  }
  kontrola(fs.readFileSync(path.join(process.cwd(), "scripts", "build-public.js"), "utf8").includes('"data/konflikty.json"'),
    "build-public.js nekopíruje data/konflikty.json do dist/ — nasazená hra by mapu neměla");

  // Párty: jedna obrazovka pro všechny, takže nápověda platí napříč pásmy. Fond 12 otázek,
  // 10 tahů — naslepo by dvojice padla do hry ve ~68 % losů.
  const S2 = { players: [{ band: "starsi" }, { band: "dospeli" }], totalRounds: 5 };
  const party = funkce("buildPartyOrder", { S: S2, shuffle, bandPool: () => syn(12), Math, data: { konflikty: K } });
  let kol = 0, dvakrat = 0;
  for (let i = 0; i < 300; i++) {
    const p = party();
    if (kolize(p, K)) kol++;
    if (new Set(p.map(q => q.id)).size !== p.length) dvakrat++;
  }
  kontrola(!kol, "párty: dvojice, která si prozrazuje odpověď, padla do jedné hry " + kol + "× z 300");
  // „starsi" je podmnožina „dospeli", takže dvě fronty můžou vytáhnout tutéž otázku.
  kontrola(!dvakrat, "párty: táž otázka padla u stolu dvakrát " + dvakrat + "× z 300, ačkoli fond stačil");
}

// Body: v párty musí být správná odpověď stejně drahá pro všechna pásma. Kdyby se bodovalo
// obtížností, dětská otázka (vždy difficulty 1) by dala 100 a dospělácká 300 — dítě by
// nemohlo vyhrát ani se stoprocentní úspěšností.
S.mode = "party";
const vzorky = ["deti", "starsi", "dospeli"].map(b => bandPool(b)[0]).filter(Boolean);
kontrola(new Set(vzorky.map(qPoints)).size === 1, "v párty nemají všechna pásma stejnou cenu odpovědi");
S.mode = "solo";
kontrola(qPoints({ difficulty: 3 }) === 300 && qPoints({ difficulty: 1 }) === 100,
  "v sólu se přestalo bodovat podle obtížnosti");
kontrola(qPoints({}) === 100, "otázka bez difficulty nedává 100 bodů (chybí fallback)");

// ---- popisky rozehraných her ----------------------------------------------------
// saveInfo() skládá řádek v seznamu rozehraných her. Testuje se proto, že sahá na tři
// věci, které se v projektu už jednou rozešly:
//   - `cc` je u víc zemí null a `ccs` je POLE — sestavit z něj cestu k obrázku dá
//     `assets/country-at,cz.jpg` (přesně ta chyba z 2026-09-01 na výběru témat)
//   - `section` má tři podoby (null / "__all__" / pole), takže se nesmí vypsat rovnou
//   - `band`/`level` přibyly do `meta` až 2026-09-02 — starší uložené hry je mají jen
//     ve `state` a musí se dobrat odtamtud
sekce("Rozehrané hry: popisek nesmí lhát ani prozradit „__all__\"");
const SECTION_LABEL = konstanta("SECTION_LABEL");
const BAND_NAMES = konstanta("BAND_NAMES");
const SCHOOL_LEVELS = konstanta("SCHOOL_LEVELS");
const sectionLabel = funkce("sectionLabel", { SECTION_LABEL, plur });
const vyctem = funkce("vyctem", {});
const velke = funkce("velke", { String });
const saveInfo = funkce("saveInfo", { COUNTRY_BY_CC, BAND_NAMES, SCHOOL_LEVELS, sectionLabel, vyctem, velke, plur, relCas: () => "včera" });

// Pravidlo z 2026-09-01, znovu vymáhané 2026-09-02: ŽÁDNÝ TEXT V APPCE NEZAČÍNÁ MALÝM
// PÍSMENEM — a hodnota za dvojtečkou („Úroveň obtížnosti: děti") je taky začátek textu.
// Konstanty jako BAND_NAMES zůstávají malé, protože uvnitř věty se hodí; velké písmeno
// nasazuje až velke() při zobrazení. Tahle kontrola hlídá, že se to nevytratí.
kontrola(velke("děti") === "Děti", "velke() nezvětšuje první písmeno");
kontrola(velke("") === "" && velke(null) === "", "velke() spadne na prázdné hodnotě");
kontrola(velke("★★ Střední") === "★★ Střední", "velke() poškodilo text začínající hvězdičkou");

const info = (meta, state) => saveInfo({ ts: 1, meta, state: state || {} });

const jednaZeme = info({ mode: "solo", band: "dospeli", cc: "cz", ccs: ["cz"], section: "Historie",
                         players: [{ band: "dospeli" }], idx: 3, count: 10 });
kontrola(jednaZeme.coHral === "Sólo · Česko · Historie", "sólo „Co jsi hrál\" je '" + jednaZeme.coHral + "'");
kontrola(jednaZeme.obr === "assets/country-cz.jpg", "špatná cesta k obrázku: " + jednaZeme.obr);
kontrola(jednaZeme.uroven === "Dospělí", "pásmo se nepřeložilo, je tam " + jednaZeme.uroven);
kontrola(jednaZeme.postup === "Otázka 4/10", "sólo postup je " + jednaZeme.postup + ", má být Otázka 4/10");
kontrola(jednaZeme.kdy === "Včera", "čas se nedostal do popisku, je tam '" + jednaZeme.kdy + "'");

const vicZemi = info({ mode: "solo", band: "deti", cc: null, ccs: ["at", "cz", "sk"], section: "__all__",
                       players: [{ band: "deti" }], idx: 0, count: 10 });
kontrola(!vicZemi.obr.includes(","), "u víc zemí se sestavila cesta s čárkou: " + vicZemi.obr);
kontrola(/3 země/.test(vicZemi.coHral), "víc zemí se nepopsalo počtem, je tam " + vicZemi.coHral);
kontrola(!/__all__/.test(vicZemi.coHral), "„__all__\" prosáklo do popisku: " + vicZemi.coHral);

const poleTemat = info({ mode: "solo", band: "deti", cc: "cz", section: ["Sport", "Jídlo", "Umění", "Historie", "Lidé"],
                         players: [{ band: "deti" }], idx: 0, count: 10 });
kontrola(/5 témat$/.test(poleTemat.coHral), "pole témat se nespočítalo/neskloňovalo, je tam " + poleTemat.coHral);

// Párty: pásmo má každý hráč své, jedno jméno by lhalo — vypíšou se všechna, co u stolu jsou.
// Hráči jsou schválně v rozhozeném pořadí a jedno pásmo je dvakrát: výstup musí být
// odshora podle VĚKU a bez opakování, ne v pořadí, v jakém se lidi zapsali ke stolu.
const party = info({ mode: "party", band: "dospeli", cc: "cz", section: null,
                     players: [{ band: "dospeli" }, { band: "deti" }, { band: "starsi" }, { band: "deti" }],
                     round: 2, totalRounds: 8 });
kontrola(/4 hráči/.test(party.coHral), "párty neukazuje počet hráčů, je tam " + party.coHral);
kontrola(party.uroven === "Děti, puberťáci a dospělí",
  "párty pásma nejsou odshora podle věku nebo se opakují, je tam '" + party.uroven + "'");
kontrola(party.postup === "Kolo 2/8", "párty postup je " + party.postup + ", má být Kolo 2/8");

// Škola pásmo nepoužívá vůbec (startSchool filtruje podle schoolLevel), takže zděděná
// hodnota ze sóla by tam přímo lhala. Popisek musí sedět s tlačítky v renderSchoolStart.
const skola = info({ mode: "solo", school: true, band: "dospeli", level: 2, cc: "jp", section: "Příroda",
                     players: [{ band: "deti" }], idx: 0, count: 20 });
kontrola(/^Škola · /.test(skola.coHral), "škola se hlásí jako " + skola.coHral);
kontrola(skola.uroven === "★★ Střední", "škola neukazuje svou úroveň, je tam '" + skola.uroven + "'");
kontrola(!Object.values(BAND_NAMES).includes(skola.uroven), "škola ukazuje pásmo, které vůbec nepoužívá (filtruje podle schoolLevel)");

// Starší uložená hra: meta bez band/ccs/level a bez pásem u hráčů — všechno jen ve state.
const stare = info({ mode: "solo", cc: "pt", section: "Historie", players: [{ name: "Ty" }], idx: 0, count: 15 },
                   { band: "starsi", ccs: ["pt"], schoolLevel: 1, players: [{ band: "starsi" }] });
kontrola(stare.uroven === "Puberťáci", "starší uložená hra ztratila pásmo (fallback na state nefunguje), je tam '" + stare.uroven + "'");

// Starší PÁRTY: `meta.players` existují a mají správný počet, ale `band` u nich chybí
// (přibyl 2026-09-02). Fallback se proto nesmí ptát na počet hráčů, ale na to, jestli
// pásmo vůbec nesou — jinak tahle hra hlásí „různá podle hráče" zbytečně.
const starePárty = info({ mode: "party", cc: "cz", section: null, round: 1, totalRounds: 5,
                          players: [{ name: "Eva", color: "#e2725b" }, { name: "Jan", color: "#2a7f7f" }] },
                        { players: [{ band: "deti" }, { band: "dospeli" }] });
kontrola(starePárty.uroven === "Děti a dospělí",
  "starší párty ztratila pásma hráčů (fallback se ptá na počet místo na pásmo), je tam '" + starePárty.uroven + "'");
kontrola(/2 hráči/.test(starePárty.coHral), "starší párty ztratila počet hráčů, je tam " + starePárty.coHral);

// ---- oslovení v online lobby ----------------------------------------------------
// vokativ() je ÚMYSLNĚ NEÚPLNÝ: skloňuje jen tam, kde české pravidlo nemá výjimku,
// a jinak vrátí null, aby se jméno z pozdravu vynechalo. Tenhle test tu je hlavně
// proto, aby to někdo „nevylepšil" na obecné pravidlo — z „Petr" by pak vzniklo
// „Petre" (správně je Petře) a z generované dětské přezdívky úplný nesmysl.
sekce("Online: oslovení skloňuj jen tam, kde to má jistotu");
const vokativ = funkce("vokativ", { String, RegExp }, SRC_ONLINE);

const SPRAVNE = { "Kuba": "Kubo", "Eva": "Evo", "Honza": "Honzo", "Tereza": "Terezo",
  "Marek": "Marku", "Radek": "Radku", "Tomáš": "Tomáši", "Ondřej": "Ondřeji",
  "Dominik": "Dominiku", "Vojtěch": "Vojtěchu", "Jan": "Jane", "Martin": "Martine",
  "Adam": "Adame", "Michal": "Michale", "Ivo": "Ivo", "Marie": "Marie", "Jiří": "Jiří" };
for (const [jm, ocek] of Object.entries(SPRAVNE))
  kontrola(vokativ(jm) === ocek, "vokativ(\"" + jm + "\") dal \"" + vokativ(jm) + "\", má být \"" + ocek + "\"");

// Tyhle MUSÍ vrátit null. Kdyby se někdy doplnily, ať to je vědomé rozhodnutí
// s ověřením, ne vedlejší efekt zobecnění nějakého jiného pravidla.
const NESMI = {
  "Petr": "-r má dvě pravidla (Petr→Petře, ale Viktor→Viktore)",
  "Pavel": "-el má dvě pravidla (Pavel→Pavle, ale Daniel→Danieli)",
  "Karel": "-el, viz Pavel",
  "Daniel": "-el, viz Pavel",
  "Veselý krtek 20": "generovaná dětská přezdívka, není to jméno",
  "xXx_Alex": "přezdívka s podtržítkem, ne jméno",
  "A": "jedno písmeno",
  "": "prázdná přezdívka",
};
for (const [jm, proc] of Object.entries(NESMI))
  kontrola(vokativ(jm) === null, "vokativ(\"" + jm + "\") vrátil \"" + vokativ(jm) + "\" místo null — " + proc);
kontrola(vokativ(null) === null && vokativ(undefined) === null, "vokativ() spadne na chybějící přezdívce");

// ---- ghost soupeř: lidské jméno místo přezdívky bota ---------------------------
// souperJmeno() ukazuje bota pod lidským jménem (řídká základna → matchmaking skoro vždy
// skončí ghostem; má působit jako člověk). Ne-bota nechá být, bota přejmenuje ze zásoby
// podle id hry: stabilní v rámci hry, různé mezi hrami. Server dál posílá is_bot, jen se
// nekreslí — tenhle test hlídá, ať se štítek „(bot)" nevrátí a ať se jméno neustálí na jednom.
sekce("Online: ghost soupeř má lidské jméno, ne „(bot)\"");
const jmenaLit = /var\s+LIDSKA_JMENA\s*=\s*(\[[\s\S]*?\]);/.exec(SRC_ONLINE);
kontrola(!!jmenaLit, "v online.js chybí zásoba LIDSKA_JMENA");
const LIDSKA_JMENA = jmenaLit ? vm.runInNewContext(jmenaLit[1]) : [];
kontrola(LIDSKA_JMENA.length >= 12, "zásoba jmen je moc malá (" + LIDSKA_JMENA.length + ") — jména by se opakovala");
const souperJmeno = funkce("souperJmeno", { LIDSKA_JMENA }, SRC_ONLINE);

kontrola(souperJmeno("Chytrá sova (ligový)", false, "g1") === "Chytrá sova (ligový)",
  "ne-bota (skutečného hráče) souperJmeno přejmenoval — musí ho nechat být");
kontrola(LIDSKA_JMENA.includes(souperJmeno("bot-nick", true, "g1")),
  "bot nedostal jméno ze zásoby");
kontrola(souperJmeno("x", true, "hra-A") === souperJmeno("x", true, "hra-A"),
  "jméno není stabilní v rámci jedné hry (měnilo by se mezi dotazy)");
const jmenaHer = new Set();
for (const id of ["a", "b", "c", "d", "e", "f", "g", "h", "i", "j"]) jmenaHer.add(souperJmeno("x", true, id));
kontrola(jmenaHer.size >= 5, "jméno se skoro nemění mezi hrami (jen " + jmenaHer.size + " různých z 10)");
kontrola([...jmenaHer].every(j => !/bot|\(/i.test(j)), "jméno soupeře obsahuje bot nebo štítek v závorce");
kontrola(!SRC_ONLINE.includes("(bot)"), "online.js pořád někde kreslí štítek (bot) — ghost ho nesmí mít");

// Uvítací texty lobby. Appka NEZNÁ POHLAVÍ hráče, takže v nich nesmí být minulý čas
// s rodem („zapsal ses", „věděl jsi") — stejné pravidlo jako u `_verdikt` v fondy.json.
// Od 2026-09-25 je to JEDNA plochá sada, ne tři podle pásma (online se na pásmo neptá).
// Kompletnost klíčů se hlídá dál: chybějící se projeví až „undefined" na obrazovce.
const LOBBY_TEXTY = (() => {
  const m = /var\s+LOBBY_TEXTY\s*=/.exec(SRC_ONLINE);
  if (!m) throw new Error("v online.js chybí LOBBY_TEXTY");
  let hloubka = 0, i = SRC_ONLINE.indexOf("{", m.index), zac = i;
  for (; i < SRC_ONLINE.length; i++) {
    if (SRC_ONLINE[i] === "{") hloubka++;
    else if (SRC_ONLINE[i] === "}") { hloubka--; if (!hloubka) break; }
  }
  return vm.runInNewContext("(" + SRC_ONLINE.slice(zac, i + 1) + ")");
})();
// Od 2026-09-30 jen pozdrav a jedna hláška. Věty vysvětlující rating (`souperi`,
// `rating0`, `ratingN`) vypadly — hráč je označil za informaci, která nikoho nezajímá;
// rating vidí v Profilu a v Žebříčku. Kontroly níž platí na to, co v sadě zbylo.
const KLICE = ["uvod", "hlaska"];
{
  const t = LOBBY_TEXTY;
  // Sada je plochá — kdyby se sem někdo pokusil vrátit větvení podle pásma, klíče by
  // seděly na vnořené objekty a kontrola níž by mlčela. Hlídá se to proto zvlášť.
  kontrola(KLICE.every(k => typeof t[k] === "string"),
    "LOBBY_TEXTY není plochá sada řetězců — vrátilo se větvení podle pásma?");
  for (const k of KLICE) kontrola(t[k], "LOBBY_TEXTY nemá „" + k + "\"");
  // Uvítání nesmí pojmenovávat pásmo: online ho hráč nevolí, nevidí a nezmění, takže
  // věta „Hraješ v lize Dospělí" popisuje něco, s čím nemůže nic udělat (2026-09-25).
  kontrola(!KLICE.some(k => /Puberťáci|Dospělí|pásm/i.test(t[k] || "")),
    "uvítání v lobby zase mluví o pásmu, které si hráč online nevolí");
  for (const k of KLICE) {
    const v = t[k] || "";
    // 2. osoba minulého času: sloveso na -l/-la + „jsi"/„ses"/„sis"
    const rod = v.match(/\S*l[aoiy]?\s+(jsi|ses|sis)\b/i);
    kontrola(!rod, "LOBBY_TEXTY." + k + " má minulý čas s rodem: „" + (rod && rod[0]) + "\"",
      "appka nezná pohlaví hráče — přeformuluj do přítomného času");
    kontrola(!/^[a-záčďéěíňóřšťúůýž]/.test(v.replace(/^<[^>]+>/, "")) || k === "uvod",
      "LOBBY_TEXTY." + k + " začíná malým písmenem: „" + v.slice(0, 40) + "\"");
    // Bot se v uvítání NESLIBUJE. Je to náhradní řešení pro prázdnou frontu, ne důvod,
    // proč sem jít — kdo si přečte „když nikdo není online, nastoupí bot", tomu se
    // hrát nechce. Nabízí se až v čekárně, kde už hráč čeká a je to služba, ne slib
    // (viz `zk-bot` v startQueue). Stejné rozhodnutí jako u dlaždice Online 2026-08-31.
    kontrola(!/\bbot|\brobot/i.test(v),
      "LOBBY_TEXTY." + k + " slibuje bota: „" + v.slice(0, 60) + "\"",
      "bota nabízej až v čekárně, ne v uvítání");
  }
}
// Totéž pro dlaždici „Hrát teď" — je to první věc, kterou hráč po přihlášení vidí.
const heroPopis = (/<span class="d">([^<]*)<\/span><\/span>/.exec(SRC_ONLINE) || [])[1] || "";
kontrola(heroPopis && !/\bbot/i.test(heroPopis),
  "dlaždice Hrát teď slibuje bota: „" + heroPopis + "\"");

// ---- Pásmový fond nesmí tiše podstrčit cizí otázky ---------------------------
// `data.questions` je fond UŽ ZÚŽENÝ výběrem země a tématu, takže „pásmo tu nemá nic"
// je běžný stav (203 z 495 kombinací země × sekce nemá dětskou otázku). Do 2026-09-04
// na to bandPool() reagoval fallbackem na nefiltrovaný fond — dítě dostalo dospělácké
// otázky a poznalo to leda podle hvězdiček. Fond teď musí říkat pravdu.
sekce("Pásmový fond: raději prázdno než cizí otázky");
{
  const src = SRC.slice(SRC.indexOf("function bandPool"), SRC.indexOf("function bandPool") + 900);
  kontrola(!/if\s*\(\s*f\.length\s*\)\s*pool\s*=\s*f/.test(src),
    "bandPool má zpátky tichý fallback `if(f.length) pool=f` — pásmo by dostalo cizí otázky");

  // Hráč to musí uvidět: start se blokuje a obrazovka řekne proč.
  kontrola(/function prazdnoNote/.test(SRC), "chybí prazdnoNote() — prázdný fond by se hráči neoznámil");
  kontrola(/prazdnaPasmaParty/.test(SRC), "chybí prazdnaPasmaParty() — párty by postavila frontu z undefined");
  kontrola(/S\.qLimitTouched\s*&&\s*total\s*\)\s*\?/.test(SRC) || /&&\s*total\)/.test(SRC),
    "tlačítko startu se při prázdném fondu neblokuje");

  // A kolik takových kombinací vlastně je — ať je vidět, že to není okrajový případ.
  const kombi = {};
  for (const q of otazky) {
    const k = q.cc + "|" + (q.section || "");
    (kombi[k] = kombi[k] || { kids: 0 }).kids += q.kids ? 1 : 0;
  }
  const bezDeti = Object.values(kombi).filter(x => !x.kids).length;
  kontrola(bezDeti > 0, "kontrola je bezpředmětná — každá kombinace má dětskou otázku",
    "pak se dá prazdnoNote zjednodušit");
  console.log("  pozn.  kombinací země × sekce bez dětské otázky: " + bezDeti + " z " + Object.keys(kombi).length);
}

// ---- Vypršení času: hláška nesmí reagovat na tip, který hráč neudělal --------
// Server posílá u neodpovězené otázky `quip_wrong`, jenže ta je psaná jako reakce na
// KONKRÉTNÍ špatnou odpověď (standard 2026-08-15) — hráč, kterému vypršel čas, pak četl
// „Mimo tentokrát…", ačkoli nic nevybral. Online proto musí u `pick === -1` sáhnout do
// fondu `timeout`, ne do `a.quip`.
sekce("Vypršení času: hláška nesmí mluvit o tipu, který nepadl");
{
  const vetev = /pick === -1 \? timeoutQuip\(\)/.test(SRC_ONLINE);
  kontrola(vetev, "online.js při vypršení času nerozlišuje hlášku — do karty jde quip_wrong",
    "u pick === -1 použij fond `timeout`, ne a.quip");

  // Fond se NESMÍ zkopírovat do kódu: jeden zdroj je data/fondy.json, odkud ho bere
  // i offline hra. Dvě kopie hlášek se rozejdou.
  kontrola(/fetch\("data\/fondy\.json"\)/.test(SRC_ONLINE),
    "online.js si fond hlášek nebere z data/fondy.json");

  const fondy = JSON.parse(fs.readFileSync(path.join(process.cwd(), "data", "fondy.json"), "utf8"));
  kontrola(Array.isArray(fondy.timeout) && fondy.timeout.length >= 3,
    "fond `timeout` ve fondy.json chybí nebo je příliš malý");

  // Fond členěný po pásmech musí mít VŠECHNA TŘI. resolveQuip() jinak spadne přes
  // `?? Object.values(quip)[0]` na první klíč, tedy na dětské hlášky — puberťák tak
  // po každé výhře dostával „Zeměkoule se dnes točí jen pro tebe!", tón, kterému se
  // jeho pásmo od 2026-08-15 vyhýbá.
  for (const [klic, v] of Object.entries(fondy)) {
    if (klic.startsWith("_") || Array.isArray(v) || typeof v !== "object") continue;
    if (!v.deti && !v.dospeli) continue;             // není členěný po pásmech
    for (const b of ["deti", "starsi", "dospeli"]) {
      kontrola(v[b], "fondy.json → " + klic + " nemá pásmo „" + b + "\"",
        "resolveQuip by spadl na cizí pásmo");
    }
  }

  // Hlášky vidí i hráčka, takže minulý čas s rodem je zakázaný — stejné pravidlo,
  // jaké si `_verdikt` v tomtéž souboru sám předepisuje. Klíče začínající `_` jsou
  // poznámky pro autora, ne texty do appky, takže se přeskakují.
  // Hledá se DVOJICE „jsi/ses/sis" + příčestí kdekoli ve VĚTĚ, ne vedle sebe. Sousedství
  // je totiž to, co tady selhalo: „aspoň sis to pořádně rozmyslel" má mezi zájmenem
  // a slovesem tři slova, takže kontrola postavená na `(sis)\s+\S*l` ho minula — a byla
  // to zrovna ta věta, kvůli které vznikla. Ověřeno mutací (bez ní projde nepovšimnuta).
  // Citlivost je schválně vysoká: dnes nemá jediná hláška ve fondech `jsi/ses/sis`, takže
  // podmínka AND šum nedělá, a případný planý poplach vede leda k přečtení jedné věty.
  const zajmeno = /\b(jsi|ses|sis)\b/i;
  const pricesti = /\b\p{L}{3,}(?:l|la|lo|li)\b/iu;
  for (const [klic, polozky] of Object.entries(fondy)) {
    if (klic.startsWith("_") || !Array.isArray(polozky)) continue;
    for (const v of polozky) {
      const s = String(v);
      const rod = zajmeno.test(s) && pricesti.exec(s);
      kontrola(!rod, "fondy.json → " + klic + " má minulý čas s rodem: „" + s + "\"",
        "appka nezná pohlaví hráče — přeformuluj do přítomného času");
    }
  }
}

// Projde zdroj a vrátí čísla řádků, kde `//` komentář začíná uvnitř backtick šablony.
// Parita zpětných apostrofů: mimo šablonu se přeskočí řetězce '…'/"…" a řádkové komentáře,
// aby backticky uvnitř nich paritu nerozhodily; ${…} paritu drží (zanořená šablona = +2).
function komentarVSablone(src) {
  const radky = src.split("\n");
  let bt = 0;   // počet zpětných apostrofů před aktuálním řádkem (lichý = uvnitř šablony)
  const chyby = [];
  for (let r = 0; r < radky.length; r++) {
    const line = radky[r];
    if (bt % 2 === 1 && line.trim().startsWith("//")) chyby.push(r + 1);
    for (let i = 0; i < line.length; i++) {
      const c = line[i];
      if (bt % 2 === 0) {                                  // běžný kód
        if (c === "/" && line[i + 1] === "/") break;       // zbytek řádku je komentář
        if (c === '"' || c === "'") {                      // přeskoč řetězec
          const q = c; i++;
          while (i < line.length && line[i] !== q) { if (line[i] === "\\") i++; i++; }
          continue;
        }
      }
      if (c === "\\") { i++; continue; }                   // escape (i uvnitř šablony)
      if (c === "`") bt++;
    }
  }
  return chyby;
}

// Šipky v UI jsou VÝHRADNĚ malované (handArrowSvg). Plochý typografický glyf je v celé
// malované appce cizí těleso (2026-09-03, opakovaná výtka hráče — stejný důvod, proč
// skóre přešlo z SVG hvězdy na malovanou ico-star.png). Po odstranění komentářů nesmí
// v quiz.js ani online.js zůstat JEDINÝ arrow glyf — každý v kódu/řetězci je UI šipka.
// Online část na tohle doplatila: kreslila plochý glyf na 20+ místech i na dlaždici Hrát teď.
const bezKomentaru = (src) => src
  .replace(/\/\*[\s\S]*?\*\//g, "")
  .replace(/(^|[^:])\/\/[^\n]*/g, "$1");
for (const [jmeno, src] of [["quiz.js", SRC], ["online.js", SRC_ONLINE], ["kviz.js", SRC_KVIZ]]) {
  kontrola(/handArrowSvg/.test(src), jmeno + " nemá malovanou šipku handArrowSvg");
  const zbyle = (bezKomentaru(src).match(/[←→]/g) || []).length;
  kontrola(zbyle === 0,
    jmeno + " má " + zbyle + " plochých šipek v UI — použij malovanou handArrowSvg");

  // `//` komentář UVNITŘ template literalu se NEbere jako komentář a vykreslí se hráči do
  // stránky (2026-09-03, commit 0195a4a — „// „Konec" jen na…" v patičce karty u frowHtml).
  // `node --check` to nechytí, je to validní JS. Hlídá se paritou zpětných apostrofů: řádek
  // začínající `//` při LICHÉM počtu backticků před sebou je uvnitř šablony = únik do UI.
  const uniky = komentarVSablone(src);
  kontrola(uniky.length === 0,
    jmeno + " má `//` komentář uvnitř template literalu (vykreslí se hráči) na řádcích " + uniky.join(", "));
}

// i18n (2026-12-09): kviz.js volá T/N/ZKJazyk z i18n.js (v hra.html načtený dřív). Funkce
// vytažené do vm je potřebují taky — načte se skutečný i18n.js s minimálními atrapami
// prohlížeče, ať test běží proti stejné logice jako appka. jazyk = "cs" je výchozí.
function jazykovyKontextKvizu(jazyk) {
  const ulozene = {};
  const ctx = {
    window: {}, document: { documentElement: {} }, navigator: { language: "cs", languages: ["cs"] },
    location: { search: "" }, URLSearchParams, Intl,
    localStorage: { getItem: k => (k in ulozene ? ulozene[k] : null), setItem: (k, v) => { ulozene[k] = String(v); } },
  };
  vm.runInNewContext(fs.readFileSync(path.join(process.cwd(), "i18n.js"), "utf8"), ctx);
  const Z = ctx.window.ZKJazyk;
  if (jazyk && jazyk !== "cs") { Z.nastavDostupne(["cs", jazyk]); Z.zvol(jazyk); }
  return { T: ctx.window.T, N: ctx.window.N, ZKJazyk: Z, cesky: () => Z.jazyk() === "cs" };
}

// Kolo vlastním tempem a upozornění (2026-12-09). Hráč: „nic mě neupozornilo, že hra začíná…
// že je další kolo“. Hlídá se, že začátek večera, konec kola i konec přestávky zvoní, že se
// dá zapnout oznámení a že klik na oznámení vrátí hráče do appky (sw.js).
{
  const k = bezKomentaru(SRC_KVIZ);
  const telo = jmeno => { const i = k.indexOf("function " + jmeno + "("); return i < 0 ? "" : k.slice(i, k.indexOf("\n  function ", i + 10)); };
  kontrola(/upozorni\(T\("Kvíz začíná!"\)/.test(telo("cekarna")), "kviz.js: čekárna neupozorní na začátek kvízu");
  kontrola(/upozorni\(T\("\{kolo\}\. kolo začíná!"/.test(telo("prestavka")), "kviz.js: konec přestávky neupozorní na další kolo");
  kontrola(/upozorni\(posledni \? T\("Vyhlášení!"\)/.test(telo("koloHotovo")), "kviz.js: konec kola neupozorní na přestávku / vyhlášení");
  kontrola(/trefene\[n\]/.test(telo("koloHotovo")) && /K\.trefene/.test(k), "kviz.js: počet správných po kole nepočítá otázky zodpovězené před obnovením stránky");
  kontrola(/posledni \? T\("Ostatní ještě odpovídají\. Rozbor kola uvidíš hned po vyhlášení/.test(telo("koloHotovo")) && /naVyhlaseni \?/.test(telo("upozorneniHtml")),
    "kviz.js: po posledním kole se mluví o přestávce nebo o dalším kole");
  for (const f of ["cekarna", "prestavka", "koloHotovo"]) {
    kontrola(telo(f).includes("upozorneniHtml()") && telo(f).includes("zapojUpozorneni()"), "kviz.js: " + f + " nenabízí zapnutí upozornění");
  }
  kontrola(/navigator\.vibrate/.test(k) && /createOscillator/.test(k), "kviz.js: upozornění nemá vibraci nebo zvonek");
  kontrola(/showNotification/.test(k), "kviz.js: oznámení nejde přes service worker (Android Chrome new Notification nepustí)");
  kontrola(/addEventListener\("notificationclick"/.test(fs.readFileSync("sw.js", "utf8")), "sw.js: kliknutí na oznámení nevrátí hráče do appky");
  kontrola(/function casKola\(k, i\)/.test(k) && !/function casy\(/.test(k), "kviz.js: chybí casKola() (kopie serverového kolo()) nebo se vrátilo casy()");
  kontrola(/"Dokončit kolo"/.test(k) && /function koloHotovo\(/.test(k), "kviz.js: kolo vlastním tempem nemá „Dokončit kolo“ / obrazovku hotového kola");
  // Oznámení ze serveru (web push): appka se přihlásí k odběru, sw.js oznámení ukáže,
  // služba s budíkem se na web nenahrává (je to samostatný Worker).
  const sw = fs.readFileSync("sw.js", "utf8");
  kontrola(/pushManager\.subscribe\(/.test(k) && /req\("\/push\/odber"/.test(k), "kviz.js: appka se nepřihlásí k odběru oznámení ze serveru");
  kontrola(/addEventListener\("push"/.test(sw) && /showNotification\(/.test(sw), "sw.js: oznámení ze serveru (push) se neukáže");
  kontrola(!/push-worker/.test(fs.readFileSync(path.join("scripts", "build-public.js"), "utf8")), "build-public.js: služba s budíkem (push-worker) se nesmí nahrávat na web");
}

// Denní desítka (2026-12-13): přepínač, hra bez přihlášení, nic neprozradí a nic se neztratí.
{
  const k = bezKomentaru(SRC_KVIZ);
  const telo = jmeno => { const i = k.indexOf("function " + jmeno + "("); return i < 0 ? "" : k.slice(i, k.indexOf("\n  function ", i + 10)); };
  kontrola(/var DENNI = true;/.test(k) && /if \(DENNI\) return nactiDenni\(\);/.test(telo("nacti")), "kviz.js: denní desítka není zapnutá přepínačem DENNI");
  const uvod = telo("domuDenni");
  const texty = (uvod.slice(uvod.indexOf("datumDne("), uvod.indexOf("+ vcera")).match(/<p |<ul/g) || []).length;
  kontrola(uvod.includes('id="dn-hrat"') && !uvod.includes("kz-fakta3") && texty <= 5, "denní desítka: na kartě úvodu se zase hromadí texty (hráč: „strašně moc textu“)");
  kontrola(!/host\(true\)/.test(k.replace(uvod, "")) && /host\(true\)/.test(uvod), "denní desítka: číslo hosta vzniká jinde než po kliknutí na Hrát (slibují to zásady)");
  // Sekci „Pochlub se“ hráč 16. 12. zrušil (vítěze zveřejňujeme sami na Facebooku a Instagramu).
  kontrola(!/kz-pochlub|Pochlub se|kartaDne\(/.test(telo("kresliVysledekDne")), "denní desítka: na výsledku je zase sekce Pochlub se");
  kontrola(/host: DENNI \? host\(\)/.test(telo("posliOdkaz")), "denní desítka: odkaz e-mailem nenese hosta (výsledek by se v jiném prohlížeči ztratil)");
  kontrola(fs.readFileSync("soukromi.html", "utf8").includes("<code>dn_host</code>"), "soukromi.html nezmiňuje dn_host");
  const srv = fs.readFileSync("functions/_lib/denni.js", "utf8");
  kontrola(/env\.ALLOW_DEV_SECRET \? Number\(request\.headers\.get\('x-ted'\)\) : 0/.test(srv), "server: posun času (x-ted) není omezený na lokální vývoj");
  kontrola(/HOST_DRZIME_DNU = 90/.test(srv), "server: hosté se nedrží 90 dní, jak slibují zásady");
}

// Odkaz „Nebo přezdívka a PIN“ v kvízu je schovaný (hráč 2026-11-09) přepínačem PIN_ODKAZ.
// Hlídá se: přepínač je vypnutý, odkaz se kreslí JEN přes něj, a záložní formulář s PINem
// (když chybí e-mail i Google) zůstal — jinak by se při výpadku obou nešlo přihlásit.
{
  const k = bezKomentaru(SRC_KVIZ);
  kontrola(/var PIN_ODKAZ = false;/.test(k), "kviz.js: PIN_ODKAZ není false — odkaz „Nebo přezdívka a PIN“ je vidět");
  kontrola(/\(PIN_ODKAZ \? '<button class="kz-pinodkaz" id="kz-pinukaz">/.test(k),
    "kviz.js: odkaz „Nebo přezdívka a PIN“ se nekreslí přes přepínač PIN_ODKAZ");
  kontrola((k.match(/id="kz-pinukaz"/g) || []).length === 1, "kviz.js: odkaz „Nebo přezdívka a PIN“ se kreslí víckrát");
  // Vestavěný prohlížeč Facebooku (odkazy z reklamy): Google tam přihlášení odmítá (2026-12-13).
  kontrola(/P\.google && !\(vestavenyProhlizec\(\) && \(P\.facebook \|\| P\.email\)\)/.test(k) && /FBAN\|FBAV\|FB_IAB\|Instagram/.test(k),
    "kviz.js: ve vestavěném prohlížeči Facebooku se zase nabízí Google, který tam nefunguje");
  kontrola(/return;\s*\}\s*pinFormular\(el\);/.test(k), "kviz.js: chybí záložní formulář s PINem, když není e-mail ani Google");
}

// Pravidla kvízu (2026-11-09) jsou na úvodu a jejich body sedí se serverem — jinak by
// appka slibovala jiné bodování, než jaké počítá score() v functions/_lib/game.js.
{
  const k = bezKomentaru(SRC_KVIZ);
  const game = fs.readFileSync(path.join(process.cwd(), "functions", "_lib", "game.js"), "utf8");
  const base = +(game.match(/BASE_POINTS\s*=\s*(\d+)/) || [])[1];
  const bonus = +(game.match(/BONUS_MAX\s*=\s*(\d+)/) || [])[1];
  kontrola(/rychlaHtml\(k\) \+\s*pravidlaHtml\(k\)/.test(k), "kviz.js: úvod kvízu nevykresluje pravidla (pravidlaHtml)");
  // Blok „Jak to probíhá“ hráč zrušil (9. 11.: „texty zbytečné“), jeho ilustrace jsou u pravidel.
  kontrola(!/krokyHtml|Jak to probíhá/.test(k), "kviz.js: blok „Jak to probíhá“ je zpátky");
  kontrola(/skupina\("zk-tourney"/.test(k) && /skupina\("zk-live"/.test(k) && /skupina\("zk-parta"/.test(k),
    "kviz.js: pravidla nemají ilustrace u skupin");
  kontrola(base > 0 && k.includes("<b>" + base + " bodů</b>"), "kviz.js: pravidla neuvádějí základ " + base + " bodů ze serveru");
  kontrola(bonus > 0 && k.includes("<b>až " + bonus + " za rychlost</b>"), "kviz.js: pravidla neuvádějí bonus až " + bonus + " ze serveru");
  // Na rozklik (hráč 2026-12-08): nativní <details>, zavřená jen pozvánka se sovou rozhodčí,
  // vtipem a přepínačem Ukázat/Schovat. Bez ilustrace by pozvánka byla jen řádek textu.
  kontrola(/'<details class="kz-pravidla"/.test(k) && /<\/div><\/details>";/.test(k), "kviz.js: pravidla nejsou na rozklik (<details>)");
  kontrola(/<summary class="kz-pravidlasum">[\s\S]{0,120}assets\/kviz-pravidla\.jpg/.test(k), "kviz.js: rozklik pravidel nemá ilustraci (assets/kviz-pravidla.jpg)");
  // Od i18n (2026-12-09) je text v T("…") hned za značkou: (?:' \+ T\(")? ho připustí.
  kontrola(/kz-ukaz">(?:' \+ T\(")?Ukázat pravidla/.test(k) && /kz-schovej">(?:' \+ T\(")?Schovat pravidla/.test(k), "kviz.js: rozklik pravidel nemá Ukázat/Schovat");
  kontrola(/kz-pravidlavtip">(?:' \+ T\(")?[A-ZÁČĎÉĚÍŇÓŘŠŤÚŮÝŽ]/.test(k), "kviz.js: rozklik pravidel nemá vtip pod nadpisem");
}

// Předložka u času (2026-11-09): „ve 20:00“, ale „v 19:00“. vCas() je čistá funkce, takže
// se spustí přímo. Hlídá se i to, že ji používají OBĚ místa, kde se skládá čas.
{
  const k = bezKomentaru(SRC_KVIZ);
  const m = SRC_KVIZ.match(/function vCas\(cas\) \{[\s\S]*?\n  \}/);
  kontrola(!!m, "kviz.js: chybí funkce vCas (předložka v/ve u času)");
  if (m) {
    const vCas = vm.runInNewContext("(" + m[0] + ")");
    const ocek = { "19:00": "v 19:00", "20:00": "ve 20:00", "7:30": "v 7:30", "12:00": "ve 12:00",
      "14:00": "ve 14:00", "21:00": "ve 21:00", "11:00": "v 11:00", "3:00": "ve 3:00" };
    for (const [c, o] of Object.entries(ocek)) kontrola(vCas(c) === o, "vCas(\"" + c + "\") je \"" + vCas(c) + "\", čekáno \"" + o + "\"");
  }
  kontrola(!/" v " \+/.test(k), "kviz.js: čas se skládá s natvrdo „ v “ místo vCas()");

  // Sjednocený čas (hráč 2026-12-08: oba termíny ve 20:00). Stejný čas se řekne jednou,
  // různé časy dál u každého dne zvlášť. A na serveru mají všechny termíny tutéž hodinu.
  if (m) {
    const vCas = vm.runInNewContext("(" + m[0] + ")");
    const DNY = vm.runInNewContext("(" + (SRC_KVIZ.match(/var DNY = (\[[^\]]*\]);/) || [, "[]"])[1] + ")");
    const terminyText = funkce("terminyText", Object.assign({ vCas, DNY }, jazykovyKontextKvizu("cs")), SRC_KVIZ);
    const t1 = terminyText([{ den: 0, hod: 20, min: 0 }, { den: 3, hod: 20, min: 0 }]);
    const t2 = terminyText([{ den: 0, hod: 19, min: 0 }, { den: 3, hod: 20, min: 0 }]);
    kontrola(t1 === "neděli a středu ve 20:00", "terminyText při stejném čase: „" + t1 + "“");
    kontrola(t2 === "neděli v 19:00 a středu ve 20:00", "terminyText při různých časech: „" + t2 + "“");

    // Cizí jazyk (i18n 2026-12-09): termín zadaný v pražském čase se přepočte na skutečný
    // okamžik a ukáže v MÍSTNÍM čase hráče. Okamžik musí v Praze vyjít přesně na den a hodinu.
    const en = jazykovyKontextKvizu("en");
    const posunPrahy = funkce("posunPrahy", {}, SRC_KVIZ);
    const pristiOkamzik = funkce("pristiOkamzik", { posunPrahy, ted: () => Date.now() }, SRC_KVIZ);
    const vPraze = ms => new Intl.DateTimeFormat("en-US", { timeZone: "Europe/Prague", weekday: "short", hour: "numeric",
      minute: "2-digit", hourCycle: "h23" }).format(new Date(ms));
    for (const [x, ocek] of [[{ den: 0, hod: 20, min: 0 }, "Sun 20:00"], [{ den: 3, hod: 20, min: 0 }, "Wed 20:00"], [{ den: 5, hod: 7, min: 30 }, "Fri 07:30"]]) {
      const ms = pristiOkamzik(x);
      kontrola(vPraze(ms) === ocek && ms > Date.now() && ms - Date.now() <= 7 * 86400000,
        "pristiOkamzik(" + JSON.stringify(x) + ") vyšel v Praze „" + vPraze(ms) + "“, čekáno „" + ocek + "“");
    }
    const terminyEn = funkce("terminyText", Object.assign({ vCas, DNY, pristiOkamzik }, en), SRC_KVIZ);
    const te = terminyEn([{ den: 0, hod: 20, min: 0 }, { den: 3, hod: 20, min: 0 }]);
    kontrola(/Sunday/.test(te) && /Wednesday/.test(te) && !/neděli|středu/.test(te), "terminyText anglicky: „" + te + "“");
  }
  const srv = fs.readFileSync(path.join(process.cwd(), "functions", "_lib", "kviz.js"), "utf8");
  const blok = (srv.match(/export const TERMINY = \[([\s\S]*?)\];/) || [, ""])[1];
  const hodiny = [...blok.matchAll(/hod: (\d+), min: (\d+)/g)].map(x => x[1] + ":" + x[2]);
  kontrola(hodiny.length >= 2 && hodiny.every(h => h === "20:0"), "server: termíny kvízu nejsou všechny ve 20:00 (" + hodiny.join(", ") + ")");
}

// Úvod kvízu (hráč 2026-12-08): přihlášenému se lákavý podtitulek neukazuje („je tam tohle
// potřeba, když už jsem registrován?“), nepřihlášenému ano. A text úvodu je tmavý, ne šedý
// („To písmo dej černé, ať je pořádně vidět“).
{
  const k = bezKomentaru(SRC_KVIZ);
  // Od i18n (2026-12-09) je text v T("…"): (?:' \+\s*T\(")? to připustí.
  kontrola(/'<p class="qz-modesub">(?:' \+\s*T\(")?Víš, kde leží Fidži/.test(k), "kviz.js: úvod kvízu ztratil podtitulek pro nepřihlášené");
  kontrola(/\(data && data\.ja \? "" :\s*'<p class="qz-modesub">(?:' \+\s*T\(")?Víš, kde leží Fidži[\s\S]{0,400}?kz-terminy[\s\S]{0,200}?<\/p>"\)/.test(k),
    "kviz.js: podtitulek úvodu (oba odstavce) není schovaný přihlášenému hráči");
  const css = fs.readFileSync(path.join(process.cwd(), "quiz.css"), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
  const tmave = [".kz-domu .qz-modesub", ".kz-domu .kz-fakta3 span", ".kz-domu .kz-pocet", ".kz-domu .kz-souhlas",
    ".kz-domu .kz-pravidlaobsah li", ".kz-domu .kz-rychlap", ".kz-domu .kz-tichy"];
  const pravidla = [...css.matchAll(/([^{}]*)\{([^}]*)\}/g)].filter(m => /color:\s*var\(--ink\)/.test(m[2]));
  for (const s of tmave) {
    kontrola(pravidla.some(m => m[1].split(",").map(x => x.trim()).includes(s)),
      "quiz.css: „" + s + "“ na úvodu kvízu není tmavé (var(--ink))");
  }
  // Dlaždice rychlé hry má od 720 px stejnou šířku jako karta večera nad ní (hráč 8. 12.:
  // „taky na celou šířku“) a řádky textu v ní nejsou nalepené (dřív gap 3 px).
  const sirka = (sel) => {
    const blok = (css.match(/@media \(min-width: 720px\) \{([\s\S]*?)\n\}/g) || []).join("\n");
    const m = blok.match(new RegExp("\\" + sel + " \\{[^}]*?width: (min\\([^)]*\\))"));
    return m && m[1];
  };
  kontrola(!!sirka(".kz-karta") && sirka(".kz-rychla") === sirka(".kz-karta"),
    "quiz.css: od 720 px má rychlá hra jinou šířku (" + sirka(".kz-rychla") + ") než karta večera (" + sirka(".kz-karta") + ")");
  kontrola(sirka(".kz-pravidla") === sirka(".kz-karta"),
    "quiz.css: od 720 px mají pravidla jinou šířku (" + sirka(".kz-pravidla") + ") než karta večera");
  const nadpis = (css.match(/\.kz-rychla \.t \{([^}]*)\}/) || [, ""])[1];
  const popis = (css.match(/\.kz-rychlap \{([^}]*)\}/) || [, ""])[1];
  kontrola(/margin: 6px 0 0/.test(nadpis) && /margin: 8px 0 0/.test(popis),
    "quiz.css: řádky v dlaždici rychlé hry nemají mezery (štítek → nadpis 6 px, nadpis → popisek 8 px)");
}

// Karta hráče po večeru (2026-12-09): ilustrace celá, bez ořezu (hráč: „u obrázku není vidět
// hlava“), proto karta na výšku 1080×1350 a náhled v poměru 4:5.
{
  const k = bezKomentaru(SRC_KVIZ);
  const telo = (k.match(/function kreslitKartuHrace\([\s\S]*?\n  \}\r?\n/) || [""])[0];
  kontrola(/W = 1080, H = 1350/.test(telo), "kviz.js: karta hráče není na výšku 1080×1350");
  kontrola(/ilustraceCela\(c, img,/.test(telo) && !/[^a-zA-Z]ilustrace\(c, img,/.test(telo),
    "kviz.js: karta hráče kreslí ilustraci s ořezem místo celé (ilustraceCela)");
  const cela = (k.match(/function ilustraceCela\([\s\S]*?\n  \}\r?\n/) || [""])[0];
  kontrola(/var s = Math\.min\(maxW \/ img\.width, maxH \/ img\.height\)/.test(cela), "kviz.js: ilustraceCela neskládá obrázek celý (min, ne max)");
  kontrola(/\.kz-kartanahled \{[^}]*aspect-ratio: 4 \/ 5/.test(fs.readFileSync(path.join(process.cwd(), "quiz.css"), "utf8")),
    "quiz.css: náhled karty nemá poměr 4:5 jako karta");
  // „Obrázek s výsledky večera“ je jen pro pořadatele (?poradatel=1), hráčům se neukazuje.
  kontrola(/if \(poradatel\) sekce\.innerHTML \+= '<button[^']*id="kz-kartavecer"/.test(k),
    "kviz.js: odkaz „Obrázek s výsledky večera“ vidí i hráči, ne jen pořadatel");
  kontrola(/poradatel=1/.test(k) && /if \(vecer\) vecer\.addEventListener/.test(k), "kviz.js: přepínač pořadatele nebo ošetření chybějícího odkazu chybí");
  // Na počítači (bez sdílení souborů) jen tichý odkaz „Uložit obrázek“, hlavní zůstává „Na úvod“.
  kontrola(/\.kz-pochlub \+ button \{ margin-top: 34px/.test(fs.readFileSync(path.join(process.cwd(), "quiz.css"), "utf8")), "quiz.css: „Na úvod“ pod kartou nemá mezeru, když ustoupí sdílení");
  kontrola(/'<button type="button" class="kz-pinodkaz" id="kz-stahnout">(?:' \+ T\(")?Uložit obrázek(?:"\) \+ ")?<\/button>['"]/.test(k) && !/Stáhnout obrázek"\)/.test(k) &&
    /if \(domu && muze\) domu\.className = "qz-more"/.test(k),
    "kviz.js: na počítači je u karty zase velké tlačítko stažení místo tichého odkazu");
}

// Komparz (2026-12-09): náhoda odpovědí nesmí být „všechno nebo nic“. Holé FNV-1a dávalo
// sílu jen 0,31/0,75 a trefy 0 z 40 nebo 40 z 40. Počítá se tímtéž kódem jako server.
{
  const src = fs.readFileSync(path.join(process.cwd(), "functions", "_lib", "kviz-komparz.js"), "utf8");
  const vyber = re => (src.match(re) || [""])[0];
  const kod = vyber(/function hash\(s\) \{[\s\S]*?\n\}/) + "\n" + vyber(/function promichat\(h\) \{[\s\S]*?\n\}/) +
    "\n" + vyber(/const kostka = [^\n]*/) + "\nkostka;";
  let kostka = null;
  try { kostka = vm.runInNewContext(kod); } catch (e) { /* níž se ohlásí */ }
  kontrola(typeof kostka === "function", "kviz-komparz.js: chybí kostka/promichat pro odpovědi komparzu");
  kontrola(/0\.3 \+ 0\.45 \* kostka\(/.test(src) && /kostka\(k\.id \+ u \+ ':' \+ n\)/.test(src),
    "kviz-komparz.js: síla nebo trefa komparzu nejde přes promíchanou kostku");
  if (kostka) for (const kid of ["k202612092000", "k202612132000", "kdevkabc123"]) {
    const sily = [], tref = [];
    for (let i = 1; i <= 24; i++) {
      const u = "komparz-" + String(i).padStart(2, "0"), sila = 0.3 + 0.45 * kostka(kid + u);
      sily.push(sila);
      let t = 0; for (let n = 0; n < 40; n++) if (kostka(kid + u + ":" + n) < Math.min(0.92, sila - 0.04)) t++;
      tref.push(t);
    }
    kontrola(Math.min(...tref) >= 3 && Math.max(...tref) <= 37,
      "komparz " + kid + ": trefy všechno-nebo-nic (" + Math.min(...tref) + "–" + Math.max(...tref) + " z 40)");
    kontrola(Math.max(...sily) - Math.min(...sily) > 0.3 && new Set(sily.map(s => Math.round(s * 10))).size >= 4,
      "komparz " + kid + ": síla hráčů nepokrývá rozpětí 30–75 %");
  }
  kontrola(/user_id NOT LIKE 'komparz-%'"\)\.bind\(k\.id\)\.all\(\)\)\.results\) \{\s*if \(skore\[r\.user_id\] == null\) skore\[r\.user_id\] = 0;/.test(src),
    "kviz-komparz.js: přihlášení lidé bez odpovědi se nepočítají do stropu (komparz by hrál volně)");
}

// Odpovědi na e-maily z appky (2026-12-08): odesílatel kviz@ u Thinline schránku nemá, takže
// každé odeslání musí nést reply_to na adresu, která poštu přijímá — tutéž, kterou právní
// stránky uvádějí jako kontakt.
{
  const mail = bezKomentaru(fs.readFileSync(path.join(process.cwd(), "functions", "_lib", "mail.js"), "utf8"));
  const adresa = (mail.match(/const ODPOVEDI_NA = '([^']+)'/) || [])[1];
  const odeslani = mail.match(/JSON\.stringify\(\{ from: env\.MAIL_FROM[^}]*\}/g) || [];
  kontrola(odeslani.length >= 2 && odeslani.every(o => /reply_to: ODPOVEDI_NA/.test(o)),
    "mail.js: některé odeslání e-mailu nemá reply_to (odpověď by se vrátila jako nedoručitelná)");
  for (const f of ["podminky.html", "soukromi.html", "smazani-uctu.html"]) {
    const html = fs.readFileSync(path.join(process.cwd(), f), "utf8");
    kontrola(!!adresa && html.includes("mailto:" + adresa), "mail.js: odpovědi jdou na „" + adresa + "“, ale " + f + " uvádí jiný kontakt");
  }
}

// Pozvánka kamarádovi pod přihláškou (2026-11-09): je na úvodu, má sdílení a odkaz nese
// zdroj, jinak se nedá změřit, kolik lidí přivedla.
{
  const k = bezKomentaru(SRC_KVIZ);
  kontrola(/pozvatHtml\(\) \+/.test(k), "kviz.js: úvod kvízu nevykresluje pozvánku kamarádovi");
  kontrola(/"\/hra\?zdroj=pozvanka"/.test(k), "kviz.js: odkaz v pozvánce nenese ?zdroj=pozvanka");
  kontrola(/function pozvat\([\s\S]{0,600}navigator\.share/.test(k), "kviz.js: pozvánka nepoužívá navigator.share na telefonu");
}

// Živý kvíz 2026-12-08: JEDEN HLAS HOSTITELE (horní bublina po tipu a u odhalení mlčí,
// verdikt je v bublině pod odpověďmi), čitelné vysvětlení a ROZBOR KOLA v přestávce
// a po vyhlášení. Dvojí hlas a drobné písmo vytkla konzultace person i hráč.
{
  const k = bezKomentaru(SRC_KVIZ);
  const telo = jm => { const z = k.indexOf("function " + jm + "("); const kon = k.indexOf("\n  function ", z + 1); return z < 0 ? "" : k.slice(z, kon < 0 ? undefined : kon); };
  const odhaleni = telo("kresliOdhaleni"), tip = telo("odpovez");
  kontrola(/say\(""\)/.test(odhaleni) && !/say\(trefa/.test(odhaleni), "kviz.js: u odhalení zase mluví horní bublina (dva hlasy hostitele naráz)");
  kontrola(/qz-quipbox kz-hlas"><div class="qz-ht"><b>' \+ verdikt/.test(odhaleni), "kviz.js: verdikt není na začátku bubliny pod odpověďmi");
  kontrola(!/Tip odeslán/.test(tip) && /say\(""\)/.test(tip), "kviz.js: po tipu mluví horní bublina i řádek pod odpověďmi");
  kontrola(/zapisRozbor\(q\.n, q, null\)/.test(telo("kresliOtazku")) && /zapisRozbor\(a\.n, null, a\)/.test(odhaleni),
    "kviz.js: otázky a odhalení se během kola nesbírají do rozboru");
  kontrola(/id="kz-rozbor"/.test(telo("prestavka")) && /ukazRozbor\(kolo, poradiP\)/.test(telo("prestavka")), "kviz.js: přestávka nekreslí rozbor kola");
  kontrola(/id="kz-rozbor"/.test(telo("konec")) && /ukazRozbor\(/.test(telo("konec")), "kviz.js: vyhlášení nekreslí rozbor posledního kola");

  const esc = funkce("esc", {}, SRC_KVIZ), velke = funkce("velke", {}, SRC_KVIZ);
  const vysvetleni = funkce("vysvetleni", { esc }, SRC_KVIZ);
  const rozborHtml = funkce("rozborHtml", Object.assign({ esc, velke, vysvetleni }, jazykovyKontextKvizu("cs")), SRC_KVIZ);
  // Víc řádků vysvětlení = odrážky (hádanky s výběrem, hráč 2026-12-16: „ideálně v bodech“).
  const body = vysvetleni("První věc.\nDruhá věc.", "kz-revexpl");
  kontrola(/<ul class="kz-revexpl kz-odrazky"><li>První věc\.<\/li><li>Druhá věc\.<\/li><\/ul>/.test(body) && /^<p /.test(vysvetleni("Jen jedna.", "x")),
    "kviz.js: vysvětlení na víc řádků se nekreslí jako odrážky, nebo se odrážky dělají i z jednoho řádku");
  const h = rozborHtml(2, [
    { q: { id: "cz-q-a", v_kole: 1, question: "Otázka A?", options: ["Praha", "Brno", "Ostrava", "Plzeň"] },
      a: { correct_answer: "Praha", explanation: "Vysvětlení A.", more_fact: "Fakt A.", about: "Praze", ja: { pick: 0, correct: true } } },
    { q: { id: "cz-q-b", v_kole: 2, question: "Otázka B?", options: ["Ano", "ne <b>", "Snad", "Asi"] },
      a: { correct_answer: "Ano", explanation: "Vysvětlení B.", ja: { pick: 1, correct: false } } },
    { q: { id: "cz-q-c", v_kole: 3, question: "Otázka C?", options: ["X", "Y", "Z", "W"] },
      a: { correct_answer: "X", explanation: "", ja: null } },
    null,
  ]);
  kontrola(h.includes("Rozbor 2. kola") && h.includes("1 z 3 správně"), "rozborHtml: nadpis nebo souhrn nesedí", h.slice(0, 200));
  kontrola(/class="kz-revexpl">Vysvětlení A\./.test(h), "rozborHtml: vysvětlení není vidět rovnou (je schované nebo chybí)");
  kontrola(h.includes("Tvůj tip: Ne &lt;b&gt;"), "rozborHtml: tip není escapovaný nebo nezačíná velkým písmenem");
  kontrola(h.includes("Bez tipu") && h.includes("Více o Praze") && (h.match(/<article/g) || []).length === 3,
    "rozborHtml: chybí „Bez tipu“, „Více o…“ nebo nesedí počet karet");
  kontrola(rozborHtml(1, [null]) === "", "rozborHtml: prázdný rozbor má vrátit prázdný řetězec");

  const css = fs.readFileSync(path.join(process.cwd(), "quiz.css"), "utf8");
  // Pravidla jsou dvě (web a telefon) a hlídají se OBĚ: s jen prvním nálezem test přehlédl
  // zmenšení webového (ověřeno mutací), protože `\d+` na „12.5px“ nesedí a chytil se telefonní.
  const vel = [...css.matchAll(/\.kz-play \.qz-extra \.qz-expl, \.kz-play \.qz-expl \{ font-size: ([\d.]+)px/g)].map(m => +m[1]);
  kontrola(vel.length === 2 && vel.every(v => v >= 15), "quiz.css: vysvětlení v kvízu je zase drobné (" + vel.join(", ") + " px)");
}

// Každý obrázek z assets/, na který kviz.js odkazuje, musí existovat — jinak ho onerror
// tiše odstraní a karta zůstane bez ilustrace, aniž by si toho kdo všiml.
for (const m of bezKomentaru(SRC_KVIZ).matchAll(/assets\/[a-z0-9-]+\.(?:jpg|png)/g)) {
  kontrola(fs.existsSync(path.join(process.cwd(), m[0])), "kviz.js odkazuje na neexistující " + m[0]);
}

// ---- vysvětlení a tlačítka POD ILUSTRACÍ (2026-09-06) ----
// Přesun `.qz-frow` a `.qz-hl.points` z karty pod obrázek zkrátí kartu, a protože se rám
// řídí kartou, srazí se s ní i on — prázdno kolem ilustrace tím spadlo z 206 na 3 px na
// stranu. Drží to na čtyřech věcech, které se dají rozbít každá zvlášť, aniž by appka
// spadla (jen by se vrátily rozmazané pruhy), takže je hlídá test:
const SRC_CSS = fs.readFileSync(path.join(process.cwd(), "quiz.css"), "utf8");

// Registrace bez volby pásma (2026-09-15, přání hráče): nový profil je vždy Dospělí.
// Tlačítko čeká jen na souhlas, ne na pásmo.
{
  const bez = bezKomentaru(SRC_ONLINE);
  const zac = bez.indexOf("function renderAuth(");
  const auth = bez.slice(zac, bez.indexOf("\n  function ", zac + 10));
  kontrola(!/id="zk-bands"/.test(auth) && !/Kdo bude hrát/.test(auth),
    "registrace má zase volbu pásma „Kdo bude hrát?\"");
  kontrola(/var band = "dospeli";/.test(auth) && /\{ band: band, pin: pin/.test(auth),
    "registrace neposílá pásmo dospeli — server by profil bez pásma odmítl");
  kontrola(!/!band\b/.test(auth),
    "tlačítko Založit profil pořád čeká na výběr pásma, který už v registraci není");
}

// ONLINE SE NA PÁSMO NEPTÁ NIKDE (2026-09-25, přání hráče). Volba Puberťáci/Dospělí
// zmizela z Profilu, takže nesmí zůstat ani text, který na ni posílá — a to je přesně
// ta část, co se dá rozbít potichu: smazat dlaždice a zapomenout na uvítání v lobby
// vypadá funkčně, jen appka slibuje tlačítko, které nikde není. Hlídá se obojí zvlášť.
{
  const bez = bezKomentaru(SRC_ONLINE);
  kontrola(!/zk-accbands|zk-bandsave/.test(bez),
    "Profil má zase dlaždice pro výběr pásma");
  // Odznak s pásmem u přezdívky šel pryč hned za dlaždicemi: pojmenovával nastavení,
  // které se nedá měnit. Hlídá se i CSS — pravidlo bez jediného uživatele je přesně to,
  // na co appka doplatila 2026-09-04 u `.qz-a.locked` (hotový vzhled, nikdo ho nenasadil).
  kontrola(!/zk-idband/.test(bez) && !/\.zk-idband/.test(SRC_CSS),
    "odznak pásma u přezdívky (zk-idband) je zpátky, nebo po něm zbylo mrtvé CSS");
  kontrola(!/"\/auth\/band"/.test(bez),
    "online.js zase volá /auth/band — pásmo se z appky měnit nemá");
  kontrola(!/(zapnout|přepne\w*|přepíná) (si )?v Profilu/.test(bez),
    "nějaký text pořád posílá hráče přepnout si pásmo v Profilu, kde už žádná volba není");
}

// Obnova PINu po chybném přihlášení (2026-09-15, přání hráče): pod hláškou je odkaz
// na obnovu e-mailem a obnova si vezme už napsané jméno. A žádný minulý čas s rodem.
{
  const bez = bezKomentaru(SRC_ONLINE);
  const zac = bez.indexOf("function renderAuth(");
  const auth = bez.slice(zac, bez.indexOf("\n  function ", zac + 10));
  kontrola(/id="zk-errforgot"/.test(auth) && /Obnovit PIN e-mailem/.test(auth),
    "po chybném přihlášení chybí odkaz „Obnovit PIN e-mailem\"");
  kontrola(/zk-errforgot[\s\S]*renderForgot\([^)]*nick/.test(auth),
    "odkaz na obnovu PINu nepředává napsané jméno do renderForgot");
  const zacF = bez.indexOf("function renderForgot(");
  const forgot = bez.slice(zacF, bez.indexOf("\n  function ", zacF + 10));
  kontrola(/function renderForgot\(msg, hotovo, nick\)/.test(forgot) && /id="zk-fnick"[^>]*value="/.test(forgot),
    "renderForgot si neumí předvyplnit jméno");
  kontrola(!/Zapomněl jsem/.test(bez), "v online části je zase „Zapomněl jsem“ — minulý čas s rodem");
}

// Obecná pojistka proti minulému času s rodem v textech appky (2026-09-26). Kontroly výš
// hlídají jednotlivé věty, jenže při průchodu se našly další tři, které nehlídalo nic:
// „Vyhrál jsi!" (výsledek online hry), „Přišel jsi z odkazu" (obnova PINu) a „Co jsi hrál"
// (rozehrané hry). Hledá se „…l jsi" a „jsi …l" v kódu bez komentářů — komentáře ty
// staré věty schválně citují.
for (const [jmeno, src] of [["quiz.js", SRC], ["online.js", SRC_ONLINE], ["kviz.js", SRC_KVIZ]]) {
  const bez = bezKomentaru(src);
  // Konec slova hlídá lookahead, ne \b: `\b` v JS zná jen ASCII, takže v „přihlášený"
  // viděl hranici slova mezi „l" a „á" a hlásil „Jsi přihl" jako minulý čas.
  const P = "a-záčďéěíňóřšťúůýž";
  const nalez = bez.match(new RegExp("[" + P + "]{2,}la? jsi(?![" + P + "])|(?<![" + P + "])jsi [" + P + "]{2,}la?(?![" + P + "])", "i"));
  kontrola(!nalez, jmeno + " má v textu minulý čas s rodem: „" + (nalez && nalez[0]) + "“ — appka pohlaví hráče nezná");
}

// Délka párty (2026-09-15, přání hráče): Rychlá 5, Klasik 8, Maraton 12 kol. Výchozí je
// Klasik — jinak by nastavení otevřelo s žádnou volbou vybranou.
{
  const volby = /\[\["Rychlá",(\d+)\],\["Klasik",(\d+)\],\["Maraton",(\d+)\]\]/.exec(SRC);
  kontrola(volby && volby.slice(1).join(",") === "5,8,12",
    "délky párty nejsou Rychlá 5 / Klasik 8 / Maraton 12 kol");
  const vychozi = /totalRounds:(\d+)/.exec(SRC);
  kontrola(vychozi && vychozi[1] === "8", "výchozí délka párty není Klasik (8 kol)");
}

// Otáčení obrazovky v párty (2026-09-15, přání hráče): žádná automatika podle strany
// hráče a žádný přepínač v nastavení — jen tlačítko „Otoč obrazovku", které se ukáže
// výhradně na tabletu a každým stiskem otočí o čtvrt otáčky po směru hodinek.
{
  const bez = bezKomentaru(SRC);
  kontrola(!/Otáčet obrazovku/.test(bez) && !/data-opt="rotate"/.test(bez),
    "nastavení párty má zase přepínač otáčení obrazovky — hráč ho nechce");
  kontrola(!/manualRot|sideDeg|S\.rotate\b|SIDES/.test(bez),
    "vrátila se automatika otáčení k hráči (manualRot/sideDeg/S.rotate/SIDES) — otáčí se jen tlačítkem");

  const zac = SRC.indexOf("function topHtml(");
  const top = SRC.slice(zac, SRC.indexOf("\n  }", zac));
  kontrola(/class="qz-rotbtn"/.test(top) && /Otoč obrazovku/.test(top),
    "horní lišta párty nemá tlačítko „Otoč obrazovku\" (.qz-rotbtn)");
  const zacW = SRC.indexOf("function wireTop(");
  kontrola(/otocObrazovku/.test(SRC.slice(zacW, SRC.indexOf("\n  }", zacW))),
    "wireTop nenapojuje tlačítko na otocObrazovku");

  const zacO = SRC.indexOf("function otocObrazovku(");
  const srcO = SRC.slice(zacO, SRC.indexOf("\n", zacO));
  const S = { rot: 0 };
  const otoc = new Function("S", "applyRotation", srcO + "\nreturn otocObrazovku;")(S, () => {});
  const kroky = [];
  for (let i = 0; i < 5; i++) { otoc(); kroky.push(S.rot); }
  kontrola(kroky.join(",") === "90,180,270,0,90",
    "otocObrazovku netočí po čtvrtotáčkách dokola (vyšlo " + kroky.join(",") + ")");

  const zacN = SRC.indexOf("function next(");
  kontrola(!/S\.rot\s*=/.test(SRC.slice(zacN, SRC.indexOf("\n  }", zacN))),
    "next() mění S.rot — otočení se nemá měnit se změnou tahu, jen tlačítkem");

  // Tlačítko musí být mimo tablet SKRYTÉ: výchozí display:none a zobrazení jen v media
  // query s dotykem a minimální šířkou i výškou (výška vyřadí telefon naležato).
  const css = SRC_CSS.replace(/\/\*[\s\S]*?\*\//g, "");
  kontrola(/\.qz-rotbtn\s*\{[^}]*display:\s*none/.test(css),
    ".qz-rotbtn není ve výchozím stavu skryté — ukázalo by se i na počítači a telefonu");
  const mq = /@media\s*\(pointer:\s*coarse\)\s*and\s*\(min-width:\s*\d+px\)\s*and\s*\(min-height:\s*\d+px\)\s*\{\s*\.qz-rotbtn\s*\{[^}]*display:\s*inline-flex/.test(css);
  kontrola(mq, ".qz-rotbtn se neukazuje jen na tabletu (media query s pointer: coarse, min-width a min-height)");
}
{
  // Obal vzniká v `picframeHtml`, ne v `renderQuestion` — bere si ho přes `ZKPicframe.html`
  // i online část, takže obě půlky appky mají tutéž stavbu pravého sloupce (2026-09-06).
  const render = SRC.slice(SRC.indexOf("function picframeHtml"), SRC.indexOf("function picframeHtml") + 600);
  // Uvozovky v obou vzorech jsou schválně: mutace `qz-picwrapX` prošla, dokud se hledal
  // jen podřetězec — a to je přesně tvar, jakým se třída rozejde s CSS.
  kontrola(/class="qz-picwrap"/.test(render) && /id="qz-extra"/.test(render),
    "picframeHtml nekreslí obal .qz-picwrap s prázdným #qz-extra (rám a blok pod ním MUSÍ být v jednom obalu — dva řádky mřížky se 2026-09-06 zkoušely třikrát a pokaždé rozbily výšku rámu před odpovědí)");

  // Online část kreslí otázku vlastní funkcí a rám si bere přes `ZKPicframe`. Když se
  // přestane stěhovat, vrátí se jí rozmazané pruhy kolem ilustrace, zatímco offline
  // půlka bude v pořádku — a přesně takhle se ty dvě půlky 2026-09-03 už jednou rozešly.
  kontrola(/podObrazek/.test(SRC) && /podObrazek/.test(SRC_ONLINE),
    "online.js nestěhuje vysvětlení pod ilustraci přes ZKPicframe.podObrazek");

  for (const fn of ["answer", "timeoutReveal"]) {
    const zac = SRC.indexOf("function " + fn + "(");
    kontrola(/presunPodObrazek/.test(SRC.slice(zac, SRC.indexOf("\n  }", zac))),
      fn + "() nevolá presunPodObrazek — vysvětlení a tlačítka by zůstaly v kartě");
  }

  const presun = SRC.slice(SRC.indexOf("function presunPodObrazek"), SRC.indexOf("function presunPodObrazek") + 500);
  kontrola(/"\.qz-frow"/.test(presun) && /"\.qz-hl\.points"/.test(presun),
    "presunPodObrazek nestěhuje .qz-frow i .qz-hl.points");
  // Steal je akce pro DALŠÍHO hráče u stolu — patří k odpovědím, ne pod obrázek.
  kontrola(!/qz-steal/.test(presun), "presunPodObrazek sahá i na steal, ten má zůstat v kartě");

  // Past, na kterou jsem naletěl při stavbě: `.qz-extra:empty { display: none }` má stejnou
  // specificitu jako desktopové `.qz-picwrap > .qz-extra { display: flex }`, takže ho pozdější
  // pravidlo přebilo — prázdný blok si vzal `flex: 1` a rám se s ním o sloupec podělil
  // (naměřeno: rám 225 px proti kartě 454, glóbus srazený z 290 na 149).
  kontrola(/\.qz-picwrap\s*>\s*\.qz-extra:empty\s*\{[^}]*display:\s*none/.test(SRC_CSS),
    "quiz.css nemá `.qz-picwrap > .qz-extra:empty { display: none }` — prázdný blok ukrojí rámu půl sloupce");

  // Online souboj obal nemá (kreslí si otázku vlastní funkcí a bere jen ZKPicframe.html),
  // takže mu pravidlo pro PŘÍMÉHO potomka musí zůstat, jinak spadne mimo mřížku.
  kontrola(/\.qz-play\s*>\s*\.qz-picframe[^{]*\{[^}]*grid-area:\s*pic/.test(SRC_CSS.replace(/,\s*\n\s*/g, ", ")),
    "quiz.css ztratil pravidlo pro `.qz-play > .qz-picframe` — online souboj by přišel o rám v mřížce");
}

// ---- dopočítávání skóre (2026-09-07) ----
// Praporek se po odpovědi přetáčí ze starého skóre na nové (přání hráče). Animaci
// samotnou v prohlížeči bez zobrazené karty ověřit NEJDE — `requestAnimationFrame` tam
// neběží (past zapsaná 2026-09-03) — ale to podstatné se otestovat dá: že se číslo
// VŽDYCKY dopočítá přesně na cíl a že se v situacích, kdy animace nemá běžet, dosadí
// rovnou. Funkce se vytáhne ze zdroje a spustí ve `vm` s falešným rAF.
//
// CO SE OTESTOVAT NEDÁ (ověřeno mutací): že se zapisuje i POSLEDNÍ snímek. Náběh je
// kubický, takže cílová hodnota vyjde po zaokrouhlení už o snímek dřív — vynechání
// posledního zápisu se tedy na výsledku neprojeví nijak. Není to mezera v testu,
// je to vlastnost té křivky.
{
  function spust({ hidden = false, reduced = false, od, na, predpona = "", rafBezi = true }) {
    const zapsane = [];
    const el = { set textContent(v) { zapsane.push(String(v)); }, get textContent() { return zapsane[zapsane.length - 1]; } };
    let cas = 0;
    const casovace = [];
    const ctx = {
      window: { matchMedia: () => ({ matches: reduced }) },
      document: { visibilityState: hidden ? "hidden" : "visible" },
      performance: { now: () => cas },
      // Falešný rAF: posouvá čas po 100 ms, takže animace „doběhne" bez čekání.
      // `rafBezi: false` napodobuje odloženou kartu, kde se callback NIKDY nezavolá.
      requestAnimationFrame: fn => { if (!rafBezi) return; cas += 100; fn(cas); },
      setTimeout: fn => casovace.push(fn),
      Math,
      Number,
    };
    const f = funkce("animujCislo", ctx);
    f(el, od, na, 650, predpona);
    casovace.forEach(fn => fn());          // pojistka doběhne až po animaci, jako v prohlížeči
    return zapsane;
  }

  const bezneho = spust({ od: 0, na: 300 });
  kontrola(bezneho[bezneho.length - 1] === "300",
    "dopočítávání neskončilo přesně na cíli, ale na " + bezneho[bezneho.length - 1]);
  kontrola(bezneho.length > 2, "číslo se nedopočítává, jen se dosadí (kroků: " + bezneho.length + ")");
  kontrola(bezneho.every(v => Number(v) >= 0 && Number(v) <= 300),
    "mezikroky vyjely mimo rozsah: " + bezneho.join(","));

  kontrola(spust({ reduced: true, od: 0, na: 300 }).join() === "300",
    "při vypnutých animacích se má hodnota dosadit rovnou");
  kontrola(spust({ hidden: true, od: 0, na: 300 }).join() === "300",
    "ve skryté kartě (kde rAF neběží) se má hodnota dosadit rovnou, jinak tam zůstane stará");

  // NEJDŮLEŽITĚJŠÍ KONTROLA: animace je ozdoba, hodnota ne. Když `requestAnimationFrame`
  // neběží (odložená karta, úsporný režim), musí cílové číslo dosednout přes `setTimeout` —
  // jinak v praporku zůstane STARÝ počet bodů, zatímco vedle svítí zisk. Naměřeno
  // v prohlížeči, kde rAF nejel: praporek ukazoval 0 a vedle „+300".
  const bezRaf = spust({ od: 0, na: 300, rafBezi: false });
  kontrola(bezRaf[bezRaf.length - 1] === "300",
    "bez běžícího rAF zůstalo v praporku staré číslo (" + (bezRaf.join(",") || "nic se nezapsalo") + ")");

  const sPlus = spust({ od: 0, na: 120, predpona: "+" });
  kontrola(sPlus.every(v => v.startsWith("+")) && sPlus[sPlus.length - 1] === "+120",
    "znaménko plus se při přepisu čísla ztrácí, výsledek je " + sPlus[sPlus.length - 1]);
}

// ---- zablokovaná hlavní akce musí říct, co jí chybí (2026-09-07) ----
// Hráč nahlásil „proč nefunguje tlačítko Pokračuj?" — ono fungovalo, jen bylo `disabled`,
// dokud nevybral zemi, a appka to nikde neřekla. Týkalo se to všech čtyř výběrových
// obrazovek. Hlídá se, že každá z nich hlášku nastavuje: je to jednořádkové volání,
// které se při úpravě renderu snadno ztratí, a chybět bude zase potichu.
//
// CO TENHLE TEST NECHYTÍ (ověřeno mutací, ať to nikdo nepřeceňuje): některé obrazovky
// volají `hintAkce` DVAKRÁT — jednou při vykreslení a jednou po kliknutí — a zmizení
// jednoho z těch dvou volání test propustí. Je to hlídka proti ztrátě celé vazby,
// ne důkaz, že hláška naskočí ve všech stavech; to se dá ověřit jen v prohlížeči.
{
  // Okno kontroly je TĚLO funkce, ne pevný počet znaků. Dřív tu stály délky 3000/4000
  // a rozbily se, jakmile funkce povyrostla: 2026-09-08 odsunula zkratka na Česko volání
  // hintAkce v renderContinentPick za třítisící znak a test hlásil ztrátu hlášky, která
  // tam celou dobu byla. Falešný poplach vypadá stejně jako skutečná vada, takže je horší
  // než volnější hranice.
  //
  // Konec těla = další deklarace funkce se STEJNÝM NEBO MENŠÍM odsazením. Na odsazení
  // tu záleží: refreshStart je vnořená v renderStart (4 mezery), takže hledat jen
  // deklarace na nejvyšší úrovni by jí dalo okno až do konce souboru — a test by prošel
  // díky volání hintAkce v úplně jiné funkci.
  const telo = (jmeno) => {
    const zac = SRC.indexOf("function " + jmeno);
    if (zac < 0) return "";
    const odsaz = zac - SRC.lastIndexOf("\n", zac) - 1;
    const re = new RegExp("\\n {0," + odsaz + "}function ", "g");
    re.lastIndex = zac + 1;
    const konec = re.exec(SRC);
    return SRC.slice(zac, konec ? konec.index : SRC.length);
  };
  // Sólo start zůstal jediný, kdo hlášku váže na tlačítko: čeká tam na DVĚ různé volby
  // (pásmo a počet otázek), takže se text mění podle toho, co ještě chybí — podtitulek
  // pod nadpisem by musel být napsaný natvrdo pro oba stavy najednou.
  kontrola(/hintAkce\(/.test(telo("refreshStart")),
    "refreshStart nenastavuje hlášku u zablokovaného tlačítka — hráč se nedozví, na co se čeká");
  kontrola(/function hintAkce\(/.test(SRC), "chybí sdílená funkce hintAkce");

  // Tři výběrové obrazovky mají od 2026-09-08 návod jako podtitulek pod nadpisem
  // (.qz-pickhint), ne jako hlášku nad tlačítkem — proto na nich hintAkce není. Kontrola
  // tím ale nesmí zmizet: bez ní by se návod dal odstranit úplně a nikdo by si toho nevšiml.
  for (const jmeno of ["renderContinentPick", "renderCountryPick", "renderSectionPick"]) {
    kontrola(/class="qz-pickhint"/.test(telo(jmeno)),
      jmeno + " nevykresluje návod pod nadpisem (.qz-pickhint) — hráč se nedozví, na co se čeká");
  }
  {
    const t = telo("renderContinentPick");
    // Zmínka o Česku je součást návodu schválně: dlaždice Česko mezi kontinenty je
    // překvapení a bez té věty by zůstala nevysvětlená.
    kontrola(/qz-pickhint[\s\S]{0,200}Česko/.test(t),
      "návod pod nadpisem nezmiňuje zkratku na Česko");
    kontrola(/\.qz-pickhint\s*\{/.test(SRC_CSS),
      "chybí styl .qz-pickhint v quiz.css — návod by se vykreslil jako obyčejný odstavec");

    // Dlaždice Česko je jediná na téhle obrazovce s obrázkem zapsaným natvrdo (ostatní si
    // cestu skládají z id kontinentu), takže překlep v názvu se nikde neprojeví chybou —
    // jen tiše spadne na emoji fallback, a to je u Česka vlajková emoji, která se na
    // Windows kreslí jako písmena „CZ" (viz rozhodnutí 2026-07-23).
    // Kotvit se MUSÍ na `czTile`, ne na první `img:"assets/…"` ve funkci. První verze téhle
    // kontroly to nedělala a chytala dlaždici „Celý svět" (cont-world.jpg), takže procházela
    // i s rozbitým Českem. Odhalila to až mutace — sama o sobě svítila zeleně.
    const mImg = /const czTile[\s\S]{0,400}?img:"(assets\/[^"]+)"/.exec(t);
    kontrola(mImg && fs.existsSync(mImg[1]),
      "dlaždice Česko odkazuje na obrázek, který neexistuje" + (mImg ? ": " + mImg[1] : ""));
    kontrola(!mImg || !/country-cz/.test(mImg[1]),
      "dlaždice Česko používá vlajku country-cz.jpg — mezi malovanými scénami sousedů vyčnívá");
  }
}

// ---- appka nesmí za běhu sahat na cizí server (2026-09-06) ----
// Three.js se do téhle změny tahal z CDN — jediná externí věc, kterou appka načítala,
// a tím i jediné místo, kudy mohl cizí skript získat tatáž práva jako online.js (včetně
// přihlašovacího tokenu v localStorage). Teď leží v repu a CSP je čistě `self`. Obojí se
// dá omylem vrátit jedním řádkem, tak to hlídá test.
{
  const HTML = fs.readFileSync(path.join(process.cwd(), "hra.html"), "utf8");
  const HEADERS = fs.readFileSync(path.join(process.cwd(), "_headers"), "utf8");
  const cizi = (HTML.match(/(?:src|href)\s*=\s*["']https?:\/\/[^"']+/gi) || []);
  kontrola(cizi.length === 0,
    "hra.html načítá cizí zdroj: " + cizi.join(", ") + " — konvence je, že vše je součástí repa");

  const csp = (HEADERS.split("\n").find(l => /Content-Security-Policy:/i.test(l)) || "");
  kontrola(csp && !/https?:\/\//.test(csp.replace(/^\s*#.*/, "")),
    "CSP pouští cizí doménu — appka nemá za běhu chodit nikam ven");
  kontrola(/Strict-Transport-Security/i.test(HEADERS), "_headers nemá HSTS");
  kontrola(/Permissions-Policy/i.test(HEADERS), "_headers nemá Permissions-Policy");
  kontrola(fs.existsSync(path.join(process.cwd(), "assets", "three.min.js")),
    "assets/three.min.js chybí — glóbus by se nevykreslil vůbec");
}

// ---- právní stránky (2026-09-10) ----
// Tři statické stránky, které vyžaduje zákon i obchody. Hlídají se způsoby, jakými by
// potichu přestaly fungovat — každý z nich se v projektu u jiného souboru už stal:
// soubor chybí v seznamu build-public.js, takže se na web nedostane (2026-08-25);
// odkaz v appce vede na stránku, která neexistuje; plochá šipka místo malované (2026-09-03).
sekce("Právní stránky: existují, jdou na web a appka na ně odkazuje");
{
  const BUILD = fs.readFileSync(path.join("scripts", "build-public.js"), "utf8");
  const sezn = /const SOUBORY\s*=\s*\[([\s\S]*?)\]/.exec(BUILD);
  const vBuildu = sezn ? sezn[1] : "";
  for (const s of ["podminky", "soukromi", "smazani-uctu"]) {
    const soubor = s + ".html";
    const html = fs.existsSync(soubor) ? fs.readFileSync(soubor, "utf8") : "";
    kontrola(html, "chybí právní stránka " + soubor);
    // Uvozovky jsou součást vzoru: bez nich by prošel i "podminky.html.bak" (prefix, ne jméno).
    kontrola(vBuildu.includes('"' + soubor + '"'),
      soubor + " není v SOUBORY v build-public.js — na web se nedostane");
    kontrola(/<link rel="stylesheet" href="pravni\.css">/.test(html), soubor + " neodkazuje na pravni.css");
    kontrola(new RegExp('href="' + s + '" aria-current="page"').test(html),
      soubor + " nemá v navigaci označenou sebe jako aktuální stránku");
    kontrola(!/[←→]/.test(html.replace(/<!--[\s\S]*?-->/g, "")),
      soubor + " má plochou šipku místo malované");
  }
  kontrola(vBuildu.includes('"pravni.css"'),
    "pravni.css není v SOUBORY v build-public.js — stránky by na webu byly bez stylu");
  kontrola(/href="podminky"/.test(SRC_ONLINE) && /href="soukromi"/.test(SRC_ONLINE),
    "přihlášení v online.js neodkazuje na podmínky a ochranu údajů");
  kontrola(/href="smazani-uctu"/.test(SRC_ONLINE),
    "profil v online.js neodkazuje na stránku o smazání");
  kontrola(/href="soukromi"/.test(SRC), "rozcestník v quiz.js neodkazuje na ochranu údajů");
  {
    const MW = fs.readFileSync(path.join(process.cwd(), "functions", "_middleware.js"), "utf8");
    kontrola(/url[.]hostname !== STARA_ADRESA/.test(MW) && /STARA_ADRESA = .zemekviz[.]pages[.]dev./.test(MW),
      "middleware nepřesměrovává PŘESNĚ zemekviz.pages.dev (náhledy nasazení musí zůstat funkční)");
    kontrola(/url[.]pathname === .[/]sw[.]js./.test(MW) && /registration[.]unregister[(][)]/.test(MW),
      "stará adresa nesmí /sw.js přesměrovat — service worker se přes přesměrování neaktualizuje a zůstal by navždy");
    kontrola(/const jinam = presmerovani[(]request[)]/.test(MW), "onRequest nevolá presmerovani() — stará adresa by se nepřesměrovala");
  }
  kontrola(/<form class="zk-form" id="zk-authform"/.test(SRC_ONLINE) && /zk-authform"[)][.]addEventListener[(]"submit"/.test(SRC_ONLINE),
    "přihlášení není <form> se submit — správce hesel by jméno a PIN nenabídl uložit");
  kontrola(/nabidniUlozeni[(]nick, pin[)]/.test(SRC_ONLINE) && /new window[.]PasswordCredential/.test(SRC_ONLINE),
    "po přihlášení se prohlížeči nenabízí uložení jména a PINu (PasswordCredential)");
  kontrola(fs.existsSync(path.join(process.cwd(), "favicon.ico")) && vBuildu.includes('"favicon.ico"'),
    "favicon.ico chybí nebo není v SOUBORY — /favicon.ico by vracel SPA fallback (HTML) a záložka by neměla ikonu");
  for (const s of ["hra.html", "podminky.html", "soukromi.html", "smazani-uctu.html"])
    kontrola(/<link rel="icon" href="[/]favicon[.]ico([?]v=[0-9]+)?"/.test(fs.readFileSync(path.join(process.cwd(), s), "utf8")), s + " neodkazuje na favicon.ico");
  kontrola(/[.]qz-sec-confirm:has[(][.]qz-btn-start:not[(]:disabled[)][)] [{][^}]*position: sticky/.test(SRC_CSS),
    "Pokračuj na výběru zemí neplave u spodní hrany — při 23–56 dlaždicích je pod okrajem okna");
  kontrola(/[.]qz-sec-confirm [.]qz-btn-start [{] pointer-events: auto/.test(SRC_CSS),
    "plovoucí Pokračuj nemá pointer-events: auto — přechod pod ním by spolkl kliknutí i na tlačítko");
  kontrola(/[.]qz-scoreboard [{][^}]*display: grid/.test(SRC_CSS),
    "praporky hráčů v párty nejsou mřížka — flex-wrap roztáhne neúplný řádek (5 hráčů = 3 malé + 2 velké)");
  kontrola(/class="qz-scoreboard" style="--cols:/.test(SRC), "topHtml nenastavuje počet sloupců praporků (--cols)");
  kontrola(/href="smazani-uctu"/.test(SRC), "rozcestník v quiz.js neodkazuje na smazání profilu");
  kontrola(/class="qz-modesub">Tisíce otázek/.test(SRC), "rozcestník nemá podtitulek, který říká, o čem kvíz je");
}

// ---- PWA: manifest, service worker, ikony (2026-09-25) ----
// Podmínka pro zabalení do Google Play a zároveň první verze, kdy appka opravdu funguje
// offline. Hlídají se způsoby, jak by to potichu přestalo platit — appka by přitom
// vypadala v pořádku, protože service worker se registruje tiše a chyba se neprojeví:
//   · soubor chybí v SOUBORY v build-public.js, takže na web vůbec nedojde (2026-08-25),
//   · v předcache je cesta k souboru, který neexistuje (instalace ho tiše přeskočí),
//   · někdo nechá service worker cachovat /api/ a online hra začne podávat cizí data.
sekce("PWA: manifest, service worker a ikony");
{
  const BUILD = fs.readFileSync(path.join("scripts", "build-public.js"), "utf8");
  const sezn = /const SOUBORY\s*=\s*\[([\s\S]*?)\]/.exec(BUILD);
  const vBuildu = sezn ? sezn[1] : "";
  for (const s of ["manifest.json", "sw.js"]) {
    kontrola(fs.existsSync(s), "chybí " + s);
    kontrola(vBuildu.includes('"' + s + '"'),
      s + " není v SOUBORY v build-public.js — na web se nedostane");
  }

  const MAN = JSON.parse(fs.readFileSync("manifest.json", "utf8"));
  // `standalone` je to, co z webu dělá appku: bez něj se neotevře bez adresního řádku
  // a Play by ji bral jako obalený web.
  kontrola(MAN.display === "standalone", "manifest nemá display: standalone");
  for (const k of ["name", "short_name", "start_url", "scope", "background_color", "theme_color"]) {
    kontrola(MAN[k], "manifest nemá „" + k + "\"");
  }
  kontrola(MAN.name && MAN.name.includes("Cestokvíz"), "manifest nemá v názvu Cestokvíz");
  const ikony = MAN.icons || [];
  kontrola(ikony.some(i => i.sizes === "192x192"), "manifest nemá ikonu 192x192");
  kontrola(ikony.some(i => i.sizes === "512x512" && i.purpose !== "maskable"),
    "manifest nemá běžnou ikonu 512x512");
  // Bez maskable verze Android ikonu ořízne do svého tvaru a hrdinovi zmizí ruce a nohy.
  kontrola(ikony.some(i => i.purpose === "maskable"), "manifest nemá maskable ikonu");
  for (const i of ikony) {
    kontrola(fs.existsSync(i.src.replace(/^\//, "")), "manifest odkazuje na ikonu, která neexistuje: " + i.src);
  }

  const SRC_SW = fs.readFileSync("sw.js", "utf8");
  const bezSW = bezKomentaru(SRC_SW);
  // Předcache musí sedět na realitu. Instalace chybějící soubor jen přeskočí (schválně —
  // radši neúplná cache než žádná), takže překlep v cestě se nijak neprojeví, jen appka
  // offline tiše nepojede.
  const mSkor = /const SKORAPKA\s*=\s*\[([\s\S]*?)\];/.exec(bezSW);
  kontrola(mSkor, "v sw.js nejde najít seznam SKORAPKA");
  const cesty = mSkor ? [...mSkor[1].matchAll(/"([^"]+)"/g)].map(x => x[1]) : [];
  kontrola(cesty.length >= 5, "seznam SKORAPKA v sw.js je podezřele krátký");
  for (const p of cesty) {
    const soubor = p === "/hra" ? "hra.html" : p.replace(/^\//, "");
    kontrola(fs.existsSync(soubor), "sw.js chce předcachovat " + p + ", ale " + soubor + " neexistuje");
  }
  // Online hra stojí na /api/ a odpovědi jsou vázané na přihlášeného hráče i na stav
  // konkrétní partie — ze cache by podaly cizí data nebo rozbitou hru.
  kontrola(/pathname\.startsWith\("\/api\/"\)/.test(bezSW),
    "sw.js nemá výjimku pro /api/ — online hra by se cachovala");
  // Od v4 (2026-12-08) jde skořápka ZE SÍTĚ NEJDŘÍV, aby po nasazení naskočil nový kód hned
  // (stale-while-revalidate ho podával až napříště, 8. 12. dokonce až na třetí načtení).
  // Zápis do cache drží waitUntil a nová verze přebírá stránky hned (skipWaiting) —
  // jinak by na telefonu s trvale otevřenou kartou čekala neomezeně dlouho.
  kontrola(!/staleWhileRevalidate/.test(bezSW) && /\n  sitNejdriv\(e\);\n\}\);/.test(bezSW.replace(/\r/g, "")),
    "sw.js: skořápka nejde ze sítě nejdřív (vrátilo se stale-while-revalidate?)");
  const mSit = /function sitNejdriv\(e\) \{([\s\S]*?)\n\}/.exec(bezSW.replace(/\r/g, ""));
  kontrola(mSit && /fetch\(req, \{ cache: "no-cache" \}\)/.test(mSit[1]) && /e\.waitUntil\(/.test(mSit[1]),
    "sw.js: síť bez cache: \"no-cache\" (4h cache Cloudflaru) nebo zápis do cache bez waitUntil");
  kontrola(mSit && /const kopie = ulozitelna\(odpoved\) \? odpoved\.clone\(\)/.test(mSit[1]),
    "sw.js: kopie odpovědi pro cache se nedělá hned po příchodu (clone by selhal)");
  kontrola(/self\.skipWaiting\(\)/.test(bezSW) && /self\.clients\.claim\(\)/.test(bezSW),
    "sw.js: nová verze nepřebírá stránky hned (chybí skipWaiting nebo clients.claim)");

  const HRA = fs.readFileSync("hra.html", "utf8");
  // Po převzetí novou verzí se stránka jednou obnoví — ale jen když předtím nějaký service
  // worker byl, jen krátce po otevření a jen jednou (jinak smyčka nebo restart uprostřed hry).
  kontrola(/controllerchange/.test(HRA) && /if \(!mel \|\| Date\.now\(\) - t0 > 20000\) return;/.test(HRA) &&
    /sessionStorage\.getItem\("ck_sw_obnova"\)/.test(HRA),
    "hra.html: obnovení po převzetí novým service workerem chybí nebo nemá pojistky");
  kontrola(/<link rel="manifest"/.test(HRA), "hra.html neodkazuje na manifest");
  kontrola(/serviceWorker/.test(HRA) && /register\("\/sw\.js"\)/.test(HRA),
    "hra.html neregistruje service worker");
  kontrola(/<meta name="theme-color"/.test(HRA), "hra.html nemá theme-color");
}

// ---- výzvy podle přezdívky místo přátel (2026-09-26) ----
// Přátelé s kódem zmizeli a nahradily je výzvy. Hlídají se místa, kde by po nich
// zůstala stopa, která by potichu lhala nebo rozbila rozvržení:
//   · appka by volala endpoint, který už neexistuje,
//   · právní stránky by dál tvrdily, že ukládáme přátele a kód pro ně — a jejich vlastní
//     pravidlo říká, že každé tvrzení musí sedět na kód, jinak lžou,
//   · prázdný blok výzev v lobby by přidal mezeru a posunul „Hrát teď" dolů.
sekce("Výzvy podle přezdívky místo přátel");
{
  const bez = bezKomentaru(SRC_ONLINE);
  kontrola(!/["']\/friends["']/.test(bez), "online.js pořád volá /friends, který už neexistuje");
  kontrola(!/renderFriends/.test(bez), "online.js pořád obsahuje obrazovku přátel");
  kontrola(/function renderVyzvy\(/.test(bez), "online.js nemá obrazovku výzev");
  kontrola(/req\("\/challenge"/.test(bez), "online.js nevolá /challenge");
  kontrola(/utilTlacitko\("zk-vyzvy", "Výzvy"/.test(bez), "v lobby není dlaždice Výzvy");
  kontrola(!/"Přátelé"/.test(bez), "v online.js zůstal nápis Přátelé");

  // Odpověď na výzvy může dorazit, až hráč z lobby odešel. Kreslit do odpojeného DOMu
  // je přesně chyba, kvůli které appka 2026-08-30 padala (insertAdjacentHTML nad null).
  const soc = /function nactiSocialni\(\)\s*\{([\s\S]*?)\n  \}/.exec(bez);
  kontrola(soc && /querySelector\("#zk-social"\)/.test(soc[1]) && /if \(!kde/.test(soc[1]),
    "nactiSocialni nekontroluje, jestli #zk-social ještě existuje — spadne po odchodu z lobby");

  // Odmítnutá přezdívka (překlep) musí v poli zůstat. Obrazovka se po odeslání kreslí
  // celá znovu, takže bez předání hodnoty by se psala celá znovu kvůli jednomu písmenu.
  kontrola(/id="zk-vnick"[^\n]*value="'\s*\+\s*\n?\s*esc\(napsano/.test(bez),
    "pole přezdívky ve výzvách po chybě nevrací, co hráč napsal");
  kontrola(/renderVyzvy\([^;]*zPole \? nick : ""\)/.test(bez),
    "odmítnutá výzva z pole nepředá napsanou přezdívku zpět do obrazovky");

  // Prázdný blok výzev nesmí přidat mezeru do lobby (sloupec s gap: 18px).
  kontrola(/#zk-social:empty\s*\{\s*display:\s*none/.test(SRC_CSS),
    "prázdný #zk-social není skrytý — hráči bez výzev by se posunulo Hrát teď dolů");
  // Mrtvé CSS po přátelích. Pravidlo bez jediného uživatele je to, na co appka
  // doplatila 2026-09-04 u .qz-a.locked.
  kontrola(!/\.zk-code\b/.test(SRC_CSS) && !/\.zk-unfriend\b/.test(SRC_CSS),
    "po přátelích zůstalo mrtvé CSS (.zk-code nebo .zk-unfriend)");

  // Rozbor po hře (2026-09-26): karty s ilustrací, vysvětlení schované pod „Proč?".
  // Dřív odstavec na otázku s celým vysvětlením — u deseti otázek zeď textu.
  const rozbor = /var review = polozky\.map\(([\s\S]*?)\}\)\.join\(""\);/.exec(bez);
  kontrola(rozbor && /class="zk-rev /.test(rozbor[1]) && /img\/' \+ esc\(it\.id\)/.test(rozbor[1]),
    "rozbor po hře nekreslí karty s ilustrací");
  kontrola(rozbor && /<details class="zk-revwhy">/.test(rozbor[1]),
    "vysvětlení v rozboru není schované pod „Proč?“ — rozbor je zase zeď textu");
  kontrola(!/nestihl jsi|trefil|minul/.test(rozbor ? rozbor[1] : ""),
    "rozbor používá minulý čas s rodem (appka pohlaví hráče ani soupeře nezná)");
  const hraSrv = fs.readFileSync("functions/api/game/[id]/index.js", "utf8");
  kontrola(/id: q\.id/.test(hraSrv), "server neposílá v rozboru id otázky — ilustrace nemá z čeho vzniknout");
  kontrola(/\.zk-revlist\s*\{[^}]*text-align:\s*left/.test(SRC_CSS),
    "rozbor dědí vystředěný text z .qz-end — víceřádkový text na střed se čte špatně");

  // Online ilustrace se stahuje AŽ PO ODPOVĚDI (2026-09-26). Kreslí odpověď, takže
  // přednačtená by šla otevřít ze síťového provozu — u serverových otázek jediná cesta.
  kontrola(/window\.ZKPicframe\.html\(\{[\s\S]*?\}, true\)/.test(bez),
    "online rám ilustraci přednačítá — šla by otevřít dřív, než hráč odpoví");
  {
    const bezQ2 = bezKomentaru(SRC);
    kontrola(/odlozit \? "data-src" : "src"/.test(bezQ2), "ramHtml neumí odložit načtení ilustrace");
    const rv = bezQ2.slice(bezQ2.indexOf("function revealPic("), bezQ2.indexOf("function wirePic("));
    kontrola(/img\[data-src\]/.test(rv) && /im\.src=im\.getAttribute\("data-src"\)/.test(rv),
      "revealPic odloženou ilustraci nenačte — online by po odpovědi zůstal jen záložní rám");
  }

  // Odveta proti člověku je výzva (2026-09-26) — klient ji musí tak i zobrazit, ne čekat id hry.
  kontrola(/rr\.body && rr\.body\.challenge\) return renderVyzvy\(/.test(bez),
    "klient u odvety neumí výzvu — čekal by id hry, které server už neposílá");
  kontrola(!/odkazNaHru\([^)]*,/.test(bez), "odkazNaHru se zase volá se jménem soupeře — odveta patří do výzev");
  // join.js: do SKONČENÉ hry se nevstupuje. Přes HTTP to otestovat nejde (expirovaná hra
  // na odkaz vznikne až po 48 h), proto aspoň statická pojistka, že kontrola existuje
  // a stojí PŘED kapacitou, ale ZA větví `already` (hráč, co ve hře je, si výsledek zobrazí).
  const joinSrc = fs.readFileSync("functions/api/game/[id]/join.js", "utf8");
  const iAlready = joinSrc.indexOf("already: true"), iStatus = joinSrc.indexOf("game.status !== 'open'"),
        iKapacita = joinSrc.indexOf("players.results.length >= 2");
  kontrola(iStatus > iAlready && iStatus < iKapacita && iAlready > 0,
    "join.js nekontroluje, že hra ještě běží — do expirované hry by šlo vstoupit a hrát naprázdno");

  // Rozbor i v sólu, škole a párty (2026-09-26). Odpověď se zapisuje KLÍČEM podle pořadí
  // otázky, ne pushem: obnovená hra otevře tutéž otázku znovu (uloží se až s další)
  // a push by ji v rozboru zdvojil.
  const bezQ = bezKomentaru(SRC);
  const fnOd = (jmeno) => { const i = bezQ.indexOf("function " + jmeno + "("); return i < 0 ? "" : bezQ.slice(i, bezQ.indexOf("\n  function ", i + 10)); };
  kontrola(/zapisDoRozboru\(q, choice, correct, gold\)/.test(fnOd("answer")), "answer() nezapisuje odpověď do rozboru");
  kontrola(/zapisDoRozboru\(q, null/.test(fnOd("timeoutReveal")), "vypršený čas se do rozboru nezapisuje");
  kontrola(/S\.log\[pos\]\s*=/.test(fnOd("zapisDoRozboru")) && !/S\.log\.push/.test(bezQ),
    "rozbor se plní pushem — po obnovení rozehrané hry by se otázka zdvojila");
  kontrola(/log:S\.log/.test(fnOd("serializeState")), "rozehraná hra neukládá záznam pro rozbor");
  kontrola(/S\.log=Array\.isArray\(st\.log\)/.test(fnOd("resumeSave")), "obnovená hra neobnoví záznam pro rozbor");
  for (const f of ["startGame", "startSchool", "startParty"]) {
    kontrola(/S\.log=\[\]/.test(fnOd(f)), f + " nenuluje záznam — rozbor by ukázal i minulou hru");
  }
  kontrola(/rozborHtml\(\)/.test(fnOd("endGame")) && /rozborHtml\(\)/.test(fnOd("endCeremony")),
    "výsledek sóla nebo párty nemá rozbor");
  kontrola(/<details class="zk-revwhy">/.test(fnOd("rozborHtml")) && /img\/\$\{esc\(q\.id\)\}/.test(fnOd("rozborHtml")),
    "offline rozbor nemá ilustraci nebo vysvětlení pod „Proč?“");
  kontrola(!/Získal\(a\)/.test(bezQ), "výsledek sóla zase říká „Získal(a)“ — rod hráče appka nezná");

  for (const s of ["soukromi.html", "smazani-uctu.html", "podminky.html"]) {
    const text = fs.readFileSync(s, "utf8").replace(/<!--[\s\S]*?-->/g, "");
    kontrola(!/přátel|kód pro/i.test(text), s + " pořád mluví o přátelích nebo kódu pro ně");
  }
  const zasady = fs.readFileSync("soukromi.html", "utf8");
  kontrola(/výzv/i.test(zasady), "zásady ochrany údajů nezmiňují výzvy, které appka nově ukládá");
}

sekce("Náhled pro sdílení: značky v hlavičce, obrázek a dosazení adresy");
{
  // Proč se to hlídá: bez těchhle značek je sdílený odkaz holý text. Ztratí se snadno —
  // stačí přepsat hlavičku hra.html — a POZNÁ SE TO AŽ TÍM, že odkaz nemá náhled,
  // tedy nikdy při běžném testování appky.
  const HTML = fs.readFileSync("hra.html", "utf8");
  for (const znacka of ["og:title", "og:description", "og:image", "og:url", "og:type",
                        "twitter:card", "twitter:image"]) {
    // Uvozovka je součástí vzoru, jinak by "og:image" prošlo i díky "og:image:width".
    kontrola(HTML.includes('"' + znacka + '"'), "hra.html nemá značku " + znacka);
  }
  kontrola(/twitter:card"\s+content="summary_large_image"/.test(HTML),
    "twitter:card není summary_large_image — náhled by byl malý čtverec, ne obrázek");

  // Absolutní URL: relativní cestu scrapery neberou, takže náhled by zmizel.
  const ogImg = /og:image"\s+content="([^"]+)"/.exec(HTML);
  kontrola(ogImg && /^(\{\{WEB\}\}|https?:)/.test(ogImg[1]),
    "og:image nemá absolutní URL ani placeholder {{WEB}}");

  // Rozměry musí sedět na skutečný soubor, jinak si scraper obrázek ořízne jinak.
  const cesta = ogImg ? ogImg[1].replace("{{WEB}}/", "") : "";
  kontrola(cesta && fs.existsSync(cesta), "obrázek z og:image neexistuje: " + cesta);
  const w = /og:image:width"\s+content="(\d+)"/.exec(HTML);
  const h = /og:image:height"\s+content="(\d+)"/.exec(HTML);
  kontrola(w && h && +w[1] === 1200 && +h[1] === 630,
    "og:image nemá uvedené rozměry 1200x630");

  // Dosazení adresy musí být v buildu, jinak by se {{WEB}} dostal na web tak, jak je.
  const BUILD2 = fs.readFileSync(path.join("scripts", "build-public.js"), "utf8");
  kontrola(/const WEB\s*=\s*"https?:\/\/[^"]+"/.test(BUILD2),
    "build-public.js nemá konstantu WEB s adresou appky");
  // Hlídá KONKRÉTNÍ TVAR dosazení, ne pouhý výskyt "{{WEB}}" v souboru. Grep na výskyt
  // je slepý — ověřeno mutací: po odstranění nahrazení řetězec v kontrolní části zůstane
  // a kontrola projde. Cena je, že přepis implementace na jiný tvar test shodí; to je
  // schválně, protože tahle kontrola stojí mezi zapomenutým dosazením a odkazem bez náhledu.
  kontrola(/\.split\("\{\{WEB\}\}"\)\.join\(WEB\)|\.replaceAll\("\{\{WEB\}\}",\s*WEB\)/.test(BUILD2),
    "build-public.js nedosazuje {{WEB}} do HTML");
  kontrola(/zůstal nedosazený/.test(BUILD2),
    "build-public.js nekontroluje, že v dist nezůstal nedosazený {{WEB}}");

  // Obrázek musí jít ven. assets/ se kopíruje celá složka, takže stačí ověřit, že v ní je.
  kontrola(fs.existsSync(path.join("assets", "og-cestokviz.jpg")),
    "chybí assets/og-cestokviz.jpg");
}
// ---------------------------------------------------------------- rychlá hra (2026-10-07)
// Přání hráče: hrát jedním klepnutím z rozcestníku. Hlídá se, že tlačítko na rozcestníku
// je, je napojené, stahuje jen pár zemí (ne celý fond) a „Hrát znovu“ po ní losuje znovu.
{
  console.log("\nRychlá hra na rozcestníku");
  const Q = fs.readFileSync(path.join(process.cwd(), "quiz.js"), "utf8").replace(/\r\n/g, "\n");
  const pick = Q.slice(Q.indexOf("function renderModePick("), Q.indexOf("function beginPick("));
  kontrola(/id="qz-quick"/.test(pick), "rozcestník nemá tlačítko Rychlá hra (id=\"qz-quick\")");
  // Od 2026-10-13 je Rychlá hra karta (div role=button) s volbou pásma uvnitř.
  kontrola(/quick\.addEventListener\("click",[^\n]*rychlaHra\(quick\)/.test(pick) && /quick\.addEventListener\("keydown"/.test(pick),
    "karta Rychlá hra není napojená na rychlaHra() (klik i klávesnice)");
  kontrola(/qz-mode-quick" id="qz-quick" role="button" tabindex="0"/.test(pick), "karta Rychlá hra není ovladatelná klávesnicí (role/tabindex)");
  const rh = Q.slice(Q.indexOf("async function rychlaHra("), Q.indexOf("function startGame("));
  kontrola(/\.slice\(0,\s*RYCHLA_ZEMI\)/.test(rh) && /RYCHLA_ZEMI\s*=\s*\d+/.test(Q),
    "rychlaHra() nestahuje jen omezený počet zemí — na mobilu by čekala na celý fond");
  kontrola(/S\.rychla(?:\s*\|\|\s*S\.vyzva)?\)\s*rychlaHra\(/.test(Q), "„Hrát znovu“ po rychlé hře nelosuje nové země");

  // ---- Výzva kamarádovi (2026-10-13): odkaz nese otázky a skóre, kamarád hraje tytéž.
  {
    const ctx = { BAND_NAMES: { deti: "děti", starsi: "puberťáci", dospeli: "dospělí" }, btoa, atob, unescape, escape,
                  encodeURIComponent, decodeURIComponent, JSON, Math, Number, String, Array };
    const src = ["b64url", "zB64url", "kodVyzvy", "dekodujVyzvu"].map(f => {
      const i = Q.indexOf("function " + f + "(");
      let j = Q.indexOf("\n  function ", i + 10);
      const k = Q.indexOf("\n  async function ", i + 10);
      if (k > -1 && k < j) j = k;
      return Q.slice(i, j);
    }).join("\n");
    vm.createContext(ctx); vm.runInContext(src, ctx);
    const telo = jmeno => {
      const zac = Q.indexOf("function " + jmeno + "(");
      let h = 0, i = Q.indexOf("{", zac);
      for (; i < Q.length; i++) { if (Q[i] === "{") h++; else if (Q[i] === "}" && !--h) break; }
      return Q.slice(zac, i + 1);
    };
    const ids = ["se-a-prvni-na-svete", "cz-k-kral-hub"];
    const v = ctx.dekodujVyzvu(ctx.kodVyzvy(ids, 1, "Evžen", "starsi"));
    kontrola(v && JSON.stringify(v.q) === JSON.stringify(ids) && v.s === 1 && v.n === "Evžen" && v.b === "starsi",
      "výzva: odkaz se nerozbalí zpět na stejné otázky, skóre, jméno a pásmo", JSON.stringify(v));
    const kod = ctx.kodVyzvy(ids, 1, "Evžen", "starsi");
    kontrola(/^[A-Za-z0-9_-]+$/.test(kod), "výzva: kód odkazu obsahuje znaky, které do adresy nepatří", kod);
    const zly = ctx.dekodujVyzvu(ctx.kodVyzvy(["<script>", "ok-id"], 99, "x".repeat(80), "hacker"));
    kontrola(zly && zly.q.length === 1 && zly.s === 1 && zly.n.length === 20 && zly.b === "dospeli",
      "výzva: podvržený odkaz projde bez ořezání (id, skóre, jméno, pásmo)", JSON.stringify(zly));
    kontrola(ctx.dekodujVyzvu("nesmysl!!") === null, "výzva: poškozený odkaz nevrací null");
    kontrola(/_p\.get\("vyzva"\)/.test(Q) && /otevriVyzvu\(/.test(telo("open")), "open() neotevírá výzvu z odkazu ?vyzva=");
    kontrola(/S\.order\s*=\s*pevne\s*\|\|/.test(telo("startGame")), "startGame nepoužije pořadí otázek z výzvy");
    kontrola(/vyzva:\s*S\.vyzva/.test(telo("serializeState")) && /S\.vyzva\s*=\s*st\.vyzva/.test(telo("resumeSave")),
      "výzva se neukládá s rozehranou hrou — po obnovení by zmizelo srovnání");
    // Od vícejazyčnosti (2026-12-09) je hlavní číslo šablona T("<b>{spravne} z {n}</b> správně").
    kontrola(/<div class="qz-endscore">[^\n]*\{spravne\} z \{n\}<\/b> správně[^\n]*<\/div>/.test(telo("endGame")), "výsledek sóla neukazuje počet správných jako hlavní číslo");
    // Výzvu posílá i přijímá jen hráč s profilem (hráč 2026-10-13) a profil se zakládá
    // přímo v bloku výzvy (profilVeVyzve), ne na obrazovce ligy.
    const O = fs.readFileSync(path.join(process.cwd(), "online.js"), "utf8").replace(/\r\n/g, "\n");
    kontrola(/profilVeVyzve\(/.test(telo("otevriVyzvu")), "přijetí výzvy nechce profil (profilVeVyzve)");
    kontrola(/profilVeVyzve\(/.test(telo("endGame")), "poslání výzvy nechce profil (profilVeVyzve)");
    kontrola(/zalozNeboPrihlas:\s*zalozNeboPrihlas/.test(O) && /kdoJsem:\s*kdoJsem/.test(O), "online.js neexportuje zalozNeboPrihlas/kdoJsem");
    kontrola(/status === 409\) return req\("\/auth\/login"/.test(O), "známá přezdívka se v bloku výzvy nepřihlásí (chybí přechod 409 → login)");
    kontrola(!/qz-vyzvajm/.test(Q), "výsledek sóla má pořád volné pole na jméno místo přezdívky z profilu");
    // Online na rozcestníku (2026-10-13): dvě dlaždice místo lobby, lobby schované konstantou.
    const pick = telo("renderModePick");
    kontrola(/id="qz-mode-online"/.test(pick) && /id="qz-mode-parta"/.test(pick), "rozcestník nemá dlaždice Online souboj a Turnaj pro partu");
    kontrola(/doOnline\("hrat"\)/.test(pick) && /doOnline\("parta"\)/.test(pick), "online dlaždice nevedou rovnou do hry / do turnaje pro partu");
    kontrola(/data-kam="profil"/.test(pick), "přihlášený hráč nemá z rozcestníku cestu do Profilu (smazání účtu musí být dostupné)");
    kontrola(/var LOBBY_SKRYTE = true;/.test(O) && /if \(LOBBY_SKRYTE\)/.test(O), "lobby online části je zase vidět");
    kontrola(!/Světové lize/.test(telo("endGame")) && !/Světové lize/.test(telo("otevriVyzvu")),
      "výzva zase posílá hráče do Světové ligy (hráč: „nechci nikam odcházet“)");
  }
}
// RYCHLÁ HRA V REŽIMU ŽIVÉHO KVÍZU (2026-11-09). ~500 otázek je veřejně na webu, takže je
// kvíz nesmí nikdy vybrat; a hrají se jen otázky s ilustrací a bez dětských (hráč 9. 11.).
{
  const { hratelnaOffline } = require("./hratelne.js");
  const RH = JSON.parse(fs.readFileSync(path.join(process.cwd(), "data", "rychla-hra.json"), "utf8"));
  kontrola(RH.length >= 450 && RH.length <= 500, "rychlá hra: v data/rychla-hra.json není ~500 otázek", RH.length);
  kontrola(!RH.some(q => q.kids), "rychlá hra: je v ní dětská otázka");
  kontrola(RH.every(q => hratelnaOffline(q)), "rychlá hra: otázka bez ilustrace nebo serverová",
    RH.filter(q => !hratelnaOffline(q)).map(q => q.id).slice(0, 5));
  kontrola(!RH.some(q => q.irony_prompt || q.image_prompt), "rychlá hra: v klientských datech zůstaly prompty na obrázky (zbytečné kB)");
  kontrola(new Set(RH.map(q => q.cc)).size >= 50, "rychlá hra: otázky nejsou rozložené přes země");
  const SRV = bezKomentaru(fs.readFileSync(path.join(process.cwd(), "functions", "_lib", "kviz.js"), "utf8"));
  kontrola(/import \{ RYCHLA_HRA \} from '\.\/rychla-hra\.js'/.test(SRV) &&
    /kviz_pouzite\)\$\{BEZ_RYCHLE\}/.test(SRV), "server: vyberOtazky nevynechává otázky rychlé hry — byly by v kvízu předem známé");
  const srvIds = [...fs.readFileSync(path.join(process.cwd(), "functions", "_lib", "rychla-hra.js"), "utf8")
    .matchAll(/^  "([a-z0-9-]+)",$/gm)].map(m => m[1]);
  kontrola(RH.every(q => srvIds.includes(q.id)), "server nezná všechna id rychlé hry");
  const BP = fs.readFileSync(path.join(process.cwd(), "scripts", "build-public.js"), "utf8");
  kontrola(/const JEDNOTLIVE = \[[^\]]*"data\/rychla-hra\.json"/.test(BP), "build-public.js nenahrává data/rychla-hra.json na web");
  // Vícejazyčnost (2026-12-09): veřejné smí být jen překlady rychlé hry a hlášek, ne data/i18n
  // (překlady TAJNÝCH otázek živého kvízu jdou jen do D1).
  kontrola(/rychla-hra\.\$\{l\}\.json/.test(BP) && /fondy\.\$\{l\}\.json/.test(BP), "build-public.js nenahrává rychlou hru a hlášky v cizích jazycích");
  kontrola(!/data\/i18n/.test(BP.replace(/\/\/.*$/gm, "")), "build-public.js nesmí nahrát data/i18n (překlady tajných otázek kvízu)");
  const QQ = bezKomentaru(SRC);
  kontrola(/ZKKviz\.aktivni\) return rychlaHraKviz\(\)/.test(QQ), "rychlaHra v režimu kvízu nesahá po data/rychla-hra.json");
  kontrola(/fetch\("data\/rychla-hra\.json"\)/.test(QQ), "rychlaHraKviz nestahuje data/rychla-hra.json");
  kontrola(/window\.ZKHra = \{ rychla:/.test(QQ), "quiz.js neexportuje ZKHra.rychla pro úvod kvízu");
  kontrola(/const vyzvaBox = kviz \? kvizBox/.test(QQ), "výsledek rychlé hry v režimu kvízu nabízí výzvu (odkaz by otevřel úvod, ne tytéž otázky)");
  const KK = bezKomentaru(SRC_KVIZ);
  kontrola(/rychlaHtml\(k\) \+/.test(KK) && /window\.ZKHra\.rychla\(rh\)/.test(KK), "úvod kvízu nemá kartu rychlé hry");
  kontrola(/pristi: function/.test(KK), "kviz.js neexportuje pristi() pro výsledek rychlé hry");
}

// KOMPARZ — falešní hráči prvních večerů (2026-11-09). Chování ověřuje `npm run test:komparz`
// proti serveru; tady jen, že je všude napojený a že pojistka „titul je vždycky lidský“ nezmizela.
{
  const lib = (f) => bezKomentaru(fs.readFileSync(path.join(process.cwd(), "functions", ...f.split("/")), "utf8"));
  const KZ = lib("_lib/kviz-komparz.js");
  // Od 2026-12-10 má každý z komparzu vlastní strop (60–97 % nejlepšího člověka, nouzově
  // společný). Oba jsou ostře pod člověkem, takže pojistka platí dál.
  kontrola(/Math\.floor\(strop \* \(0\.6 \+ 0\.37 \*/.test(KZ) && /ted === 0 && BASE_POINTS >= horni\) horni = strop;/.test(KZ) &&
    /if \(ted \+ body >= horni\) \{ trefa = false; body = 0; \}/.test(KZ),
    "komparz: chybí pojistka, že falešný hráč nikdy nedožene nejlepšího skutečného");
  // Denní limit čtení D1 je za CELÝ účet (2026-12-10: zátěžový test ho vyčerpal a shodil produkci).
  // MAX přes LIKE 'komparz-%' četl při každém volání všechny odpovědi večera.
  kontrola(!/MAX\(q_index\)[^;]*LIKE 'komparz-%'/.test(KZ) && /const dopocitano = new Map\(\)/.test(KZ),
    "komparz: zjišťování dopočítaných otázek zase čte celý večer (LIKE místo primárního klíče) nebo chybí paměť");
  kontrola(/export const KOMPARZ_VECERU = 4;/.test(KZ), "komparz: není omezený na první 4 večery");
  kontrola(/is_bot, created_at\)/.test(KZ) && /'dospeli', 1,/.test(KZ), "komparz: účty nemají is_bot = 1 (šlo by se jimi přihlásit)");
  for (const [f, co] of [["api/kviz/index.js", "doplnKomparz"], ["api/kviz/index.js", "doplnOdpovedi"],
    ["api/kviz/[id]/prihlasit.js", "doplnKomparz"], ["api/kviz/[id]/odhaleni/[n].js", "doplnOdpovedi"],
    ["api/kviz/[id]/poradi.js", "doplnOdpovedi"], ["api/kviz/[id]/karta.js", "doplnOdpovedi"]])
    kontrola(new RegExp("await " + co + "\\(env").test(lib(f)), "komparz: " + f + " nevolá " + co);
  kontrola(/h\.zdroj = 'komparz', h\.prihlasen_at\) AS poradi/.test(lib("_lib/kviz.js")),
    "pořadí: při shodě bodů není skutečný hráč před komparzem");
  kontrola(!/pridavek|PRIDAVEK/.test(bezKomentaru(SRC_KVIZ)), "kviz.js: zase přičítá počet v prohlížeči (komparz je na serveru)");
}


// ŽIVÝ KVÍZ — nálezy person 2026-12-10: vteřiny číslem, „Odesílám…“, posun k „Další otázka“
// na telefonu, úspěšnost v rozboru, zarovnání odhalené odpovědi, nízký rám na telefonu.
{
  const css = fs.readFileSync(path.join(process.cwd(), "quiz.css"), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
  kontrola(/id="kz-sec"/.test(SRC_KVIZ) && /sec\.textContent = Math\.max\(0, Math\.ceil\(zbyva \/ 1000\)\)/.test(SRC_KVIZ),
    "kvíz: u otázky chybí odpočet vteřin číslem");
  kontrola(/zamkni\(T\("Odesílám…"\)\)/.test(SRC_KVIZ), "kvíz: po kliknutí chybí stav „Odesílám…“");
  kontrola(/max-width: 767px\)"\)\.matches[\s\S]{0,900}scrollIntoView\(\{ block: "end"/.test(SRC_KVIZ),
    "kvíz: na telefonu se po odpovědi neposune k „Další otázka“");
  kontrola(/var u = uspesnost && uspesnost\[n\]/.test(SRC_KVIZ) && !/vezmi\("\/odhaleni\/"\)\]\)[\s\S]{0,40}maA/.test(SRC_KVIZ) && /T\("Trefilo \{p\} % hráčů"/.test(SRC_KVIZ),
    "kvíz: rozbor neukazuje úspěšnost otázky");
  kontrola(/\.qz-play \.qz-ans \.qz-a\.locked \{[^}]*align-items: flex-start/.test(css),
    "odhalená odpověď skáče na střed (.qz-a.locked bez align-items: flex-start)");
  // Velká vlajka místo glóbu u otázky, v klidu (hráč 2026-12-13). Otázka na vlajku ji skryje.
  kontrola(/\$\{vlajkaHtml\(q, country, section\)\}/.test(SRC) && /\.qz-vlajka img \{/.test(css)
    && !/\.qz-vlajka[^{]*\{[^}]*animation/.test(css) && !/flagpin|globeflag|qz-medal/.test(SRC + css),
    "quiz.js/css: u otázky chybí velká vlajka, hýbe se, nebo se vrátil glóbus");
  const tajne = new RegExp((SRC.match(/PTA_SE_NA_VLAJKU = \/(.*?)\/i;/) || [0, "^$"])[1], "i");
  for (const t of ["Kolik pruhů má malajsijská vlajka?", "Co je na vietnamské vlajce?", "Jaké barvy mají vlajky?", "What is on the flag?", "Welche Flagge hat"])
    kontrola(tajne.test(t), "vlajka by prozradila odpověď: " + t);
  // Výjimky smí jen otázky, které se na vzhled vlajky neptají (2026-12-17). Kdo by sem přidal
  // otázku na barvy nebo znak, tenhle seznam zakázaných ho chytí.
  const nevadi = ((SRC.match(/VLAJKA_NEVADI = new Set\(\[([\s\S]*?)\]\)/) || [0, ""])[1].match(/"[^"]+"/g) || []).map(s => s.slice(1, -1));
  kontrola(nevadi.length > 0 && !nevadi.some(id => (id !== "ua-k-vlajka" && /-k-(vlajka|flag)(-barvy|-colors|-poradi-pruhu|-pocet-barev)?$/.test(id)) || ["my-t-vlajka", "sa-t-den-vlajky", "sa-q-podoba-vlajky", "bg-q-shopska"].includes(id)),
    "vlajka by prozradila odpověď: ve výjimkách VLAJKA_NEVADI je otázka na vzhled vlajky");
  kontrola(/question: q\.question \}, true\)/.test(SRC_KVIZ) && /question: q\.question,\s*\}, true\)/.test(SRC_ONLINE),
    "kvíz nebo online neposílá do rámu text otázky, takže by vlajka prozradila odpověď");
  kontrola(/\.kz-play \.qz-picframe:not\(\.revealed\) \{[^}]*height: 120px/.test(css),
    "kvíz: rám u otázky na telefonu není nízký");

  // VÝSLEDEK DENNÍ DESÍTKY (hráč 2026-12-15): kostičky mají čísla a vedou na otázku, přehled
  // se nejmenuje „Rozbor“, bublina hostitele neleží přes datum a výzva k přihlášení láká.
  kontrola(/class="dn-tecky" role="group"/.test(SRC_KVIZ) && /data-n="' \+ \(i \+ 1\)/.test(SRC_KVIZ)
    && /#dn-q-" \+ b\.dataset\.n/.test(SRC_KVIZ) && /id="dn-q-' \+ \(i \+ 1\)/.test(SRC_KVIZ),
    "výsledek dne: kostičky nemají číslo nebo nevedou na otázku");
  kontrola(/denni \? T\("Dnešní otázky a odpovědi"\)/.test(SRC_KVIZ), "výsledek dne: přehled otázek se zase jmenuje Rozbor");
  kontrola(/\.qz-shell:has\(\.dn-vysledek\) > \.qz-host \{ display: none; \}/.test(css),
    "výsledek dne: hostitel s bublinou je zase vidět (hráč 16. 12. ho sundal)");
  kontrola(/dn-ulozobr/.test(SRC_KVIZ) && /dn-ulozmisto/.test(SRC_KVIZ) && !/dn-vyhody/.test(SRC_KVIZ)
    && /\.kz-karta\.dn-ulozit \{[^}]*flex-direction: column/.test(css),
    "výsledek dne: výzva k přihlášení přišla o obrázek nebo místo, vrátily se štítky důvodů (hráč 17. 12.: „evokuje to, že je to klikací“), nebo se karta rozjela do řádku");
  kontrola(/var mojeKarta = !d\.host \? '<section/.test(SRC_KVIZ) && !/dn-misto/.test(SRC_KVIZ),
    "výsledek dne: přihlášený přišel o kartu s obrázkem (hráč 17. 12., mimo pořadí 19. 12.), nebo se místo ukazuje dvakrát");
  // Potvrzení po přihlášení (hráč 18. 12.: „nikde jsem to z toho nepoznal“): každá cesta k tokenu ho musí ohlásit.
  kontrola((SRC_KVIZ.match(/ulozToken\([^)]*\); cerstve = "(?:zpet|novy)";/g) || []).length === (SRC_KVIZ.match(/ulozToken\((?!t\))/g) || []).length,
    "přihlášení: některá cesta uloží token, ale neukáže okno, že se přihlášení povedlo");
  kontrola((SRC_KVIZ.match(/vitejOkno\((?:true|false)\)/g) || []).length === 3, "přihlášení: okno s potvrzením chybí na úvodu, u výsledku nebo v profilu");
  {
    const telo = SRC_KVIZ.slice(SRC_KVIZ.indexOf("function okno("), SRC_KVIZ.indexOf("function procPrihlasit"));
    const css = fs.readFileSync(path.join(__dirname, "..", "quiz.css"), "utf8");
    const pravidlo = (css.match(/#quiz-root :focus-visible \{([^}]*)\}/) || [])[1] || "border-radius";
    kontrola(/\bov\.tabIndex = -1/.test(telo) && /\n\s*ov\.focus\(/.test(telo) && !/qz-cardclose"\)\)\.focus/.test(telo),
      "okno po otevření dává fokus tlačítku, to pak vypadá jinak než ostatní (rámeček pro klávesnici)");
    kontrola(!/border-radius/.test(pravidlo), "rámeček pro klávesnici mění zaoblení tlačítek");
  }
  kontrola(/id="dn-proc"/.test(SRC_KVIZ) && /function procPrihlasit()/.test(SRC_KVIZ) && /Escape/.test(SRC_KVIZ.slice(SRC_KVIZ.indexOf("function okno("), SRC_KVIZ.indexOf("function procPrihlasit"))),
    "úvod: zmizelo „i“ s důvody přihlášení (hráč 17. 12.) nebo okno nejde zavřít Escapem");
  kontrola(SRC_KVIZ.includes('(dohrano ? rychlaDenniHtml() : "")')
    && /'<\/button><\/div><div id="kz-poradi"><\/div><\/section>' \+\s*rychlaDenniHtml\(\)/.test(SRC_KVIZ),
    "denní desítka: rychlá hra po dohrání zmizela, nebo se nabízí i před dohráním (hráč 17. 12.)");
  kontrola(/\.dn-rozbor \.zk-rev \{[^}]*grid-template-columns: minmax\(0, 1fr\);/.test(css),
    "výsledek dne: obrázek v přehledu otázek už není přes celou šířku nad textem");

  // Výsledek dne nesmí prozradit, že hrálo málo lidí (hráč 2026-12-16: „aby člověk neměl pocit,
  // že hraje sám“). Pod deseti hráči se mluví jen o správných odpovědích, nikdy o počtu.
  {
    const ts = SRC_KVIZ.slice(SRC_KVIZ.indexOf("function srovnani("), SRC_KVIZ.indexOf("function vysledekDne("));
    kontrola(!/První dnešní výsledek|není koho porazit|dalšího hráče|dalších hráčů/.test(bezKomentaru(SRC_KVIZ)),
      "výsledek dne zase prozrazuje, že hrálo málo lidí (první výsledek / z N dalších hráčů)");
    kontrola(/var MALO_HRACU = 10;/.test(SRC_KVIZ) && /ja\.pocet < MALO_HRACU/.test(ts) && !/ja\.horsich/.test(ts),
      "výsledek dne: srovnání s ostatními se ukazuje i při malém počtu hráčů");
  }

  // OBRÁZKOVÁ OTÁZKA (pilot 2026-12-15): obrázek je zadání, vlajka přijde až po odpovědi.
  const obrId = new RegExp((SRC.match(/const jeObrazkova = q => \/(.*?)\/\.test/) || [0, "^$"])[1]);
  kontrola(obrId.test("gb-o-kamenny-kruh") && !obrId.test("gb-q-stonehenge") && !obrId.test("cz-k-o-necem"),
    "jeObrazkova nepozná id obrázkové otázky, nebo bere i běžné");
  const ram = SRC.slice(SRC.indexOf("function ramHtml("), SRC.indexOf("window.ZKGlobe"));
  const obrVetev = ram.slice(0, ram.indexOf("const zdroj"));
  kontrola(/if \(jeObrazkova\(q\)\)/.test(obrVetev) && /class="qz-obr" src="img\//.test(obrVetev) && !/data-src/.test(obrVetev),
    "obrázková otázka nemá obrázek u zadání, nebo se stahuje až po odpovědi");
  // Obrázek zůstává i po odpovědi a vlajka ho nestřídá (hráč 2026-12-15).
  kontrola(!/vlajkaHtml/.test(obrVetev) && !/\.qz-picframe\.obr[^{]*\.qz-obr \{[^}]*opacity: 0/.test(css),
    "obrázková otázka: obrázek po odpovědi mizí nebo ho střídá vlajka");
  kontrola(/\.qz-play:has\(\.qz-picframe\.obr:not\(\.revealed\)\) \.qz-misto\.qz-misto \{[^}]*display: none/.test(css),
    "obrázková otázka: karta ukazuje zemi už u otázky (u „Ve které zemi…?“ je to odpověď)");
  // Na 768–899 px je rám jinak pod kartou; obrázková otázka ho musí mít nad odpověďmi.
  kontrola(/\(min-width: 768px\) and \(max-width: 899px\) \{\s*\.qz-play:has\(\.qz-picframe\.obr\) \{ display: flex; flex-direction: column; \}[\s\S]{0,500}\.qz-picframe \{ order: 2; \}[\s\S]{0,120}\.qz-box \{ order: 3; \}/.test(css),
    "obrázková otázka: na tabletu je obrázek až pod odpověďmi");
  // Server: stejné pravidlo pro id; skladba dne je 6 klasických + 3 obrázkové + 1 výběr
  // (chování hlídá test:pool, tady jen to, že obrázkové mají v seznamu kandidátů přednost).
  const denniSrc = fs.readFileSync(path.join(process.cwd(), "functions/_lib/denni.js"), "utf8");
  kontrola(/const OBRAZKOVA = '\[a-z\]\[a-z\]-o-\*'/.test(denniSrc) && /NEJVYS = \{ vyber: 1, obr: 3 \}/.test(denniSrc)
    && /sestav\(\[\.\.\.v\.results, \.\.\.o\.results, \.\.\.k\.results\]\)/.test(denniSrc),
    "denní desítka: obrázkové otázky nemají přednost, nebo se změnil jejich počet na den");
  // Každá obrázková otázka má svůj obrázek a id neprozrazuje odpověď (hlídá i validate).
  const QD = path.join(process.cwd(), "data/questions");
  const obrazkove = fs.readdirSync(QD).flatMap(f => JSON.parse(fs.readFileSync(path.join(QD, f), "utf8"))).filter(q => obrId.test(q.id));
  kontrola(obrazkove.length >= 10, "pilot obrázkových otázek zmizel z dat", "nalezeno " + obrazkove.length);
  for (const q of obrazkove) {
    kontrola(fs.existsSync(path.join(process.cwd(), "img", q.id + ".jpg")), "obrázková otázka bez obrázku: " + q.id);
    kontrola(!q.kids && q.online_only !== true, "obrázková otázka je dětská nebo serverová: " + q.id);
  }
}


// ŽIVÝ KVÍZ — dle vlastního uvážení 2026-12-10: jiné pořadí otázek pro každého hráče (proti
// napovídání „trojka je C“), vypínač upozornění a stav běžícího večera místo „Začínáme“.
{
  const K = { id: "k202612132000", na_kolo: 10, pocet_otazek: 40 };
  const poradi = (nick, i) => funkce("poradiKola", { K, data: { ja: nick } }, SRC_KVIZ)(i);
  const a = poradi("Eva", 1), a2 = poradi("Eva", 1), b = poradi("Pepa", 1);
  kontrola(a.slice().sort((x, y) => x - y).join() === "10,11,12,13,14,15,16,17,18,19",
    "poradiKola: kolo nemá přesně své otázky", a.join());
  kontrola(a.join() === a2.join(), "poradiKola: pořadí není pro hráče stálé (po obnovení stránky by se změnilo)");
  kontrola(a.join() !== b.join(), "poradiKola: dva hráči mají stejné pořadí otázek");
  let stejne = 0;
  for (let i = 0; i < 20; i++) { const x = poradi("Hrac" + i, 0), y = poradi("Hrac" + (i + 20), 0); if (x[0] === y[0]) stejne++; }
  kontrola(stejne <= 8, "poradiKola: první otázka se u různých hráčů shoduje příliš často (" + stejne + " z 20)");
  kontrola(/function hrajKolo\(i\) \{\s*var ns = poradiKola\(i\)/.test(SRC_KVIZ), "hrajKolo: nejde podle hráčova pořadí");
  kontrola(/function upozorni\(nadpis, text\) \{\s*if \(vypnuto\(\)\) return;/.test(SRC_KVIZ) &&
    /odberHotov \|\| vypnuto\(\)/.test(SRC_KVIZ) && /id="kz-upozorneni-vyp"/.test(SRC_KVIZ) && /zrusOdber\(\)/.test(SRC_KVIZ),
    "upozornění: chybí vypínač nebo ho zvonek/odběr nerespektuje");
  kontrola(fs.readFileSync(path.join(process.cwd(), "soukromi.html"), "utf8").includes("kz_upozorneni_vyp"),
    "soukromi.html: chybí klíč kz_upozorneni_vyp");
  kontrola(!/T\("Začínáme"\)/.test(SRC_KVIZ.slice(SRC_KVIZ.indexOf("function stavVecera"), SRC_KVIZ.indexOf("function odpocetText"))) &&
    /esc\(stavVecera\(k\)\)/.test(SRC_KVIZ), "úvod: u běžícího večera se neukazuje stav kola");
}

// ------------------------------------------------------------------ výběr z více možností
// (2026-12-15) Obrázková hádanka s deseti dlaždicemi. Databáze se kvůli ní neměnila, takže
// všechno stojí na třech dohodách, které nic jiného nehlídá: otázka se pozná podle počtu
// špatných možností, pořadí je objekt { k, p } a odpověď hráče bitová maska.
{
  console.log("\nVýběr z více možností");
  const srv = fs.readFileSync(path.join(process.cwd(), "functions/_lib/denni.js"), "utf8").replace(/\r\n/g, "\n");
  const od = srv.indexOf("export const ODDELOVAC"), po = srv.indexOf("export const limitS");
  kontrola(od > 0 && po > od, "denni.js: nenašel jsem blok funkcí výběru");
  const blok = srv.slice(od, po).replace(/export /g, "");
  const V = new Function("optionsFor",
    blok + "; return { ODDELOVAC, vyberZ, jeVyber, poradiVyberu, moznosti, spravneIndexy, tipyZMasky };")(
    (q, order) => { const d = JSON.parse(q.distractors); return order.map(s => (s === 0 ? q.answer : d[s - 1])); });

  const bezna = { answer: "A", distractors: JSON.stringify(["b", "c", "d"]) };
  const hadanka = { answer: ["A1", "A2, s čárkou", "A3"].join(V.ODDELOVAC), distractors: JSON.stringify(["n1", "n2", "n3", "n4"]) };
  kontrola(V.vyberZ(bezna) === null, "běžná otázka se třemi distraktory se nesmí brát jako výběr");
  const v = V.vyberZ(hadanka);
  kontrola(v && v.ano.length === 3 && v.ano[1] === "A2, s čárkou" && v.ne.length === 4, "výběr se nerozložil na správné a špatné (čárka v názvu nesmí dělit)");
  kontrola(!V.jeVyber([0, 1, 2, 3]) && V.jeVyber({ k: 3, p: [0] }), "jeVyber: pole je běžná otázka, objekt výběr");
  kontrola(JSON.stringify(V.moznosti(bezna, [1, 0, 2, 3])) === '["b","A","c","d"]', "moznosti: běžná otázka se musí skládat jako dřív");

  for (let pokus = 0; pokus < 50; pokus++) {
    const order = V.poradiVyberu(3, 7);
    const m = V.moznosti(hadanka, order), spravne = V.spravneIndexy(order);
    if (order.k !== 3 || order.p.slice().sort().join() !== "0,1,2,3,4,5,6") { kontrola(false, "poradiVyberu není permutace 0..6"); break; }
    if (spravne.length !== 3 || spravne.some(i => !v.ano.includes(m[i])) || m.filter(x => v.ano.includes(x)).length !== 3) {
      kontrola(false, "spravneIndexy neukazují na správné možnosti", JSON.stringify({ order, m, spravne })); break;
    }
    const maska = spravne.reduce((a, i) => a | (1 << i), 0);
    if (JSON.stringify(V.tipyZMasky(order, maska)) !== JSON.stringify(spravne)) { kontrola(false, "maska se nerozloží zpět na tytéž indexy"); break; }
    if (pokus === 49) kontrola(true, "");
  }
  kontrola(V.tipyZMasky({ k: 3, p: [0, 1, 2, 3, 4, 5, 6] }, null) === null, "bez odpovědi musí být tipy null, ne prázdný seznam");

  // Server: body podílem, správně jen úplná odpověď, strop počtu označených, delší limit.
  kontrola(/points = Math\.round\(score\(true, ms, limit\) \* nalezeno \/ order\.k\)/.test(srv), "výběr: body nejsou podíl z plného zisku");
  kontrola(/correct = nalezeno === order\.k \? 1 : 0/.test(srv), "výběr: jako správná se má počítat jen úplná odpověď");
  kontrola(/tip\.length > order\.k/.test(srv) && /new Set\(tip\)\.size !== tip\.length/.test(srv), "výběr: chybí strop počtu označených nebo kontrola opakování");
  kontrola(/vyber !== Array\.isArray\(tip\)/.test(srv), "tvar odpovědi se nekontroluje proti typu otázky");
  kontrola(/LIMIT_VYBER_S = 90/.test(srv) && /lhuta = \(s, n, otevreno_at\) => otevreno_at \+ limitS\(s, n\) \* 1000/.test(srv), "výběr nemá vlastní delší limit");
  const qn = fs.readFileSync(path.join(process.cwd(), "functions/api/denni/[den]/q/[n].js"), "utf8");
  kontrola(!/spravne|correct/.test(qn.slice(qn.indexOf("return json({"))), "otázka dne nesmí v payloadu nést správné možnosti");

  // Ostatní losování otázku s deseti možnostmi nesmí dostat, kreslí jen A–D.
  const pool = fs.readFileSync(path.join(process.cwd(), "functions/_lib/pool.js"), "utf8");
  kontrola(/const cast = \(rezim, sloupec\) => jenCtyri\(sloupec\)/.test(pool), "pool.js: online losování nevynechává výběr z více možností");
  for (const f of ["functions/_lib/kviz.js", "functions/_lib/parta.js", "functions/api/daily/index.js"]) {
    kontrola(/\$\{jenCtyri\(\)\}/.test(fs.readFileSync(path.join(process.cwd(), f), "utf8")), f + ": losování nevynechává výběr z více možností");
  }
  const { hratelnaOffline, maMoznosti } = require("./hratelne.js");
  const vzor = { id: "cz-o-plna-hospoda", type: "vyber", distractors: ["a", "b", "c", "d"] };
  kontrola(!hratelnaOffline(vzor), "výběr z více možností nesmí do offline hry (umí ho jen server)");
  kontrola(maMoznosti(vzor) && !maMoznosti({ type: "choice", distractors: ["a", "b", "c", "d"] }) && maMoznosti({ type: "choice", distractors: ["a", "b", "c"] }),
    "maMoznosti: do databáze smí tři distraktory, nebo výběr s víc než třemi");

  // Hra: seznam místo jednoho čísla, limit z otázky, zisk podle bodů, šipka s nezlomitelnou mezerou.
  kontrola(/Array\.isArray\(pick\) \? \{ n: n, picks: pick \} : \{ n: n, pick: pick \}/.test(SRC_KVIZ), "kviz.js: výběr se neposílá jako seznam picks");
  kontrola(/\(q\.limit_s \|\| K\.limit_s\) \* 1000/.test(SRC_KVIZ), "kviz.js: proužek času nebere limit z otázky");
  kontrola(/'<div class="qz-hl points kz-body">' \+ \(ja\.points > 0/.test(SRC_KVIZ), "kviz.js: zisk bodů se má řídit body, ne úplnou správností");
  // Zisk bodů nese třídu kz-body; odrážky vysvětlení ji nesmí sdílet, jinak jejich sloupcový flex
  // rozloží hvězdu, číslo a „bodů“ pod sebe (telefon 17. 12.).
  kontrola(!/^\.kz-body\b/m.test(fs.readFileSync(path.join(process.cwd(), "quiz.css"), "utf8")) && /' kz-odrazky">'/.test(SRC_KVIZ),
    "kviz.js/quiz.css: odrážky vysvětlení nesmí používat třídu kz-body zisku bodů");
  kontrola(/: vyb \? T\("Nalezeno \{p\}\.", \{ p: zPoctu\(vyb\.nalezeno \|\| 0, vyb\.kolik\) \}\)\s*: ja\.pick == null \? T\("Tahle ti utekla\."\)/.test(SRC_KVIZ),
    "kviz.js: výběr bez označení má hlásit „Nalezeno 0 ze 4“, ne „Tahle ti utekla“");
  kontrola(/vybrane\(\)\.length >= q\.vyber\.kolik\) return;/.test(SRC_KVIZ), "kviz.js: jde označit víc možností, než je správných");
  kontrola(/id="kz-hotovo" type="button" disabled>' \+ T\("Hotovo"\) \+ "\\u00a0" \+ handArrowSvg\(false\)/.test(SRC_KVIZ), "kviz.js: Hotovo má mít malovanou šipku za nezlomitelnou mezerou a začínat zablokované");
  const css = fs.readFileSync(path.join(process.cwd(), "quiz.css"), "utf8");
  kontrola(/\.kz-vyber \{ display: grid; grid-template-columns: repeat\(2, minmax\(0, 1fr\)\)/.test(css), "quiz.css: dlaždice výběru nejsou ve dvou sloupcích s minmax(0, 1fr)");
  kontrola(/\.qz-play:has\(\.kz-vyber\) \.qz-picframe\.obr \{ position: sticky/.test(css), "quiz.css: obrázek hádanky se na telefonu nepřichytí nahoře");
  // Telefon (2026-12-15): Hotovo leželo pod okrajem a po odpovědi zajely dlaždice pod obrázek.
  kontrola(/\.kz-vyberakce \{[^}]*position: sticky; bottom: 0/.test(css), "quiz.css: počítadlo a Hotovo se na telefonu nedrží u spodní hrany");
  kontrola(/ram\.getBoundingClientRect\(\)\.top - 6, kde = document\.getElementById\("quiz-root"\);\s*if \(o > 0 && kde\) kde\.scrollTop \+= o;/.test(SRC_KVIZ), "kviz.js: hádanka se na telefonu neotevře posunutá k obrázku");
  kontrola(/dl\.style\.scrollMarginTop = \(ram\.offsetHeight \+ 16\) \+ "px";\s*dl\.scrollIntoView/.test(SRC_KVIZ), "kviz.js: po odpovědi se vyhodnocené dlaždice neposunou pod obrázek");
  // Zvětšení obrázku klepnutím (2026-12-15), jen u výběru: tlačítko vzniká v zapojVyber.
  const zv = SRC_KVIZ.slice(SRC_KVIZ.indexOf("function zapojVyber"), SRC_KVIZ.indexOf("function zavriLupu"));
  kontrola(/lupa\.className = "kz-lupabtn"; lupa\.textContent = T\("Zvětšit"\)/.test(zv) && /ram\.addEventListener\("click", function \(\) \{ otevriLupu\(/.test(zv),
    "kviz.js: obrázek hádanky nejde zvětšit klepnutím");
  // Čtvrté volání je přehled dne (17. 12.), i tam jen u výběru (a.vyber).
  kontrola((SRC_KVIZ.match(/otevriLupu\(/g) || []).length === 4 && (zv.match(/otevriLupu\(/g) || []).length === 2,
    "kviz.js: zvětšení obrázku má být jen u výběru (klepnutí a samo na telefonu v zapojVyber, a v přehledu dne)");
  kontrola(/\(a\.vyber \? ' kz-luparam/.test(SRC_KVIZ), "kviz.js: v přehledu dne jde zvětšit i jiný obrázek než hádanka s výběrem");
  // Předokno před výběrem (hráč 17. 12.): stopky běží od vydání otázky serverem, takže předokno
  // se musí ukázat DŘÍV, než se otázka stáhne, a samo na server sahat nesmí.
  const ot = SRC_KVIZ.slice(SRC_KVIZ.indexOf("function otazka(n)"), SRC_KVIZ.indexOf("function stahniOtazku"));
  kontrola(/if \(potrebujePredokno\(n\)\) return predokno\(n\);\s*hlidejKonecKola\(n\);/.test(ot), "kviz.js: předokno se má ukázat před stažením otázky");
  const pk = ot.slice(ot.indexOf("function predokno"));
  kontrola(pk.length > 0 && !/req\(/.test(pk) && /localStorage\.setItem\(klicPredokna\(n\)/.test(pk), "kviz.js: předokno nesmí stahovat otázku a musí si pamatovat, že bylo potvrzené");
  kontrola(/zapojVyber[\s\S]*otevriLupu\(ram\.querySelector\("img"\), true\)/.test(zv), "kviz.js: na telefonu se obrázek výběru neotevírá rovnou zvětšený");
  const di = fs.readFileSync(path.join(process.cwd(), "functions/api/denni/index.js"), "utf8");
  kontrola(/vyber: s\.orders\.map\(\(o, i\) => \(jeVyber\(o\) \? i : -1\)\)/.test(di) && /limit_vyber_s: LIMIT_VYBER_S/.test(di), "/api/denni: chybí seznam otázek s výběrem pro předokno");
  kontrola(/casovace = \[\]; zavriLupu\(\); \}/.test(SRC_KVIZ), "kviz.js: konec otázky nezavře zvětšený obrázek");
  kontrola(/if \(e\.key === "Escape"\) \{ e\.preventDefault\(\); zavriLupu\(\); \}/.test(SRC_KVIZ), "kviz.js: zvětšený obrázek nejde zavřít klávesou Escape");
  kontrola(/\.kz-lupaplocha img \{[^}]*height: 100%; width: auto; max-width: none; margin: auto/.test(css), "quiz.css: zvětšený obrázek na telefonu nemá plnou výšku s posouváním do stran");
}

// Hláška nesmí zopakovat tučný verdikt před ní (hráč 18. 12.: „Tentokrát vedle. Tentokrát vedle – …“).
{
  const zac = SRC_KVIZ.indexOf("function bezOpakovani"), kon = SRC_KVIZ.indexOf("function textHlasky");
  const bez = vm.runInNewContext("(" + SRC_KVIZ.slice(zac, kon) + ")", { velke: (s) => s.charAt(0).toUpperCase() + s.slice(1) });
  for (const [vstup, trefa, ceka] of [
    ["Tentokrát vedle – čtyři roky", false, "Čtyři roky"],
    ["Vedle — kongres", false, "Kongres"],
    ["Odvážný tip, bohužel vedle – žádná stezka", false, "Žádná stezka"],
    ["Vedle, tentokrát — kurt", false, "Kurt"],
    ["Vedle mísy — etymologie", false, "Vedle mísy — etymologie"],
    ["Správně — a nečekaně", true, "A nečekaně"],
    ["Bez zaváhání správně. Z ostrůvku", true, "Z ostrůvku"],
  ]) kontrola(bez(vstup, trefa) === ceka, "kviz.js: bezOpakovani(„" + vstup + "“) vrací „" + bez(vstup, trefa) + "“");
  for (const f of fs.readdirSync("data/questions")) for (const q of JSON.parse(fs.readFileSync("data/questions/" + f, "utf8"))) {
    for (const [h, trefa] of [[q.quip_correct, true], [q.quip_wrong, false]]) for (const t of h && typeof h === "object" ? Object.values(h) : [h]) {
      if (!t) continue;
      const v = bez(t, trefa);
      if (!v.trim() || (trefa ? /^správně\s*[.!,—–-]/i : /^(tentokrát )?vedle\s*[.!,—–-]/i).test(v)) kontrola(false, q.id + ": hláška opakuje verdikt nebo zbyla prázdná: " + t);
    }
  }
}

// Výpadek při odesílání tipu nesmí hru zaseknout (hráč 18. 12.). Pouští se skutečná odpovez()
// s falešným časem: odpovědi serveru jdou po řadě ze seznamu, poslední se opakuje.
{
  const zac = SRC_KVIZ.indexOf("function odpovez("), kon = SRC_KVIZ.indexOf("function odhal(");
  const pust = (stavy) => {
    let cas = 0, fronta = [], posl = [], co = null, hlaska = "";
    const splnene = (v) => ({ then: (f) => f(v) });
    const ctx = {
      stav: { n: 0, tip: null, q: { lhuta: 20000 } }, TOLERANCE_MS: 1500, T: (t) => t, say() {}, cesta: () => "", jazykParam: () => "",
      body: { querySelector: () => ({}) }, pripojeno: () => true, ted: () => cas, zamkni: (t) => { hlaska = t; },
      za: (ms, fn) => fronta.push([cas + Math.max(0, ms), fn]),
      req: () => { posl.push(cas); return splnene({ status: stavy[Math.min(posl.length, stavy.length) - 1], body: {} }); },
      kresliOdhaleni: () => { co = "odhaleni"; }, odhal: () => { co = "odhal"; },
    };
    vm.runInNewContext(SRC_KVIZ.slice(zac, kon) + "; odpovez(0, 1);", ctx);
    while (fronta.length && posl.length < 100) { fronta.sort((a, b) => a[0] - b[0]); const [kdy, fn] = fronta.shift(); cas = kdy; fn(); }
    return { co, cas, pokusu: posl.length, hlaska };
  };
  for (const st of [0, 500, 503, 429]) {
    const a = pust([st, st, st, st, 200]), b = pust([st]);
    kontrola(a.co === "odhaleni" && a.pokusu === 5, "kviz.js: tip se po chybě " + st + " neposílá znovu, dokud běží čas");
    kontrola(b.co === "odhal" && b.cas > 21500 && b.pokusu < 20, "kviz.js: trvalá chyba " + st + " nechá otázku viset bez odhalení");
  }
  const c = pust([400]);
  kontrola(c.pokusu === 1 && c.co === "odhal", "kviz.js: odmítnutý tip (400) nechá otázku viset nebo se posílá dokola");
  kontrola(pust([0, 409]).co === "odhal", "kviz.js: tip, který dorazil napoprvé a odpověď se ztratila, neukáže odhalení");
}

// Nahrávání obsahu smí zapsat jen změněné řádky: 18. 12. 2026 opakované nahrávání celého fondu vyčerpalo
// denní limit zápisů D1 a hráčům se celý večer neuložil jediný tip.
for (const f of ["sync-d1-questions.js", "i18n/sync-d1.js"]) {
  const src = fs.readFileSync(path.join(__dirname, f), "utf8");
  kontrola(/IS NOT excluded\./.test(src) && /WHERE (?:" \+ ZMENA|\$\{POLE)/.test(src), f + ": nahrávání přepisuje i nezměněné řádky a vyčerpá limit zápisů D1");
}

console.log("\n" + (chyb ? "NEPROŠLO: " + chyb + " chyb, " + ok + " v pořádku"
                         : "VŠE V POŘÁDKU: " + ok + " kontrol"));
process.exit(chyb ? 1 : 0);
