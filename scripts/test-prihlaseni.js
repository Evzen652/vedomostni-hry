// Test přihlášení odkazem e-mailem a dokončení profilu (2026-11-06) proti běžícímu
// `npm run dev`. Lokálně (ALLOW_DEV_SECRET) vrací /auth/odkaz odkaz přímo v odpovědi
// (`dev_odkaz`), takže jde projít celý tok bez pošty. Google se tu dá ověřit jen
// zčásti (přesměrování a odmítnutí podvrženého návratu) — skutečné přihlášení chce
// Googlem vydaný klíč, viz docs/prihlaseni.md.
const B = process.env.KVIZ_API || 'http://localhost:8788/api';

async function api(p, opts = {}, token) {
  const h = { 'content-type': 'application/json' };
  if (token) h.authorization = 'Bearer ' + token;
  const r = await fetch(B + p, { method: opts.method || 'GET', headers: h, redirect: 'manual',
    body: opts.body ? JSON.stringify(opts.body) : undefined });
  let b = null; try { b = await r.json(); } catch (e) {}
  return { s: r.status, b, loc: r.headers.get('location') };
}
let chyb = 0, ok = 0;
const kontrola = (c, m) => { if (c) { ok++; console.log('  OK    ' + m); } else { chyb++; console.log('  CHYBA ' + m); } };
const tokenZOdkazu = u => decodeURIComponent(String(u).split('#odkaz=')[1] || '');

