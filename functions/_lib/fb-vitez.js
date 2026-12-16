import { vitezDne, denZCasu, posunDen } from './denni.js';
import { prahaCasti } from './kviz.js';

/**
 * VÍTĚZ DNE NA FACEBOOKU A INSTAGRAMU (2026-12-16, hráč: „chci automaticky“ a „lidi se nechtějí
 * chlubit… uděláme to za ně na fb i insta“). Volá ho služba s budíkem (push-worker/, každou
 * minutu). Ráno po dni zveřejní vítěze včerejší desítky s obrázkem a přezdívkou.
 *
 *  - Každý kanál se zapne sám, až má klíče (postup docs/facebook-vitez.md):
 *      fb: `FB_PAGE_ID` + `FB_PAGE_TOKEN`;
 *      ig: `IG_USER_ID` + `FB_PAGE_TOKEN` (Instagram pro firmy propojený se stránkou, publikuje se
 *          týmž tokenem stránky). Bez klíčů kanál nedělá nic a nesahá do databáze.
 *  - Posílá se od HODINA (8:00 v Praze), kdy lidé scrollují. Vítěz je jistý už od 00:30.
 *  - Zámek proti dvojímu příspěvku je řádek (den, kanál) v `fb_prispevky`, zapsaný PŘED
 *    odesláním (INSERT OR IGNORE, stejně jako push_odeslano). Nepovedený pokus se zopakuje
 *    nejvýš POKUSU-krát, nejdřív za OPAKOVANI_MS. Výpadek jednoho kanálu neblokuje druhý.
 *  - Text NIKDY neříká, kolik lidí hrálo (pravidlo z 16. 12.: malé číslo se neukazuje nikde).
 *  - Obrázek `assets/vitez-dne.jpg` má poměr 1,909 : 1: Instagram bere nejvýš 1,91 : 1, takže
 *    široký výřez z úvodu (2,6 : 1) by odmítl. Je to výřez z `img/ar-q-fangio.jpg`.
 */
export const HODINA = 8;
export const POKUSU = 3;
export const OPAKOVANI_MS = 15 * 60 * 1000;
const GRAPH = 'https://graph.facebook.com';   // bez čísla verze = nejstarší podporovaná, nezastará
export const OBRAZEK = '/assets/vitez-dne.jpg';

const TEXTY = [
  'Vítěz dne {datum}: {nick}! {spravne} z 10 správně a žádné zaváhání u mapy. Dnešní desítka čeká na cestokviz.cz',
  'Zlatý kufr za {datum} si odnáší {nick} ({spravne} z 10). Kdo ho dnes sesadí? cestokviz.cz',
  '{datum} patřil hráči {nick}: {spravne} z 10. Svět je ale velký a nová desítka už je venku. cestokviz.cz',
  'Kapitánem dne {datum} je {nick} s výsledkem {spravne} z 10. Dnes můžeš být na řadě ty: cestokviz.cz',
  'Pas s razítkem vítěze za {datum} dostává {nick}, {spravne} z 10. Dnešních 10 otázek čeká na cestokviz.cz',
];
// Na Instagramu odkaz v textu nejde kliknout, proto k němu „odkaz v profilu“ a štítky.
const IG_KONEC = '\n\nOdkaz na dnešní desítku je v profilu.\n#cestokviz #kviz #cestovani #zemepis';

const MESICE = ['ledna', 'února', 'března', 'dubna', 'května', 'června', 'července', 'srpna', 'září', 'října', 'listopadu', 'prosince'];
export function datumText(den) { const [, m, d] = den.split('-').map(Number); return `${d}. ${MESICE[m - 1]}`; }

/** Text příspěvku. Střídá se po dnech jako výzva k profilu v kviz.js. */
export function textPrispevku(den, v, kanal = 'fb') {
  const [y, m, d] = den.split('-').map(Number);
  const i = Math.round(Date.UTC(y, m - 1, d) / 864e5) % TEXTY.length;
  const t = TEXTY[i].replace('{datum}', datumText(den)).replace('{nick}', v.nick).replace('{spravne}', v.spravne);
  return kanal === 'ig' ? t + IG_KONEC : t;
}

