/* ZÁMEK ZKUŠEBNÍHO WEBU (2026-12-18). Zkušební verzi na cestokviz-test.pages.dev smí vidět
 * jen provozovatel, dokud ji neschválí pro ostrý web. Postup: docs/nasazeni.md.
 *
 * - Platí POUZE na zkušební adrese (a adresách jejích nasazení). Na ostrém webu vrací null,
 *   takže tentýž kód může jít na obě místa beze změny.
 * - Bez nastaveného hesla (secret ZKOUSKA_HESLO) zůstane ZAMČENO, ne otevřeno.
 * - Přes cookie, ne přes HTTP Basic: appka si hlavičku Authorization posílá sama (token hráče)
 *   a přihlášení do zkušebního webu by jí přepsala.
 */
const ZKUSEBNI = 'cestokviz-test.pages.dev';
const COOKIE = 'ck_zkouska';
const ROK_S = 365 * 86400;

export function jeZkusebni(request) {
  const h = new URL(request.url).hostname;
  return h === ZKUSEBNI || h.endsWith('.' + ZKUSEBNI);
}

/** Cookie nese otisk hesla: změna hesla tak odhlásí všechna zařízení. */
export async function klic(heslo) {
  const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('cestokviz-zkouska:' + heslo));
  return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
}

function stranka(zprava, stav) {
  return new Response(`<!doctype html><html lang="cs"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex">
<title>Zkušební verze</title><style>
body{margin:0;min-height:100vh;display:grid;place-items:center;background:#fdf6e8;color:#3d3229;font:18px/1.6 system-ui,sans-serif}
form{width:min(320px,86vw)}h1{font-size:28px;margin:0 0 8px}p{margin:0 0 28px}
input,button{box-sizing:border-box;width:100%;font:inherit;padding:12px 14px;border-radius:12px}
input{border:1px solid #b9a88c;background:#fff;margin-bottom:14px}button{border:0;background:#2a7f7f;color:#fff;font-weight:700}
</style></head><body><form method="post" action="/zkouska"><h1>Zkušební verze</h1><p>${zprava}</p>
<input type="password" name="heslo" aria-label="Heslo" placeholder="Heslo" autocomplete="current-password" required autofocus>
<button>Vstoupit</button></form></body></html>`, {
    status: stav,
    headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'x-robots-tag': 'noindex' },
  });
}

/** Vrací odpověď, když se dál nesmí, jinak null. */
export async function zamek(request, env) {
  if (!jeZkusebni(request)) return null;
  const heslo = env && env.ZKOUSKA_HESLO;
  if (!heslo) return stranka('Není nastavené heslo, proto je zavřeno.', 503);
  const spravny = await klic(heslo), url = new URL(request.url);

  if (url.pathname === '/zkouska' && request.method === 'POST') {
    let zadane = '';
    try { zadane = String((await request.formData()).get('heslo') || '').trim(); } catch (e) { /* prázdné heslo neprojde */ }
    if ((await klic(zadane)) !== spravny) return stranka('Heslo nesedí, zkus to znovu.', 401);
    return new Response(null, { status: 303, headers: {
      location: '/', 'cache-control': 'no-store',
      'set-cookie': `${COOKIE}=${spravny}; Path=/; Max-Age=${ROK_S}; HttpOnly; Secure; SameSite=Lax`,
    } });
  }
  const cookies = (request.headers.get('cookie') || '').split(';').map(c => c.trim());
  if (cookies.includes(`${COOKIE}=${spravny}`)) return null;
  if (url.pathname.startsWith('/api/')) {
    return new Response(JSON.stringify({ error: 'zkušební verze je zamčená' }), {
      status: 401, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
  }
  return stranka('Tahle verze ještě není venku. Pustí tě sem heslo.', 401);
}

/** Štítek v rohu, aby se zkušební web nedal splést s ostrým. Jen HTML a jen na zkušební adrese. */
export function oznac(request, odpoved) {
  if (!jeZkusebni(request) || !(odpoved.headers.get('content-type') || '').includes('text/html')) return odpoved;
  const stitek = '<div style="position:fixed;left:8px;bottom:8px;z-index:99999;pointer-events:none;padding:3px 10px;' +
    'border-radius:9px;background:#3d3229;color:#fdf6e8;font:700 12px/1.5 system-ui,sans-serif;opacity:.85">Zkušební verze</div>';
  return new HTMLRewriter().on('body', { element(e) { e.append(stitek, { html: true }); } }).transform(odpoved);
}
