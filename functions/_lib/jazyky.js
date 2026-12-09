/**
 * Vícejazyčný kvíz (2026-12-09, docs/vicejazycnost.md).
 *
 * Zdroj je čeština v tabulce `questions`; překlady leží v `question_i18n` (id, lang).
 * Které jazyky jsou ZAPNUTÉ, říká proměnná prostředí `KVIZ_JAZYKY` („cs,sk,pl,de,en,es“).
 * Bez ní je zapnutá jen čeština a kvíz běží přesně jako dřív — tak to je i v produkci,
 * dokud tam proměnnou někdo vědomě nenastaví.
 */
export const VSECHNY = ['cs', 'sk', 'pl', 'de', 'en', 'es'];

/** Zapnuté jazyky; čeština je vždycky (je to zdroj) a vždycky první. */
export function zapnute(env) {
  const s = String((env && env.KVIZ_JAZYKY) || 'cs').split(',').map(x => x.trim()).filter(x => VSECHNY.includes(x));
  return ['cs', ...new Set(s.filter(x => x !== 'cs'))];
}

/** Jazyk požadavku z `?lang=`; neznámý nebo nezapnutý = čeština. */
export function jazykPozadavku(request, env) {
  const l = new URL(request.url).searchParams.get('lang');
  return zapnute(env).includes(l) ? l : 'cs';
}

export const POLE = ['question', 'answer', 'distractors', 'quip_correct', 'quip_wrong', 'explanation', 'more_fact', 'about'];

/**
 * Přeloží řádek otázky do jazyka. Chybějící překlad (nebo pole) nechá česky — v mezinárodním
 * večeru k tomu nedojde, protože výběr bere jen plně přeložené otázky (`podminkaPrekladu`).
 */
export async function preloz(env, row, id, lang) {
  if (!row || lang === 'cs') return row;
  const t = await env.DB.prepare('SELECT * FROM question_i18n WHERE id = ? AND lang = ?').bind(id, lang).first();
  if (!t) return row;
  const out = { ...row };
  for (const p of POLE) if (p in row && t[p] != null) out[p] = t[p];
  return out;
}

/**
 * SQL podmínka pro výběr otázek večera: při víc zapnutých jazycích jen otázky přeložené do
 * VŠECH. Kódy jazyků jsou z pevného seznamu VSECHNY, takže je smí SQL nést jako literály.
 */
export function podminkaPrekladu(env) {
  const cizi = zapnute(env).filter(l => l !== 'cs');
  if (!cizi.length) return '';
  return ` AND id IN (SELECT id FROM question_i18n WHERE lang IN (${cizi.map(l => "'" + l + "'").join(',')})
                       GROUP BY id HAVING COUNT(DISTINCT lang) = ${cizi.length})`;
}
