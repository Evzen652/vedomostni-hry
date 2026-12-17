// Test denní desítky (2026-12-13) proti běžícímu `npm run dev`. Čas posouvá hlavičkou `x-ted`,
// kterou server bere jen lokálně (ALLOW_DEV_SECRET), takže projde půlnoc, řadu dní i týden za pár
// vteřin. Dny jsou v roce 2031, ať se neplete do dnešní hry; sady se mezi běhy znovu použijí.
const fs = require('fs');
const path = require('path');
const B = process.env.KVIZ_API || 'http://localhost:8788/api';

let chyb = 0, ok = 0;
const kontrola = (c, m) => { if (c) { ok++; console.log('  OK    ' + m); } else { chyb++; console.log('  CHYBA ' + m); } };
const odpovedi = {}, zeme = {}, rychle = fs.readFileSync(path.join(__dirname, '..', 'functions', '_lib', 'rychla-hra.js'), 'utf8');
for (const f of fs.readdirSync(path.join(__dirname, '..', 'data', 'questions'))) {
  for (const q of JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', 'questions', f), 'utf8'))) { odpovedi[q.id] = q; zeme[q.id] = f; }
}
const hostId = () => [...crypto.getRandomValues(new Uint8Array(16))].map(b => b.toString(16).padStart(2, '0')).join('');

async function api(p, kdo = {}, ted, body, method) {
  const h = { 'content-type': 'application/json', 'x-ted': String(ted) };
  if (kdo.T) h.authorization = 'Bearer ' + kdo.T;
  if (kdo.host) h['x-host'] = kdo.host;
  const r = await fetch(B + p, { method: method || (body ? 'POST' : 'GET'), headers: h, body: body ? JSON.stringify(body) : undefined });
  let b = null; try { b = await r.json(); } catch (e) {}
  return { s: r.status, b };
}
async function profil(j) {
  const nick = j + Math.floor(Math.random() * 1e6);
  const r = await api('/auth/register', {}, Date.now(), { nick, pin: '4821', band: 'dospeli', age13: true });
  return { nick, T: r.b.token };
}
// Tělo odpovědi: správně, nebo špatně. Výběr z více možností (od 15. 12. bývá desátý) se
// odpovídá seznamem označených dlaždic, ostatní otázky jedním číslem.
function telo(q, n, dobre) {
  if (q.vyber) {
    const ano = odpovedi[q.id].answer.split(' · ');
    const i = q.options.map((o, j) => j).filter(j => ano.includes(q.options[j]) === dobre);
    return { n, picks: dobre ? i : i.slice(0, 1) };
  }
  const i = q.options.indexOf(odpovedi[q.id].answer);
  return { n, pick: dobre ? i : (i + 1) % 4 };
}
// Odehraje den: `spravne` prvních otázek správně, zbytek špatně. Vrací čas konce.
async function zahraj(den, kdo, ted, spravne, od = 0) {
  for (let n = od; n < 10; n++) {
    const q = await api(`/denni/${den}/q/${n}`, kdo, ted);
    if (q.s !== 200) throw new Error('otázka ' + n + ' → ' + q.s + ' ' + JSON.stringify(q.b));
    ted += 5000;
    const o = await api(`/denni/${den}/odpoved`, kdo, ted, telo(q.b, n, n < spravne));
    if (o.s !== 200) throw new Error('odpověď ' + n + ' → ' + o.s);
    ted += 1000;
  }
  return ted;
}

(async () => {
  console.log('\nDenní desítka');
  // Týden po 3. 3. 2031 až ne 9. 3. 2031 (zimní čas, půlnoc = 23:00 UTC).
  const D = '2031-03-05', poledne = Date.UTC(2031, 2, 5, 11), DEN = 86400000;
  const anon = await api('/denni', {}, poledne);
  kontrola(anon.s === 200 && anon.b.denni.id === D && anon.b.ja === null && anon.b.denni.hrac === null, 'GET /denni jde bez hráče a zná pražský den ' + JSON.stringify(anon.b).slice(0, 80));
  kontrola(!/question_ids|orders/.test(JSON.stringify(anon.b)), 'GET /denni neprozrazuje otázky');
  kontrola(anon.b.denni.konec_at === Date.UTC(2031, 2, 5, 23), 'den končí pražskou půlnocí');
  kontrola((await api('/denni', {}, Date.UTC(2031, 2, 5, 22, 59))).b.denni.id === D, '23:59 v Praze je pořád týž den');
  kontrola((await api(`/denni/${D}/q/0`, {}, poledne)).s === 401, 'otázka bez čísla hosta → 401');
  kontrola((await api(`/denni/${D}/q/0`, { host: 'krátké' }, poledne).catch(() => ({ s: 401 }))).s === 401, 'nesmyslné číslo hosta → 401');

  const H = { host: hostId() };
  const q0 = await api(`/denni/${D}/q/0`, H, poledne);
  kontrola(q0.s === 200 && q0.b.options.length === 4, 'host si otevře otázku bez přihlášení');
  kontrola(!('answer' in q0.b) && !('correct_index' in q0.b), 'otázka neprozrazuje správnou odpověď');
  kontrola((await api(`/denni/${D}/odhaleni/0`, H, poledne + 5000)).s === 425, 'odhalení před odpovědí → 425');
  kontrola((await api(`/denni/${D}/odhaleni/1`, H, poledne + 5000)).s === 409, 'odhalení neotevřené otázky → 409');
  kontrola((await api(`/denni/${D}/odpoved`, H, poledne, { n: 3, pick: 0 })).s === 409, 'odpověď na neotevřenou otázku → 409');
  kontrola((await api(`/denni/${D}/vysledek`, H, poledne)).s === 425, 'výsledek (a rozbor) až po dohrání');
  await api(`/denni/${D}/q/0`, H, poledne + 8000);
  const i0 = q0.b.options.indexOf(odpovedi[q0.b.id].answer);
  const o0 = await api(`/denni/${D}/odpoved`, H, poledne + 15000, { n: 0, pick: i0 });
  kontrola(o0.s === 200 && o0.b.ja.correct && o0.b.ja.points === 150 && o0.b.ja.score === 150, 'za 15 s z 30 je 150 bodů (opakované otevření stopky nevynuluje)');
  kontrola((await api(`/denni/${D}/odpoved`, H, poledne + 16000, { n: 0, pick: i0 })).s === 409, 'druhá odpověď → 409');
  // Otázka 1: čas vyprší.
  await api(`/denni/${D}/q/1`, H, poledne + 20000);
  kontrola((await api(`/denni/${D}/odpoved`, H, poledne + 60000, { n: 1, pick: 0 })).s === 410, 'odpověď po limitu → 410');
  kontrola((await api(`/denni/${D}/odhaleni/1`, H, poledne + 60000)).s === 200, 'po vypršení času se odpověď odhalí');
  const g = await api('/denni', H, poledne + 61000);
  kontrola(JSON.stringify(g.b.denni.hrac.hotove) === '[0,1]' && JSON.stringify(g.b.denni.hrac.trefene) === '[0]' && !g.b.denni.hrac.dohrano, 'po obnovení stránky ví, kde pokračovat');
  let t = await zahraj(D, H, poledne + 70000, 7, 2);
  const vh = await api(`/denni/${D}/vysledek`, H, t);
  kontrola(vh.s === 200 && vh.b.ja.spravne === 6 && vh.b.host === true && vh.b.rozbor.length === 10, 'host má výsledek 6 z 10 a rozbor deseti otázek');
  kontrola(vh.b.rozbor.every(p => (p.a.vyber ? p.a.vyber.spravne.every(i => p.a.correct_answer.split(' · ').includes(p.q.options[i]))
    : p.q.options[p.a.correct_index] === p.a.correct_answer) && p.a.odpovedelo >= (p.q.n === 1 ? 0 : 1)), 'rozbor sedí na odpovědi a zná úspěšnost');
  kontrola(vh.b.poradi.top.every(r => r.nick && !r.ja) && vh.b.poradi.ja === null && vh.b.ja.misto >= 1, 'host v pořadí není, ale ví, kolikátý by byl');
  kontrola(!JSON.stringify(vh.b).includes(H.host), 'číslo hosta server nikdy nevrací');

  const ids = vh.b.rozbor.map(p => p.q.id);
  kontrola(new Set(ids.map(i => zeme[i])).size === 10, 'deset otázek z deseti různých zemí');
  kontrola(ids.every(i => odpovedi[i].kids !== true && !rychle.includes('"' + i + '"') && !rychle.includes("'" + i + "'")), 'žádná dětská otázka ani otázka z rychlé hry');

  console.log('\nPřihlášení po hře');
  const P = await profil('DnP');
  const pv = await api(`/denni/${D}/vysledek`, { ...P, ...H }, t + 1000);
  kontrola(pv.s === 200 && pv.b.ja.spravne === 6 && pv.b.host === false && pv.b.poradi.top.concat(pv.b.poradi.ja).some(r => r && r.ja && r.nick === P.nick), 'výsledek hosta přešel na profil a je v pořadí se jménem');
  kontrola((await api('/denni', H, t)).b.denni.hrac === null, 'hostovi po převzetí nezbyl druhý výsledek');
  const H2 = { host: hostId() };
  await zahraj(D, H2, poledne, 10);
  const pv2 = await api(`/denni/${D}/vysledek`, { ...P, ...H2 }, t + 2000);
  kontrola(pv2.b.ja.spravne === 6, 'druhý pokus jako host první výsledek profilu nepřepíše');
  kontrola(pv2.b.ja.misto === pv.b.ja.misto && pv2.b.ja.lepsi_nez < 100, 'lepší host mu místo v pořadí nevezme, do srovnání v procentech se počítá');
  const odk = await api('/auth/odkaz', {}, Date.now(), { email: 'denni' + Date.now() + '@example.com', host: H2.host });
  kontrola(new RegExp('#odkaz=[^.]+\\.' + H2.host + '$').test(odk.b.dev_odkaz || ''), 'odkaz z e-mailu nese číslo hosta (otevře se v jiném prohlížeči)');
  const odk2 = await api('/auth/odkaz', {}, Date.now(), { email: 'dennib' + Date.now() + '@example.com', host: '"><script>' });
  kontrola(/#odkaz=[\w-]+$/.test(odk2.b.dev_odkaz || ''), 'nesmyslný host se do odkazu nedostane');

  console.log('\nVítěz dne');
  {
    // Vlastní den pro každý běh, ať ve výsledcích nepřekáží hráči z minulých běhů.
    const d = new Date(Date.UTC(2032, 0, 1) + Math.floor(Math.random() * 3000) * DEN);
    const V = d.toISOString().slice(0, 10), odp = d.getTime() + 11 * 3600000, den1 = await api('/denni', {}, odp), konec = den1.b.denni && den1.b.denni.konec_at;
    // Lokálně jsou zapnuté jazyky, takže se bere jen ze 200 přeložených otázek a ty testy časem spotřebují.
    if (!konec) throw new Error('došly lokální otázky: npx wrangler d1 execute zemekviz --local --command "DELETE FROM kviz_pouzite WHERE kviz_id LIKE \'kdev%\' OR kviz_id LIKE \'denni-203%\'"');
    const X = await profil('DnX'), Y = await profil('DnY'), Z = { host: hostId() };
    await zahraj(V, X, odp, 8);
    // Y má stejné body (čas se zaokrouhluje na setinu bonusu), ale o 20 ms rychlejší odpovědi.
    for (let n = 0, t0 = odp; n < 10; n++, t0 += 10000) {
      const q = await api(`/denni/${V}/q/${n}`, Y, t0);
      await api(`/denni/${V}/odpoved`, Y, t0 + 4980, telo(q.b, n, n < 8));
    }
    await zahraj(V, Z, odp, 10);
    const vx = (await api(`/denni/${V}/vysledek`, X, odp + 100000)).b, vy = (await api(`/denni/${V}/vysledek`, Y, odp + 100000)).b, vz = (await api(`/denni/${V}/vysledek`, Z, odp + 100000)).b;
    kontrola(vx.ja.score === vy.ja.score && vy.ja.misto === 1 && vx.ja.misto === 2, 'při stejných bodech vyhrává rychlejší');
    // Od 16. 12. je v pořadí i komparz, proto ne pevné počty: host je o místo za X a pořadí ho nepočítá.
    kontrola(vz.ja.misto === 1 && vz.ja.v_poradi === vx.ja.v_poradi + 1 && vx.poradi.pocet === vz.poradi.pocet, 'nejlepší host by byl první, v pořadí ale není');
    kontrola((await api('/denni', {}, konec + 10 * 60000)).b.vcera === null, 'do 00:30 se vítěz nehlásí (ještě se dohrává)');
    const ra = (await api('/denni', X, konec + 31 * 60000)).b.vcera;
    kontrola(ra && ra.vitez === undefined && ra.nick === Y.nick && ra.spravne === 8 && ra.pocet === 2 && ra.moje_misto === 2, 'od 00:30 úvod zná vítěze včerejška a moje místo');
    const W = await profil('DnW');
    const pozdni = await api('/denni', { ...W, ...Z }, konec + 60 * 60000);
    kontrola(pozdni.b.vcera.nick === Y.nick && pozdni.b.vcera.moje_misto === null && pozdni.b.denni.serie === 1, 'přihlášení po vyhlášení vítěze nezmění, den v řadě ale zůstane');
  }

  console.log('\nPůlnoc, řada dní a týden');
  const pozde = Date.UTC(2031, 2, 6, 22, 59, 30), D2 = '2031-03-06';
  await api('/denni', P, pozde);
  await api(`/denni/${D2}/q/0`, P, pozde);
  t = await zahraj(D2, P, pozde + 1000, 10, 0).catch(e => { console.log(e.message); return 0; });
  kontrola(t > Date.UTC(2031, 2, 6, 23), 'rozehraná desítka jde dohrát i po půlnoci');
  kontrola((await api(`/denni/${D2}/q/0`, { host: hostId() }, Date.UTC(2031, 2, 6, 23, 5))).s === 410, 'po půlnoci už nikdo nový nezačne');
  kontrola((await api('/denni/2031-03-20/q/0', P, pozde)).s === 404, 'budoucí den neexistuje');
  const s2 = await api('/denni', P, Date.UTC(2031, 2, 7, 10));
  kontrola(s2.b.denni.id === '2031-03-07' && s2.b.denni.serie === 2 && s2.b.denni.hrac === null, 'další den: nová desítka a řada 2 dny');
  const ids2 = (await api(`/denni/${D2}/vysledek`, P, Date.UTC(2031, 2, 7, 10))).b.rozbor.map(p => p.q.id);
  kontrola(!ids2.some(i => ids.includes(i)), 'otázky se mezi dny neopakují');
  kontrola((await api('/denni', P, Date.UTC(2031, 2, 8, 10))).b.denni.serie === 0, 'vynechaný den řadu přeruší');
  const ty = (await api(`/denni/${D2}/vysledek`, P, Date.UTC(2031, 2, 7, 10))).b.tyden;
  const me = ty.ja;
  kontrola(me && me.dnu === 2 && me.score === pv.b.ja.score + (await api(`/denni/${D2}/vysledek`, P, Date.UTC(2031, 2, 7, 10))).b.ja.score, 'týden sčítá body z obou dnů');
  const po = await api('/denni', {}, Date.UTC(2031, 2, 10, 10));
  kontrola(po.b.minuly_tyden && po.b.minuly_tyden.vitez.score === ty.top[0].score, 'v pondělí je znám cestovatel minulého týdne');
  kontrola((await api('/denni', {}, Date.UTC(2031, 2, 9, 22, 30))).b.denni.id === '2031-03-09', 'neděle večer ještě patří do téhož týdne');
  // Přechod na letní čas 30. 3. 2031: den má 23 hodin.
  const leto = (await api('/denni', {}, Date.UTC(2031, 2, 30, 10))).b.denni;
  kontrola(leto.id === '2031-03-30' && leto.konec_at - leto.starts_at === 23 * 3600000, 'den přechodu na letní čas má 23 hodin');

  const oba = { host: hostId() };
  await api(`/denni/${D}/q/0`, oba, poledne);
  const dvoj = await Promise.all([0, 1].map(() => api(`/denni/${D}/odpoved`, oba, poledne + 3000, { n: 0, pick: 0 })));
  kontrola(dvoj.filter(r => r.s === 200).length === 1, 'dvojklik zapíše jednu odpověď');
  const sm = await api('/me', P, Date.now(), { pin: '4821' }, 'DELETE');
  kontrola(sm.s === 200, 'profil jde smazat');
  kontrola(!JSON.stringify((await api(`/denni/${D}/vysledek`, H2, t)).b).includes(P.nick), 'přezdívka po smazání z pořadí zmizí');

  console.log(chyb ? '\nNĚCO NEPROŠLO: ' + chyb + ' z ' + (ok + chyb) : '\nVŠE V POŘÁDKU: ' + ok + ' kontrol');
  if (chyb) process.exitCode = 1;
})().catch(e => { console.error('Test spadl:', e); process.exitCode = 1; });
