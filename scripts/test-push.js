// Test oznámení ze serveru (web push, 2026-12-09).
//   1. Bez serveru: zašifrované oznámení jde ROZŠIFROVAT stejně, jak to dělá prohlížeč
//      (RFC 8291 / 8188), a podpis VAPID sedí na veřejný klíč.
//   2. Proti běžícímu `npm run dev` (port 8788, .dev.vars s klíči VAPID): odběr, rozesílka
//      15 min před a při startu, žádné dvojí odeslání, smazání neplatného odběru. Push služba
//      je tu falešná — lokální HTTP server, který požadavek zachytí a rozšifruje.
// Kdo nemá dev server, pustí jen část 1: node scripts/test-push.js --bez-serveru
const http = require('http');
const path = require('path');
const B = process.env.KVIZ_API || 'http://localhost:8788/api';
const PORT = 8799;

let chyb = 0, ok = 0;
const kontrola = (c, m) => { if (c) { ok++; console.log('  OK    ' + m); } else { chyb++; console.log('  CHYBA ' + m); } };
const b64u = b => Buffer.from(b).toString('base64url');
const zB64u = s => new Uint8Array(Buffer.from(s, 'base64url'));

// Zařízení: vlastní klíč ECDH a tajemství auth, přesně jako je vyrobí prohlížeč.
async function zarizeni() {
  const k = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']);
  const pub = new Uint8Array(await crypto.subtle.exportKey('raw', k.publicKey));
  const auth = crypto.getRandomValues(new Uint8Array(16));
  return { k, p256dh: b64u(pub), auth: b64u(auth), pub, authB: auth };
}

// HKDF ručně přes HMAC (RFC 5869), NEZÁVISLE na webpush.js — kdyby server odvozoval klíče
// špatně (prohozené parametry, chybný info řetězec), test to tak pozná.
async function hmac(klic, data) {
  const k = await crypto.subtle.importKey('raw', klic, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return new Uint8Array(await crypto.subtle.sign('HMAC', k, data));
}
const spoj = (...c) => { const o = new Uint8Array(c.reduce((a, x) => a + x.length, 0)); let i = 0; for (const x of c) { o.set(x, i); i += x.length; } return o; };
async function hkdfRucne(salt, ikm, info, n) { const prk = await hmac(salt, ikm); return (await hmac(prk, spoj(info, new Uint8Array([1])))).slice(0, n); }
async function klicePodleRfc(ecdh, auth, uaPub, asPub, salt) {
  const e = new TextEncoder();
  const ikm = await hkdfRucne(auth, ecdh, spoj(e.encode('WebPush: info'), new Uint8Array([0]), uaPub, asPub), 32);
  return { cek: await hkdfRucne(salt, ikm, e.encode('Content-Encoding: aes128gcm\0'), 16),
           nonce: await hkdfRucne(salt, ikm, e.encode('Content-Encoding: nonce\0'), 12) };
}

// Rozšifrování na straně prohlížeče (RFC 8291 / 8188), bez kódu ze serveru.
async function rozsifruj(wp, z, telo) {
  telo = new Uint8Array(telo);
  const salt = telo.slice(0, 16), idlen = telo[20], asPub = telo.slice(21, 21 + idlen), sifra = telo.slice(21 + idlen);
  const as = await crypto.subtle.importKey('raw', asPub, { name: 'ECDH', namedCurve: 'P-256' }, false, []);
  const ecdh = new Uint8Array(await crypto.subtle.deriveBits({ name: 'ECDH', public: as }, z.k.privateKey, 256));
  const { cek, nonce } = await klicePodleRfc(ecdh, z.authB, z.pub, asPub, salt);
  const klic = await crypto.subtle.importKey('raw', cek, 'AES-GCM', false, ['decrypt']);
  const otevreny = new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: nonce }, klic, sifra));
  let konec = otevreny.length - 1;
  while (konec >= 0 && otevreny[konec] === 0) konec--;
  if (otevreny[konec] !== 2) throw new Error('chybí oddělovač posledního záznamu');
  return new TextDecoder().decode(otevreny.slice(0, konec));
}

async function overJwt(jwt, verejny) {
  const [h, t, p] = jwt.split('.');
  const pub = zB64u(verejny);
  const klic = await crypto.subtle.importKey('raw', pub, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify']);
  const platny = await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, klic, zB64u(p), new TextEncoder().encode(h + '.' + t));
  return { platny, telo: JSON.parse(Buffer.from(t, 'base64url').toString()) };
}

async function api(p, opts = {}, token) {
  const h = { 'content-type': 'application/json' };
  if (token) h.authorization = 'Bearer ' + token;
  const r = await fetch(B + p, { method: opts.method || 'GET', headers: h, body: opts.body ? JSON.stringify(opts.body) : undefined });
  let b = null; try { b = await r.json(); } catch (e) {}
  return { s: r.status, b };
}

