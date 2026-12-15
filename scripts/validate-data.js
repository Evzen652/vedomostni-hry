// Validátor dat a assetů kvízu. Spouštět z kořene repa: node <cesta>/validate.js
"use strict";
const fs = require("fs"), path = require("path");
const ROOT = process.cwd();
const P = (...a) => path.join(ROOT, ...a);
const problems = [], warns = [];
const bad = m => problems.push(m);
const warn = m => warns.push(m);
const exists = p => fs.existsSync(P(p));

// ---- otázky ----
const QDIR = P("data", "questions");
const qFiles = fs.existsSync(QDIR) ? fs.readdirSync(QDIR).filter(f => f.endsWith(".json")) : [];
const seenIds = new Set();
let qCount = 0;
const REQ = ["id", "cc", "country", "section", "difficulty", "type", "question", "explanation"];

for (const f of qFiles) {
  let list;
  try { list = JSON.parse(fs.readFileSync(path.join(QDIR, f), "utf8")); }
  catch (e) { bad(`${f}: nevalidní JSON — ${e.message}`); continue; }
  if (!Array.isArray(list)) { bad(`${f}: kořen není pole`); continue; }
  list.forEach((q, i) => {
    qCount++;
    const where = `${f}[${i}] ${q.id || "(bez id)"}`;
    for (const k of REQ) if (q[k] === undefined || q[k] === "") bad(`${where}: chybí pole "${k}"`);
    if (q.id) { if (seenIds.has(q.id)) bad(`${where}: duplicitní id`); seenIds.add(q.id); }
    // Id není jen klíč — je z něj i název souboru `img/{id}.jpg` a kus URL. Pět otázek
    // mělo v id diakritiku (`de-k-preclík`, `pe-q-fútbol`…), protože slug vznikl z české
    // věty bez odstranění háčků. Lokálně se to načte, ale na hostingu jde o zbytečné
    // riziko kolem kódování názvů souborů — a všech ostatních 3 737 id je ASCII.
    if (q.id && !/^[a-z0-9-]+$/.test(q.id))
      bad(`${where}: id smí obsahovat jen malá písmena bez diakritiky, číslice a pomlčky`);
    if (!q.about) bad(`${where}: chybí "about" (6. pád pro tlačítko „Více o…") — viz CLAUDE.md`);
    if (q.difficulty != null && ![1, 2, 3].includes(q.difficulty)) bad(`${where}: difficulty=${q.difficulty}, čekáno 1–3`);

    // jediný podporovaný typ je "choice" (výběr ze 4) — appka žádný jiný nenabízí
    // (2026-12-15) Přibyl "vyber": obrázková hádanka s deseti možnostmi, hráč jich označí několik.
    // Správné jsou v `answer` oddělené „ · “, špatné v `distractors`. Server ji pozná podle toho,
    // že má víc než tři špatné možnosti, takže jich musí být aspoň čtyři.
    const vyber = q.type === "vyber";
    if (q.type !== "choice" && !vyber) bad(`${where}: type "${q.type}", čekáno "choice" nebo "vyber"`);
    if (vyber) {
      const ano = String(q.answer || "").split(" · "), ne = Array.isArray(q.distractors) ? q.distractors.map(String) : [];
      if (!/^[a-z]{2}-o-/.test(String(q.id))) bad(`${where}: výběr z více možností musí být obrázková otázka (id <cc>-o-…)`);
      if (ano.length < 2 || ano.some(x => !x.trim())) bad(`${where}: výběr potřebuje aspoň dvě správné možnosti oddělené „ · “`);
      if (ne.length < 4) bad(`${where}: výběr potřebuje aspoň čtyři špatné možnosti (podle toho ho server pozná)`);
      if (ne.some(x => x.includes(" · "))) bad(`${where}: možnost nesmí obsahovat oddělovač „ · “`);
      if (new Set([...ano, ...ne]).size !== ano.length + ne.length) bad(`${where}: možnost se opakuje`);
      if (ano.length + ne.length > 12) bad(`${where}: nejvýš 12 možností (víc se na telefon nevejde)`);
    }
    if (!q.answer) bad(`${where}: chybí "answer"`);
    if (!Array.isArray(q.distractors) || q.distractors.length < 1) bad(`${where}: chybí distraktory`);
    else {
      const all = [q.answer, ...q.distractors].map(String);
      if (new Set(all).size !== all.length) bad(`${where}: odpověď se opakuje mezi distraktory`);
      if (q.distractors.length !== 3 && !vyber) warn(`${where}: ${q.distractors.length} distraktory (jinde 3 → mřížka A–D)`);
    }
    if (q.golden_wrong != null) {
      if (!(q.distractors || []).map(String).includes(String(q.golden_wrong)))
        bad(`${where}: golden_wrong "${q.golden_wrong}" není mezi distraktory → nedá se zvolit`);
      if (!q.golden_quip) bad(`${where}: golden_wrong bez golden_quip`);
    }
    for (const k of Object.keys(q.distractor_quips || {}))
      if (!(q.distractors || []).map(String).includes(String(k)))
        bad(`${where}: distractor_quips má klíč "${k}", který mezi distraktory není`);

    if (!q.quip_correct) warn(`${where}: chybí quip_correct`);
    if (!q.quip_wrong) warn(`${where}: chybí quip_wrong`);
    if (!exists(path.join("img", q.id + ".jpg"))) warn(`${where}: chybí fotka img/${q.id}.jpg`);
    if (!q.image_prompt) warn(`${where}: chybí image_prompt (zadání pro fotku)`);
  });
}

