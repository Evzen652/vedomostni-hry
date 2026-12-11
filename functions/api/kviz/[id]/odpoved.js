import { correctIndex, score, json, fail } from '../../../_lib/game.js';
import { currentUser } from '../../../_lib/auth.js';
import { kvizZRadku, lhuta, odhaleniOtazky, TOLERANCE_MS } from '../../../_lib/kviz.js';
import { jazykPozadavku } from '../../../_lib/jazyky.js';

/**
 * POST /api/kviz/:id/odpoved  { n, pick }
 *
 * KOLO VLASTNÍM TEMPEM (2026-12-09): čas se měří na serveru od chvíle, kdy si hráč otázku
 * otevřel (`kviz_otevreno`), a odpověď mu HNED vrátí odhalení — správnou odpověď, hlášku,
 * vysvětlení a body. Dřív se správnost dozvěděli všichni naráz po uzávěrce; teď by se tím
 * jen čekalo naprázdno. Kdo už dohrál, může pomalejšímu napovědět — hraje se o slávu,
 * takže je to nepříjemnost, ne problém (zápis 2026-11-05).
 *
 * Odpověď na otázku, kterou si hráč neotevřel, se odmítá (409): bez otevření není od čeho měřit.
 */
export async function onRequestPost({ params, request, env }) {
  const me = await currentUser(request, env);
  if (!me) return fail('nepřihlášen', 401);
  let body;
  try { body = await request.json(); } catch (e) { return fail('nečitelné tělo požadavku'); }
  const { n, pick } = body;
  if (!Number.isInteger(n) || !Number.isInteger(pick) || pick < 0 || pick > 3) {
    return fail('n a pick musí být celá čísla, pick 0 až 3');
  }

  const k = kvizZRadku(await env.DB.prepare('SELECT * FROM kvizy WHERE id = ?').bind(params.id).first());
  if (!k) return fail('kvíz nenalezen', 404);
  if (n < 0 || n >= k.question_ids.length) return fail('otázka mimo rozsah', 404);
  const hrac = await env.DB.prepare('SELECT 1 FROM kviz_hraci WHERE kviz_id = ? AND user_id = ?')
    .bind(k.id, me.id).first();
  if (!hrac) return fail('do kvízu nejsi přihlášený', 403);

  const ot = await env.DB.prepare(
    'SELECT otevreno_at FROM kviz_otevreno WHERE kviz_id = ? AND user_id = ? AND q_index = ?').bind(k.id, me.id, n).first();
  if (!ot) return fail('otázka ještě nebyla otevřená', 409);
  const now = Date.now();
  if (now > lhuta(k, n, ot.otevreno_at) + TOLERANCE_MS) return fail('čas na odpověď vypršel', 410);

  const ms = Math.min(k.limit_s * 1000, Math.max(0, now - ot.otevreno_at));
  const correct = pick === correctIndex(k.orders[n]);
  const points = score(correct, ms, k.limit_s);

  // PK (kviz_id, user_id, q_index) drží jednu odpověď i při dvojkliku a opakování po výpadku.
  const zapis = await env.DB.prepare(
    `INSERT OR IGNORE INTO kviz_odpovedi (kviz_id, user_id, q_index, pick, ms, correct, points)
     VALUES (?, ?, ?, ?, ?, ?, ?)`).bind(k.id, me.id, n, pick, ms, correct ? 1 : 0, points).run();
  if (!zapis.meta.changes) return fail('na tuhle otázku už bylo odpovězeno', 409);

  await env.DB.batch([
    env.DB.prepare('UPDATE kviz_hraci SET score = score + ?, spravne = spravne + ? WHERE kviz_id = ? AND user_id = ?')
      .bind(points, correct ? 1 : 0, k.id, me.id),
    env.DB.prepare('UPDATE questions SET served = served + 1, hit = hit + ? WHERE id = ?')
      .bind(correct ? 1 : 0, k.question_ids[n]),
  ]);
  const a = await odhaleniOtazky(env, k, n, me.id, jazykPozadavku(request, env), now);
  return json({ prijato: true, ms, ...a });
}
