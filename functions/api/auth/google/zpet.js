import { over, prihlasIdentitu, zpetDoHry } from '../../../_lib/prihlaseni.js';

/**
 * GET /api/auth/google/zpet?code&state — sem vrací Google. Výsledek jde do appky
 * fragmentem: `#prihlasen=TOKEN`, `#novy=PRŮCHOD` (zvolit přezdívku), nebo
 * `#prihlaseni-chyba=DŮVOD`.
 *
 * Podpis id_tokenu se neověřuje schválně a podle specifikace OIDC (3.1.3.7): token
 * jsme dostali PŘÍMO od Googlu přes TLS výměnou kódu za náš tajný klíč, ne od
 * prohlížeče. Kontroluje se vydavatel, příjemce, platnost a ověřený e-mail.
 */
export async function onRequestGet({ request, env }) {
  const url = new URL(request.url);
  const chyba = duvod => zpetDoHry(request, 'prihlaseni-chyba=' + duvod);
  if (url.searchParams.get('error')) return chyba('zruseno');
  if (!env.GOOGLE_CLIENT_ID || !env.GOOGLE_CLIENT_SECRET) return chyba('nenastaveno');

  const state = await over(env, url.searchParams.get('state'), 'google');
  const cookie = (request.headers.get('cookie') || '').match(/(?:^|;\s*)zk_oauth=([0-9a-f]{32})/);
  if (!state || !cookie || cookie[1] !== state.n) return chyba('vyprselo');

  const code = url.searchParams.get('code');
  if (!code) return chyba('zruseno');

  let id;
  try {
    const r = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'content-type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code,
        client_id: env.GOOGLE_CLIENT_ID,
        client_secret: env.GOOGLE_CLIENT_SECRET,
        redirect_uri: url.origin + '/api/auth/google/zpet',
        grant_type: 'authorization_code',
      }),
    });
    if (!r.ok) { console.log('[google] výměna kódu selhala: ' + r.status); return chyba('google'); }
    const tokeny = await r.json();
    const cast = String(tokeny.id_token || '').split('.')[1];
    id = JSON.parse(atob(cast.replace(/-/g, '+').replace(/_/g, '/')));
  } catch (e) {
    console.log('[google] výjimka: ' + e.message);
    return chyba('google');
  }

  const vydavatel = id.iss === 'https://accounts.google.com' || id.iss === 'accounts.google.com';
  if (!vydavatel || id.aud !== env.GOOGLE_CLIENT_ID || !(id.exp * 1000 > Date.now()) || !id.sub) {
    return chyba('google');
  }
  const email = id.email && id.email_verified === true ? String(id.email).toLowerCase() : null;

  const v = await prihlasIdentitu(env, 'google', String(id.sub), email);
  return zpetDoHry(request, v.token ? 'prihlasen=' + v.token : 'novy=' + v.novy);
}
