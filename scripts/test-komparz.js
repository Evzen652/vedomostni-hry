// Test „komparzu“ — falešných hráčů prvních večerů (2026-11-09, functions/_lib/kviz-komparz.js)
// proti běžícímu `npm run dev`. Zkrácený večer (2 kola × 3 otázky) se dvěma skutečnými
// hráči: A odpovídá vždy správně, B vždy špatně. Hlídá:
//   - komparz se přihlásí sám a počty (GET /kviz, odhalení, pořadí) spolu sedí,
//   - komparz opravdu odpovídá (statistika „odpovědělo“ ho obsahuje),
//   - NIKDO z komparzu nemá tolik bodů jako nejlepší skutečný hráč — titul je vždycky lidský,
//   - komparz není nulový (jinak by byl k ničemu) a může porazit slabšího člověka.
const fs = require('fs');
const path = require('path');
const B = process.env.KVIZ_API || 'http://localhost:8788/api';

async function api(p, opts = {}, token) {
  const h = { 'content-type': 'application/json' };
  if (token) h.authorization = 'Bearer ' + token;
  const r = await fetch(B + p, { method: opts.method || 'GET', headers: h, body: opts.body ? JSON.stringify(opts.body) : undefined });
  let b = null; try { b = await r.json(); } catch (e) {}
  return { s: r.status, b };
}
let chyb = 0, ok = 0;
const kontrola = (c, m) => { if (c) { ok++; console.log('  OK    ' + m); } else { chyb++; console.log('  CHYBA ' + m); } };
const spi = ms => new Promise(r => setTimeout(r, Math.max(0, ms)));

