import { fail } from '../../../_lib/game.js';
import { podepis } from '../../../_lib/prihlaseni.js';

/**
 * GET /api/auth/google — pošle prohlížeč na přihlašovací stránku Googlu.
 *
 * Potřebuje GOOGLE_CLIENT_ID a GOOGLE_CLIENT_SECRET (návod: docs/prihlaseni.md).
 * Rozsah je jen `openid email` — jméno ani fotku si od Googlu NEBEREME.
 *
 * Ochrana proti podvrženému přihlášení (login CSRF): náhodná hodnota jde jednou do
 * cookie a podruhé, podepsaná, do `state`. Po návratu musí obě sedět — cizí stránka
 * nemůže hráče přihlásit pod svým účtem, protože jeho cookie nezná.
 */
export async function onRequestGet({ request, env }) {
  if (!env.GOOGLE_CLIENT_ID || !env.GOOGLE_CLIENT_SECRET) {
    return fail('přihlášení přes Google zatím není nastavené', 503);
  }
  const origin = new URL(request.url).origin;
  const nonce = [...crypto.getRandomValues(new Uint8Array(16))].map(b => b.toString(16).padStart(2, '0')).join('');
  const state = await podepis(env, { d: 'google', n: nonce }, 10 * 60 * 1000);
  const url = new URL('https://accounts.google.com/o/oauth2/v2/auth');
  url.search = new URLSearchParams({
    client_id: env.GOOGLE_CLIENT_ID,
    redirect_uri: origin + '/api/auth/google/zpet',
    response_type: 'code',
    scope: 'openid email',
    state,
    prompt: 'select_account',
  }).toString();
  return new Response(null, {
    status: 302,
    headers: {
      Location: url.toString(),
      'Set-Cookie': 'zk_oauth=' + nonce + '; Path=/api/auth; Max-Age=600; HttpOnly; SameSite=Lax' +
        (origin.startsWith('https') ? '; Secure' : ''),
      'Cache-Control': 'no-store',
    },
  });
}
