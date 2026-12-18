/**
 * DENNÍ DESÍTKA (2026-12-13) — každý den stejných 10 otázek pro všechny, od půlnoci do
 * půlnoci pražského času. Rozhodnutí a důvody: CLAUDE.md, zápis 2026-12-13.
 *
 * Hraje se i BEZ PŘIHLÁŠENÍ. Hosta pozná server podle náhodného čísla, které si vytvořil
 * jeho prohlížeč (hlavička `x-host`, 128 bitů). Číslo se nikomu neukazuje, takže funguje
 * jako klíč k jeho vlastnímu výsledku. Po přihlášení se jeho dny přepíšou na profil
 * (`prevezmi`), aby o výsledek nepřišel.
 *
 * Kdo dohrál, může odpovědi prozradit ostatním a smazáním úložiště jde hrát znovu. Hraje
 * se o slávu, takže je to nepříjemnost, ne problém (stejně jako u živého kvízu).
 */
import { shuffledOrder, correctIndex, optionsFor, score, limitIp } from './game.js';
import { currentUser } from './auth.js';
import { konflikt } from './pool.js';
import { podminkaPrekladu, preloz } from './jazyky.js';
import { prahaCasti, prahaNaUtc, BEZ_RYCHLE, TOLERANCE_MS } from './kviz.js';

export const POCET = 10;
export const LIMIT_S = 30;
export const TOP = 10;
/** Kdo začal před půlnocí, smí desítku ještě dohrát. */
export const DOHRANI_MS = 30 * 60 * 1000;
/** Kolik lehčích otázek má každý den (zbytek je dospělácký). Ať není jeden den o dost těžší. */
const LEHCICH = 4;
const HOSTU_Z_IP_ZA_HODINU = 300;        // mobilní síť má za jednou adresou stovky lidí
const HOST_DRZIME_DNU = 90;

const dva = x => String(x).padStart(2, '0');

// ------------------------------------------------------------------ výběr z více možností
// (2026-12-15) Obrázková hádanka „Na obrázku se schovalo 6 filmů. Které?“: deset možností,
// hráč jich označí několik. Databáze se kvůli tomu NEMĚNÍ:
//  - otázka se pozná podle dat: má víc než tři špatné možnosti (`distractors`) a správné
//    jsou v `answer` oddělené „ · “;
//  - pořadí možností je v `denni.orders` objekt { k, p } místo pole čtyř čísel: `p` je
//    zamíchané pořadí zdrojů a zdroj menší než `k` je správná možnost;
//  - odpověď hráče je v `denni_odpovedi.pick` bitová maska označených možností.
export const ODDELOVAC = ' · ';
// 90 s (hráč 17. 12.): obrázek s davem se na telefonu musí prohlédnout zvětšený a posouvat.
export const LIMIT_VYBER_S = 90;
/** Rozloží otázku s výběrem na správné a špatné možnosti; u běžné otázky vrací null. */
export function vyberZ(q) {
  const ne = JSON.parse(q.distractors);
  return ne.length > 3 ? { ano: String(q.answer).split(ODDELOVAC), ne } : null;
}
export const jeVyber = order => !Array.isArray(order);
export function poradiVyberu(k, celkem) {
  const p = Array.from({ length: celkem }, (_, i) => i);
  for (let i = p.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [p[i], p[j]] = [p[j], p[i]]; }
  return { k, p };
}
/** Možnosti tak, jak je hráč vidí. Funguje pro oba typy otázek. */
export function moznosti(q, order) {
  if (!jeVyber(order)) return optionsFor(q, order);
  const v = vyberZ(q), vse = v ? [...v.ano, ...v.ne] : [];
  return order.p.map(src => vse[src]);
}
export const spravneIndexy = order => order.p.map((src, i) => (src < order.k ? i : -1)).filter(i => i >= 0);
export const tipyZMasky = (order, maska) => (maska == null ? null : order.p.map((_, i) => i).filter(i => maska & (1 << i)));
export const limitS = (s, n) => (jeVyber(s.orders[n]) ? LIMIT_VYBER_S : LIMIT_S);

/** Serverový čas. Lokálně ho smí test posunout hlavičkou `x-ted` (ms), v produkci nikdy. */
export function ted(request, env) {
  const t = env.ALLOW_DEV_SECRET ? Number(request.headers.get('x-ted')) : 0;
  return t > 0 ? t : Date.now();
}

