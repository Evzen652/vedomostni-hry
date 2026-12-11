// Simulace celého kvízového večera (2026-12-08) proti běžícímu `npm run dev` — NIKDY ne proti
// produkci (`/api/kviz/dev` tam ani neexistuje). Zkušební večer „jako ve středu ve 20:00“:
// 4 kola po 10 otázkách, zkrácené tempo, komparz (falešní hráči prvních večerů) a osm
// skriptovaných lidí s různou povahou — rychlí, pomalí, tipující, opozdilec, kdo v půlce odejde.
//
//   node scripts/simulace-vecera.js [za_s=90]
//
// Každý hráč dělá totéž co klient kviz.js: v čase otevření stáhne otázku (s rozptylem
// 0–600 ms), po „přemýšlení“ odpoví, po uzávěrce si stáhne odhalení, v přestávce pořadí,
// na konci pořadí a kartu. Správnou odpověď simulace zná z data/questions.
// Vypisuje průběh po otázkách, pořadí v přestávkách, konečné výsledky a kolik požadavků
// večer stál. Hlídá i to hlavní: titul večera musí mít člověk, ne komparz.
// Od 2026-12-09 jde kolo vlastním tempem (functions/_lib/kviz.js → okno()). Hráči tohohle
// skriptu dál chodí otázku po otázce podle starých slotů: ty se do okna kola vejdou, server
// je bere jako pomalé hráče. Statistika „X z Y“ u odhalení je až po konci kola.
const fs = require('fs');
const path = require('path');
const B = process.env.KVIZ_API || 'http://localhost:8788/api';
if (!/localhost|127\.0\.0\.1/.test(B)) { console.error('Simulace běží jen proti lokálnímu serveru.'); process.exit(1); }

const TEMPO = { za_s: +(process.argv[2] || 90), kol: 4, na_kolo: 10, limit_s: 8, odhaleni_s: 4, prestavka_s: 15, komparz: true };
const PIN = '4821';

// p = pravděpodobnost správné odpovědi, rychlost = medián doby odpovědi jako podíl limitu,
// nestihne = pravděpodobnost, že čas vyprší. prichod_po_kole / odchod_po_kole = n. kolo.
const LIDE = [
  { nick: 'Hospodský Mirek', p: 0.85, rychlost: 0.30, nestihne: 0.02 },
  { nick: 'Studentka Ája', p: 0.75, rychlost: 0.35, nestihne: 0.03 },
  { nick: 'Táta Pepa', p: 0.65, rychlost: 0.50, nestihne: 0.05 },
  { nick: 'Babička Věra', p: 0.62, rychlost: 0.75, nestihne: 0.12 },
  { nick: 'Puberťák Kuba', p: 0.45, rychlost: 0.15, nestihne: 0.01 },
  { nick: 'Rodina Novákovi', p: 0.72, rychlost: 0.70, nestihne: 0.08 },
  { nick: 'Lucka', p: 0.55, rychlost: 0.45, nestihne: 0.05, odchod_po_kole: 2 },
  { nick: 'Opozdilec Karel', p: 0.60, rychlost: 0.45, nestihne: 0.05, prichod_po_kole: 1 },
];

