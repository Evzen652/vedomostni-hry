import { json, fail } from '../../../_lib/game.js';
import { currentUser } from '../../../_lib/auth.js';
import { kvizZRadku, poradi } from '../../../_lib/kviz.js';
import { jazykPozadavku, preloz } from '../../../_lib/jazyky.js';
import { doplnKomparz, doplnOdpovedi } from '../../../_lib/kviz-komparz.js';

/**
 * GET /api/kviz/:id/karta — podklady pro KARTU KE SDÍLENÍ po skončeném večeru (2026-11-07).
 *
 * Hráč se chlubí sám sebou, ne appkou — proto karta nese jeho místo, počet správných
 * a „trefu večera“: otázku, kterou trefil a trefilo ji nejméně hráčů (její ilustrace je
 * na kartě v pozadí). Jen po konci večera a jen tomu, kdo hrál: dřív by statistika
 * prozrazovala odpovědi, které se ještě neodhalily.
 *
 * Výsledky večera (top 3) jsou veřejné stejně jako /poradi, takže je dostane každý.
 */
export async function onRequestGet({ params, request, env }) {
  const me = await currentUser(request, env);
  const k = kvizZRadku(await env.DB.prepare('SELECT * FROM kvizy WHERE id = ?').bind(params.id).first());
  if (!k) return fail('kvíz nenalezen', 404);
  const now = Date.now();
  if (now < k.konec_at) return fail('karta bude po konci kvízu', 425);

  await doplnOdpovedi(env, k, now);
  const po = await poradi(env, k.id, me && me.id);
  const vysledek = {
    kviz: { id: k.id, starts_at: k.starts_at, pocet_otazek: k.question_ids.length },
    pocet: po.pocet,
    top: po.top.slice(0, 3).map(r => ({ misto: r.misto, nick: r.nick, score: r.score })),
    ja: null,
    server_now: now,
  };
  if (!me || !po.ja) return json(vysledek);

  // Trefa večera: ze SPRÁVNĚ zodpovězených otázek ta s nejnižší úspěšností mezi těmi,
  // kdo odpověděli. Při shodě rozhodne rychlejší odpověď.
  const vz = await env.DB.prepare(
    `SELECT o.q_index, o.ms,
            (SELECT COUNT(*) FROM kviz_odpovedi x WHERE x.kviz_id = o.kviz_id AND x.q_index = o.q_index) AS odpovedelo,
            (SELECT SUM(correct) FROM kviz_odpovedi x WHERE x.kviz_id = o.kviz_id AND x.q_index = o.q_index) AS trefilo
       FROM kviz_odpovedi o
      WHERE o.kviz_id = ? AND o.user_id = ? AND o.correct = 1
      ORDER BY CAST(trefilo AS REAL) / odpovedelo ASC, o.ms ASC LIMIT 1`).bind(k.id, me.id).first();
  let trefa = null;
  if (vz) {
    const qid = k.question_ids[vz.q_index];
    const q = await preloz(env, await env.DB.prepare('SELECT about, cc FROM questions WHERE id = ?').bind(qid).first(),
      qid, jazykPozadavku(request, env));
    trefa = {
      id: qid, cc: q && q.cc, about: q && q.about,
      procent: Math.round(100 * vz.trefilo / vz.odpovedelo), trefilo: vz.trefilo, odpovedelo: vz.odpovedelo,
    };
  }
  const rych = await env.DB.prepare(
    'SELECT MIN(ms) AS ms FROM kviz_odpovedi WHERE kviz_id = ? AND user_id = ? AND correct = 1')
    .bind(k.id, me.id).first();

  vysledek.ja = { nick: me.nick, ...po.ja, trefa, nejrychlejsi_ms: rych && rych.ms };
  return json(vysledek);
}
