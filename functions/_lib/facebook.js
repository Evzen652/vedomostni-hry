/**
 * Ověření hráče u Facebooku (2026-12-13): kód z návratu → přístupový token → číslo účtu.
 *
 * Token držíme jen v paměti na ten jeden dotaz a nikam ho neukládáme. Kód vyměňuje server
 * svým tajným klíčem přímo s Facebookem, takže token patří NAŠÍ aplikaci a prohlížeč ho
 * podvrhnout nemůže. Číslo účtu je navíc platné jen pro naši aplikaci (app-scoped).
 */
// Verze Graph API platí zhruba dva roky. Až Meta tuhle ukončí, stačí změnit jediný řádek:
// https://developers.facebook.com/docs/graph-api/changelog
export const FB_VERZE = 'v27.0';

async function dukaz(token, tajemstvi) {
  const enc = new TextEncoder();
  const klic = await crypto.subtle.importKey('raw', enc.encode(tajemstvi), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const mac = await crypto.subtle.sign('HMAC', klic, enc.encode(token));
  return [...new Uint8Array(mac)].map(b => b.toString(16).padStart(2, '0')).join('');
}

/** Vrací číslo účtu jako text, nebo null. Návratová adresa musí být stejná jako v dialogu. */
export async function cisloUctu(env, code, redirect_uri) {
  const graf = 'https://graph.facebook.com/' + FB_VERZE;
  const r = await fetch(graf + '/oauth/access_token?' + new URLSearchParams({
    client_id: env.FACEBOOK_APP_ID, client_secret: env.FACEBOOK_APP_SECRET, redirect_uri, code,
  }));
  if (!r.ok) { console.log('[facebook] výměna kódu selhala: ' + r.status); return null; }
  const token = (await r.json()).access_token;
  if (!token) return null;

  // `fields=id` — o jméno si neříkáme vůbec, takže ho ani nedostaneme.
  const m = await fetch(graf + '/me?' + new URLSearchParams({
    fields: 'id', access_token: token, appsecret_proof: await dukaz(token, env.FACEBOOK_APP_SECRET),
  }));
  if (!m.ok) { console.log('[facebook] čtení účtu selhalo: ' + m.status); return null; }
  const id = String((await m.json()).id || '');
  return /^\d{1,32}$/.test(id) ? id : null;
}