export function denZCasu(ms) { const c = prahaCasti(ms); return `${c.y}-${dva(c.m)}-${dva(c.d)}`; }
/** Posun kalendářního dne o n dní (počítá se v UTC, takže změna času nevadí). */
export function posunDen(den, n) {
  const [y, m, d] = den.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10);
}
/** Pražská půlnoc, kterou den začíná. */
export function zacatekDne(den) { const [y, m, d] = den.split('-').map(Number); return prahaNaUtc(y, m, d, 0, 0); }
export const konecDne = den => zacatekDne(posunDen(den, 1));
/** Pondělí týdne, do kterého den patří. */
export function pondeli(den) {
  const [y, m, d] = den.split('-').map(Number);
  return posunDen(den, -((new Date(Date.UTC(y, m - 1, d)).getUTCDay() + 6) % 7));
}

/** Kdo hraje: přihlášený profil, jinak host podle hlavičky, jinak null. */
export async function kdo(request, env) {
  const me = await currentUser(request, env);
  const h = request.headers.get('x-host') || '';
  const host = /^[0-9a-f]{32}$/.test(h) ? 'h:' + h : null;
  return { me, host, hrac: me ? me.id : host };
}

const radek = r => r && { den: r.den, question_ids: JSON.parse(r.question_ids), orders: JSON.parse(r.orders) };

export async function sada(env, den) {
  return radek(await env.DB.prepare('SELECT * FROM denni WHERE den = ?').bind(den).first());
}

/** Dnešní sada; když ještě není, založí se. Souběh řeší INSERT OR IGNORE. */
export async function zajistiSadu(env, den, now) {
  const je = await sada(env, den);
  if (je) return je;
  const ids = await vyber(env);
  if (!ids) return null;
  // Otázka s výběrem má vlastní tvar pořadí; může to být jen obrázková, takže se čte nejvýš jedna.
  const orders = [];
  for (const id of ids) {
    const v = JE_OBRAZKOVA.test(id) && vyberZ(await env.DB.prepare('SELECT answer, distractors FROM questions WHERE id = ?').bind(id).first());
    orders.push(v ? poradiVyberu(v.ano.length, v.ano.length + v.ne.length) : shuffledOrder());
  }
  const r = await env.DB.prepare(
    'INSERT OR IGNORE INTO denni (den, question_ids, orders, created_at) VALUES (?, ?, ?, ?)')
    .bind(den, JSON.stringify(ids), JSON.stringify(orders), now).run();
  if (r.meta.changes) {
    const stare = posunDen(den, -HOST_DRZIME_DNU);
    await env.DB.batch([
      // Otázka z denní desítky se nevrátí ani do další, ani do živého kvízu.
      ...ids.map(q => env.DB.prepare(
        'INSERT OR IGNORE INTO kviz_pouzite (question_id, kviz_id, pouzito_at) VALUES (?, ?, ?)').bind(q, 'denni-' + den, now)),
      // Úklid hostů se veze tady, jednou denně (Pages Functions cron neumí).
      env.DB.prepare("DELETE FROM denni_odpovedi WHERE den < ? AND hrac LIKE 'h:%'").bind(stare),
      env.DB.prepare('DELETE FROM denni_hraci WHERE den < ? AND user_id IS NULL').bind(stare),
    ]);
  }
  return sada(env, den);
}

/**
 * Deset otázek: nepoužité, bez dětských, každá z JINÉ země, 4 lehčí a 6 těžších, navzájem
 * se neprozrazují. Česko má ve fondu 26 % otázek, takže bez pravidla o zemích by den
 * míval dvě tři české. Když fond podmínky nesplní, postupně se uvolní.
 */
