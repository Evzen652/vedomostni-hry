// Test API živého kvízu proti běžícímu `npm run dev` na portu 8788.
// Kvíz si zakládá přes /api/kviz/dev se zkráceným tempem (sekundy místo minut),
// takže celý večer proběhne za ~50 s.
//
// KOLO VLASTNÍM TEMPEM (2026-12-09): uvnitř kola si hráč otázky otevírá sám, stopky běží
// od otevření a odpověď hned vrací odhalení. Hlídá hlavně:
//   - otázka nejde ven před začátkem kola, odhalení ne dřív, než hráč odpověděl / vypršel mu čas,
//   - odpověď bez otevření (409) a po lhůtě (410) neprojde, druhá odpověď taky ne (409),
//   - body odpovídají času od OTEVŘENÍ otázky (ne od začátku kola),
//   - statistika „X z Y“ a pořadí až po konci kola, přestávka pevně koncem kola.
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

// Správnou odpověď test zná z dat (server ji před odpovědí neposílá).
const odpovedi = {}, detske = new Set();
for (const f of fs.readdirSync(path.join(__dirname, '..', 'data', 'questions'))) {
  for (const q of JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', 'questions', f), 'utf8'))) { odpovedi[q.id] = q.answer; if (q.kids === true) detske.add(q.id); }
}

async function hrac(jmeno) {
  const nick = jmeno + Math.floor(Math.random() * 1e6);
  const r = await api('/auth/register', { method: 'POST', body: { nick, pin: '4821', band: 'dospeli', age13: true } });
  return { nick, T: r.b.token };
}

(async () => {
  console.log('\nŽivý kvíz (kolo vlastním tempem)');
  const [A, Bh, C] = [await hrac('KvA'), await hrac('KvB'), await hrac('KvC')];
  const tempo = { za_s: 3, kol: 2, na_kolo: 3, limit_s: 4, odhaleni_s: 3, prestavka_s: 4 };
  const z = await api('/kviz/dev', { method: 'POST', body: tempo });
  kontrola(z.s === 201 && z.b.id, 'zkušební kvíz založen ' + z.s);
  const id = z.b.id;

  const g = await api('/kviz', {}, A.T);
  kontrola(g.s === 200 && g.b.kviz && g.b.kviz.id === id, 'GET /kviz vrací nejbližší (zkušební) kvíz');
  kontrola(g.b.kviz && g.b.kviz.prihlasen === false && typeof g.b.server_now === 'number', 'nepřihlášený, se serverovým časem');
  kontrola(!JSON.stringify(g.b).includes('question_ids'), 'GET /kviz neprozrazuje otázky');
  const anon = await api('/kviz');
  kontrola(anon.s === 200 && anon.b.ja === null, 'GET /kviz jde i bez přihlášení');

  kontrola((await api('/kviz/' + id + '/prihlasit', { method: 'POST' })).s === 401, 'přihlásit do kvízu chce profil');
  const p = await api('/kviz/' + id + '/prihlasit', { method: 'POST', body: { zdroj: 'FB-Streda!!' } }, A.T);
  kontrola(p.s === 200 && p.b.pocet_hracu === 1, 'A přihlášen');
  await api('/kviz/' + id + '/prihlasit', { method: 'POST' }, Bh.T);
  const p2 = await api('/kviz/' + id + '/prihlasit', { method: 'POST' }, A.T);
  kontrola(p2.s === 200 && p2.b.pocet_hracu === 2, 'druhé přihlášení nic nezdvojí');

  const pred = await api('/kviz/' + id + '/q/0', {}, A.T);
  kontrola(pred.s === 425 && pred.b.za_ms > 0, 'otázka před začátkem kola → 425');
  kontrola((await api('/kviz/' + id + '/q/0', {}, C.T)).s === 403, 'nepřihlášený hráč otázku nedostane');
  kontrola((await api('/kviz/' + id + '/poradi', {}, A.T)).s === 425, 'pořadí před prvním kolem zavřené');

  const start = z.b.starts_at;
  const okno = tempo.na_kolo * (tempo.limit_s + tempo.odhaleni_s) * 1000;
  const kolo = i => ({ od: start + i * (okno + tempo.prestavka_s * 1000), do: start + i * (okno + tempo.prestavka_s * 1000) + okno });
  const celkem = tempo.kol * tempo.na_kolo;
  let bodyA = 0, bodyB = 0;
  const vydane = [];

  // ---- 1. kolo: A jde rychle a správně, B na první otázce nestihne čas
  await spi(kolo(0).od - Date.now() + 150);
  kontrola((await api('/kviz/' + id + '/odpoved', { method: 'POST', body: { n: 0, pick: 0 } }, A.T)).s === 409,
    'odpověď na neotevřenou otázku → 409');
  const qB = await api('/kviz/' + id + '/q/0', {}, Bh.T);   // B otevře, ale neodpoví
  for (let n = 0; n < tempo.na_kolo; n++) {
    const q = await api('/kviz/' + id + '/q/' + n, {}, A.T);
    if (q.s !== 200) { kontrola(false, 'otázka ' + n + ' ' + q.s + ' ' + JSON.stringify(q.b)); break; }
    vydane.push(q.b.id);
    const spravny = q.b.options.indexOf(odpovedi[q.b.id]);
    if (n === 0) {
      kontrola(!('answer' in q.b) && !('correct_index' in q.b), 'otázka neobsahuje správnou odpověď');
      kontrola(q.b.kolo === 1 && q.b.v_kole === 1 && q.b.total === celkem, 'otázka nese kolo a pořadí');
      kontrola(q.b.otevreno && q.b.lhuta - q.b.otevreno === tempo.limit_s * 1000 && q.b.kolo_do === kolo(0).do,
        'otázka nese okamžik otevření, lhůtu a konec kola');
      kontrola((await api('/kviz/' + id + '/odhaleni/0', {}, A.T)).s === 425, 'odhalení před odpovědí → 425');
      kontrola((await api('/kviz/' + id + '/odhaleni/0')).s === 425, 'nepřihlášený odhalení během kola nedostane');
      const q2 = await api('/kviz/' + id + '/q/0', {}, A.T);
      kontrola(q2.b.otevreno === q.b.otevreno, 'opakované načtení stopky nevynuluje');
    }
    if (n === 1) await spi(1000);   // čas se měří od otevření, ne od začátku kola
    const a = await api('/kviz/' + id + '/odpoved', { method: 'POST', body: { n, pick: spravny } }, A.T);
    bodyA += (a.b && a.b.ja && a.b.ja.points) || 0;
    if (n === 0) {
      kontrola(a.s === 200 && a.b.correct_index === spravny && a.b.correct_answer === odpovedi[q.b.id] && a.b.explanation,
        'odpověď hned vrací odhalení (správná odpověď, vysvětlení)');
      kontrola(a.b.ja && a.b.ja.correct && a.b.ja.points > 100 && a.b.ja.score === a.b.ja.points, 'odpověď nese můj výsledek a skóre');
      kontrola(a.b.odpovedelo === null && a.b.trefilo === null, 'statistika „X z Y“ během kola není');
      kontrola((await api('/kviz/' + id + '/odpoved', { method: 'POST', body: { n, pick: (spravny + 1) % 4 } }, A.T)).s === 409, 'druhá odpověď → 409');
      kontrola((await api('/kviz/' + id + '/odhaleni/0', {}, A.T)).s === 200, 'po odpovědi jde odhalení znovu načíst');
    }
    if (n === 1) kontrola(a.b.ms >= 900 && a.b.ms < 2500, 'čas se měří od otevření otázky (' + a.b.ms + ' ms)');
  }
  const g1 = await api('/kviz', {}, A.T);
  kontrola(g1.b.kviz && g1.b.kviz.moje_skore === bodyA && JSON.stringify(g1.b.kviz.hotove) === '[0,1,2]',
    'GET /kviz: skóre a hotové otázky pro návrat do kola (' + (g1.b.kviz && JSON.stringify(g1.b.kviz.hotove)) + ')');
  kontrola(JSON.stringify(g1.b.kviz.trefene) === '[0,1,2]', 'GET /kviz: trefené otázky pro počet správných po obnovení stránky');
  kontrola((await api('/kviz/' + id + '/poradi', {}, A.T)).s === 425, 'pořadí během kola zavřené, i když A dohrál');

  // B: otevřel 0. otázku, po lhůtě už neodpoví, ale odhalení dostane hned.
  await spi(qB.b.otevreno + tempo.limit_s * 1000 + 1700 - Date.now());
  kontrola((await api('/kviz/' + id + '/odpoved', { method: 'POST', body: { n: 0, pick: 1 } }, Bh.T)).s === 410, 'odpověď po lhůtě → 410');
  const oB = await api('/kviz/' + id + '/odhaleni/0', {}, Bh.T);
  kontrola(oB.s === 200 && oB.b.ja && oB.b.ja.pick === null, 'po vypršení času dostane B odhalení hned, bez tipu');
  const gB = await api('/kviz', {}, Bh.T);
  kontrola(gB.b.kviz && (gB.b.kviz.hotove || []).includes(0), 'otázka s vypršeným časem je pro B hotová');
  kontrola(gB.b.kviz && Array.isArray(gB.b.kviz.trefene) && !gB.b.kviz.trefene.includes(0), 'otázka s vypršeným časem není trefená');
  // B odpoví na další dvě schválně špatně.
  for (let n = 1; n < tempo.na_kolo; n++) {
    const q = await api('/kviz/' + id + '/q/' + n, {}, Bh.T);
    const a = await api('/kviz/' + id + '/odpoved', { method: 'POST', body: { n, pick: (q.b.options.indexOf(odpovedi[q.b.id]) + 1) % 4 } }, Bh.T);
    bodyB += (a.b && a.b.ja && a.b.ja.points) || 0;
  }

  // ---- přestávka: pevně koncem kola
  await spi(kolo(0).do - Date.now() + 300);
  const po = await api('/kviz/' + id + '/poradi', {}, Bh.T);
  kontrola(po.s === 200 && po.b.po_kole === 1 && po.b.top[0].nick === A.nick && po.b.ja && po.b.ja.misto === 2, 'přestávka: pořadí po 1. kole, B na 2. místě');
  const st0 = await api('/kviz/' + id + '/odhaleni/0', {}, A.T);
  kontrola(st0.b.odpovedelo === 1 && st0.b.trefilo === 1, 'po kole: statistika otázky (odpovědělo 1, trefilo 1)');
  kontrola((await api('/kviz/' + id + '/odhaleni/1')).s === 200, 'po kole dostane odhalení každý (rozbor)');
  const q3 = await api('/kviz/' + id + '/q/' + tempo.na_kolo, {}, A.T);
  kontrola(q3.s === 425, 'otázka 2. kola v přestávce → 425');

  // ---- 2. kolo: oba odpoví, A správně, B špatně
  await spi(kolo(1).od - Date.now() + 150);
  for (let n = tempo.na_kolo; n < celkem; n++) {
    const q = await api('/kviz/' + id + '/q/' + n, {}, A.T);
    vydane.push(q.b.id);
    const s = q.b.options.indexOf(odpovedi[q.b.id]);
    bodyA += ((await api('/kviz/' + id + '/odpoved', { method: 'POST', body: { n, pick: s } }, A.T)).b.ja || {}).points || 0;
    await api('/kviz/' + id + '/q/' + n, {}, Bh.T);
    bodyB += ((await api('/kviz/' + id + '/odpoved', { method: 'POST', body: { n, pick: (s + 1) % 4 } }, Bh.T)).b.ja || {}).points || 0;
  }
  kontrola((await api('/kviz/' + id + '/poradi', {}, A.T)).s === 425, 'pořadí během 2. kola zavřené');

  await spi(kolo(1).do - Date.now() + 300);
  const konec = await api('/kviz/' + id + '/poradi', {}, A.T);
  kontrola(vydane.length === celkem && !vydane.some(id => detske.has(id)), 'večer bez dětských otázek (' + vydane.filter(id => detske.has(id)).length + ' z ' + vydane.length + ')');
  kontrola(konec.s === 200 && konec.b.konec && konec.b.pocet === 2, 'po konci: pořadí dostupné');
  kontrola(konec.b.ja && konec.b.ja.misto === 1 && konec.b.ja.score === bodyA && konec.b.ja.spravne === celkem,
    'A vyhrál, body sedí na součet z odpovědí (' + (konec.b.ja && konec.b.ja.score) + ' = ' + bodyA + ')');
  kontrola(konec.b.top[1] && konec.b.top[1].score === 0 && bodyB === 0, 'B má nulu');
  kontrola((await api('/kviz/' + id + '/prihlasit', { method: 'POST' }, C.T)).s === 410, 'po konci se přihlásit nedá');

  // Karta ke sdílení: trefa večera = správně zodpovězená otázka s nejnižší úspěšností.
  // A trefil vše, B nic → u otázek, kde odpověděli oba, je to 1 z 2 (50 %).
  const ka = await api('/kviz/' + id + '/karta', {}, A.T);
  kontrola(ka.s === 200 && ka.b.ja && ka.b.ja.misto === 1 && ka.b.ja.spravne === celkem && ka.b.pocet === 2,
    'karta: moje místo a počet správných');
  kontrola(ka.b.ja && ka.b.ja.trefa && ka.b.ja.trefa.procent === 50 && ka.b.ja.trefa.trefilo === 1 &&
    vydane.includes(ka.b.ja.trefa.id), 'karta: trefa večera je otázka, kterou dal jen A (50 %)');
  kontrola(ka.b.top.length === 2 && ka.b.top[0].nick === A.nick, 'karta: výsledky večera nesou top');
  const kc = await api('/kviz/' + id + '/karta', {}, C.T);
  kontrola(kc.s === 200 && kc.b.ja === null && kc.b.top.length === 2, 'karta: kdo nehrál, dostane jen výsledky večera');
  const g2 = await api('/kviz', {}, A.T);
  kontrola(g2.b.predchozi && g2.b.predchozi.vitez && g2.b.predchozi.vitez.nick === A.nick, 'GET /kviz hlásí vítěze minulého kvízu');
  kontrola(g2.b.kviz && g2.b.kviz.id !== id && /^k\d{12}$/.test(g2.b.kviz.id), 'další pravidelný termín se založil sám (' + (g2.b.kviz && g2.b.kviz.id) + ')');

  console.log(chyb ? '\nNĚCO NEPROŠLO: ' + chyb + ' z ' + (ok + chyb) : '\nVŠE V POŘÁDKU: ' + ok + ' kontrol');
  if (chyb) process.exitCode = 1;
})().catch(e => { console.error('Test spadl:', e); process.exitCode = 1; });