// ---- karty ----
const CDIR = P("data", "cards");
const cardIds = new Set();
for (const f of (fs.existsSync(CDIR) ? fs.readdirSync(CDIR).filter(x => x.endsWith(".json")) : [])) {
  let list;
  try { list = JSON.parse(fs.readFileSync(path.join(CDIR, f), "utf8")); }
  catch (e) { bad(`cards/${f}: nevalidní JSON — ${e.message}`); continue; }
  for (const c of list) if (c && c.id) cardIds.add(c.id);
}
// source_card musí existovat
for (const f of qFiles) {
  const list = JSON.parse(fs.readFileSync(path.join(QDIR, f), "utf8"));
  for (const q of list)
    if (q.source_card && !cardIds.has(q.source_card))
      bad(`${f} ${q.id}: source_card "${q.source_card}" v data/cards neexistuje`);
}

// ---- assety, na které se odkazuje kód ----
const js = fs.readFileSync(P("quiz.js"), "utf8");
const conts = [...js.matchAll(/\{\s*id:"([a-z]+)"\s*,\s*name:"/g)].map(m => m[1]);
const ccs = [...(js.match(/const COUNTRY_BY_CC\s*=\s*\{[^}]*\}/s) || [""])[0].matchAll(/(\w+)\s*:/g)].map(m => m[1]);
const slugs = [...(js.match(/const SECTION_SLUG\s*=\s*\{[^}]*\}/s) || [""])[0].matchAll(/"([^"]+)"\s*:\s*"([^"]+)"/g)].map(m => m[2]);

const assetChecks = [
  ...conts.map(id => [`assets/cont-${id}.jpg`, "dlaždice kontinentu"]),
  ...ccs.map(cc => [`assets/country-${cc}.jpg`, "dlaždice/razítko země"]),
  ...slugs.map(s => [`assets/section-${s}.jpg`, "dlaždice sekce"]),
  ["assets/section-vse.jpg", "dlaždice Vše"],
  ["assets/mode-solo.jpg", "režim sólo"], ["assets/mode-party.jpg", "režim párty"],
  ["assets/mode-school.jpg", "režim škola"],
  ["assets/logo.jpg", "logo hostitele"], ["assets/earth.jpg", "textura glóbu"],
];
for (const [p, popis] of assetChecks) if (!exists(p)) warn(`chybí asset ${p} (${popis}) — naskočí emoji fallback`);

// osiřelé obrázky v img/
const imgs = fs.existsSync(P("img")) ? fs.readdirSync(P("img")).filter(f => f.endsWith(".jpg")) : [];
const known = new Set([...seenIds, ...cardIds]);
for (const f of imgs) if (!known.has(path.basename(f, ".jpg"))) warn(`osiřelý obrázek img/${f} (žádná otázka ani karta)`);

// `BEZ_KARET` v quiz.js přeskakuje fetch data/cards/{cc}.json pro země, co karty
// nemají (jinak appka na každé z nich vystřelí zbytečný 404 do konzole). Ten
// seznam je ale ručně psaný duplikát reality na disku — musí se hlídat, ať se
// časem nerozejde: buď zapomenutá země po smazání karet, nebo zapomenutý úklid
// po jejich doplnění (pak by appka karty té země tiše ignorovala).
{
  const cardCcs = new Set(fs.existsSync(CDIR) ? fs.readdirSync(CDIR).filter(f => f.endsWith(".json")).map(f => f.replace(/\.json$/, "")) : []);
  const questionCcs = qFiles.map(f => f.replace(/\.json$/, ""));
  const skutecneBezKaret = new Set(questionCcs.filter(cc => !cardCcs.has(cc)));
  const zapsaneBezKaret = new Set([...(js.match(/const BEZ_KARET\s*=\s*new Set\(\[([^\]]*)\]\)/) || ["", ""])[1].matchAll(/"([a-z]+)"/g)].map(m => m[1]));
  for (const cc of skutecneBezKaret) if (!zapsaneBezKaret.has(cc)) bad(`quiz.js BEZ_KARET: chybí "${cc}" — data/cards/${cc}.json neexistuje, appka na to bude zbytečně útočit 404`);
  for (const cc of zapsaneBezKaret) if (!skutecneBezKaret.has(cc)) bad(`quiz.js BEZ_KARET: "${cc}" už karty MÁ (data/cards/${cc}.json existuje) — appka je tiše ignoruje, smaž ${cc} ze seznamu`);
}

