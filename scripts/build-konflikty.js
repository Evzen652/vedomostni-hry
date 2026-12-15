"use strict";
/**
 * Postaví mapu dvojic otázek, které si navzájem PROZRAZUJÍ ODPOVĚĎ, a zapíše ji dvakrát:
 *   data/konflikty.json         — pro offline hru (bez serverových otázek, ty web nemá)
 *   functions/_lib/konflikty.js — pro online výběr (pool.js, denní pětka)
 *
 * Proč to existuje (2026-09-11): otázka „Kdo založil univerzitu roku 1348?" a vedle ní
 * „Jaké prvenství drží univerzita, kterou Karel IV. založil roku 1348?" — kdo dostane
 * obě, má první zadarmo. Takových dvojic je ve fondu přes pět set a přepsat je všechny
 * by stálo desítky obrázků i nové kolize u budoucího obsahu. Oprava je proto ve VÝBĚRU:
 * obě otázky se do jedné hry nedostanou, dokud fond nabízí něco jiného.
 *
 * Pravidlo: správná odpověď otázky X stojí celým slovem v zadání otázky Y, nebo v textu,
 * který hráč u Y čte hned po odpovědi (vysvětlení a hlášky). `more_fact` se nepočítá —
 * ukáže se jen tomu, kdo si klikne na „Více o…". Porovnává se jen uvnitř jedné země:
 * odpovědi jsou skoro vždy místní jména a hra přes víc zemí je potkává zřídka.
 *
 * Co se nepočítá a proč:
 *   - odpověď kratší než 6 znaků („Praha", „Šest") — jako místo děje stojí v cizích
 *     textech pořád, a mapa by pak zakazovala skoro všechno se vším;
 *   - čistě číselná odpověď („1348") — letopočet v zadání je kulisa, ne nápověda;
 *   - název země — v belgickém fondu je Belgie v každé druhé větě.
 * Planý konflikt nevadí: stojí jen trochu pestrosti výběru, hru nezkrátí (dobírá se).
 *
 * Mapa je GENEROVANÁ a verzovaná. Že nezastarala, hlídá `npm run validate`; obnoví se
 * `npm run build-index` (ten staví i index počtů).
 */
const fs = require("fs");
const path = require("path");

const KOREN = process.cwd();
const DIR = path.join(KOREN, "data", "questions");
const CIL_KLIENT = path.join(KOREN, "data", "konflikty.json");
const CIL_SERVER = path.join(KOREN, "functions", "_lib", "konflikty.js");

/**
 * Dvojice, které pravidlo nechytí, protože se liší TVAR slova. Každá musí mít důvod.
 */