const odpovedi = {};
for (const f of fs.readdirSync(path.join(__dirname, '..', 'data', 'questions')))
  for (const q of JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', 'questions', f), 'utf8'))) odpovedi[q.id] = q.answer;

async function hrac(jmeno) {
  const nick = jmeno + Math.floor(Math.random() * 1e6);
  const r = await api('/auth/register', { method: 'POST', body: { nick, pin: '4821', band: 'dospeli', age13: true } });
  return { nick, T: r.b.token };
}

(async () => {
  console.log('\nKomparz (falešní hráči prvních večerů)');
  const [A, Bh] = [await hrac('KmA'), await hrac('KmB')];
  const tempo = { za_s: 4, kol: 2, na_kolo: 3, limit_s: 4, odhaleni_s: 3, prestavka_s: 4, komparz: true };
  const z = await api('/kviz/dev', { method: 'POST', body: tempo });
  kontrola(z.s === 201 && /^kdevk/.test(z.b.id), 'zkušební kvízy s komparzem založen ' + z.s);
  const id = z.b.id;

  const g = await api('/kviz', {}, A.T);
  const komparz = g.b.kviz && g.b.kviz.pocet_hracu;
  kontrola(g.b.kviz && g.b.kviz.id === id && komparz >= 5 && komparz <= 24, 'komparz se přihlásil sám (' + komparz + ')');
  const p = await api('/kviz/' + id + '/prihlasit', { method: 'POST' }, A.T);
  await api('/kviz/' + id + '/prihlasit', { method: 'POST' }, Bh.T);
  const g2 = await api('/kviz', {}, A.T);
  kontrola(p.s === 200 && g2.b.kviz.pocet_hracu === komparz + 2, 'počet = komparz + 2 skuteční (' + g2.b.kviz.pocet_hracu + ')');

  const start = z.b.starts_at, naOt = (tempo.limit_s + tempo.odhaleni_s) * 1000;
  const otevreno = n => start + Math.floor(n / tempo.na_kolo) * (tempo.na_kolo * naOt + tempo.prestavka_s * 1000) + (n % tempo.na_kolo) * naOt;
  const celkem = tempo.kol * tempo.na_kolo;
  for (let n = 0; n < celkem; n++) {
    await spi(otevreno(n) - Date.now() + 150);
    const q = await api('/kviz/' + id + '/q/' + n, {}, A.T);
    if (q.s !== 200) { kontrola(false, 'otázka ' + n + ' ' + q.s); break; }
    const spravny = q.b.options.indexOf(odpovedi[q.b.id]);
    await api('/kviz/' + id + '/odpoved', { method: 'POST', body: { n, pick: spravny } }, A.T);
    await api('/kviz/' + id + '/odpoved', { method: 'POST', body: { n, pick: (spravny + 1) % 4 } }, Bh.T);
    await spi(otevreno(n) + tempo.limit_s * 1000 + 1600 - Date.now());
    const o = await api('/kviz/' + id + '/odhaleni/' + n, {}, A.T);
    if (n === 0) {
      kontrola(o.s === 200 && o.b.hracu === komparz + 2, 'odhalení: hráčů ' + o.b.hracu);
      kontrola(o.b.odpovedelo === komparz + 2, 'odhalení: odpověděl i komparz (' + o.b.odpovedelo + ')');
      const o2 = await api('/kviz/' + id + '/odhaleni/' + n, {}, Bh.T);
      kontrola(o2.b.odpovedelo === o.b.odpovedelo && o2.b.trefilo === o.b.trefilo, 'opakované odhalení nic nezdvojí');
    }
    if (n === tempo.na_kolo - 1) {
      await spi(otevreno(n) + naOt + 300 - Date.now());
      const po = await api('/kviz/' + id + '/poradi', {}, Bh.T);
      kontrola(po.s === 200 && po.b.pocet === komparz + 2, 'přestávka: v pořadí je komparz');
      kontrola(po.b.top[0].nick === A.nick, 'přestávka: první je skutečný hráč A');
      kontrola(po.b.top.filter(r => r.nick !== A.nick).every(r => r.score < po.b.top[0].score), 'přestávka: nikdo z komparzu nemá tolik co A');
    }
  }
  await spi(start + celkem * naOt + (tempo.kol - 1) * tempo.prestavka_s * 1000 + 300 - Date.now());
  const konec = await api('/kviz/' + id + '/poradi', {}, Bh.T);
  kontrola(konec.s === 200 && konec.b.konec && konec.b.top[0].nick === A.nick, 'konec: vítěz je skutečný hráč A');
  const ostatni = konec.b.top.filter(r => r.nick !== A.nick && r.nick !== Bh.nick);
  kontrola(ostatni.every(r => r.score < konec.b.top[0].score), 'konec: komparz pod vítězem');
  kontrola(ostatni.some(r => r.score > 0), 'konec: komparz má body (není jen do počtu)');
  kontrola(konec.b.ja && konec.b.ja.misto > 1, 'konec: B (vše špatně) skončil za komparzem, místo ' + (konec.b.ja && konec.b.ja.misto));
  const karta = await api('/kviz/' + id + '/karta', {}, A.T);
  kontrola(karta.s === 200 && karta.b.pocet === komparz + 2 && karta.b.ja && karta.b.ja.misto === 1, 'karta: 1. místo z ' + (karta.b && karta.b.pocet));

  // Druhý večer (2026-12-09): jediný člověk je přihlášený, ale celé 1. kolo mlčí (nebo
  // dorazil pozdě), pak odpovídá správně. Dřív komparz v 1. kole hrál volně, nahrál si
  // náskok a titul mohl vyhrát falešný hráč. Teď se mlčící člověk počítá do stropu s nulou.
  const C = await hrac('KmC');
  const z2 = await api('/kviz/dev', { method: 'POST', body: tempo });
  const id2 = z2.b.id, start2 = z2.b.starts_at;
  await api('/kviz/' + id2 + '/prihlasit', { method: 'POST' }, C.T);
  const otevreno2 = n => start2 + Math.floor(n / tempo.na_kolo) * (tempo.na_kolo * naOt + tempo.prestavka_s * 1000) + (n % tempo.na_kolo) * naOt;
  for (let n = 0; n < celkem; n++) {
    await spi(otevreno2(n) - Date.now() + 150);
    const q = await api('/kviz/' + id2 + '/q/' + n, {}, C.T);
    // Ve 2. kole odpovídá, ale správně jen na poslední otázku — jinak by člověk náskok
    // komparzu z 1. kola dohnal i se starým kódem a test by chybu nechytil (ověřeno mutací).
    if (n >= tempo.na_kolo && q.s === 200) {
      const s = q.b.options.indexOf(odpovedi[q.b.id]);
      await api('/kviz/' + id2 + '/odpoved', { method: 'POST', body: { n, pick: n === celkem - 1 ? s : (s + 1) % 4 } }, C.T);
    }
    await spi(otevreno2(n) + tempo.limit_s * 1000 + 1600 - Date.now());
    await api('/kviz/' + id2 + '/odhaleni/' + n, {}, C.T);
  }
  await spi(start2 + celkem * naOt + (tempo.kol - 1) * tempo.prestavka_s * 1000 + 300 - Date.now());
  const konec2 = await api('/kviz/' + id2 + '/poradi', {}, C.T);
  kontrola(konec2.s === 200 && konec2.b.top[0].nick === C.nick,
    'mlčící 1. kolo: vítěz je pořád člověk (' + (konec2.b && konec2.b.top[0] && konec2.b.top[0].nick) + ')');
  kontrola(konec2.b.top.filter(r => r.nick !== C.nick).every(r => r.score < konec2.b.top[0].score),
    'mlčící 1. kolo: komparz pod člověkem');

  console.log('\n' + (chyb ? 'NEPROŠLO: ' + chyb + ' chyb, ' + ok + ' v pořádku' : 'VŠE V POŘÁDKU: ' + ok + ' kontrol'));
  console.log('Zkušební kvíz ' + id + ' zůstal v lokální databázi (skončil, na úvodu se neukáže jako příští).');
  process.exit(chyb ? 1 : 0);
})().catch(e => { console.error('Test spadl:', e); process.exit(1); });