// Odeslání do jednotlivých sítí. Vrací { id } nebo { chyba }.
async function graf(f, cesta, pole) {
  try {
    const r = await f(`${GRAPH}/${cesta}`, { method: 'POST', body: new URLSearchParams(pole) });
    const o = await r.json().catch(() => ({}));
    if (r.ok && (o.post_id || o.id)) return { id: String(o.post_id || o.id) };
    return { chyba: String((o.error && o.error.message) || 'HTTP ' + r.status) };
  } catch (e) { return { chyba: String(e && e.message || e) }; }
}
const KANALY = {
  fb: {
    zapnuty: env => !!(env.FB_PAGE_ID && env.FB_PAGE_TOKEN),
    posli: (env, f, obrazek, text) => graf(f, `${encodeURIComponent(env.FB_PAGE_ID)}/photos`,
      { url: obrazek, caption: text, access_token: env.FB_PAGE_TOKEN }),
  },
  ig: {
    zapnuty: env => !!(env.IG_USER_ID && env.FB_PAGE_TOKEN),
    // Instagram ve dvou krocích: kontejner s obrázkem, pak jeho zveřejnění.
    async posli(env, f, obrazek, text) {
      const ig = encodeURIComponent(env.IG_USER_ID);
      const k = await graf(f, `${ig}/media`, { image_url: obrazek, caption: text, access_token: env.FB_PAGE_TOKEN });
      if (k.chyba) return k;
      return graf(f, `${ig}/media_publish`, { creation_id: k.id, access_token: env.FB_PAGE_TOKEN });
    },
  },
};

/** Zveřejní vítěze včerejška na všech zapnutých kanálech. Vrací, co udělal (pro log a test). */
export async function zverejniVitezeDne(env, now, najdi = vitezDne, f = fetch) {
  const kanaly = Object.keys(KANALY).filter(k => KANALY[k].zapnuty(env));
  if (!kanaly.length) return { stav: 'vypnuto' };
  if (prahaCasti(now).h < HODINA) return { stav: 'brzy' };
  const den = posunDen(denZCasu(now), -1);
  const v = await najdi(env, den, null, now);
  if (!v) return { stav: 'bez-viteze', den };

  const obrazek = (env.WEB || 'https://cestokviz.cz') + OBRAZEK;
  const vysledky = {};
  for (const kanal of kanaly) {
    // Zámek: nový den, nebo opakování nepovedeného pokusu.
    let z = await env.DB.prepare(
      "INSERT OR IGNORE INTO fb_prispevky (den, kanal, stav, pokusy, at) VALUES (?, ?, 'odesilam', 1, ?)").bind(den, kanal, now).run();
    if (!z.meta.changes) {
      z = await env.DB.prepare(
        "UPDATE fb_prispevky SET stav = 'odesilam', pokusy = pokusy + 1, at = ? WHERE den = ? AND kanal = ? AND stav = 'chyba' AND pokusy < ? AND at <= ?")
        .bind(now, den, kanal, POKUSU, now - OPAKOVANI_MS).run();
      if (!z.meta.changes) { vysledky[kanal] = { stav: 'hotovo-uz' }; continue; }
    }
    const r = await KANALY[kanal].posli(env, f, obrazek, textPrispevku(den, v, kanal));
    if (r.id) {
      await env.DB.prepare("UPDATE fb_prispevky SET stav = 'ok', post_id = ?, chyba = NULL WHERE den = ? AND kanal = ?")
        .bind(r.id, den, kanal).run();
      vysledky[kanal] = { stav: 'zverejneno', post_id: r.id };
    } else {
      await env.DB.prepare("UPDATE fb_prispevky SET stav = 'chyba', chyba = ? WHERE den = ? AND kanal = ?")
        .bind(r.chyba.slice(0, 300), den, kanal).run();
      vysledky[kanal] = { stav: 'chyba', chyba: r.chyba };
    }
  }
  const s = Object.values(vysledky).map(x => x.stav);
  return { stav: s.includes('chyba') ? 'chyba' : s.includes('zverejneno') ? 'zverejneno' : 'hotovo-uz', den, kanaly: vysledky };
}