const RUCNI = [
  // „Německy" × „psal v němčině" / „V němčině". Druhé dvě otázky se navíc ptají na totéž.
  ["cz-q-kafka-promena-praha", "cz-t-franz-kafka"],
  ["cz-q-kafka-promena-praha", "cz-t-lide-kafka-spisovatel"],
  // Obrázkové otázky (pilot 2026-12-15) a otázka, ze které mají obrázek. Odpověď je země
  // nebo místo v jiném pádu („V Sydney“ × „Sydneyskou operu“) a názvy zemí pravidlo vynechává.
  ["it-o-kuzelove-strechy", "it-t-trulli"],
  ["bg-o-monument-na-hore", "bg-t-monument-na-vrcholu"],
  ["cl-o-kamenne-hlavy", "cl-q-easternisland"],
  ["cl-o-kamenne-hlavy", "cl-q-moai-art"],
  ["au-o-bile-plachty", "au-q-opera"],
  ["gb-o-kamenny-kruh", "gb-q-stonehenge"],
  ["ru-o-barevne-kopule", "ru-q-vasil-blazeny"],
  ["ch-o-spicata-hora", "ch-q-matterhorn"],
  ["gr-o-chram-na-kopci", "gr-q-akropolis"],
  ["pe-o-ptak-nad-horami", "pe-q-condor"],
  ["de-o-zamek-na-skale", "de-q-neuschwanstein"],
  // Těžší obrázkové s vlastním obrázkem: starší otázka o tomtéž odpověď prozradí.
  ["ec-o-ctyri-klobouky", "ec-q-panama"],
  ["ec-o-ctyri-klobouky", "ec-k-panamsky-klobouk"],
  ["nz-o-zvirata-u-vody", "nz-k-kiwi-ptak"],
  ["nz-o-zvirata-u-vody", "nz-k-kiwi-lide"],
  ["tr-o-snidane-na-balkone", "tr-k-snidane-mnoho-mistecku"],
  ["tr-o-snidane-na-balkone", "tr-q-turecky-caj"],
  ["eg-o-sochy-v-chramu", "eg-t-anubis"],
  ["ca-o-kbeliky-v-lese", "ca-q-javorove-lesy"],
  ["ca-o-kbeliky-v-lese", "ca-q-javorovy-sirup"],
  ["ca-o-kbeliky-v-lese", "ca-q-javorovy-sirup-jidlo"],
  ["ca-o-kbeliky-v-lese", "ca-x-vykradena-rezerva"],
  ["jp-o-koupel-ve-snehu", "jp-k-opice-onsen"],
  ["ar-o-napoj-z-tykve", "ar-q-mate"],
  ["au-o-dilna-nastrojaru", "au-k-didgeridoo"],
  ["pe-o-trh-u-zalivu", "pe-k-brambury"],
  ["pl-o-ctyri-talire", "pl-q-pierogi"],
  ["pl-o-ctyri-talire", "pl-k-pierogi-druhy"],
  ["it-o-hromadky-na-vale", "it-a-farfalle"],
  // Těžší obrázkové nad hotovou ilustrací: zdrojová otázka má tentýž obrázek i odpověď.
  ["ar-o-bezec-v-trave", "ar-t-velky-pampovy-ptak"],
  ["au-o-pruhy-v-kleci", "au-t-pruhovany-vacnatec-vyhynul"],
  ["au-o-skok-pro-mic", "au-t-aussie-rules"],
  ["ca-o-hotel-nad-rekou", "ca-t-chateau-frontenac"],
  ["ca-o-kostky-u-reky", "ca-t-habitat-67"],
  ["ch-o-zvire-ve-skale", "ch-t-skalni-zver-v-lucernu"],
  ["cz-o-kamenne-varhany", "cz-q-panska-skala-cedicove-varhany"],
  ["dk-o-kreslo-v-hale", "dk-t-design-zidle"],
  ["fi-o-dela-u-more", "fi-t-suomenlinna-fortress"],
  ["id-o-blok-na-listu", "id-t-tempeh"],
  ["ie-o-pleteny-vzor", "ie-t-aran-ostrovy"],
  ["no-o-mustek-nad-mestem", "no-t-holmenkollen"],
  ["no-o-domy-v-pristavu", "no-t-bryggen"],
  ["nz-o-dvirka-v-kopci", "nz-t-hobiton"],
  ["pk-o-ruzovy-dul", "pk-t-sul"],
  ["es-o-jester-na-schodech", "es-t-park-guell-lizard"],
  ["pt-o-zpev-v-seru", "pt-t-fado"],
  ["sa-o-struny-na-polstari", "sa-q-loutna-ud"],
  ["sk-o-dom-na-namesti", "sk-t-kosice-cathedral"],
  ["th-o-svetla-na-rece", "th-t-loi-krathong"],
  ["ua-o-zlaty-znak", "ua-t-tryzub-znak"],
  ["cn-o-kotlik-na-stole", "cn-t-vareni-primo-u-stolu"],
  ["ru-o-dva-chramy", "ru-q-kazan"],
  ["gb-o-muz-v-kiltu", "gb-q-highlandgames"],
  ["za-o-fotaky-v-prachu", "za-q-kruger"],
  ["cl-o-dva-na-skale", "cl-t-huemul"],
  ["in-o-leseni-u-kopule", "in-q-taj-mahal"],
  ["vn-o-vykop-nad-siti", "vn-q-cau-may"],
  ["mn-o-naklad-na-zadech", "mn-q-ger"],
  ["br-o-sklenice-s-ledem", "br-t-koktejl-z-limetky-a-trtiny"],

];