// Index počtů (data/questions-index.json) je GENEROVANÝ a appka na něm od 2026-09-06
// stojí při startu: výběrové dlaždice z něj berou počty, aby se nemusel stahovat celý
// fond (4,72 MB). Zastaralý index by tiše lhal o počtech nebo by u nové země hlásil
// „Brzy otázky", i když otázky má — proto to není upozornění, ale CHYBA.
// Spraví se `npm run build-index`.
{
  const { spocitej } = require("./build-question-index.js");
  const cesta = P("data/questions-index.json");
  if (!fs.existsSync(cesta)) {
    bad("chybí data/questions-index.json — spusť `npm run build-index`");
  } else {
    const ulozeny = JSON.parse(fs.readFileSync(cesta, "utf8"));
    const cerstvy = spocitej();
    const klice = new Set([...Object.keys(ulozeny), ...Object.keys(cerstvy)]);
    const rozdily = [...klice].filter(cc => (ulozeny[cc] || 0) !== (cerstvy[cc] || 0));
    if (rozdily.length) {
      bad("data/questions-index.json je zastaralý u " + rozdily.length + " zemí (" +
        rozdily.slice(0, 5).map(cc => cc + ": " + (ulozeny[cc] || 0) + " → " + (cerstvy[cc] || 0)).join(", ") +
        (rozdily.length > 5 ? ", …" : "") + ") — spusť `npm run build-index`");
    }
  }
  // Seznam otázek bez ilustrace (2026-10-13) je taky generovaný. Zastaralý by buď pustil
  // do hry otázku bez obrázku, nebo naopak držel venku otázku, která ho už má.
  const { bezIlustrace } = require("./build-question-index.js");
  const cestaBez = P("data/bez-ilustrace.json");
  if (!fs.existsSync(cestaBez)) {
    bad("chybí data/bez-ilustrace.json — spusť `npm run build-index`");
  } else if (JSON.stringify(JSON.parse(fs.readFileSync(cestaBez, "utf8"))) !== JSON.stringify(bezIlustrace())) {
    bad("data/bez-ilustrace.json je zastaralý — spusť `npm run build-index`");
  }
}

// Mapa otázek, které si navzájem prozrazují odpověď (data/konflikty.json pro offline hru,
// functions/_lib/konflikty.js pro online), je taky GENEROVANÁ. Zastaralá by nehlídala nové
// otázky a u přepsaných by dál zakazovala dvojice, které už nekolidují — proto CHYBA,
// stejně jako u indexu. Spraví se `npm run build-index`.
{
  const { spocitej, textKlient, textServer, CIL_KLIENT, CIL_SERVER } = require("./build-konflikty.js");
  const { server, klient } = spocitej();
  for (const [cil, cekam] of [[CIL_KLIENT, textKlient(klient)], [CIL_SERVER, textServer(server)]]) {
    const jmeno = path.relative(process.cwd(), cil).split(path.sep).join("/");
    if (!fs.existsSync(cil)) bad("chybí " + jmeno + " — spusť `npm run build-index`");
    else if (fs.readFileSync(cil, "utf8").split("\r").join("") !== cekam) bad(jmeno + " je zastaralý — spusť `npm run build-index`");
  }
}

