import { json, fail } from '../../../../_lib/game.js';
import { currentUser } from '../../../../_lib/auth.js';
import { kvizZRadku, koloOtazky, lhuta, odhaleniOtazky, TOLERANCE_MS } from '../../../../_lib/kviz.js';
import { jazykPozadavku } from '../../../../_lib/jazyky.js';
import { doplnKomparz, doplnOdpovedi } from '../../../../_lib/kviz-komparz.js';

/**
 * GET /api/kviz/:id/odhaleni/:n — správná odpověď n-té otázky.
 *
 * KOLO VLASTNÍM TEMPEM (2026-12-09): hráč, který odpověděl nebo komu u otázky vypršel čas,
 * ji dostane hned (pro odpověď ji vrací už samo POST odpoved). Ostatní, i nepřihlášení,
 * až po konci kola — jinak by šlo správnou odpověď zjistit dřív, než si otázku otevřeš.
 * Statistika „Správně X z Y“ je taky až po konci kola (odhaleniOtazky).
 */
export async function onRequestGet({ params, request, env }) {
  const me = await currentUser(request, env);
  const k = kvizZRadku(await env.DB.prepare('SELECT * FROM kvizy WHERE id = ?').bind(params.id).first());
  if (!k) return fail('kvíz nenalezen', 404);
  const n = Number(params.n);
  if (!Number.isInteger(n) || n < 0 || n >= k.question_ids.length) return fail('otázka mimo rozsah', 404);

  const now = Date.now();
  const okno = koloOtazky(k, n);
  if (now < okno.do) {
    let smi = false;
    if (me) {
      const o = await env.DB.prepare(
        'SELECT 1 FROM kviz_odpovedi WHERE kviz_id = ? AND user_id = ? AND q_index = ?').bind(k.id, me.id, n).first();
      const ot = o ? null : await env.DB.prepare(
        'SELECT otevreno_at FROM kviz_otevreno WHERE kviz_id = ? AND user_id = ? AND q_index = ?').bind(k.id, me.id, n).first();
      smi = !!o || !!(ot && now > lhuta(k, n, ot.otevreno_at) + TOLERANCE_MS);
    }
    if (!smi) return json({ error: 'odpověď se ještě neodhalila', za_ms: okno.do - now, server_now: now }, 425);
  } else {
    // Komparz (falešní hráči prvních večerů) odpovídá až po konci kola, tedy teď.
    await doplnKomparz(env, k, now);
    await doplnOdpovedi(env, k, now, n);
  }

  const a = await odhaleniOtazky(env, k, n, me && me.id, jazykPozadavku(request, env), now);
  if (!a) return fail('otázka nenalezena', 404);
  return json(a);
}
