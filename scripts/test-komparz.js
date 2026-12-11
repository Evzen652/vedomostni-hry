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

  // Kolo vlastním tempem (2026-12-09): komparz odpovídá až po KONCI KOLA.
  const start = z.b.starts_at, okno = tempo.na_kolo * (tempo.limit_s + tempo.odhaleni_s) * 1000;
  const kolo = (st, i) => ({ od: st + i * (okno + tempo.prestavka_s * 1000), do: st + i * (okno + tempo.prestavka_s * 1000) + okno });
  const celkem = tempo.kol * tempo.na_kolo;
  for (let i = 0; i < tempo.kol; i++) {
    await spi(kolo(start, i).od - Date.now() + 150);
    for (let n = i * tempo.na_kolo; n < (i + 1) * tempo.na_kolo; n++) {
      const q = await api('/kviz/' + id + '/q/' + n, {}, A.T);
      if (q.s !== 200) { kontrola(false, 'otázka ' + n + ' ' + q.s); break; }
      const spravny = q.b.options.indexOf(odpovedi[q.b.id]);
      await api('/kviz/' + id + '/odpoved', { method: 'POST', body: { n, pick: spravny } }, A.T);
      await api('/kviz/' + id + '/q/' + n, {}, Bh.T);
      await api('/kviz/' + id + '/odpoved', { method: 'POST', body: { n, pick: (spravny + 1) % 4 } }, Bh.T);
    }
    await spi(kolo(start, i).do - Date.now() + 300);
    if (i === 0) {
      const o = await api('/kviz/' + id + '/odhaleni/0', {}, A.T);
      kontrola(o.s === 200 && o.b.hracu === komparz + 2, 'odhalení po kole: hráčů ' + o.b.hracu);
      kontrola(o.b.odpovedelo === komparz + 2, 'odhalení po kole: odpověděl i komparz (' + o.b.odpovedelo + ')');
      const o2 = await api('/kviz/' + id + '/odhaleni/0', {}, Bh.T);
      kontrola(o2.b.odpovedelo === o.b.odpovedelo && o2.b.trefilo === o.b.trefilo, 'opakované odhalení nic nezdvojí');
      const po = await api('/kviz/' + id + '/poradi', {}, Bh.T);
      kontrola(po.s === 200 && po.b.pocet === komparz + 2, 'přestávka: v pořadí je komparz');
      kontrola(po.b.top[0].nick === A.nick, 'přestávka: první je skutečný hráč A');
      kontrola(po.b.top.filter(r => r.nick !== A.nick).every(r => r.score < po.b.top[0].score), 'přestávka: nikdo z komparzu nemá tolik co A');
    }
  }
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
  for (let i = 0; i < tempo.kol; i++) {
    await spi(kolo(start2, i).od - Date.now() + 150);
    // Ve 2. kole odpovídá, ale správně jen na poslední otázku — jinak by člověk náskok
    // komparzu z 1. kola dohnal i se starým kódem a test by chybu nechytil (ověřeno mutací).
    if (i >= 1) for (let n = i * tempo.na_kolo; n < (i + 1) * tempo.na_kolo; n++) {
      const q = await api('/kviz/' + id2 + '/q/' + n, {}, C.T);
      const s = q.b.options.indexOf(odpovedi[q.b.id]);
      await api('/kviz/' + id2 + '/odpoved', { method: 'POST', body: { n, pick: n === celkem - 1 ? s : (s + 1) % 4 } }, C.T);
    }
    await spi(kolo(start2, i).do - Date.now() + 300);
    await api('/kviz/' + id2 + '/poradi', {}, C.T);
  }
  const konec2 = await api('/kviz/' + id2 + '/poradi', {}, C.T);
  kontrola(konec2.s === 200 && konec2.b.top[0].nick === C.nick,
    'mlčící 1. kolo: vítěz je pořád člověk (' + (konec2.b && konec2.b.top[0] && konec2.b.top[0].nick) + ')');
  kontrola(konec2.b.top.filter(r => r.nick !== C.nick).every(r => r.score < konec2.b.top[0].score),
    'mlčící 1. kolo: komparz pod člověkem');

  // Třetí večer (2026-12-09, viděno na zkušebním večeru): jediný člověk dá v 1. kole jen
  // jednu otázku ze tří. Dřív měl celý komparz v přestávce nuly, protože každá jeho správná
  // odpověď by člověka přetáhla a počítala se jako špatná. Teď „správně, ale pomaleji“.
  const D = await hrac('KmD');
  // Ostré tempo 30 s: při 4 s by komparz sbíral málo bodů přirozeně a test by starou chybu
  // nerozlišil. Jediné kolo, aby večer doběhl a nepřekážel dalším testům.
  const tempo3 = { za_s: 3, kol: 1, na_kolo: 4, limit_s: 30, odhaleni_s: 2, prestavka_s: 2, komparz: true };
  const z3 = await api('/kviz/dev', { method: 'POST', body: tempo3 });
  const id3 = z3.b.id, start3 = z3.b.starts_at;
  const konec3 = start3 + tempo3.na_kolo * (tempo3.limit_s + tempo3.odhaleni_s) * 1000;
  await api('/kviz/' + id3 + '/prihlasit', { method: 'POST' }, D.T);
  await spi(start3 - Date.now() + 150);
  for (let n = 0; n < tempo3.na_kolo; n++) {
    const q = await api('/kviz/' + id3 + '/q/' + n, {}, D.T);
    const s = q.b.options.indexOf(odpovedi[q.b.id]);
    const dobre = n < 3;
    if (dobre) await spi(24000);   // pomalu: ~120 bodů za otázku, komparz by měl skoro vždy víc
    await api('/kviz/' + id3 + '/odpoved', { method: 'POST', body: { n, pick: dobre ? s : (s + 1) % 4 } }, D.T);
  }
  await spi(konec3 - Date.now() + 300);
  const po3 = await api('/kviz/' + id3 + '/poradi', {}, D.T);
  const komp3 = (po3.b && po3.b.top || []).filter(r => r.nick !== D.nick);
  kontrola(po3.s === 200 && po3.b.top[0].nick === D.nick, 'slabý člověk: pořád první (' + (po3.b && po3.b.top[0] && po3.b.top[0].score) + ' b)');
  kontrola(komp3.filter(r => r.score > 0).length >= 3, 'slabý člověk: komparz nemá samé nuly (' + komp3.map(r => r.score).join(', ') + ')');
  kontrola(komp3.every(r => r.score < po3.b.top[0].score), 'slabý člověk: komparz pořád pod ním');
  // Komparz se nesmí nahrnout těsně pod vedoucího (2026-12-10: 521, 520, 518, 518, 515…).
  const tesne = komp3.filter(r => r.score >= po3.b.top[0].score * 0.95).length;
  kontrola(tesne <= 3, 'slabý člověk: komparz se nehrne pod něj (do 5 % pod ním jen ' + tesne + ')');

  console.log('\n' + (chyb ? 'NEPROŠLO: ' + chyb + ' chyb, ' + ok + ' v pořádku' : 'VŠE V POŘÁDKU: ' + ok + ' kontrol'));
  console.log('Zkušební kvíz ' + id + ' zůstal v lokální databázi (skončil, na úvodu se neukáže jako příští).');
  process.exit(chyb ? 1 : 0);
})().catch(e => { console.error('Test spadl:', e); process.exit(1); });