// Rychlá hra v režimu živého kvízu (2026-11-09) je ZMRAZENÝ výběr ~500 otázek, které jsou
// veřejně na webu; server je proto z kvízu vynechává. Oba soubory generuje
// scripts/build-rychla-hra.js — zastaralý klient by hrál starý text otázky, chybějící
// serverový seznam by pustil veřejné otázky do kvízu. Proto CHYBA.
{
  const R = require("./build-rychla-hra.js");
  const ids = R.zmrazenaId();
  if (!ids || !ids.length) bad("chybí functions/_lib/rychla-hra.js — spusť `node scripts/build-rychla-hra.js`");
  else {
    const { klient, server } = R.spocitej(R.vsechny(), ids);
    for (const [cil, cekam] of [[R.CIL_KLIENT, R.textKlient(klient)], [R.CIL_SERVER, R.textServer(server)]]) {
      const jmeno = path.relative(process.cwd(), cil).split(path.sep).join("/");
      if (!fs.existsSync(cil)) bad("chybí " + jmeno + " — spusť `npm run build-index`");
      else if (fs.readFileSync(cil, "utf8").split(String.fromCharCode(13)).join("") !== cekam.split(String.fromCharCode(13)).join("")) bad(jmeno + " je zastaralý — spusť `npm run build-index`");
    }
    if (klient.some(q => q.kids)) bad("v rychlé hře je dětská otázka");
  }
}

// Podíl serverového fondu. Otázky s `online_only: true` se nekopírují na web, takže
// jejich správná odpověď není veřejně k dohledání — a jen z nich může být online hra
// prokazatelně poctivá. Dokud jich je málo, `pickQuestions` dobírá z veřejných, takže
// se nic nerozbije; je to ale přesně to číslo, které říká, nakolik jde ratingu věřit.
{
  let serverovych = 0, celkem = 0;
  for (const f of qFiles) {
    for (const q of JSON.parse(fs.readFileSync(path.join(QDIR, f), "utf8"))) {
      celkem++; if (q.online_only === true) serverovych++;
    }
  }
  // ID SERVEROVÉ OTÁZKY NESMÍ PROZRADIT ODPOVĚĎ (2026-09-26). Online hra posílá id už
  // během otázky (je z něj cesta k ilustraci img/{id}.jpg — vidí ji každý v síťovém
  // provozu). U veřejné otázky to nevadí, text je stejně na webu; u serverové je id
  // jediné, co jde vidět předem. Porovnávají se KMENY (prvních 5 písmen bez diakritiky),
  // protože čeština ohýbá: odpověď „Karel IV.“ a slug „karla“ jsou totéž.
  const bezDiakr = s => String(s).normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
  const kmeny = s => bezDiakr(s).split(/[^a-z0-9]+/).filter(w => w.length >= 4).map(w => w.slice(0, 5));
  for (const f of qFiles) {
    for (const q of JSON.parse(fs.readFileSync(path.join(QDIR, f), "utf8"))) {
      // Obrázková otázka (`<cc>-o-<slug>`, pilot 2026-12-15) je na tom stejně jako serverová:
      // obrázek se stahuje už u otázky a jeho adresa je id. Bez obrázku navíc nemá zadání.
      const obrazkova = /^[a-z]{2}-o-/.test(String(q.id));
      if (obrazkova && !fs.existsSync(path.join(__dirname, "..", "img", q.id + ".jpg")))
        bad(q.id + ": obrázková otázka nemá img/" + q.id + ".jpg — bez něj nemá zadání");
      if (q.online_only !== true && !obrazkova) continue;
      const vId = new Set(kmeny(String(q.id).split("-").slice(2).join(" ")));
      const prozrazeno = kmeny(q.answer).filter(k => vId.has(k));
      if (prozrazeno.length) bad(q.id + ": " + (obrazkova ? "obrázková" : "serverová") + " otázka má v id slovo z odpovědi („" +
        prozrazeno.join("“, „") + "…“) — id vidí hráč už během otázky");
    }
  }
  const podil = celkem ? Math.round((serverovych / celkem) * 1000) / 10 : 0;
  if (!serverovych) {
    warn("serverový fond je PRÁZDNÝ — online hra losuje z otázek, jejichž odpovědi jsou " +
         "veřejně v dist/data/questions (viz krok 2 v plánu vydání)");
  } else {
    warn("serverový fond: " + serverovych + " z " + celkem + " otázek (" + podil + " %)");
  }
}