(async () => {
  const wp = await import('file://' + path.join(__dirname, '..', 'functions', '_lib', 'webpush.js').replace(/\\/g, '/'));
  const roz = await import('file://' + path.join(__dirname, '..', 'functions', '_lib', 'push-rozesilka.js').replace(/\\/g, '/'));

  console.log('\nOznámení: šifrování a podpis (bez serveru)');
  const vk = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign']);
  const env = { VAPID_PUBLIC: b64u(new Uint8Array(await crypto.subtle.exportKey('raw', vk.publicKey))),
                VAPID_PRIVATE: (await crypto.subtle.exportKey('jwk', vk.privateKey)).d };
  const z = await zarizeni();
  const text = JSON.stringify({ title: 'Kvíz začíná!', body: 'Příliš žluťoučký kůň 🌍' });
  const telo = await wp.zasifruj(text, z.p256dh, z.auth);
  kontrola(telo[16] === 0 && telo[17] === 0 && telo[18] === 16 && telo[19] === 0 && telo[20] === 65, 'hlavička aes128gcm: velikost záznamu 4096, klíč 65 B');
  kontrola(await rozsifruj(wp, z, telo) === text, 'prohlížeč oznámení rozšifruje na původní text (i s diakritikou)');
  const telo2 = await wp.zasifruj(text, z.p256dh, z.auth);
  kontrola(b64u(telo) !== b64u(telo2), 'každé šifrování je jiné (nová sůl i dočasný klíč)');
  let cizi = false;
  try { await rozsifruj(wp, await zarizeni(), telo); } catch (e) { cizi = true; }
  kontrola(cizi, 'jiné zařízení oznámení nerozšifruje');
  const jwt = await wp.vapidJwt('https://fcm.googleapis.com/fcm/send/abc', env);
  const j = await overJwt(jwt, env.VAPID_PUBLIC);
  kontrola(j.platny && j.telo.aud === 'https://fcm.googleapis.com' && j.telo.exp > Date.now() / 1000 && /^mailto:/.test(j.telo.sub),
    'VAPID: podpis sedí na veřejný klíč, aud = původ push služby, exp v budoucnu');
  const t0 = Date.parse('2026-12-13T19:00:00Z');
  kontrola(roz.druhOznameni({ starts_at: t0 }, t0 - 15 * 60000) === 'pred15' && roz.druhOznameni({ starts_at: t0 }, t0 - 5 * 60000) === null &&
    roz.druhOznameni({ starts_at: t0 }, t0) === 'start' && roz.druhOznameni({ starts_at: t0 }, t0 - 16 * 60000) === null &&
    roz.druhOznameni({ starts_at: t0 }, t0 + 5 * 60000) === null, 'okna: 15–5 min před = pred15, prvních 5 min = start');

  if (process.argv.includes('--bez-serveru')) return konec();

  console.log('\nOznámení: odběr a rozesílka (proti npm run dev)');
  const g = await api('/kviz');
  if (!g.b || !g.b.push_klic) { kontrola(false, 'GET /kviz nevrací push_klic — chybí VAPID v .dev.vars, nebo server neběží'); return konec(); }
  kontrola(true, 'GET /kviz vrací veřejný klíč VAPID');

  // Falešná push služba: zachytí požadavek, ověří hlavičky a rozšifruje tělo.
  const prijato = [];
  const zarizeniPodle = {};
  const srv = http.createServer((req, res) => {
    const kusy = [];
    req.on('data', c => kusy.push(c));
    req.on('end', async () => {
      const cesta = req.url;
      if (cesta.startsWith('/gone')) { prijato.push({ cesta }); res.writeHead(410); return res.end(); }
      const z = zarizeniPodle[cesta];
      let zprava = null;
      try { zprava = JSON.parse(await rozsifruj(wp, z, Buffer.concat(kusy))); } catch (e) { zprava = { chyba: String(e) }; }
      const auth = req.headers.authorization || '';
      const m = /^vapid t=([^,]+), k=(.+)$/.exec(auth);
      const podpis = m ? await overJwt(m[1], m[2]) : { platny: false };
      prijato.push({ cesta, zprava, podpis: podpis.platny && m[2] === g.b.push_klic, enc: req.headers['content-encoding'], ttl: req.headers.ttl });
      res.writeHead(201); res.end();
    });
  });
  await new Promise(r => srv.listen(PORT, r));

  const reg = async jmeno => (await api('/auth/register', { method: 'POST', body: { nick: jmeno + Math.floor(Math.random() * 1e6), pin: '4821', band: 'dospeli', age13: true } })).b.token;
  const A = await reg('PushA'), G = await reg('PushG'), N = await reg('PushN');
  const zA = await zarizeni(), zG = await zarizeni(), zN = await zarizeni();
  const id = 'r' + Math.random().toString(36).slice(2, 8);
  zarizeniPodle['/push/' + id] = zA;
  const odber = (z, cesta, lang) => ({ subscription: { endpoint: 'http://localhost:' + PORT + cesta, keys: { p256dh: z.p256dh, auth: z.auth } }, lang });

  kontrola((await api('/push/odber', { method: 'POST', body: odber(zA, '/push/' + id) })).s === 401, 'odběr bez přihlášení → 401');
  kontrola((await api('/push/odber', { method: 'POST', body: { subscription: { endpoint: 'http://example.com/x', keys: { p256dh: zA.p256dh, auth: zA.auth } } } }, A)).s === 400,
    'odběr na http mimo localhost → 400');
  kontrola((await api('/push/odber', { method: 'POST', body: { subscription: { endpoint: 'https://x.example/y', keys: { p256dh: 'krátký', auth: zA.auth } } } }, A)).s === 400,
    'odběr s neplatným klíčem → 400');
  kontrola((await api('/push/odber', { method: 'POST', body: odber(zA, '/push/' + id, 'cs') }, A)).s === 200, 'A se přihlásil k odběru');
  await api('/push/odber', { method: 'POST', body: odber(zG, '/gone/' + id) }, G);
  await api('/push/odber', { method: 'POST', body: odber(zN, '/push/nehraje-' + id) }, N);

  // Zkušební večer začne hned a za pár vteřin skončí (jinak by test:kviz viděl cizí nejbližší
  // večer); rozesílka dostává posunuté „teď“, takže okna 15 min před i start jde vyzkoušet.
  // A a G jsou přihlášení, N ne.
  const z1 = await api('/kviz/dev', { method: 'POST', body: { za_s: 1, kol: 1, na_kolo: 2, limit_s: 5, odhaleni_s: 2, prestavka_s: 2 } });
  const start = z1.b.starts_at;
  await api('/kviz/' + z1.b.id + '/prihlasit', { method: 'POST' }, A);
  await api('/kviz/' + z1.b.id + '/prihlasit', { method: 'POST' }, G);

  await api('/push/dev', { method: 'POST', body: { now: start - 10 * 60000 } });
  const a1 = prijato.filter(p => p.cesta === '/push/' + id);
  kontrola(a1.length === 1 && a1[0].zprava && a1[0].zprava.title === 'Za 15 minut začíná Cestokvíz' && a1[0].zprava.url === '/hra',
    '15 min před: A dostal oznámení a rozšifroval ho (' + (a1[0] && JSON.stringify(a1[0].zprava)) + ')');
  kontrola(a1[0] && a1[0].podpis && a1[0].enc === 'aes128gcm' && +a1[0].ttl > 0, 'hlavičky: platný podpis VAPID, aes128gcm, TTL');
  kontrola(!prijato.some(p => p.cesta.includes('nehraje')), 'kdo není přihlášený do večera, oznámení nedostane');
  kontrola(prijato.filter(p => p.cesta.startsWith('/gone')).length === 1, 'neplatný odběr dostal pokus (push služba vrátila 410)');

  await api('/push/dev', { method: 'POST', body: { now: start - 9 * 60000 } });
  kontrola(prijato.filter(p => p.cesta === '/push/' + id).length === 1, 'druhé spuštění budíku totéž neposílá znovu');

  await api('/push/dev', { method: 'POST', body: { now: start + 30000 } });
  const a2 = prijato.filter(p => p.cesta === '/push/' + id);
  kontrola(a2.length === 2 && a2[1].zprava.title === 'Kvíz začíná!', 'při startu: druhé oznámení „Kvíz začíná!“');
  kontrola(prijato.filter(p => p.cesta.startsWith('/gone')).length === 1, 'odběr, který vrátil 410, se smazal (při startu už žádný pokus)');

  // Jazyk: odběr v angličtině → anglický text. Odhlášení odběru.
  await api('/push/odber', { method: 'POST', body: odber(zA, '/push/' + id, 'en') }, A);
  const z2 = await api('/kviz/dev', { method: 'POST', body: { za_s: 1, kol: 1, na_kolo: 2, limit_s: 5, odhaleni_s: 2, prestavka_s: 2 } });
  await api('/kviz/' + z2.b.id + '/prihlasit', { method: 'POST' }, A);
  await api('/push/dev', { method: 'POST', body: { now: z2.b.starts_at - 10 * 60000 } });
  const a3 = prijato.filter(p => p.cesta === '/push/' + id);
  kontrola(a3.length === 3 && a3[2].zprava.title === 'Cestokvíz starts in 15 minutes', 'oznámení v jazyce odběru (en)');
  const del = await api('/push/odber', { method: 'DELETE', body: { endpoint: 'http://localhost:' + PORT + '/push/' + id } }, A);
  kontrola(del.s === 200 && del.b.smazano === 1, 'odběr jde zrušit');
  await api('/push/dev', { method: 'POST', body: { now: z2.b.starts_at + 1000 } });
  kontrola(prijato.filter(p => p.cesta === '/push/' + id).length === 3, 'po zrušení už nic nechodí');

  srv.close();
  konec();
})().catch(e => { console.error('Test spadl:', e); process.exitCode = 1; });

function konec() {
  console.log(chyb ? '\nNĚCO NEPROŠLO: ' + chyb + ' z ' + (ok + chyb) : '\nVŠE V POŘÁDKU: ' + ok + ' kontrol');
  if (chyb) process.exitCode = 1;
}