async function vyber(env) {
  // `typ`: 'vyber' = obrázková hádanka s deseti možnostmi, 'obr' = obrázková se čtyřmi, jinak klasická.
  const dotaz = (typ, limit) => env.DB.prepare(
    `SELECT id, cc, band, difficulty, '${typ}' AS typ FROM questions
      WHERE band != 'deti' AND id ${typ === 'klas' ? 'NOT ' : ''}GLOB '${OBRAZKOVA}'
        ${typ === 'klas' ? '' : `AND json_array_length(distractors) ${typ === 'vyber' ? '>' : '='} 3`}
        AND id NOT IN (SELECT question_id FROM kviz_pouzite)${BEZ_RYCHLE}${podminkaPrekladu(env)}
      ORDER BY RANDOM() LIMIT ${limit}`).all();
  // Skladba dne (hráč, 2026-12-15): 6 klasických s vlajkou, 3 hádání z obrázku a 1 výběr
  // z více možností. Obrázkové stojí v seznamu první, takže je `sestav` bere přednostně;
  // bere se jich víc, než je potřeba, kdyby některá vypadla kvůli zemi nebo konfliktu.
  // Když obrázkové dojdou, místa zaplní klasické.
  const [v, o, k] = await Promise.all([dotaz('vyber', 4), dotaz('obr', 12), dotaz('klas', 150)]);
  return sestav([...v.results, ...o.results, ...k.results]);
}
// Id obrázkové otázky je `<cc>-o-<slug>`, stejné pravidlo má `jeObrazkova` v quiz.js.
const OBRAZKOVA = '[a-z][a-z]-o-*';
const JE_OBRAZKOVA = /^[a-z]{2}-o-/;
/** Kolik jich den nejvýš má. Zbytek do deseti jsou klasické otázky s vlajkou. */
export const NEJVYS = { vyber: 1, obr: 3 };
export function sestav(kandidati, nahoda = Math.random) {
  const vybrane = [];
  for (const [zeme, pasma] of [[true, true], [true, false], [false, false]]) {
    for (const q of kandidati) {
      if (vybrane.length >= POCET) break;
      if (vybrane.includes(q) || vybrane.some(v => konflikt(v.id, q.id))) continue;
      if (NEJVYS[q.typ] != null && vybrane.filter(v => v.typ === q.typ).length >= NEJVYS[q.typ]) continue;
      if (zeme && vybrane.some(v => v.cc === q.cc)) continue;
      const lehka = q.band === 'starsi';
      if (pasma && vybrane.filter(v => (v.band === 'starsi') === lehka).length >= (lehka ? LEHCICH : POCET - LEHCICH)) continue;
      vybrane.push(q);
    }
  }
  if (vybrane.length < POCET) return null;
  const vaha = q => (q.band === 'starsi' ? 0 : 3) + (+q.difficulty || 1);
  const podle = typ => vybrane.filter(q => (typ ? q.typ === typ : !NEJVYS[q.typ])).sort((a, b) => vaha(a) - vaha(b));
  return seradDen(podle(), podle('obr'), podle('vyber'), nahoda).map(q => q.id);
}
/**
 * Pořadí dne: klasické od lehčích k těžším, mezi ně náhodně obrázkové tak, aby nestály
 * dvě za sebou, a výběr z více možností až na konec (trvá minutu a je to tečka dne).
 * Místa pro obrázkové: z n − k + 1 pozic se vylosuje k a i-tá se posune o i, takže mezi
 * dvěma vždy zůstane aspoň jedna klasická.
 */
export function seradDen(klas, obr, vyber, nahoda = Math.random) {
  const n = klas.length + obr.length, k = obr.length;
  const volne = Array.from({ length: Math.max(n - k + 1, k) }, (_, i) => i);
  for (let i = volne.length - 1; i > 0; i--) { const j = Math.floor(nahoda() * (i + 1)); [volne[i], volne[j]] = [volne[j], volne[i]]; }
  const mista = new Set(volne.slice(0, k).sort((a, b) => a - b).map((p, i) => Math.min(p + i, n - 1)));
  // Když je klasických málo (k > n − k + 1), vedle sebe se obrázkové dostat musí; pak se jen doplní.
  for (let i = 0; mista.size < k; i++) mista.add(i);
  const a = [...klas], b = [...obr].sort(() => nahoda() - 0.5), ven = [];
  for (let i = 0; i < n; i++) ven.push(mista.has(i) ? b.shift() : a.shift());
  return [...ven, ...vyber];
}

/**
 * Host se přihlásil → jeho dny přejdou na profil. Den, který má profil odehraný sám,
 * zůstane hostovi (první výsledek platí).
 */
export async function prevezmi(env, me, host, now) {
  if (!me || !host) return;
  const dny = (await env.DB.prepare(
    `SELECT den FROM denni_hraci WHERE hrac = ? AND den NOT IN (SELECT den FROM denni_hraci WHERE hrac = ?)`)
    .bind(host, me.id).all()).results;
  if (!dny.length) return;
  try {
    await env.DB.batch(dny.flatMap(({ den }) => [
      env.DB.prepare('UPDATE denni_hraci SET hrac = ?, user_id = ?, soutez = ? WHERE den = ? AND hrac = ?')
        .bind(me.id, me.id, now < konecDne(den) + DOHRANI_MS ? 1 : 0, den, host),
      env.DB.prepare('UPDATE denni_odpovedi SET hrac = ? WHERE den = ? AND hrac = ?').bind(me.id, den, host),
    ]));
    pamet.clear();
  } catch (e) {
    if (!/UNIQUE|PRIMARY/i.test(String(e && e.message))) throw e;   // souběžné převzetí už proběhlo
  }
}

