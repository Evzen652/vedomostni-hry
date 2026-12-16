import { correctIndex, json, fail } from '../../../_lib/game.js';
import { jazykPozadavku, preloz } from '../../../_lib/jazyky.js';
import { ted, kdo, prevezmi, sada, odpovediHrace, dokonci, dohrali, poradiDne, lepsi, tyden, tabulka, pondeli, serie, konecDne,
         moznosti, jeVyber, spravneIndexy, tipyZMasky } from '../../../_lib/denni.js';
import { komparzDneZDb, smichej, tydenSKomparzem } from '../../../_lib/denni-komparz.js';

/**
 * GET /api/denni/:den/vysledek — hráčův výsledek, pořadí dne a týdne a rozbor všech deseti
 * otázek jedním dotazem. Až po dohrání: rozbor nese správné odpovědi.
 */
export async function onRequestGet({ params, request, env }) {
  const now = ted(request, env);
  const k = await kdo(request, env);
  if (!k.hrac) return fail('chybí hráč', 401);
  await prevezmi(env, k.me, k.host, now);
  const s = await sada(env, params.den);
  if (!s) return fail('den nenalezen', 404);
  if (!(await dokonci(env, s, k.hrac, now))) return fail('výsledek bude po dohrání všech otázek', 425);

  const den = await dohrali(env, s.den);
  // Paměť workeru nemusí čerstvý výsledek ještě znát, proto se vlastní řádek bere z databáze.
  const ja = await env.DB.prepare('SELECT score, spravne, cas_ms FROM denni_hraci WHERE den = ? AND hrac = ?').bind(s.den, k.hrac).first();
  // Komparz (2026-12-16): falešní hráči jen v tom, co hráč vidí; vítěze dne určuje databáze bez nich.
  const komparz = await komparzDneZDb(env, s.den, now);
  const ostatni = [...den.filter(r => r.hrac !== k.hrac), ...komparz];
  // Místo se počítá jen mezi hráči s přezdívkou; host se dozví, kolikátý BY byl.
  const souperi = ostatni.filter(r => r.soutez);
  const horsi = ostatni.filter(r => r.score < ja.score).length;

  const lang = jazykPozadavku(request, env);
  const otazky = Object.fromEntries((await env.DB.prepare(
    `SELECT id, cc, question, answer, distractors, country, section, explanation, more_fact, about
       FROM questions WHERE id IN (${s.question_ids.map(() => '?').join(',')})`).bind(...s.question_ids).all()).results.map(q => [q.id, q]));
  const stat = Object.fromEntries((await env.DB.prepare('SELECT * FROM denni_stat WHERE den = ?').bind(s.den).all()).results.map(r => [r.q_index, r]));
  const moje = Object.fromEntries((await odpovediHrace(env, s.den, k.hrac)).map(o => [o.q_index, o]));
  const rozbor = [];
  for (let n = 0; n < s.question_ids.length; n++) {
    const id = s.question_ids[n], q = await preloz(env, otazky[id], id, lang), o = moje[n], st = stat[n];
    if (!q) continue;
    const order = s.orders[n], vyber = jeVyber(order);
    rozbor.push({
      q: { n, id, question: q.question, options: moznosti(q, order) },
      a: { n, correct_index: vyber ? null : correctIndex(order), correct_answer: q.answer, explanation: q.explanation,
           ...(vyber ? { vyber: { kolik: order.k, spravne: spravneIndexy(order), tipy: tipyZMasky(order, o ? o.pick : null) } } : {}),
           more_fact: q.more_fact, about: q.about, trefilo: st ? st.trefilo : 0, odpovedelo: st ? st.odpovedelo : 0,
           ja: { pick: o ? o.pick : null, correct: !!(o && o.correct) } },
    });
  }
  return json({
    den: s.den, starts_at: konecDne(s.den) - 12 * 3600000, konec_at: konecDne(s.den), server_now: now, host: !k.me,
    ja: { score: ja.score, spravne: ja.spravne, misto: souperi.filter(r => lepsi(r, ja)).length + 1, v_poradi: souperi.length + 1,
          pocet: ostatni.length + 1, horsich: horsi,
          lepsi_nez: ostatni.length ? Math.round(100 * horsi / ostatni.length) : null },
    serie: await serie(env, k.hrac, s.den),
    poradi: tabulka(smichej(await poradiDne(env, s.den), komparz), k.hrac),
    tyden: tabulka(await tydenSKomparzem(env, pondeli(s.den), await tyden(env, pondeli(s.den)), now), k.hrac), rozbor,
  });
}
