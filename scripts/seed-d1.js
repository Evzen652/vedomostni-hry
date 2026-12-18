#!/usr/bin/env node
/**
 * seed-d1.js — vygeneruje data/d1-seed.sql ze všech data/questions/*.json.
 *
 * Otázky musí být v databázi, ne v klientském balíčku, aby server mohl servírovat
 * možnosti bez označení správné odpovědi (viz docs/online-rezim.md, Anti-cheat).
 *
 * Spuštění:  npm run db:seed        → vyrobí SQL
 *            npm run db:init        → schéma + seed do lokální D1
 */
const fs = require('fs');
const path = require('path');

const SRC = path.join(__dirname, '..', 'data', 'questions');
const OUT = path.join(__dirname, '..', 'data', 'd1-seed.sql');

const band = q => (q.kids === true ? 'deti' : (q.difficulty || 1) <= 2 ? 'starsi' : 'dospeli');
const sql = v => (v == null ? 'NULL' : "'" + String(v).replace(/'/g, "''") + "'");
// Pár starších otázek má hlášku po pásmech ({deti, starsi, dospeli}); String() z ní dělal "[object Object]"
// a ten se ukázal hráči (persony 2026-12-18). Do D1 jde text pro pásmo otázky.
const hlaska = (q, v) => (v && typeof v === "object" ? (v[band(q)] || v.dospeli || v.starsi || v.deti || Object.values(v)[0] || null) : v);

// Otázka bez ilustrace se nehraje nikde (pravidlo v hratelne.js). db:sync to hlídal
// odjakživa, seed ne — a živý kvíz pak z lokální databáze vybral otázku bez obrázku
// (zjištěno 2026-11-06 při ručním průchodu: img/sa-t-delka-vlady.jpg → 404).
const { maIlustraci, maMoznosti } = require('./hratelne.js');

const rows = [];
const seen = new Set();
let skipped = 0, bezObrazku = 0;

for (const file of fs.readdirSync(SRC).filter(f => f.endsWith('.json'))) {
  for (const q of JSON.parse(fs.readFileSync(path.join(SRC, file), 'utf8'))) {
    if (!maIlustraci(q)) { bezObrazku++; continue; }
    if (seen.has(q.id)) { skipped++; continue; }
    if (!maMoznosti(q)) { skipped++; continue; }
    seen.add(q.id);
    rows.push('(' + [
      sql(q.id), sql(q.cc), sql(q.country), sql(band(q)), sql(q.section),
      sql(q.question), sql(q.answer), sql(JSON.stringify(q.distractors)),
      sql(hlaska(q, q.quip_correct)), sql(hlaska(q, q.quip_wrong)), sql(q.explanation),
      sql(q.more_fact), sql(q.about), Number(q.difficulty) || 1,
      // Serverová otázka se do veřejných dat nekopíruje (build-public.js), ale do
      // databáze patří — online hra je z ní losuje přednostně.
      q.online_only === true ? 1 : 0,
    ].join(',') + ')');
  }
}

const COLS = '(id,cc,country,band,section,question,answer,distractors,quip_correct,quip_wrong,explanation,more_fact,about,difficulty,online_only)';
// Dávka po 25: otázka i s hláškami a vysvětlením má ~1–2 kB, takže při 200 řádcích
// jeden příkaz přeteče limit D1 na délku SQL (SQLITE_TOOBIG).
const BATCH = 25;
const out = [];
for (let i = 0; i < rows.length; i += BATCH) {
  out.push('INSERT INTO questions ' + COLS + ' VALUES\n' + rows.slice(i, i + BATCH).join(',\n') + ';');
}

// ---------------------------------------------------------------- boti
// Boti řeší prázdnou hernu, dokud není hráčská základna (docs/online-rezim.md, sekce 2).
// Mají řádek v users s is_bot=1, takže se nemůžou přihlásit; pin_hash je záměrně
// neplatný tvar, který verifyPin nikdy neprojde.
const BOT_NAMES = [
  ['Zbrklý čáp',     900], ['Rozvážná vydra', 1100], ['Mlčenlivý rys',  1300],
  ['Chytrá sova',   1500], ['Neúnavný bobr',  1700], ['Ostřílená liška', 1900],
];
const BAND_LABEL = { deti: 'dětský', starsi: 'juniorský', dospeli: 'ligový' };

const bots = [];
for (const b of ['deti', 'starsi', 'dospeli']) {
  for (const [name, strength] of BOT_NAMES) {
    const nick = name + ' (' + BAND_LABEL[b] + ')';
    const id = 'bot-' + b + '-' + strength;
    bots.push({ id, nick, band: b, strength });
  }
}
out.push('INSERT INTO users (id,nick,nick_lower,avatar,pin_hash,band,is_bot,created_at) VALUES\n' +
  bots.map(x => '(' + [sql(x.id), sql(x.nick), sql(x.nick.toLowerCase()), sql('bot'),
                       sql('!'), sql(x.band), '1', '0'].join(',') + ')').join(',\n') + ';');
out.push('INSERT INTO bots (user_id,strength) VALUES\n' +
  bots.map(x => '(' + sql(x.id) + ',' + x.strength + ')').join(',\n') + ';');
out.push('INSERT INTO ratings (user_id,band,rating,rd) VALUES\n' +
  bots.map(x => '(' + sql(x.id) + ',' + sql(x.band) + ',' + x.strength + ',80)').join(',\n') + ';');

fs.writeFileSync(OUT, out.join('\n\n') + '\n', 'utf8');
console.log('Přidáno ' + bots.length + ' botů (' + BOT_NAMES.length + ' na pásmo)');

const byBand = {};
rows.forEach((_, i) => {});
console.log('Zapsáno ' + rows.length + ' otázek do data/d1-seed.sql' +
  (skipped ? ' (přeskočeno ' + skipped + ')' : '') +
  (bezObrazku ? ', bez ilustrace vynecháno ' + bezObrazku : ''));