export async function hracDne(env, den, hrac) {
  return hrac ? env.DB.prepare('SELECT * FROM denni_hraci WHERE den = ? AND hrac = ?').bind(den, hrac).first() : null;
}
export async function odpovediHrace(env, den, hrac) {
  return (await env.DB.prepare('SELECT * FROM denni_odpovedi WHERE den = ? AND hrac = ? ORDER BY q_index')
    .bind(den, hrac).all()).results;
}
/** Do kdy jde na otázku odpovědět. Otázka s výběrem má delší limit, proto je potřeba sada. */
export const lhuta = (s, n, otevreno_at) => otevreno_at + limitS(s, n) * 1000;
const uzavrena = (s, o, now) => o.pick != null || now > lhuta(s, o.q_index, o.otevreno_at) + TOLERANCE_MS;
export const hotove = (s, odpovedi, now) => odpovedi.filter(o => uzavrena(s, o, now)).map(o => o.q_index);

/** Smí se v tomhle dni ještě hrát? Cizí dny a budoucnost ne, po půlnoci jen dohrání. */
export function hraSmi(den, now, rozehrano) {
  if (den === denZCasu(now)) return true;
  return !!rozehrano && now >= konecDne(den) && now < konecDne(den) + DOHRANI_MS;
}

/** Zapíše hráče do dne. Vrací false, když nový host narazil na limit své IP adresy. */
export async function zapisHrace(env, request, den, { me, host, hrac }, zdroj, now) {
  if (!me && !env.ALLOW_DEV_SECRET) {
    const znamy = await env.DB.prepare('SELECT 1 FROM denni_hraci WHERE hrac = ? LIMIT 1').bind(host).first();
    const ip = request.headers.get('cf-connecting-ip') || 'unknown';
    if (!znamy && !(await limitIp(env, 'denni:' + ip, HOSTU_Z_IP_ZA_HODINU, 60 * 60 * 1000))) return false;
  }
  const z = String(zdroj || '').toLowerCase().replace(/[^a-z0-9_-]/g, '').slice(0, 40) || null;
  await env.DB.prepare('INSERT OR IGNORE INTO denni_hraci (den, hrac, user_id, zdroj, zacatek_at, soutez) VALUES (?, ?, ?, ?, ?, ?)')
    .bind(den, hrac, me ? me.id : null, z, now, me ? 1 : 0).run();
  return true;
}

/** Když má hráč za sebou všech deset, označí den za dohraný. Vrací true, když dohráno je. */
export async function dokonci(env, s, hrac, now) {
  const den = s.den, o = await odpovediHrace(env, den, hrac);
  if (hotove(s, o, now).length < POCET) return false;
  const r = await env.DB.prepare(
    'UPDATE denni_hraci SET dokonceno_at = ?, cas_ms = ? WHERE den = ? AND hrac = ? AND dokonceno_at IS NULL')
    .bind(now, o.reduce((soucet, x) => soucet + (x.pick == null ? limitS(s, x.q_index) * 1000 : x.ms), 0), den, hrac).run();
  if (r.meta.changes) pamet.clear();
  return true;
}