const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
// `\b` je v JS jen ASCII — u češtiny by hranice padla za „ě". Proto `\p{L}` s příznakem `u`.
const celeSlovo = s => new RegExp("(?<!\\p{L})" + esc(s) + "(?!\\p{L})", "iu");
const listy = v => v == null ? [] : typeof v === "string" ? [v]
  : Array.isArray(v) ? v.flatMap(listy) : typeof v === "object" ? Object.values(v).flatMap(listy) : [];
const textyY = q => [q.question, q.explanation, ...listy(q.quip_correct), ...listy(q.quip_wrong)]
  .filter(Boolean).join("\n");

function nactiFond() {
  const Q = [];
  for (const f of fs.readdirSync(DIR).filter(f => f.endsWith(".json")).sort()) {
    const qs = JSON.parse(fs.readFileSync(path.join(DIR, f), "utf8"));
    if (Array.isArray(qs)) Q.push(...qs);
  }
  return Q;
}

/** Vrátí { server, klient, dvojic } — obě mapy souměrné, klíče i hodnoty seřazené. */
function spocitej() {
  const Q = nactiFond();
  const podleId = new Map(Q.map(q => [q.id, q]));
  const ZEME = new Set(Q.map(q => String(q.country || "").toLowerCase()).filter(Boolean));
  const dvojice = new Set();
  const pridej = (a, b) => { if (a !== b) dvojice.add(a < b ? a + " " + b : b + " " + a); };

  const skup = {};
  for (const q of Q) (skup[q.cc] = skup[q.cc] || []).push(q);
  for (const g of Object.values(skup)) {
    const texty = g.map(textyY);
    for (const x of g) {
      const a = String(x.answer || "").trim();
      if (a.length < 6 || /^[\d\s.,]+$/.test(a) || ZEME.has(a.toLowerCase())) continue;
      const re = celeSlovo(a);
      g.forEach((y, i) => { if (y !== x && re.test(texty[i])) pridej(x.id, y.id); });
    }
  }
  for (const [a, b] of RUCNI) {
    if (!podleId.has(a) || !podleId.has(b)) throw new Error("ruční dvojice odkazuje na neexistující otázku: " + a + " × " + b);
    pridej(a, b);
  }

  const mapa = verejne => {
    const m = {};
    for (const k of dvojice) {
      const [a, b] = k.split(" ");
      if (verejne && (podleId.get(a).online_only === true || podleId.get(b).online_only === true)) continue;
      (m[a] = m[a] || []).push(b);
      (m[b] = m[b] || []).push(a);
    }
    const out = {};
    for (const id of Object.keys(m).sort()) out[id] = m[id].sort();
    return out;
  };
  return { server: mapa(false), klient: mapa(true), dvojic: dvojice.size };
}

// Jeden klíč na řádek, ať je diff po úpravě otázky čitelný.
const radky = m => "{\n" + Object.entries(m).map(([k, v]) => "  " + JSON.stringify(k) + ": " + JSON.stringify(v)).join(",\n") + "\n}";
const textKlient = m => radky(m) + "\n";
const textServer = m =>
  "// GENEROVÁNO scripts/build-konflikty.js — needitovat ručně, obnoví se `npm run build-index`.\n" +
  "// Dvojice otázek, které si prozrazují odpověď; pool.js je nedá do jedné hry.\n" +
  "export const KONFLIKTY = " + radky(m) + ";\n";

/** Sdílené s validate-data.js, ať kontrola i generování počítají stejně. */
module.exports = { spocitej, textKlient, textServer, CIL_KLIENT, CIL_SERVER };

if (require.main === module) {
  const { server, klient, dvojic } = spocitej();
  fs.writeFileSync(CIL_KLIENT, textKlient(klient), "utf8");
  fs.writeFileSync(CIL_SERVER, textServer(server), "utf8");
  console.log("Konflikty hotové: " + dvojic + " dvojic, " + Object.keys(server).length +
    " otázek → data/konflikty.json + functions/_lib/konflikty.js");
}
