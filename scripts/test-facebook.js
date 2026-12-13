// Přihlášení přes Facebook (2026-12-13) bez sítě, bez klíčů a bez databáze: odpovědi
// Facebooku i D1 jsou falešné. Skutečné přihlášení jde ověřit jen s klíči aplikace.
//   npm run test:facebook
let chyb = 0, ok = 0;
const kontrola = (c, m) => { if (c) { ok++; console.log('  OK    ' + m); } else { chyb++; console.log('  CHYBA ' + m); } };
const frag = r => decodeURIComponent((r.headers.get('location') || '').split('#')[1] || '');

(async () => {
  const { onRequestGet: start } = await import('../functions/api/auth/facebook/index.js');
  const { onRequestGet: zpet } = await import('../functions/api/auth/facebook/zpet.js');
  const { over } = await import('../functions/_lib/prihlaseni.js');

  let ucet = null, hledano = null;
  const env = {
    SESSION_SECRET: 'testovaci-tajemstvi', FACEBOOK_APP_ID: '123', FACEBOOK_APP_SECRET: 'tajne-fb',
    DB: { prepare: () => ({ bind(...a) { hledano = a; return this; }, async first() { return ucet; } }) },
  };
  const O = 'https://cestokviz.cz';
  const zadost = (cesta, cookie) => new Request(O + cesta, cookie ? { headers: { cookie } } : {});

  const bez = await start({ request: zadost('/api/auth/facebook'), env: { SESSION_SECRET: 'x' } });
  kontrola(bez.status === 503, 'bez klíčů vrací 503 (appka tlačítko neukáže)');

  const s = await start({ request: zadost('/api/auth/facebook'), env });
  const cil = new URL(s.headers.get('location'));
  kontrola(s.status === 302 && cil.origin === 'https://www.facebook.com' && /^\/v\d+\.\d+\/dialog\/oauth$/.test(cil.pathname), 'přesměrování na dialog Facebooku');
  kontrola(cil.searchParams.get('scope') === 'public_profile', 'žádá jen public_profile (ne e-mail)');
  kontrola(cil.searchParams.get('redirect_uri') === O + '/api/auth/facebook/zpet', 'návratová adresa');
  kontrola(!cil.href.includes('tajne-fb'), 'tajný klíč v adrese pro prohlížeč není');
  const sc = s.headers.get('set-cookie');
  kontrola(/HttpOnly/.test(sc) && /Secure/.test(sc) && /SameSite=Lax/.test(sc), 'cookie je HttpOnly, Secure, SameSite=Lax');
  const cookie = sc.split(';')[0], state = encodeURIComponent(cil.searchParams.get('state'));

  let volani = [], odpovedi = {};
  globalThis.fetch = async u => {
    const url = new URL(u); volani.push(url);
    const o = url.pathname.endsWith('/oauth/access_token') ? odpovedi.token : odpovedi.me;
    return new Response(JSON.stringify(o.b), { status: o.s });
  };
  const dobre = () => { volani = []; odpovedi = { token: { s: 200, b: { access_token: 'TOK' } }, me: { s: 200, b: { id: '10159999' } } }; };
  const navrat = (q, c = cookie) => zpet({ request: zadost('/api/auth/facebook/zpet?' + q, c), env });

  dobre();
  const novy = await navrat('code=K&state=' + state);
  const pruchod = await over(env, frag(novy).replace(/^novy=/, ''), 'pruchod');
  kontrola(/^novy=/.test(frag(novy)) && pruchod && pruchod.p === 'facebook' && pruchod.s === '10159999' && pruchod.e === null,
    'nový hráč dostane průchod k přezdívce (bez e-mailu)');
  kontrola(volani[0].searchParams.get('redirect_uri') === O + '/api/auth/facebook/zpet' && volani[0].searchParams.get('code') === 'K', 'výměna kódu se stejnou návratovou adresou');
  kontrola(volani[1].searchParams.get('fields') === 'id' && /^[0-9a-f]{64}$/.test(volani[1].searchParams.get('appsecret_proof')), 'čte jen číslo účtu, s důkazem klíče');
  kontrola(!/TOK|tajne-fb/.test(novy.headers.get('location')), 'token Facebooku ani klíč se k hráči nedostanou');
  kontrola(/zk_oauth=;.*Max-Age=0/.test(novy.headers.get('set-cookie')), 'cookie se po návratu maže');

  ucet = { id: 'u1', nick: 'Pepa', token_epoch: 0, deleted_at: null };
  const znamy = await navrat('code=K&state=' + state);
  kontrola(/^prihlasen=u1\./.test(frag(znamy)) && hledano[0] === 'facebook', 'známý hráč je rovnou přihlášen');
  ucet = null;

  dobre();
  for (const [popis, q, c] of [
    ['cizí cookie', 'code=K&state=' + state, 'zk_oauth=' + '0'.repeat(32)],
    ['bez cookie', 'code=K&state=' + state, ''],
    ['podvržený state', 'code=K&state=podvrh', cookie],
  ]) kontrola(frag(await navrat(q, c)) === 'prihlaseni-chyba=vyprselo', popis + ' se odmítne');
  kontrola(volani.length === 0, 'odmítnutý návrat se Facebooku vůbec neptá');
  const { podepis } = await import('../functions/_lib/prihlaseni.js');
  const googli = await podepis(env, { d: 'google', n: cookie.split('=')[1] }, 60000);
  kontrola(frag(await navrat('code=K&state=' + encodeURIComponent(googli))) === 'prihlaseni-chyba=vyprselo', 'state od Googlu tu neplatí');
  kontrola(frag(await navrat('error=access_denied&state=' + state)) === 'prihlaseni-chyba=zruseno', 'zrušení hráčem');

  odpovedi.token = { s: 400, b: { error: {} } };
  kontrola(frag(await navrat('code=K&state=' + state)) === 'prihlaseni-chyba=facebook', 'Facebook kód odmítne → srozumitelná chyba');
  dobre(); odpovedi.me = { s: 200, b: {} };
  kontrola(frag(await navrat('code=K&state=' + state)) === 'prihlaseni-chyba=facebook', 'odpověď bez čísla účtu → chyba, ne profil');

  console.log(chyb ? '\nNĚCO NEPROŠLO: ' + chyb + ' z ' + (ok + chyb) : '\nVŠE V POŘÁDKU: ' + ok + ' kontrol');
  if (chyb) process.exitCode = 1;
})().catch(e => { console.error('Test spadl:', e); process.exitCode = 1; });