export async function zapisOdpoved(env, s, hrac, n, tip, now) {
  const order = s.orders[n], vyber = jeVyber(order);
  // Tvar odpovědi musí sedět s typem otázky: seznam u výběru, jedno číslo jinde.
  if (vyber !== Array.isArray(tip)) return { chyba: 'odpověď nemá tvar, který tahle otázka čeká', stav: 400 };
  if (vyber && (!tip.length || tip.length > order.k || new Set(tip).size !== tip.length ||
      tip.some(i => !Number.isInteger(i) || i < 0 || i >= order.p.length))) {
    return { chyba: 'vyber 1 až ' + order.k + ' možností', stav: 400 };
  }
  if (!vyber && (!Number.isInteger(tip) || tip < 0 || tip > 3)) return { chyba: 'pick musí být 0 až 3', stav: 400 };
  const o = await env.DB.prepare('SELECT otevreno_at, pick FROM denni_odpovedi WHERE den = ? AND hrac = ? AND q_index = ?')
    .bind(s.den, hrac, n).first();
  if (!o) return { chyba: 'otázka ještě nebyla otevřená', stav: 409 };
  if (o.pick != null) return { chyba: 'na tuhle otázku už bylo odpovězeno', stav: 409 };
  if (now > lhuta(s, n, o.otevreno_at) + TOLERANCE_MS) return { chyba: 'čas na odpověď vypršel', stav: 410 };
  const limit = limitS(s, n);
  const ms = Math.min(limit * 1000, Math.max(0, now - o.otevreno_at));
  let pick, correct, points;
  if (vyber) {
    // Body jsou podíl z plného zisku podle počtu nalezených. Špatně označená možnost nic
    // neodečítá: označit jich jde nejvýš tolik, kolik je správných, takže hádání naslepo
    // se trestá samo. Jako správná (kostička, „X z 10“) se počítá jen úplná odpověď.
    const nalezeno = tip.filter(i => order.p[i] < order.k).length;
    pick = tip.reduce((m, i) => m | (1 << i), 0);
    correct = nalezeno === order.k ? 1 : 0;
    points = Math.round(score(true, ms, limit) * nalezeno / order.k);
  } else {
    pick = tip;
    correct = pick === correctIndex(order) ? 1 : 0;
    points = score(!!correct, ms, limit);
  }
  // `pick IS NULL` je zámek: při dvojkliku se zapíše jen první odpověď.
  const r = await env.DB.prepare(
    `UPDATE denni_odpovedi SET pick = ?, ms = ?, correct = ?, points = ?
      WHERE den = ? AND hrac = ? AND q_index = ? AND pick IS NULL`).bind(pick, ms, correct, points, s.den, hrac, n).run();
  if (!r.meta.changes) return { chyba: 'na tuhle otázku už bylo odpovězeno', stav: 409 };
  await env.DB.batch([
    env.DB.prepare('UPDATE denni_hraci SET score = score + ?, spravne = spravne + ? WHERE den = ? AND hrac = ?')
      .bind(points, correct, s.den, hrac),
    env.DB.prepare(`INSERT INTO denni_stat (den, q_index, odpovedelo, trefilo) VALUES (?, ?, 1, ?)
                    ON CONFLICT(den, q_index) DO UPDATE SET odpovedelo = odpovedelo + 1, trefilo = trefilo + excluded.trefilo`)
      .bind(s.den, n, correct),
  ]);
  return { ms };
}

/** Odhalení otázky — stejný tvar jako u živého kvízu, ať ho kreslí tatáž obrazovka. */
export async function odhaleni(env, s, n, hrac, lang, now) {
  const id = s.question_ids[n];
  const q = await preloz(env, await env.DB.prepare(
    'SELECT answer, quip_correct, quip_wrong, explanation, more_fact, about FROM questions WHERE id = ?').bind(id).first(), id, lang);
  if (!q) return null;
  const h = await hracDne(env, s.den, hrac);
  const o = await env.DB.prepare('SELECT pick, correct, points, ms FROM denni_odpovedi WHERE den = ? AND hrac = ? AND q_index = ?')
    .bind(s.den, hrac, n).first();
  const order = s.orders[n], vyber = jeVyber(order);
  const tipy = vyber ? tipyZMasky(order, o ? o.pick : null) : null;
  return {
    n, correct_index: vyber ? null : correctIndex(order), correct_answer: q.answer,
    ...(vyber ? { vyber: { kolik: order.k, spravne: spravneIndexy(order), tipy,
                           nalezeno: tipy ? tipy.filter(i => order.p[i] < order.k).length : 0 } } : {}),
    quip_correct: q.quip_correct, quip_wrong: q.quip_wrong,
    explanation: q.explanation, more_fact: q.more_fact, about: q.about,
    // U výběru je `pick` jen příznak „odpověděl“ (maska klientovi nic neříká), tipy jsou ve `vyber`.
    ja: { pick: o ? o.pick : null, correct: !!(o && o.correct), points: o ? o.points : 0, ms: o ? o.ms : null, score: h ? h.score : 0 },
    server_now: now,
  };
}

