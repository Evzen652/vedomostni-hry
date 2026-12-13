/**
 * Přihlášení přes Google a odkazem e-mailem (2026-11-06, hráč: „ať se tam registruje
 * přes Google, FB nebo e-mail, jak to bývá běžné“). Přezdívka + PIN zůstává jako záloha.
 *
 * Tok je pro všechny poskytovatele stejný:
 *   1. poskytovatel potvrdí, kdo hráč je (Google: OAuth, e-mail: jednorázový odkaz),
 *   2. `prihlasIdentitu()` najde účet podle (provider, subject),
 *   3. známý účet dostane token rovnou; nový dostane krátkodobý podepsaný „průchod“
 *      a v appce si zvolí přezdívku a potvrdí 13+ (POST /api/auth/dokoncit).
 * Profil tedy NIKDY nevznikne bez přezdívky a bez souhlasu s podmínkami.
 *
 * Od poskytovatele bereme jen neměnné ID a e-mail. Jméno ani fotku ne: v pořadí se
 * ukazuje přezdívka a skutečné jméno hráče nikde vidět nemá.
 */
import { signToken, sessionSecret } from './auth.js';

const enc = new TextEncoder();
const b64url = buf => btoa(String.fromCharCode(...new Uint8Array(buf)))
  .replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const zB64url = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));

async function klic(env) {
  return crypto.subtle.importKey('raw', enc.encode('prihlaseni:' + sessionSecret(env)),
    { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify']);
}

/** Podepsaný objekt s platností (state pro OAuth, průchod k dokončení profilu). */
export async function podepis(env, obj, platnostMs) {
  const data = b64url(enc.encode(JSON.stringify({ ...obj, x: Date.now() + platnostMs })));
  const mac = await crypto.subtle.sign('HMAC', await klic(env), enc.encode(data));
  return data + '.' + b64url(mac);
}

/** Vrací objekt, nebo null (poškozený, podvržený, prošlý). `druh` chrání před záměnou. */
export async function over(env, retezec, druh) {
  const [data, mac] = String(retezec || '').split('.');
  if (!data || !mac) return null;
  let ok = false;
  try { ok = await crypto.subtle.verify('HMAC', await klic(env), zB64url(mac), enc.encode(data)); }
  catch (e) { return null; }
  if (!ok) return null;
  let obj;
  try { obj = JSON.parse(new TextDecoder().decode(zB64url(data))); } catch (e) { return null; }
  if (!obj || obj.d !== druh || !(obj.x > Date.now())) return null;
  return obj;
}

export const PRUCHOD_MS = 30 * 60 * 1000;

/**
 * Známý účet → `{ token, nick }`. Nový → `{ novy: průchod, email }`.
 * Smazaný profil (náhrobek) se bere jako neexistující — identita se při smazání maže,
 * tohle je druhá linie.
 */
export async function prihlasIdentitu(env, provider, subject, email) {
  const radek = await env.DB.prepare(
    `SELECT u.id, u.nick, u.token_epoch, u.deleted_at FROM user_identities i
       JOIN users u ON u.id = i.user_id
      WHERE i.provider = ? AND i.subject = ?`).bind(provider, subject).first();
  if (radek && !radek.deleted_at) {
    const token = await signToken(radek.id, sessionSecret(env), 90, radek.token_epoch);
    return { token, nick: radek.nick };
  }
  const novy = await podepis(env, { d: 'pruchod', p: provider, s: subject, e: email || null }, PRUCHOD_MS);
  return { novy, email: email || null };
}

/** Kam se po přihlášení vrací prohlížeč. Výsledek jde do fragmentu (#), takže ho
 *  server ani logy nikdy neuvidí a nepošle se ani v Referer. */
export function zpetDoHry(request, fragment) {
  const origin = new URL(request.url).origin;
  return new Response(null, {
    status: 302,
    headers: {
      Location: origin + '/hra#' + fragment,
      // Cookie se stavem OAuth se po návratu maže, ať nezůstane viset.
      'Set-Cookie': 'zk_oauth=; Path=/api/auth; Max-Age=0; HttpOnly; SameSite=Lax' + (origin.startsWith('https') ? '; Secure' : ''),
      'Cache-Control': 'no-store',
    },
  });
}

/** Které cesty přihlášení mají nastavené klíče. Ostatní appka vůbec nenabídne. */
export function cestyPrihlaseni(env) {
  return {
    google: !!(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET),
    facebook: !!(env.FACEBOOK_APP_ID && env.FACEBOOK_APP_SECRET),
    email: !!((env.RESEND_API_KEY && env.MAIL_FROM) || env.ALLOW_DEV_SECRET),
  };
}
