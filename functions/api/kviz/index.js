import { json } from '../../_lib/game.js';
import { currentUser } from '../../_lib/auth.js';
import { zajistiDalsi, aktualni, kvizZRadku, verejny, poradi, lhuta, TERMINY } from '../../_lib/kviz.js';
import { doplnKomparz, doplnOdpovedi } from '../../_lib/kviz-komparz.js';
import { zapnute } from '../../_lib/jazyky.js';

/**
 * GET /api/kviz — co se hraje: běžící nebo nejbližší kvíz, minulý večer s vítězem
 * a pravidelné termíny. Přihlášení je nepovinné (úvodní strana se ukazuje i bez profilu).
 *
 * `server_now` je tu kvůli hodinám: klient si z něj spočítá posun svých hodin a celý
 * večer pak řídí podle serverového času (kviz.js → kolo()).
 */
export async function onRequestGet({ request, env }) {
  const now = Date.now();
  await zajistiDalsi(env, now);
  const me = await currentUser(request, env);
  const k = await aktualni(env, now);

  let kviz = null;
  if (k) {
    await doplnKomparz(env, k, now);   // falešní hráči prvních večerů (kviz-komparz.js)
    const pocet = (await env.DB.prepare('SELECT COUNT(*) AS n FROM kviz_hraci WHERE kviz_id = ?').bind(k.id).first()).n;
    const ja = me ? await env.DB.prepare('SELECT 1 FROM kviz_hraci WHERE kviz_id = ? AND user_id = ?')
      .bind(k.id, me.id).first() : null;
    kviz = { ...verejny(k), pocet_hracu: pocet, prihlasen: !!ja };
    if (ja) {
      // Skóre a postup hráče, který se vrátil do běžícího kvízu (obnovení stránky). Od kola
      // vlastním tempem (2026-12-09) vidí výsledek každé odpovědi hned, takže skóre je celé.
      // `hotove` = otázky, na které odpověděl nebo jim vypršel čas: klient podle nich ví,
      // kde v kole pokračovat.
      const s = await env.DB.prepare(
        'SELECT COALESCE(SUM(points), 0) AS s FROM kviz_odpovedi WHERE kviz_id = ? AND user_id = ?')
        .bind(k.id, me.id).first();
      kviz.moje_skore = s.s;
      const odpovedi = (await env.DB.prepare(
        'SELECT q_index, correct FROM kviz_odpovedi WHERE kviz_id = ? AND user_id = ?').bind(k.id, me.id).all()).results;
      const hotove = new Set(odpovedi.map(r => r.q_index));
      // Které z nich trefil: „4 z 10 správně“ po kole musí sedět i po obnovení stránky.
      kviz.trefene = odpovedi.filter(r => r.correct).map(r => r.q_index).sort((a, b) => a - b);
      for (const r of (await env.DB.prepare(
        'SELECT q_index, otevreno_at FROM kviz_otevreno WHERE kviz_id = ? AND user_id = ?').bind(k.id, me.id).all()).results) {
        if (now > lhuta(k, r.q_index, r.otevreno_at)) hotove.add(r.q_index);
      }
      kviz.hotove = [...hotove].sort((a, b) => a - b);
    }
  }

  let predchozi = null;
  const p = kvizZRadku(await env.DB.prepare(
    'SELECT * FROM kvizy WHERE konec_at <= ? ORDER BY starts_at DESC LIMIT 1').bind(now).first());
  if (p) {
    await doplnOdpovedi(env, p, now);
    const po = await poradi(env, p.id, me && me.id);
    if (po.pocet) predchozi = { id: p.id, starts_at: p.starts_at, pocet: po.pocet, vitez: po.top[0] || null, ja: po.ja };
  }

  // Které cesty přihlášení jsou v provozu (2026-11-06). Bez nastavených klíčů appka
  // tlačítko vůbec neukáže, místo aby vedlo do chyby. E-mail lokálně jede i bez pošty
  // (odkaz se vrátí v odpovědi, viz auth/odkaz).
  const prihlaseni = {
    google: !!(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET),
    facebook: !!(env.FACEBOOK_APP_ID && env.FACEBOOK_APP_SECRET),
    email: !!((env.RESEND_API_KEY && env.MAIL_FROM) || env.ALLOW_DEV_SECRET),
  };
  return json({ server_now: now, ja: me ? me.nick : null, kviz, predchozi, terminy: TERMINY, prihlaseni,
    // Zapnuté jazyky (KVIZ_JAZYKY). Jen „cs“ = klient přepínač jazyka vůbec neukáže.
    jazyky: zapnute(env),
    // Veřejný klíč VAPID pro odběr oznámení ze serveru (web push, 2026-12-09). Bez klíčů null
    // a appka nabídne jen upozornění v otevřené stránce.
    push_klic: env.VAPID_PUBLIC && env.VAPID_PRIVATE ? env.VAPID_PUBLIC : null });
}