const odpovedi = {};
for (const f of fs.readdirSync(path.join(__dirname, '..', 'data', 'questions')))
  for (const q of JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', 'questions', f), 'utf8'))) odpovedi[q.id] = q;

const stat = { pozadavku: 0, hracu: {}, doby: {}, chyby: {} };
async function api(p, opts = {}, token, kdo) {
  const h = { 'content-type': 'application/json' };
  if (token) h.authorization = 'Bearer ' + token;
  const klic = (opts.method || 'GET') + ' ' + p.replace(/kdev\w+/, ':id').replace(/\/\d+$/, '/:n');
  const t0 = Date.now();
  if (kdo) { stat.pozadavku++; stat.hracu[kdo] = (stat.hracu[kdo] || 0) + 1; }
  try {
    const r = await fetch(B + p, { method: opts.method || 'GET', headers: h, body: opts.body ? JSON.stringify(opts.body) : undefined });
    let b = null; try { b = await r.json(); } catch (e) { /* prázdné tělo */ }
    (stat.doby[klic] = stat.doby[klic] || []).push(Date.now() - t0);
    if (r.status >= 400 && kdo) stat.chyby[r.status + ' ' + klic] = (stat.chyby[r.status + ' ' + klic] || 0) + 1;
    // Lokální wrangler občas vrátí 200 s prázdným tělem (viděno 2026-12-08) — počítá se jako chyba.
    if (r.ok && b === null) stat.chyby['200 bez obsahu ' + klic] = (stat.chyby['200 bez obsahu ' + klic] || 0) + 1;
    return { s: r.status, b };
  } catch (e) {
    stat.chyby['síť ' + klic] = (stat.chyby['síť ' + klic] || 0) + 1;
    return { s: 0, b: null };
  }
}
const spi = ms => new Promise(r => setTimeout(r, Math.max(0, ms)));
const nahoda = (a, b) => a + Math.random() * (b - a);
const cas = () => new Date().toLocaleTimeString('cs-CZ');

async function ucet(nick) {
  let r = await api('/auth/register', { method: 'POST', body: { nick, pin: PIN, band: 'dospeli', age13: true } });
  if (r.s === 409) r = await api('/auth/login', { method: 'POST', body: { nick, pin: PIN } });
  if (!r.b || !r.b.token) throw new Error('účet ' + nick + ': ' + r.s + ' ' + JSON.stringify(r.b));
  return r.b.token;
}

(async () => {
  console.log('\n=== Zkušební večer Cestokvízu (lokálně, ' + cas() + ') ===');
  for (const h of LIDE) h.T = await ucet(h.nick);
  const z = await api('/kviz/dev', { method: 'POST', body: TEMPO });
  if (z.s !== 201) { console.error('Kvíz se nezaložil: ' + z.s + ' ' + JSON.stringify(z.b)); process.exit(1); }
  const id = z.b.id, start = z.b.starts_at;
  const naOt = (TEMPO.limit_s + TEMPO.odhaleni_s) * 1000, celkem = TEMPO.kol * TEMPO.na_kolo;
  const kolo = n => Math.floor(n / TEMPO.na_kolo);
  const otevreno = n => start + kolo(n) * (TEMPO.na_kolo * naOt + TEMPO.prestavka_s * 1000) + (n % TEMPO.na_kolo) * naOt;
  const konecKola = k => otevreno(k * TEMPO.na_kolo + TEMPO.na_kolo - 1) + naOt;
  const lide = new Set(LIDE.map(h => h.nick));
  console.log('Kvíz ' + id + ' začne v ' + new Date(start).toLocaleTimeString('cs-CZ') +
    ' · ' + TEMPO.kol + ' kola × ' + TEMPO.na_kolo + ' otázek · ' + TEMPO.limit_s + ' s na otázku' +
    ' · celý večer ~' + Math.round(((celkem * naOt) + (TEMPO.kol - 1) * TEMPO.prestavka_s * 1000) / 60000) + ' min');

  const g0 = await api('/kviz', {}, LIDE[0].T);
  console.log('Před startem přihlášeno (jen komparz): ' + (g0.b.kviz && g0.b.kviz.pocet_hracu));

  const vysledky = {};   // nick → { odpovedi, spravne, nestihl, score }
  const porady = [];
  const mezivysledky = {}; // n → odhalení (od prvního hráče, který ho stáhl)

  async function hraj(h) {
    const v = vysledky[h.nick] = { odpovedi: 0, spravne: 0, nestihl: 0, vynechal: 0, score: 0 };
    const prichod = h.prichod_po_kole ? konecKola(h.prichod_po_kole - 1) + nahoda(2000, 6000) : start - nahoda(20000, 60000);
    await spi(prichod - Date.now());
    const p = await api('/kviz/' + id + '/prihlasit', { method: 'POST' }, h.T, h.nick);
    if (p.s !== 200) console.log('  ! ' + h.nick + ' se nepřihlásil: ' + p.s);
    if (h.prichod_po_kole) console.log('  [' + cas() + '] ' + h.nick + ' se přidává v přestávce po ' + h.prichod_po_kole + '. kole');
    for (let n = 0; n < celkem; n++) {
      if (h.odchod_po_kole && kolo(n) >= h.odchod_po_kole) {
        if (n === h.odchod_po_kole * TEMPO.na_kolo) console.log('  [' + cas() + '] ' + h.nick + ': zavřený prohlížeč, konec hry');
        v.vynechal++; continue;
      }
      if (otevreno(n) < prichod) { v.vynechal++; continue; }
      await spi(otevreno(n) - Date.now() + nahoda(0, 600));
      const q = await api('/kviz/' + id + '/q/' + n, {}, h.T, h.nick);
      if (q.s !== 200 || !q.b) { console.log('  ! ' + h.nick + ' otázka ' + n + ': ' + q.s); continue; }
      const znam = odpovedi[q.b.id];
      const spravny = q.b.options.indexOf(znam && znam.answer);
      if (Math.random() < h.nestihne) {
        v.nestihl++;
      } else {
        // Log-normální doba odpovědi kolem mediánu, oříznutá do limitu.
        const ms = Math.min(TEMPO.limit_s * 1000 - 300,
          Math.max(700, h.rychlost * TEMPO.limit_s * 1000 * Math.exp((Math.random() - 0.5) * 0.9)));
        await spi(otevreno(n) + ms - Date.now());
        const trefa = Math.random() < h.p;
        const pick = trefa ? spravny : [0, 1, 2, 3].filter(i => i !== spravny)[Math.floor(Math.random() * 3)];
        const o = await api('/kviz/' + id + '/odpoved', { method: 'POST', body: { n, pick } }, h.T, h.nick);
        if (o.s === 200) v.odpovedi++;
        else console.log('  ! ' + h.nick + ' odpověď ' + n + ': ' + o.s + ' ' + JSON.stringify(o.b));
      }
      await spi(otevreno(n) + TEMPO.limit_s * 1000 + 1500 + nahoda(100, 900) - Date.now());
      const od = await api('/kviz/' + id + '/odhaleni/' + n, {}, h.T, h.nick);
      if (od.s === 200 && od.b) {
        if (od.b.ja) { v.score = od.b.ja.score; if (od.b.ja.correct) v.spravne++; }
        if (!mezivysledky[n]) mezivysledky[n] = od.b;
      }
      if (n % TEMPO.na_kolo === TEMPO.na_kolo - 1 && kolo(n) < TEMPO.kol - 1) {
        await spi(konecKola(kolo(n)) + nahoda(300, 2000) - Date.now());
        await api('/kviz/' + id + '/poradi', {}, h.T, h.nick);
      }
    }
    await spi(start + celkem * naOt + (TEMPO.kol - 1) * TEMPO.prestavka_s * 1000 + nahoda(500, 2500) - Date.now());
    v.konec = (await api('/kviz/' + id + '/poradi', {}, h.T, h.nick)).b || null;
    v.karta = (await api('/kviz/' + id + '/karta', {}, h.T, h.nick)).b;
  }

  // Moderátor: po každé otázce vypíše statistiku, v přestávce pořadí. Jeho požadavky
  // se do zátěže hráčů nepočítají (kdo = undefined).
  async function moderator() {
    let maxKomparzNadClovekem = 0;
    for (let n = 0; n < celkem; n++) {
      await spi(otevreno(n) + TEMPO.limit_s * 1000 + 3200 - Date.now());
      const o = mezivysledky[n] || (await api('/kviz/' + id + '/odhaleni/' + n, {}, LIDE[0].T)).b;
      const qq = (await api('/kviz/' + id + '/q/' + n, {}, LIDE[0].T)).b;
      const q = qq && odpovedi[qq.id];
      if (!o) { console.log('  Otázka ' + String(n + 1).padStart(2) + '/' + celkem + ' · odhalení se nepodařilo načíst'); continue; }
      console.log('  Otázka ' + String(n + 1).padStart(2) + '/' + celkem + ' · odpovědělo ' + o.odpovedelo + ' z ' + o.hracu +
        ' · správně ' + o.trefilo + ' (' + Math.round(100 * o.trefilo / Math.max(1, o.odpovedelo)) + ' %) · ' +
        (q ? q.question.slice(0, 60) + (q.question.length > 60 ? '…' : '') : ''));
      if (n % TEMPO.na_kolo === TEMPO.na_kolo - 1) {
        await spi(konecKola(kolo(n)) + 500 - Date.now());
        const po = (await api('/kviz/' + id + '/poradi', {}, LIDE[0].T)).b;
        if (!po || !po.top) { console.log('  ! pořadí se nepodařilo načíst'); continue; }
        porady.push(po);
        const nejClovek = Math.max(...po.top.filter(r => lide.has(r.nick)).map(r => r.score), 0);
        const nejKomparz = Math.max(...po.top.filter(r => !lide.has(r.nick)).map(r => r.score), 0);
        if (nejKomparz >= nejClovek) maxKomparzNadClovekem++;
        console.log('\n  ' + (po.konec ? 'KONEČNÉ POŘADÍ' : 'PŘESTÁVKA po ' + (kolo(n) + 1) + '. kole') + ' (' + po.pocet + ' hráčů):');
        for (const r of po.top) console.log('    ' + String(r.misto).padStart(2) + '. ' + (lide.has(r.nick) ? '[člověk]  ' : '[komparz] ') + r.nick.padEnd(18) + String(r.score).padStart(5) + ' b · ' + r.spravne + ' správně');
        console.log('');
      }
    }
    return maxKomparzNadClovekem;
  }

  const [, porusenoKomparzem] = await Promise.all([Promise.all(LIDE.map(hraj)), moderator()]);

  console.log('=== Výsledky lidí ===');
  for (const h of LIDE) {
    const v = vysledky[h.nick], ja = v.konec && v.konec.ja, k = v.karta && v.karta.ja;
    console.log('  ' + h.nick.padEnd(18) + (ja ? String(ja.misto).padStart(3) + '. místo · ' + String(ja.score).padStart(5) + ' b' : ' bez umístění') +
      ' · správně ' + v.spravne + ' z ' + (celkem - v.vynechal) + ' · čas vypršel ' + v.nestihl + '×' + (v.vynechal ? ' · vynecháno ' + v.vynechal : '') +
      (k && k.trefa ? ' · trefa večera: ' + k.trefa.about + ' (' + k.trefa.procent + ' %)' : ''));
  }
  const fin = porady[porady.length - 1];
  const vitez = fin && fin.top[0];
  console.log('\n=== Kontroly ===');
  console.log('  Vítěz: ' + (vitez ? vitez.nick + ' (' + vitez.score + ' b) — ' + (lide.has(vitez.nick) ? 'člověk ✓' : 'KOMPARZ ✗') : '?'));
  console.log('  Komparz nad nejlepším člověkem v přestávce/na konci: ' + (porusenoKomparzem ? porusenoKomparzem + '× ✗' : 'nikdy ✓'));
  const komparzBody = fin ? fin.top.filter(r => !lide.has(r.nick) && r.score > 0).length : 0;
  console.log('  Komparz v TOP 10 s body: ' + komparzBody + ' (není jen do počtu)');
  console.log('  Chyby od serveru: ' + (Object.keys(stat.chyby).length ? JSON.stringify(stat.chyby) : 'žádné ✓'));

  console.log('\n=== Zátěž ===');
  const naHrace = Math.round(stat.pozadavku / LIDE.length);
  console.log('  Požadavků od 8 lidí: ' + stat.pozadavku + ' (≈ ' + naHrace + ' na hráče za večer)');
  console.log('  Odhad pro 100 lidí: ≈ ' + (naHrace * 100) + ' požadavků (bezplatný Cloudflare: 100 000 denně)');
  for (const [k, d] of Object.entries(stat.doby).sort()) {
    d.sort((a, b) => a - b);
    console.log('  ' + k.padEnd(34) + ' medián ' + String(d[Math.floor(d.length / 2)]).padStart(4) + ' ms · nejhorší ' + String(d[d.length - 1]).padStart(5) + ' ms · ' + d.length + '×');
  }
  console.log('\nKvíz: ' + id + ' · konec ' + cas());
})().catch(e => { console.error('Simulace spadla:', e); process.exit(1); });
