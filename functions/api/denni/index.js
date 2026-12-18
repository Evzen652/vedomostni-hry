import { json, fail } from '../../_lib/game.js';
import { cestyPrihlaseni } from '../../_lib/prihlaseni.js';
import { zapnute } from '../../_lib/jazyky.js';
import { ted, denZCasu, konecDne, pondeli, posunDen, kdo, zajistiSadu, prevezmi, hracDne, odpovediHrace,
         hotove, dokonci, dohrali, tyden, vitezDne, serie, POCET, LIMIT_S, LIMIT_VYBER_S, jeVyber } from '../../_lib/denni.js';
import { vceraSKomparzem } from '../../_lib/denni-komparz.js';

/**
 * GET /api/denni — dnešní desítka: kde v ní hráč je, kolik lidí dohrálo a kdo vyhrál
 * minulý týden. Přihlášení je nepovinné. Je to první dotaz appky po otevření, takže nese
 * i cesty přihlášení a zapnuté jazyky (jako GET /api/kviz).
 */
export async function onRequestGet({ request, env }) {
  const now = ted(request, env), den = denZCasu(now);
  const k = await kdo(request, env);
  await prevezmi(env, k.me, k.host, now);
  const s = await zajistiSadu(env, den, now);
  if (!s) return fail('na dnešek není dost otázek', 503);

  let ja = null;
  let h = await hracDne(env, den, k.hrac);
  if (h) {
    const o = await odpovediHrace(env, den, k.hrac);
    // Poslední otázce mohl čas vypršet až po zavření stránky: dohráno je i tak.
    if (!h.dokonceno_at && await dokonci(env, s, k.hrac, now)) h = await hracDne(env, den, k.hrac);
    ja = { score: h.score, spravne: h.spravne, dohrano: !!h.dokonceno_at, hotove: hotove(s, o, now),
           trefene: o.filter(x => x.correct).map(x => x.q_index) };
  }
  const vcera = posunDen(den, -1);
  const minuly = await tyden(env, posunDen(pondeli(den), -7));
  return json({
    server_now: now, ja: k.me ? k.me.nick : null,
    denni: { id: den, starts_at: konecDne(posunDen(den, -1)), konec_at: konecDne(den), pocet_otazek: POCET, limit_s: LIMIT_S,
             // Které otázky jsou výběr: klient před nimi ukáže předokno, ještě než spustí stopky.
             // Nic neprozrazuje, výběr bývá vždy desátý.
             vyber: s.orders.map((o, i) => (jeVyber(o) ? i : -1)).filter(i => i >= 0), limit_vyber_s: LIMIT_VYBER_S,
             dohralo: (await dohrali(env, den)).length, hrac: ja, serie: await serie(env, k.hrac, den) },
    vcera: await vceraSKomparzem(env, vcera, k.hrac, await vitezDne(env, vcera, k.hrac, now), now),
    minuly_tyden: minuly.length ? { vitez: { nick: minuly[0].nick, score: minuly[0].score }, pocet: minuly.length } : null,
    prihlaseni: cestyPrihlaseni(env), jazyky: zapnute(env),
  });
}
