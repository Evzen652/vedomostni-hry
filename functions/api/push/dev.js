import { json, fail } from '../../_lib/game.js';
import { rozesli } from '../../_lib/push-rozesilka.js';

/**
 * POST /api/push/dev  { now? } — JEN LOKÁLNĚ (ALLOW_DEV_SECRET): spustí rozesílku oznámení
 * stejně jako služba s budíkem, volitelně s posunutým „teď“. V produkci neexistuje.
 */
export async function onRequestPost({ request, env }) {
  if (!env.ALLOW_DEV_SECRET) return fail('nenalezeno', 404);
  let b = {};
  try { b = await request.json(); } catch (e) { /* bez těla */ }
  const now = Number.isFinite(b.now) ? b.now : Date.now();
  return json(await rozesli(env, now));
}
