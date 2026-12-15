import { json, fail } from '../../../../_lib/game.js';
import { jazykPozadavku } from '../../../../_lib/jazyky.js';
import { ted, kdo, sada, odpovediHrace, hotove, lhuta, dokonci, odhaleni } from '../../../../_lib/denni.js';

/** GET /api/denni/:den/odhaleni/:n — jen tomu, kdo na otázku odpověděl nebo mu vypršel čas. */
export async function onRequestGet({ params, request, env }) {
  const n = Number(params.n), now = ted(request, env);
  const k = await kdo(request, env);
  if (!k.hrac) return fail('chybí hráč', 401);
  const s = await sada(env, params.den);
  if (!s) return fail('den nenalezen', 404);
  const o = await odpovediHrace(env, s.den, k.hrac);
  if (!hotove(s, o, now).includes(n)) {
    const r = o.find(x => x.q_index === n);
    if (!r) return fail('otázka ještě nebyla otevřená', 409);
    return json({ error: 'odpověď se ještě neodhalila', za_ms: Math.max(200, lhuta(s, n, r.otevreno_at) - now), server_now: now }, 425);
  }
  await dokonci(env, s, k.hrac, now);
  return json(await odhaleni(env, s, n, k.hrac, jazykPozadavku(request, env), now));
}
