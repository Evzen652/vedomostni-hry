import { json, fail } from '../../../_lib/game.js';
import { sha256hex } from '../../../_lib/auth.js';
import { prihlasIdentitu } from '../../../_lib/prihlaseni.js';

/**
 * POST /api/auth/odkaz/over  { token } — spotřebuje přihlašovací odkaz z e-mailu.
 * Vrací `{ token, nick }` (známý účet), nebo `{ novy, email }` (zvolit přezdívku).
 *
 * Odkaz je jednorázový: UPDATE s `used_at IS NULL` je zároveň zámek, takže ani dvojklik
 * ani dva otevřené panely ho nepoužijí dvakrát.
 */
export async function onRequestPost({ request, env }) {
  let body;
  try { body = await request.json(); } catch (e) { return fail('nečitelné tělo požadavku'); }
  const t = String(body.token || '');
  if (!/^[A-Za-z0-9_-]{20,100}$/.test(t)) return fail('odkaz je neplatný', 400);

  const hash = await sha256hex(t);
  const now = Date.now();
  const radek = await env.DB.prepare('SELECT email, expires_at, used_at FROM login_links WHERE token_hash = ?')
    .bind(hash).first();
  if (!radek || radek.used_at || radek.expires_at < now) {
    return fail('odkaz už neplatí — nech si poslat nový', 410);
  }
  const zamek = await env.DB.prepare('UPDATE login_links SET used_at = ? WHERE token_hash = ? AND used_at IS NULL')
    .bind(now, hash).run();
  if (!zamek.meta.changes) return fail('odkaz už neplatí — nech si poslat nový', 410);

  return json(await prihlasIdentitu(env, 'email', radek.email, radek.email));
}