// ------------------------------------------------------------------ pořadí
// Pořadí dne čte všechny, kdo dohráli, takže při tisíci hráčích by každé zobrazení stálo
// tisíc řádků. Proto krátká paměť ve workeru (D1 má denní strop na čtení).
const pamet = new Map();
async function zPameti(env, klic, ms, fn) {
  if (env.ALLOW_DEV_SECRET) return fn();
  const p = pamet.get(klic);
  if (p && Date.now() - p.kdy < ms) return p.co;
  const co = await fn();
  if (pamet.size > 20) pamet.clear();
  pamet.set(klic, { kdy: Date.now(), co });
  return co;
}

/**
 * Účet provozovatele hraje mimo soutěž (hráč 18. 12. 2026: „moje jméno tam nedávej!!“): nikdy není
 * vítěz dne ani týdne a jeho přezdívka se neukazuje v pořadí. Hrát může dál, jen bez místa v pořadí.
 */
export const MIMO_SOUTEZ = ['umurmnoqw39977v'];
const mimo = MIMO_SOUTEZ.map(id => `'${id}'`).join(',');

/** Všichni, kdo den dohráli, i hosté. Z nich se počítá „lepší než X % hráčů“. */
export const dohrali = (env, den) => zPameti(env, 'den:' + den, 30000, async () => (await env.DB.prepare(
  `SELECT h.hrac, CASE WHEN h.user_id IN (${mimo}) THEN 0 ELSE h.soutez END AS soutez, h.score, h.spravne, h.cas_ms, u.nick FROM denni_hraci h LEFT JOIN users u ON u.id = h.user_id
    WHERE h.den = ? AND h.dokonceno_at IS NOT NULL ORDER BY h.score DESC, h.cas_ms, h.dokonceno_at`).bind(den).all()).results);

/** Pořadí dne: JEN hráči s přezdívkou. Při stejných bodech rozhoduje celkový čas. */
export const poradiDne = async (env, den) => (await dohrali(env, den)).filter(r => r.soutez).map((r, i) => ({ ...r, misto: i + 1 }));
/** Je `a` v pořadí před `b`? */
export const lepsi = (a, b) => a.score > b.score || (a.score === b.score && a.cas_ms < b.cas_ms);

/** Pořadí týdne (pondělí až neděle): součet bodů ze soutěžních dnů. */
export const tyden = (env, od) => zPameti(env, 'tyden:' + od, 60000, async () => (await env.DB.prepare(
  `SELECT h.user_id AS hrac, u.nick, SUM(h.score) AS score, COUNT(*) AS dnu, SUM(h.cas_ms) AS cas
     FROM denni_hraci h JOIN users u ON u.id = h.user_id
    WHERE h.den BETWEEN ? AND ? AND h.dokonceno_at IS NOT NULL AND h.soutez = 1 AND h.user_id NOT IN (${mimo})
    GROUP BY h.user_id ORDER BY score DESC, dnu DESC, cas`).bind(od, posunDen(od, 6)).all()).results.map((r, i) => ({ ...r, misto: i + 1 })));

/** Kdo vyhrál den. Až po vyhlášení, tedy když už nikdo nemůže dohrávat. */
export async function vitezDne(env, den, hrac, now) {
  if (now < konecDne(den) + DOHRANI_MS) return null;
  const p = await poradiDne(env, den);
  if (!p.length) return null;
  const ja = p.find(r => r.hrac === hrac);
  return { nick: p[0].nick, score: p[0].score, spravne: p[0].spravne, pocet: p.length, moje_misto: ja ? ja.misto : null };
}

/** Tabulka pro klienta: prvních deset a hráčovo vlastní místo. */
export function tabulka(radky, hrac) {
  const bez = r => ({ misto: r.misto, nick: r.nick, score: r.score, dnu: r.dnu, ja: r.hrac === hrac });
  const ja = radky.find(r => r.hrac === hrac);
  return { pocet: radky.length, top: radky.slice(0, TOP).map(bez), ja: ja ? bez(ja) : null };
}

/** Kolik dní v řadě má hráč dohráno. Dnešek se ještě nepočítá jako přerušení. */
export async function serie(env, hrac, den) {
  if (!hrac) return 0;
  const dny = new Set((await env.DB.prepare(
    'SELECT den FROM denni_hraci WHERE hrac = ? AND den <= ? AND dokonceno_at IS NOT NULL ORDER BY den DESC LIMIT 400')
    .bind(hrac, den).all()).results.map(r => r.den));
  let n = 0, d = dny.has(den) ? den : posunDen(den, -1);
  while (dny.has(d)) { n++; d = posunDen(d, -1); }
  return n;
}
