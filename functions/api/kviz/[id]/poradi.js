import { json, fail } from '../../../_lib/game.js';
import { currentUser } from '../../../_lib/auth.js';
import { kvizZRadku, poradi, hotovaKola, kolo } from '../../../_lib/kviz.js';
import { doplnKomparz, doplnOdpovedi } from '../../../_lib/kviz-komparz.js';

/**
 * GET /api/kviz/:id/poradi — top 10 a moje místo. Jen v PŘESTÁVCE po kole a po konci
 * večera: skóre během kola by s každou odpovědí prozrazovalo, kdo trefil otázku,
 * jejíž odpověď ostatní ještě neviděli.
 */
export async function onRequestGet({ params, request, env }) {
  const me = await currentUser(request, env);
  const k = kvizZRadku(await env.DB.prepare('SELECT * FROM kvizy WHERE id = ?').bind(params.id).first());
  if (!k) return fail('kvíz nenalezen', 404);
  const now = Date.now();
  const kol = hotovaKola(k, now);
  if (!kol) return fail('pořadí bude po prvním kole', 425);
  // Další kolo už běží → zavřeno, dokud neskončí.
  if (kol < k.kol && now >= kolo(k, kol).od) return fail('pořadí bude po tomhle kole', 425);
  await doplnOdpovedi(env, k, now);
  const po = await poradi(env, k.id, me && me.id);
  // Úspěšnost otázek PRÁVĚ SKONČENÉHO kola (rozbor ukazuje jen to) jedním dotazem (2026-12-10). Rozbor ji dřív bral z odhalení
  // každé otázky zvlášť: 50 hráčů × 10 otázek naráz na konci kola přetížilo D1 („D1 DB is
  // overloaded“, zátěžový test na Cloudflaru). { n: [trefilo, odpovedelo] }
  const uspesnost = {};
  for (const r of (await env.DB.prepare(
    'SELECT q_index, COUNT(*) AS o, COALESCE(SUM(correct), 0) AS t FROM kviz_odpovedi WHERE kviz_id = ? AND q_index >= ? AND q_index < ? GROUP BY q_index')
    .bind(k.id, (kol - 1) * k.na_kolo, Math.min(kol * k.na_kolo, k.question_ids.length)).all()).results) uspesnost[r.q_index] = [r.t, r.o];
  return json({ ...po, po_kole: kol, konec: now >= k.konec_at, uspesnost, server_now: now });
}
