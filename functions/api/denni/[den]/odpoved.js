import { json, fail } from '../../../_lib/game.js';
import { jazykPozadavku } from '../../../_lib/jazyky.js';
import { ted, kdo, sada, hracDne, hraSmi, zapisOdpoved, dokonci, odhaleni, POCET } from '../../../_lib/denni.js';

/**
 * POST /api/denni/:den/odpoved { n, pick } — čas měří server, odpověď vrací rovnou odhalení.
 * Otázka s výběrem z více možností posílá místo `pick` seznam `picks`.
 */
export async function onRequestPost({ params, request, env }) {
  let body;
  try { body = await request.json(); } catch (e) { return fail('nečitelné tělo požadavku'); }
  const { n } = body, pick = Array.isArray(body.picks) ? body.picks : body.pick;
  if (!Number.isInteger(n) || n < 0 || n >= POCET || (!Array.isArray(pick) && (!Number.isInteger(pick) || pick < 0 || pick > 3))) {
    return fail('n a pick musí být celá čísla, pick 0 až 3');
  }
  const k = await kdo(request, env);
  if (!k.hrac) return fail('chybí hráč', 401);
  const s = await sada(env, params.den);
  if (!s) return fail('den nenalezen', 404);
  const now = ted(request, env);
  if (!hraSmi(s.den, now, await hracDne(env, s.den, k.hrac))) return fail('tenhle den už skončil', 410);
  const z = await zapisOdpoved(env, s, k.hrac, n, pick, now);
  if (z.chyba) return fail(z.chyba, z.stav);
  const dohrano = await dokonci(env, s, k.hrac, now);
  return json({ prijato: true, ms: z.ms, dohrano, ...(await odhaleni(env, s, n, k.hrac, jazykPozadavku(request, env), now)) });
}
