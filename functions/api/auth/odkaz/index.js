import { json, fail, limitIp } from '../../../_lib/game.js';
import { validateEmail, newResetToken, currentUser } from '../../../_lib/auth.js';
import { sendLoginLink } from '../../../_lib/mail.js';

export const ODKAZ_PLATI_MS = 20 * 60 * 1000;
const NA_ADRESU_ZA_HODINU = 3;     // ať se z toho nedá udělat nástroj na otravování cizí schránky
const Z_IP_ZA_HODINU = 10;

/**
 * POST /api/auth/odkaz  { email } — pošle jednorázový přihlašovací odkaz (2026-11-06).
 *
 * Odkaz vede na `/hra#odkaz=TOKEN` — fragment, ne parametr: prohlížeč ho neposílá
 * na server, takže token nezůstane v logu ani v Referer. A protože ho appka „spotřebuje“
 * až POSTem z JavaScriptu (odkaz/over.js), neodpálí ho ani poštovní skener, který
 * odkazy v e-mailech otevírá předem.
 *
 * Odpověď je vždy stejná, ať adresa profil má, nebo ne.
 *
 * Bez nastavené pošty (RESEND_API_KEY + MAIL_FROM) to v produkci nejde a vrací 503 —
 * appka pak tlačítko vůbec neukáže (GET /api/kviz → prihlaseni.email). Lokálně
 * (ALLOW_DEV_SECRET) se odkaz místo odeslání vrátí v odpovědi jako `dev_odkaz`, aby
 * šel tok vyzkoušet i otestovat. Produkce tuhle proměnnou nikdy nemá.
 */
export async function onRequestPost({ request, env }) {
  const posta = !!(env.RESEND_API_KEY && env.MAIL_FROM);
  if (!posta && !env.ALLOW_DEV_SECRET) return fail('přihlášení e-mailem zatím není v provozu', 503);

  let body;
  try { body = await request.json(); } catch (e) { return fail('nečitelné tělo požadavku'); }

  // `{ sobe: true }` — přihlášený hráč s profilem z odkazu e-mailem si nechá poslat
  // odkaz na SVOU adresu, aby čerstvým přihlášením potvrdil smazání profilu. Adresu
  // appka nezná celou (/api/me ji maskuje), proto ji doplní server z identity.
  let email;
  if (body.sobe === true) {
    const me = await currentUser(request, env);
    if (!me) return fail('nepřihlášen', 401);
    const id = await env.DB.prepare(
      "SELECT subject FROM user_identities WHERE user_id = ? AND provider = 'email'").bind(me.id).first();
    if (!id) return fail('profil se přes e-mail nepřihlašuje', 400);
    email = id.subject;
  } else {
    const e = validateEmail(body.email);
    if (e.error) return fail(e.error);
    email = e.email;
  }

  if (!env.ALLOW_DEV_SECRET) {
    const ip = request.headers.get('cf-connecting-ip') || 'unknown';
    if (!(await limitIp(env, 'odkaz:' + ip, Z_IP_ZA_HODINU, 60 * 60 * 1000))) {
      return fail('příliš mnoho odkazů z tohohle připojení, zkus to za hodinu', 429);
    }
  }

  const odpoved = { ok: true };
  const now = Date.now();
  await env.DB.prepare('DELETE FROM login_links WHERE expires_at < ?').bind(now - 24 * 3600000).run();
  const { pocet } = await env.DB.prepare(
    'SELECT COUNT(*) AS pocet FROM login_links WHERE email = ? AND created_at > ?')
    .bind(email, now - 3600000).first();
  if (pocet >= NA_ADRESU_ZA_HODINU) return json(odpoved);

  const { token, hash } = await newResetToken();
  await env.DB.prepare('INSERT INTO login_links (token_hash, email, created_at, expires_at) VALUES (?, ?, ?, ?)')
    .bind(hash, email, now, now + ODKAZ_PLATI_MS).run();

  // Host z denní desítky (2026-12-13) dostane svoje číslo do odkazu. Kdo hraje uvnitř Facebooku,
  // otevře e-mail v jiném prohlížeči, kde by server jeho dnešní výsledek nepoznal.
  const host = /^[0-9a-f]{32}$/.test(String(body.host || '')) ? '.' + body.host : '';
  const url = new URL(request.url).origin + '/hra#odkaz=' + token + host;
  if (posta) await sendLoginLink(env, { email, url });
  else odpoved.dev_odkaz = url;
  return json(odpoved);
}
