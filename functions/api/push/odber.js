import { json, fail } from '../../_lib/game.js';
import { currentUser } from '../../_lib/auth.js';
import { VSECHNY } from '../../_lib/jazyky.js';

/**
 * POST   /api/push/odber  { subscription: { endpoint, keys: { p256dh, auth } }, lang }
 * DELETE /api/push/odber  { endpoint }
 *
 * Odběr oznámení ze serveru (web push, 2026-12-09) pro PŘIHLÁŠENÉHO hráče. Endpoint je
 * jedinečný pro zařízení, takže opakované odeslání téhož jen aktualizuje vlastníka a jazyk
 * (stejný telefon mohl předtím patřit jinému profilu). Na profil nejvýš 5 zařízení.
 *
 * Endpoint musí být https — jinak by šel server použít k posílání požadavků na libovolnou
 * adresu. Výjimka je jen lokální vývoj (ALLOW_DEV_SECRET) kvůli testu s falešnou push službou.
 */
const NA_PROFIL = 5;

function platnyEndpoint(e, env) {
  if (typeof e !== 'string' || e.length > 1000) return false;
  let u;
  try { u = new URL(e); } catch (x) { return false; }
  if (u.protocol === 'https:') return true;
  return !!env.ALLOW_DEV_SECRET && u.protocol === 'http:' && /^(localhost|127\.0\.0\.1)$/.test(u.hostname);
}
const b64uKlic = (s, min, max) => typeof s === 'string' && s.length >= min && s.length <= max && /^[A-Za-z0-9_-]+$/.test(s);

export async function onRequestPost({ request, env }) {
  const me = await currentUser(request, env);
  if (!me) return fail('nepřihlášen', 401);
  let b;
  try { b = await request.json(); } catch (e) { return fail('nečitelné tělo požadavku'); }
  const s = b && b.subscription;
  const k = s && s.keys;
  if (!s || !platnyEndpoint(s.endpoint, env)) return fail('neplatný endpoint');
  if (!k || !b64uKlic(k.p256dh, 80, 100) || !b64uKlic(k.auth, 16, 30)) return fail('neplatné klíče odběru');
  const lang = VSECHNY.includes(b.lang) ? b.lang : 'cs';
  const now = Date.now();
  await env.DB.prepare(
    `INSERT INTO push_odbery (endpoint, user_id, p256dh, auth, lang, created_at) VALUES (?, ?, ?, ?, ?, ?)
     ON CONFLICT(endpoint) DO UPDATE SET user_id = excluded.user_id, p256dh = excluded.p256dh,
       auth = excluded.auth, lang = excluded.lang`)
    .bind(s.endpoint, me.id, k.p256dh, k.auth, lang, now).run();
  // Nejvýš NA_PROFIL zařízení: nejstarší odběry nad limit pryč.
  await env.DB.prepare(
    `DELETE FROM push_odbery WHERE user_id = ? AND endpoint NOT IN
       (SELECT endpoint FROM push_odbery WHERE user_id = ? ORDER BY created_at DESC LIMIT ?)`)
    .bind(me.id, me.id, NA_PROFIL).run();
  return json({ ulozeno: true });
}

export async function onRequestDelete({ request, env }) {
  const me = await currentUser(request, env);
  if (!me) return fail('nepřihlášen', 401);
  let b;
  try { b = await request.json(); } catch (e) { return fail('nečitelné tělo požadavku'); }
  if (!b || typeof b.endpoint !== 'string') return fail('chybí endpoint');
  const r = await env.DB.prepare('DELETE FROM push_odbery WHERE endpoint = ? AND user_id = ?').bind(b.endpoint, me.id).run();
  return json({ smazano: r.meta.changes });
}
