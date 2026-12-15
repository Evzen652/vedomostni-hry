import { json, fail } from '../../../../_lib/game.js';
import { jazykPozadavku, preloz } from '../../../../_lib/jazyky.js';
import { ted, kdo, sada, hracDne, hraSmi, zapisHrace, lhuta, konecDne, moznosti, jeVyber, tipyZMasky, limitS, POCET } from '../../../../_lib/denni.js';

/**
 * GET /api/denni/:den/q/:n — otázka dne. Prvním otevřením se hráč do dne zapíše a otázce
 * se rozběhnou stopky; opakované načtení je nevynuluje (INSERT OR IGNORE).
 * Správná odpověď v payloadu NENÍ.
 */
export async function onRequestGet({ params, request, env }) {
  const n = Number(params.n), now = ted(request, env);
  if (!Number.isInteger(n) || n < 0 || n >= POCET) return fail('otázka mimo rozsah', 404);
  const k = await kdo(request, env);
  if (!k.hrac) return fail('chybí hráč', 401);
  const s = await sada(env, params.den);
  if (!s) return fail('den nenalezen', 404);
  const h = await hracDne(env, s.den, k.hrac);
  if (!hraSmi(s.den, now, h)) return fail('tenhle den už skončil', 410);
  if (!h) {
    const zdroj = new URL(request.url).searchParams.get('zdroj');
    if (!(await zapisHrace(env, request, s.den, k, zdroj, now))) return fail('příliš mnoho nových hráčů z tohohle připojení, zkus to za hodinu', 429);
  }
  await env.DB.prepare('INSERT OR IGNORE INTO denni_odpovedi (den, hrac, q_index, otevreno_at) VALUES (?, ?, ?, ?)')
    .bind(s.den, k.hrac, n, now).run();
  const o = await env.DB.prepare('SELECT otevreno_at, pick FROM denni_odpovedi WHERE den = ? AND hrac = ? AND q_index = ?')
    .bind(s.den, k.hrac, n).first();

  const id = s.question_ids[n], lang = jazykPozadavku(request, env);
  const q = await preloz(env, await env.DB.prepare(
    'SELECT id, cc, question, answer, distractors, country, section, band, difficulty FROM questions WHERE id = ?').bind(id).first(), id, lang);
  if (!q) return fail('otázka nenalezena', 404);
  const order = s.orders[n], vyber = jeVyber(order);
  return json({
    n, total: POCET, kolo: 1, v_kole: n + 1, limit_s: limitS(s, n), server_now: now, lang,
    otevreno: o.otevreno_at, lhuta: lhuta(s, n, o.otevreno_at), kolo_do: konecDne(s.den),
    id: q.id, cc: q.cc, country: q.country, section: q.section, difficulty: q.difficulty || 1, kids: false,
    question: q.question, options: moznosti(q, order), muj_tip: o.pick,
    // Výběr z více možností: kolik jich je správně, smí hráč vědět (je to v zadání), které ne.
    ...(vyber ? { vyber: { kolik: order.k, tipy: tipyZMasky(order, o.pick) } } : {}),
  });
}
