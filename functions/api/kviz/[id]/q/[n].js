import { optionsFor, json, fail } from '../../../../_lib/game.js';
import { currentUser } from '../../../../_lib/auth.js';
import { kvizZRadku, koloOtazky, lhuta } from '../../../../_lib/kviz.js';
import { jazykPozadavku, preloz } from '../../../../_lib/jazyky.js';

/**
 * GET /api/kviz/:id/q/:n — n-tá otázka večera, nejdřív od začátku jejího kola.
 *
 * KOLO VLASTNÍM TEMPEM (2026-12-09): stopky běží od chvíle, kdy si hráč otázku otevřel
 * (`kviz_otevreno`, INSERT OR IGNORE — opakované načtení čas nevynuluje). Lhůta je limit
 * otázky, nejdéle do konce kola. Po konci kola jde otázku dál stáhnout kvůli rozboru,
 * ale už se nic neotevírá.
 *
 * Správná odpověď v payloadu NENÍ (stejně jako u online hry).
 */
export async function onRequestGet({ params, request, env }) {
  const me = await currentUser(request, env);
  if (!me) return fail('nepřihlášen', 401);
  const k = kvizZRadku(await env.DB.prepare('SELECT * FROM kvizy WHERE id = ?').bind(params.id).first());
  if (!k) return fail('kvíz nenalezen', 404);
  const n = Number(params.n);
  if (!Number.isInteger(n) || n < 0 || n >= k.question_ids.length) return fail('otázka mimo rozsah', 404);

  const hrac = await env.DB.prepare('SELECT 1 FROM kviz_hraci WHERE kviz_id = ? AND user_id = ?').bind(k.id, me.id).first();
  if (!hrac) return fail('do kvízu nejsi přihlášený', 403);

  const okno = koloOtazky(k, n);
  const now = Date.now();
  if (now < okno.od) return json({ error: 'kolo ještě nezačalo', za_ms: okno.od - now, server_now: now }, 425);

  if (now < okno.do) {
    await env.DB.prepare(
      'INSERT OR IGNORE INTO kviz_otevreno (kviz_id, user_id, q_index, otevreno_at) VALUES (?, ?, ?, ?)')
      .bind(k.id, me.id, n, now).run();
  }
  const ot = await env.DB.prepare(
    'SELECT otevreno_at FROM kviz_otevreno WHERE kviz_id = ? AND user_id = ? AND q_index = ?').bind(k.id, me.id, n).first();

  const lang = jazykPozadavku(request, env);
  const q = await preloz(env, await env.DB.prepare(
    'SELECT id, cc, question, answer, distractors, country, section, band, difficulty FROM questions WHERE id = ?')
    .bind(k.question_ids[n]).first(), k.question_ids[n], lang);
  if (!q) return fail('otázka nenalezena', 404);

  const moje = await env.DB.prepare(
    'SELECT pick FROM kviz_odpovedi WHERE kviz_id = ? AND user_id = ? AND q_index = ?').bind(k.id, me.id, n).first();

  return json({
    n, total: k.question_ids.length, kolo: Math.floor(n / k.na_kolo) + 1, v_kole: (n % k.na_kolo) + 1,
    limit_s: k.limit_s, server_now: now, lang,
    otevreno: ot ? ot.otevreno_at : null,
    lhuta: ot ? lhuta(k, n, ot.otevreno_at) : okno.do,
    kolo_do: okno.do,
    id: q.id, cc: q.cc, country: q.country, section: q.section,
    difficulty: q.difficulty || 1, kids: q.band === 'deti',
    question: q.question, options: optionsFor(q, k.orders[n]),
    // Po obnovení stránky se má zobrazit, že už odpověděl (a co tipnul).
    muj_tip: moje ? moje.pick : null,
  });
}
