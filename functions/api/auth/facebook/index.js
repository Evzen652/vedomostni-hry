import { fail } from '../../../_lib/game.js';
import { podepis } from '../../../_lib/prihlaseni.js';
import { FB_VERZE } from '../../../_lib/facebook.js';

/**
 * GET /api/auth/facebook — pošle prohlížeč na přihlašovací stránku Facebooku (2026-12-13).
 *
 * Potřebuje FACEBOOK_APP_ID a FACEBOOK_APP_SECRET (návod: docs/prihlaseni.md, bod 4).
 * Rozsah je jen `public_profile`, bez kterého to nejde. Z něj si bereme POUZE číslo
 * účtu — jméno, fotku ani e-mail ne. Bez Facebook SDK, čisté přesměrování: na web
 * nejde žádný skript Mety.
 *
 * Ochrana proti podvrženému přihlášení je stejná jako u Googlu (cookie + podepsaný state).
 */
export async function onRequestGet({ request, env }) {
  if (!env.FACEBOOK_APP_ID || !env.FACEBOOK_APP_SECRET) {
    return fail('přihlášení přes Facebook zatím není nastavené', 503);
  }
  const origin = new URL(request.url).origin;
  const nonce = [...crypto.getRandomValues(new Uint8Array(16))].map(b => b.toString(16).padStart(2, '0')).join('');
  const url = new URL('https://www.facebook.com/' + FB_VERZE + '/dialog/oauth');
  url.search = new URLSearchParams({
    client_id: env.FACEBOOK_APP_ID,
    redirect_uri: origin + '/api/auth/facebook/zpet',
    response_type: 'code',
    scope: 'public_profile',
    state: await podepis(env, { d: 'facebook', n: nonce }, 10 * 60 * 1000),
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