(async () => {
  console.log('\nPřihlášení odkazem e-mailem');
  const email = 'test' + Date.now() + '@example.com';

  kontrola((await api('/auth/odkaz', { method: 'POST', body: { email: 'neni-email' } })).s === 400, 'nesmyslný e-mail → 400');
  const o1 = await api('/auth/odkaz', { method: 'POST', body: { email: email.toUpperCase() } });
  kontrola(o1.s === 200 && o1.b.ok && /\/hra#odkaz=/.test(o1.b.dev_odkaz || ''), 'odkaz vydán (lokálně v odpovědi)');

  kontrola((await api('/auth/odkaz/over', { method: 'POST', body: { token: 'x' } })).s === 400, 'nesmyslný token → 400');
  kontrola((await api('/auth/odkaz/over', { method: 'POST', body: { token: 'A'.repeat(43) } })).s === 410, 'neznámý token → 410');

  const t1 = tokenZOdkazu(o1.b.dev_odkaz);
  const v1 = await api('/auth/odkaz/over', { method: 'POST', body: { token: t1 } });
  kontrola(v1.s === 200 && v1.b.novy && !v1.b.token && v1.b.email === email, 'nová adresa → průchod k přezdívce, e-mail malými');
  kontrola((await api('/auth/odkaz/over', { method: 'POST', body: { token: t1 } })).s === 410, 'odkaz je jednorázový');

  const nick = 'Odk' + Math.floor(Math.random() * 1e6);
  kontrola((await api('/auth/dokoncit', { method: 'POST', body: { pruchod: v1.b.novy, nick } })).s === 400, 'bez potvrzení 13+ profil nevznikne');
  const podvrh = v1.b.novy.slice(0, -3) + (v1.b.novy.endsWith('AAA') ? 'BBB' : 'AAA');
  kontrola((await api('/auth/dokoncit', { method: 'POST', body: { pruchod: podvrh, nick, age13: true } })).s === 410, 'podvržený průchod → 410');
  const d = await api('/auth/dokoncit', { method: 'POST', body: { pruchod: v1.b.novy, nick, age13: true } });
  kontrola(d.s === 201 && d.b.token && d.b.nick === nick, 'profil založen');
  const me = await api('/me', {}, d.b.token);
  kontrola(me.s === 200 && me.b.nick === nick, 'token funguje (/api/me)');
  kontrola(me.b.ma_pin === false && JSON.stringify(me.b.prihlaseni) === '["email"]' && me.b.cerstve === true,
    '/api/me říká: bez PINu, přes e-mail, čerstvě přihlášen');
  kontrola((await api('/auth/odkaz', { method: 'POST', body: { sobe: true } })).s === 401, 'odkaz „sobě“ bez přihlášení → 401');
  const sobe = await api('/auth/odkaz', { method: 'POST', body: { sobe: true } }, d.b.token);
  kontrola(sobe.s === 200 && /\/hra#odkaz=/.test(sobe.b.dev_odkaz || ''), 'odkaz „sobě“ jde na adresu z identity');
  kontrola((await api('/auth/dokoncit', { method: 'POST', body: { pruchod: v1.b.novy, nick: nick + 'x', age13: true } })).s === 409,
    'tentýž průchod druhý profil nezaloží');

  // Přihlášení přezdívkou na účet bez PINu nesmí shodit server (dřív by atob('!') hodil výjimku).
  kontrola((await api('/auth/login', { method: 'POST', body: { nick, pin: '1234' } })).s === 401, 'PIN na účet bez PINu → 401, ne 500');

  const o2 = await api('/auth/odkaz', { method: 'POST', body: { email } });
  const v2 = await api('/auth/odkaz/over', { method: 'POST', body: { token: tokenZOdkazu(o2.b.dev_odkaz) } });
  kontrola(v2.s === 200 && v2.b.token && v2.b.nick === nick, 'známá adresa → rovnou přihlášen pod svou přezdívkou');

  // Tři odkazy na adresu (o1, „sobě“, o2) už padly; další se tiše nevydá (stejná odpověď, bez odkazu).
  await api('/auth/odkaz', { method: 'POST', body: { email } });
  const o4 = await api('/auth/odkaz', { method: 'POST', body: { email } });
  kontrola(o4.s === 200 && o4.b.ok && !o4.b.dev_odkaz, 'nejvýš 3 odkazy na adresu za hodinu, odpověď se nemění');

  // Smazání profilu bez PINu: stačí čerstvé přihlášení. Pak jde tutéž adresu použít znovu.
  // Z kvízu, který ještě nezačal, se smazaný hráč odhlásí (jinak by čekárna počítala náhrobek).
  const kv = await api('/kviz', {}, v2.b.token);
  const vKvizu = kv.b && kv.b.kviz && Date.now() < kv.b.kviz.starts_at
    && (await api('/kviz/' + kv.b.kviz.id + '/prihlasit', { method: 'POST', body: {} }, v2.b.token)).s === 200;
  const pocetPred = vKvizu ? (await api('/kviz')).b.kviz.pocet_hracu : 0;
  const sm = await api('/me', { method: 'DELETE', body: {} }, v2.b.token);
  kontrola(sm.s === 200 && sm.b.smazano, 'profil bez PINu jde smazat čerstvým přihlášením');
  if (vKvizu) kontrola((await api('/kviz')).b.kviz.pocet_hracu === pocetPred - 1, 'smazaný hráč zmizel z nadcházejícího kvízu');
  else console.log('  (kvíz už běží, kontrola odhlášení z kvízu přeskočena)');
  const email2 = 'znovu' + Date.now() + '@example.com';
  const o5 = await api('/auth/odkaz', { method: 'POST', body: { email: email2 } });
  const v5 = await api('/auth/odkaz/over', { method: 'POST', body: { token: tokenZOdkazu(o5.b.dev_odkaz) } });
  kontrola(v5.s === 200 && v5.b.novy, 'jiná adresa po smazání → zase nový profil');

  console.log('\nGoogle (bez skutečného klíče)');
  const g = await api('/auth/google');
  if (g.s === 503) {
    kontrola(true, 'bez GOOGLE_CLIENT_ID vrací 503 (appka tlačítko neukáže)');
  } else {
    kontrola(g.s === 302 && /^https:\/\/accounts\.google\.com\//.test(g.loc) && /scope=openid\+email&/.test(g.loc),
      'přesměrování na Google jen s rozsahem openid email');
  }
  const zp = await api('/auth/google/zpet?code=x&state=podvrh');
  kontrola(zp.s === 302 && /#prihlaseni-chyba=/.test(zp.loc || ''), 'podvržený návrat od Googlu se odmítne');

  console.log(chyb ? '\nNĚCO NEPROŠLO: ' + chyb + ' z ' + (ok + chyb) : '\nVŠE V POŘÁDKU: ' + ok + ' kontrol');
  if (chyb) process.exitCode = 1;
})().catch(e => { console.error('Test spadl:', e); process.exitCode = 1; });
