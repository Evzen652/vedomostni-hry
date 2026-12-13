import { over, prihlasIdentitu, zpetDoHry } from '../../../_lib/prihlaseni.js';
import { cisloUctu } from '../../../_lib/facebook.js';

/**
 * GET /api/auth/facebook/zpet?code&state — sem vrací Facebook. Výsledek jde do appky
 * fragmentem, stejně jako u Googlu (`#prihlasen=`, `#novy=`, `#prihlaseni-chyba=`).
 */
export async function onRequestGet({ request, env }) {
  const url = new URL(request.url);
  const chyba = duvod => zpetDoHry(request, 'prihlaseni-chyba=' + duvod);
  if (url.searchParams.get('error')) return chyba('zruseno');
  if (!env.FACEBOOK_APP_ID || !env.FACEBOOK_APP_SECRET) return chyba('nenastaveno');

  const state = await over(env, url.searchParams.get('state'), 'facebook');
  const cookie = (request.headers.get('cookie') || '').match(/(?:^|;\s*)zk_oauth=([0-9a-f]{32})/);
  if (!state || !cookie || cookie[1] !== state.n) return chyba('vyprselo');

  const code = url.searchParams.get('code');
  if (!code) return chyba('zruseno');

  let id = null;
  try { id = await cisloUctu(env, code, url.origin + '/api/auth/facebook/zpet'); }
  // Jen zpráva, nikdy adresa: v té je tajný klíč aplikace.
  catch (e) { console.log('[facebook] výjimka při ověření'); }
  if (!id) return chyba('facebook');

  const v = await prihlasIdentitu(env, 'facebook', id, null);
  return zpetDoHry(request, v.token ? 'prihlasen=' + v.token : 'novy=' + v.novy);
}
