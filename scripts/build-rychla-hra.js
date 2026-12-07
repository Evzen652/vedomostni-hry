"use strict";
/**
 * RYCHLÁ HRA V REŽIMU ŽIVÉHO KVÍZU (2026-11-09).
 *
 * Hráč: kdo přijde z reklamy v úterý, nemá si co zahrát — kvíz je až v neděli. Proto se
 * z fondu kvízu natrvalo VYČLENÍ zhruba 500 otázek, které jsou veřejně na webu (s odpověďmi,
 * jako dřív offline hra) a hrají se v rychlé hře hned z úvodu. Živý kvíz je NIKDY nepoužije,
 * jinak by si je kdokoli prošel předem.
 *
 * Výběr je ZMRAZENÝ: jednou vybraná id se drží v `data/rychla-hra.json` a tenhle skript
 * při dalším běhu jen obnoví jejich TEXTY ze zdrojových dat (oprava překlepu se tak propíše).
 * Nový výběr jen výslovně: `node scripts/build-rychla-hra.js --vyber` — a to jen dokud nic
 * nebylo nasazené; jakmile otázky jednou byly veřejně, musí je kvíz vynechávat navždy.
 *
 * Pravidla výběru:
 *   - BEZ DĚTSKÝCH otázek (stejně jako živý kvíz, hráč 9. 11.),
 *   - jen s ilustrací a ne serverové (`hratelnaOffline`, scripts/hratelne.js),
 *   - rovnoměrně přes všech 55 zemí a přes témata,
 *   - spíš lehčí: ~60 % puberťáckých (první dojem má jít), těžší zůstanou večerům.
 *
 * Zapisuje:
 *   data/rychla-hra.json         — otázky pro klienta (bez promptů na obrázky)
 *   functions/_lib/rychla-hra.js — seznam id pro server (vyberOtazky je vynechá)
 */
const fs = require("fs");
const path = require("path");
const { hratelnaOffline } = require("./hratelne.js");

const KOREN = path.resolve(__dirname, "..");
const QDIR = path.join(KOREN, "data", "questions");
const CIL_KLIENT = path.join(KOREN, "data", "rychla-hra.json");
const CIL_SERVER = path.join(KOREN, "functions", "_lib", "rychla-hra.js");
const POCET = 500;
const POLE = ["id", "cc", "country", "section", "difficulty", "type", "question", "answer", "distractors",
  "quip_correct", "quip_wrong", "explanation", "about", "more_fact"];

function vsechny() {
  const out = [];
  for (const f of fs.readdirSync(QDIR).filter(f => f.endsWith(".json")).sort())
    out.push(...JSON.parse(fs.readFileSync(path.join(QDIR, f), "utf8")));
  return out;
}
const vhodna = q => !q.kids && hratelnaOffline(q);

function mulberry(seed) {
  return function () {
    seed |= 0; seed = seed + 0x6D2B79F5 | 0;
    let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
function zamichej(a, rnd) {
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
// Témata se v zemi střídají: z každého tématu jedna, pak druhá…
function poTematech(qs, rnd) {
  const podle = {};
  for (const q of zamichej(qs.slice(), rnd)) (podle[q.section] = podle[q.section] || []).push(q);
  const fronty = zamichej(Object.values(podle), rnd), out = [];
  while (fronty.some(f => f.length)) for (const f of fronty) if (f.length) out.push(f.shift());
  return out;
}

function vyber(qs) {
  const rnd = mulberry(20261109);
  const podleZeme = {};
  for (const q of qs.filter(vhodna)) (podleZeme[q.cc] = podleZeme[q.cc] || []).push(q);
  // V každé zemi fronta, kde se střídá lehčí a těžší v poměru 3 : 2.
  const fronty = Object.keys(podleZeme).sort().map(cc => {
    const lehke = poTematech(podleZeme[cc].filter(q => (q.difficulty || 1) <= 2), rnd);
    const tezke = poTematech(podleZeme[cc].filter(q => (q.difficulty || 1) > 2), rnd);
    const out = [];
    for (let i = 0; lehke.length || tezke.length; i++) {
      const chciLehkou = [0, 2, 4].includes(i % 5);
      out.push((chciLehkou ? lehke : tezke).shift() || (chciLehkou ? tezke : lehke).shift());
    }
    return out;
  });
  const out = [];
  while (out.length < POCET && fronty.some(f => f.length))
    for (const f of fronty) { if (out.length >= POCET) break; if (f.length) out.push(f.shift()); }
  return out.map(q => q.id);
}

function orez(q) {
  const o = {};
  for (const k of POLE) if (q[k] !== undefined) o[k] = q[k];
  return o;
}

function spocitej(qs, ids) {
  const podleId = Object.fromEntries(qs.map(q => [q.id, q]));
  // Otázka, která mezitím přišla o ilustraci (nebo zmizela), z rychlé hry vypadne —
  // na serveru ale zůstává vynechaná, protože už byla veřejně.
  const klient = ids.map(id => podleId[id]).filter(q => q && vhodna(q)).map(orez)
    .sort((a, b) => a.id < b.id ? -1 : 1);
  return { klient, server: ids.slice().sort() };
}

const textKlient = arr => JSON.stringify(arr, null, 1).replace(/\n/g, "\r\n") + "\r\n";
function textServer(ids) {
  for (const id of ids) if (!/^[a-z0-9-]+$/.test(id)) throw new Error("Neplatné id: " + id);
  return "// GENEROVÁNO scripts/build-rychla-hra.js — needitovat ručně, obnoví se `npm run build-index`.\n" +
    "// Otázky rychlé hry jsou veřejně na webu, takže je živý kvíz NIKDY nesmí vybrat (kviz.js, vyberOtazky).\n" +
    "export const RYCHLA_HRA = [\n" + ids.map(id => '  "' + id + '",').join("\n") + "\n];\n";
}

/** Zmrazená id: ze serverového seznamu (ten drží i otázky, které z klienta vypadly). */
function zmrazenaId() {
  if (!fs.existsSync(CIL_SERVER)) return null;
  return [...fs.readFileSync(CIL_SERVER, "utf8").matchAll(/^  "([a-z0-9-]+)",$/gm)].map(m => m[1]);
}

module.exports = { spocitej, textKlient, textServer, zmrazenaId, vsechny, CIL_KLIENT, CIL_SERVER };

if (require.main === module) {
  const qs = vsechny();
  let ids = process.argv.includes("--vyber") ? null : zmrazenaId();
  const novy = !ids;
  if (novy) ids = vyber(qs);
  const { klient, server } = spocitej(qs, ids);
  fs.writeFileSync(CIL_KLIENT, textKlient(klient), "utf8");
  fs.writeFileSync(CIL_SERVER, textServer(server), "utf8");
  const lehke = klient.filter(q => (q.difficulty || 1) <= 2).length;
  const zemi = new Set(klient.map(q => q.cc)).size;
  console.log("Rychlá hra" + (novy ? " (NOVÝ VÝBĚR)" : "") + ": " + klient.length + " otázek z " + zemi +
    " zemí, lehčích " + lehke + ", serverem vynecháno " + server.length +
    " → data/rychla-hra.json + functions/_lib/rychla-hra.js");
}