// Podlaha fondu: aspoň 12 otázek na zemi × pásmo (zadal hráč 2026-09-15). Maraton v párty
// má 12 kol a hráč u jedné země jinak dostane tutéž otázku dvakrát. Pásma počítá stejně
// jako bandPool() v quiz.js; serverové otázky se nepočítají, na web se nedostanou.
// Je to UPOZORNĚNÍ, ne chyba — dokud nejsou otázky dopsané, hra jen přizná opakování.
{
  const PODLAHA = 12;
  const PASMA = { deti: q => q.kids, starsi: q => !q.kids && q.difficulty <= 2, dospeli: q => !q.kids };
  const pod = [];
  let chybi = 0;
  for (const f of qFiles) {
    const qs = JSON.parse(fs.readFileSync(path.join(QDIR, f), "utf8")).filter(q => q.online_only !== true);
    for (const [b, patri] of Object.entries(PASMA)) {
      const n = qs.filter(patri).length;
      if (n < PODLAHA) { pod.push(path.basename(f, ".json") + "/" + b + " " + n); chybi += PODLAHA - n; }
    }
  }
  if (pod.length)
    warn("pod " + PODLAHA + " otázek na zemi × pásmo (Maraton má " + PODLAHA + " kol, otázky se opakují): " +
         pod.length + " kombinací, chybí " + chybi + " otázek — " + pod.join(", "));
}

// ---- výstup ----
// NÁHLEDY DLAŽDIC (2026-10-03): appka kreslí dlaždice z assets/male/ (320 px), ne z originálů
// (512 px). Chybějící náhled = dlaždice spadne na emoji; ZASTARALÝ náhled = přegenerovaná
// ilustrace se na webu vůbec neukáže, a to se nikde jinde nepozná. Náhled nese v EXIF
// otisk originálu, takže se porovná bez sharpu. Oprava obojího: npm run nahledy.
{
  const crypto = require("crypto");
  const RODINY = /^(country|cont|section|mode|band|jump)-[a-z0-9-]+[.]jpg$/;
  const zdroje = fs.readdirSync(P("assets")).filter(f => RODINY.test(f));
  const chybi = [], stare = [];
  for (const f of zdroje) {
    const cil = P("assets", "male", f);
    if (!fs.existsSync(cil)) { chybi.push(f); continue; }
    const o = "zdroj-sha1:" + crypto.createHash("sha1").update(fs.readFileSync(P("assets", f))).digest("hex");
    if (!fs.readFileSync(cil).includes(o)) stare.push(f);
  }
  if (chybi.length) bad(`chybí náhled v assets/male/ (${chybi.length}): ${chybi.slice(0, 6).join(", ")} — spusť npm run nahledy`);
  if (stare.length) bad(`zastaralý náhled v assets/male/ (${stare.length}): ${stare.slice(0, 6).join(", ")} — spusť npm run nahledy`);
}

console.log(`Zkontrolováno: ${qCount} otázek v ${qFiles.length} souboru/ech, ${cardIds.size} karet, ${imgs.length} obrázků.\n`);
if (problems.length) { console.log(`CHYBY (${problems.length}):`); problems.forEach(p => console.log("  ✗ " + p)); }
else console.log("CHYBY: žádné");
console.log("");
if (warns.length) { console.log(`UPOZORNĚNÍ (${warns.length}):`); warns.forEach(w => console.log("  · " + w)); }
else console.log("UPOZORNĚNÍ: žádná");
process.exit(problems.length ? 1 : 0);
