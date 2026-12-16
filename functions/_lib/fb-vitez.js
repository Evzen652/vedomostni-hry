import { vitezDne, denZCasu, posunDen } from './denni.js';
import { prahaCasti } from './kviz.js';

/**
 * VÍTĚZ DNE NA FACEBOOKU (2026-12-16, hráč: „chci automaticky“). Volá ho služba s budíkem
 * (push-worker/, každou minutu). Ráno po dni zveřejní na facebookové stránce Cestokvízu
 * příspěvek s obrázkem a přezdívkou vítěze včerejší desítky.
 *
 *  - Zapne se samo, až jsou ve Workeru `FB_PAGE_ID` a `FB_PAGE_TOKEN` (postup docs/facebook-vitez.md).
 *    Bez nich nedělá nic a ani nesahá do databáze.
 *  - Posílá se od HODINA (8:00 v Praze), kdy lidé scrollují. Vítěz je jistý už od 00:30.
 *  - Zámek proti dvojímu příspěvku je řádek v `fb_prispevky`, zapsaný PŘED odesláním
 *    (INSERT OR IGNORE, stejně jako push_odeslano). Nepovedený pokus se zopakuje nejvýš
 *    POKUSU-krát, nejdřív za OPAKOVANI_MS, ať budík nebombarduje Facebook každou minutu.
 *  - Text NIKDY neříká, kolik lidí hrálo (pravidlo z 16. 12.: malé číslo se neukazuje nikde).
 */
export const HODINA = 8;
export const POKUSU = 3;
export const OPAKOVANI_MS = 15 * 60 * 1000;
const GRAPH = 'https://graph.facebook.com';   // bez čísla verze = nejstarší podporovaná, nezastará
const OBRAZEK = '/assets/kviz-vitez-siroky.jpg';

const TEXTY = [
  'Vítěz dne {datum}: {nick}! {spravne} z 10 správně a žádné zaváhání u mapy. Dnešní desítka čeká na cestokviz.cz',
  'Zlatý kufr za {datum} si odnáší {nick} ({spravne} z 10). Kdo ho dnes sesadí? cestokviz.cz',
  '{datum} patřil hráči {nick}: {spravne} z 10. Svět je ale velký a nová desítka už je venku. cestokviz.cz',
  'Kapitánem dne {datum} je {nick} s výsledkem {spravne} z 10. Dnes můžeš být na řadě ty: cestokviz.cz',
  'Pas s razítkem vítěze za {datum} dostává {nick}, {spravne} z 10. Dnešních 10 otázek čeká na cestokviz.cz',
];

const MESICE = ['ledna', 'února', 'března', 'dubna', 'května', 'června', 'července', 'srpna', 'září', 'října', 'listopadu', 'prosince'];
export function datumText(den) { const [, m, d] = den.split('-').map(Number); return `${d}. ${MESICE[m - 1]}`; }

/** Text příspěvku. Střídá se po dnech jako výzva k profilu v kviz.js. */
export function textPrispevku(den, v) {
  const [y, m, d] = den.split('-').map(Number);
  const i = Math.round(Date.UTC(y, m - 1, d) / 864e5) % TEXTY.length;
  return TEXTY[i].replace('{datum}', datumText(den)).replace('{nick}', v.nick).replace('{spravne}', v.spravne);
}

/** Zveřejní vítěze včerejška, je-li na řadě. Vrací, co udělal (pro log a test). */
export async function zverejniVitezeDne(env, now, najdi = vitezDne, f = fetch) {
  if (!env.FB_PAGE_ID || !env.FB_PAGE_TOKEN) return { stav: 'vypnuto' };
  if (prahaCasti(now).h < HODINA) return { stav: 'brzy' };
  const den = posunDen(denZCasu(now), -1);
  const v = await najdi(env, den, null, now);
  if (!v) return { stav: 'bez-viteze', den };

  // Zámek: nový den, nebo opakování nepovedeného pokusu.
  let z = await env.DB.prepare(
    "INSERT OR IGNORE INTO fb_prispevky (den, stav, pokusy, at) VALUES (?, 'odesilam', 1, ?)").bind(den, now).run();
  if (!z.meta.changes) {
    z = await env.DB.prepare(
      "UPDATE fb_prispevky SET stav = 'odesilam', pokusy = pokusy + 1, at = ? WHERE den = ? AND stav = 'chyba' AND pokusy < ? AND at <= ?")
      .bind(now, den, POKUSU, now - OPAKOVANI_MS).run();
    if (!z.meta.changes) return { stav: 'hotovo-uz', den };
  }

  const web = env.WEB || 'https://cestokviz.cz';
  const telo = new URLSearchParams({ url: web + OBRAZEK, caption: textPrispevku(den, v), access_token: env.FB_PAGE_TOKEN });
  let r, odpoved = {};
  try {
    r = await f(`${GRAPH}/${encodeURIComponent(env.FB_PAGE_ID)}/photos`, { method: 'POST', body: telo });
    odpoved = await r.json().catch(() => ({}));
  } catch (e) { odpoved = { error: { message: String(e && e.message || e) } }; }
  if (r && r.ok && (odpoved.post_id || odpoved.id)) {
    await env.DB.prepare("UPDATE fb_prispevky SET stav = 'ok', post_id = ?, chyba = NULL WHERE den = ?")
      .bind(String(odpoved.post_id || odpoved.id), den).run();
    return { stav: 'zverejneno', den, post_id: odpoved.post_id || odpoved.id };
  }
  const chyba = String((odpoved.error && odpoved.error.message) || (r ? 'HTTP ' + r.status : 'bez odpovědi')).slice(0, 300);
  await env.DB.prepare("UPDATE fb_prispevky SET stav = 'chyba', chyba = ? WHERE den = ?").bind(chyba, den).run();
  return { stav: 'chyba', den, chyba };
}
