/**
 * WEB PUSH bez knihovny (2026-12-09): oznámení na telefon i se zavřenou appkou.
 *
 * Prohlížeč při odběru dá adresu u své push služby (endpoint) a dva klíče: veřejný klíč
 * zařízení (p256dh) a sdílené tajemství (auth). Server oznámení
 *   1. ZAŠIFRUJE tak, aby ho push služba nepřečetla (RFC 8291, obsah aes128gcm z RFC 8188),
 *   2. PODEPÍŠE svým klíčem VAPID (RFC 8292), aby push služba věděla, od koho je,
 *   3. pošle POSTem na endpoint.
 * Všechno přes WebCrypto, takže to běží v Cloudflare Workers i v Node (testy). Knihovna
 * `web-push` z npm v Workers nejde (chce Node crypto).
 *
 * Klíče VAPID: VAPID_PUBLIC (65 B nekomprimovaný bod, base64url) a VAPID_PRIVATE (32 B „d“,
 * base64url). Vyrobí je `npm run push:klice`. VAPID_SUBJECT = kontakt pro push služby.
 */

const enc = new TextEncoder();

export function b64u(bytes) {
  let s = '';
  for (const b of new Uint8Array(bytes)) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
export function zB64u(s) {
  s = String(s).replace(/-/g, '+').replace(/_/g, '/');
  const bin = atob(s + '='.repeat((4 - s.length % 4) % 4));
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}
function spoj(...casti) {
  const n = casti.reduce((a, c) => a + c.length, 0);
  const out = new Uint8Array(n);
  let i = 0;
  for (const c of casti) { out.set(c, i); i += c.length; }
  return out;
}

/** HKDF (extract + expand) přes WebCrypto. */
export async function hkdf(salt, ikm, info, bajtu) {
  const k = await crypto.subtle.importKey('raw', ikm, 'HKDF', false, ['deriveBits']);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt, info }, k, bajtu * 8));
}

/** Odvození klíče a nonce podle RFC 8291 — sdílí šifrování i test, který oznámení rozšifruje. */
export async function klicePrijemce(ecdhTajemstvi, authTajemstvi, uaPublic, asPublic, salt) {
  const ikm = await hkdf(authTajemstvi, ecdhTajemstvi, spoj(enc.encode('WebPush: info\0'), uaPublic, asPublic), 32);
  const cek = await hkdf(salt, ikm, enc.encode('Content-Encoding: aes128gcm\0'), 16);
  const nonce = await hkdf(salt, ikm, enc.encode('Content-Encoding: nonce\0'), 12);
  return { cek, nonce };
}

/** Zašifruje text pro jeden odběr. Vrací tělo požadavku (hlavička aes128gcm + šifrový text). */
export async function zasifruj(text, p256dh, auth) {
  const uaPublic = zB64u(p256dh), authTajemstvi = zB64u(auth);
  const as = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']);
  const asPublic = new Uint8Array(await crypto.subtle.exportKey('raw', as.publicKey));
  const ua = await crypto.subtle.importKey('raw', uaPublic, { name: 'ECDH', namedCurve: 'P-256' }, false, []);
  const ecdh = new Uint8Array(await crypto.subtle.deriveBits({ name: 'ECDH', public: ua }, as.privateKey, 256));
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const { cek, nonce } = await klicePrijemce(ecdh, authTajemstvi, uaPublic, asPublic, salt);
  const klic = await crypto.subtle.importKey('raw', cek, 'AES-GCM', false, ['encrypt']);
  // Jediný záznam: text + oddělovač 0x02 (poslední záznam), bez výplně.
  const sifra = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv: nonce }, klic,
    spoj(enc.encode(text), new Uint8Array([2]))));
  const rs = new Uint8Array([0, 0, 16, 0]);   // velikost záznamu 4096
  return spoj(salt, rs, new Uint8Array([asPublic.length]), asPublic, sifra);
}

/** Podepsaný JWT pro hlavičku Authorization (VAPID). Platí 12 hodin. */
export async function vapidJwt(endpoint, env, now = Date.now()) {
  const pub = zB64u(env.VAPID_PUBLIC);
  const jwk = { kty: 'EC', crv: 'P-256', x: b64u(pub.slice(1, 33)), y: b64u(pub.slice(33, 65)), d: env.VAPID_PRIVATE, ext: true };
  const klic = await crypto.subtle.importKey('jwk', jwk, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  const hlava = b64u(enc.encode(JSON.stringify({ typ: 'JWT', alg: 'ES256' })));
  const telo = b64u(enc.encode(JSON.stringify({
    aud: new URL(endpoint).origin, exp: Math.floor(now / 1000) + 12 * 3600,
    sub: env.VAPID_SUBJECT || 'mailto:ahoj@cestokviz.cz',
  })));
  const podpis = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, klic, enc.encode(hlava + '.' + telo));
  return hlava + '.' + telo + '.' + b64u(podpis);
}

export const pushZapnuty = env => !!(env.VAPID_PUBLIC && env.VAPID_PRIVATE);

/**
 * Pošle oznámení `zprava` ({ title, body, url }) na jeden odběr.
 * Vrací HTTP stav push služby; 404/410 znamená, že odběr už neplatí a má se smazat.
 */
export async function posli(env, odber, zprava, ttl = 900) {
  const telo = await zasifruj(JSON.stringify(zprava), odber.p256dh, odber.auth);
  const jwt = await vapidJwt(odber.endpoint, env);
  const r = await fetch(odber.endpoint, {
    method: 'POST',
    headers: {
      authorization: 'vapid t=' + jwt + ', k=' + env.VAPID_PUBLIC,
      'content-encoding': 'aes128gcm',
      'content-type': 'application/octet-stream',
      ttl: String(ttl),
      urgency: 'high',
    },
    body: telo,
  });
  return r.status;
}
