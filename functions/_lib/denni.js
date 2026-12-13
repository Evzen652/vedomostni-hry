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
import { shuffledOrder, correctIndex, score, limitIp } from './game.js';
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
  const r = await env.DB.prepare(
    'INSERT OR IGNORE INTO denni (den, question_ids, orders, created_at) VALUES (?, ?, ?, ?)')
    .bind(den, JSON.stringify(ids), JSON.stringify(ids.map(() => shuffledOrder())), now).run();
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
  const kandidati = (await env.DB.prepare(
    `SELECT id, cc, band, difficulty FROM questions
      WHERE band != 'deti' AND id NOT IN (SELECT question_id FROM kviz_pouzite)${BEZ_RYCHLE}${podminkaPrekladu(env)}
      ORDER BY RANDOM() LIMIT 150`).all()).results;
  return sestav(kandidati);
}
export function sestav(kandidati) {
  const vybrane = [];
  for (const [zeme, pasma] of [[true, true], [true, false], [false, false]]) {
    for (const q of kandidati) {
      if (vybrane.length >= POCET) break;
      if (vybrane.includes(q) || vybrane.some(v => konflikt(v.id, q.id))) continue;
      if (zeme && vybrane.some(v => v.cc === q.cc)) continue;
      const lehka = q.band === 'starsi';
      if (pasma && vybrane.filter(v => (v.band === 'starsi') === lehka).length >= (lehka ? LEHCICH : POCET - LEHCICH)) continue;
      vybrane.push(q);
    }
  }
  if (vybrane.length < POCET) return null;
  const vaha = q => (q.band === 'starsi' ? 0 : 3) + (+q.difficulty || 1);
  return vybrane.sort((a, b) => vaha(a) - vaha(b)).map(q => q.id);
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
export const lhuta = otevreno_at => otevreno_at + LIMIT_S * 1000;
const uzavrena = (o, now) => o.pick != null || now > lhuta(o.otevreno_at) + TOLERANCE_MS;
export const hotove = (odpovedi, now) => odpovedi.filter(o => uzavrena(o, now)).map(o => o.q_index);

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
export async function dokonci(env, den, hrac, now) {
  const o = await odpovediHrace(env, den, hrac);
  if (hotove(o, now).length < POCET) return false;
  const r = await env.DB.prepare(
    'UPDATE denni_hraci SET dokonceno_at = ?, cas_ms = ? WHERE den = ? AND hrac = ? AND dokonceno_at IS NULL')
    .bind(now, o.reduce((s, x) => s + (x.pick == null ? LIMIT_S * 1000 : x.ms), 0), den, hrac).run();
  if (r.meta.changes) pamet.clear();
  return true;
}

export async function zapisOdpoved(env, s, hrac, n, pick, now) {
  const o = await env.DB.prepare('SELECT otevreno_at, pick FROM denni_odpovedi WHERE den = ? AND hrac = ? AND q_index = ?')
    .bind(s.den, hrac, n).first();
  if (!o) return { chyba: 'otázka ještě nebyla otevřená', stav: 409 };
  if (o.pick != null) return { chyba: 'na tuhle otázku už bylo odpovězeno', stav: 409 };
  if (now > lhuta(o.otevreno_at) + TOLERANCE_MS) return { chyba: 'čas na odpověď vypršel', stav: 410 };
  const ms = Math.min(LIMIT_S * 1000, Math.max(0, now - o.otevreno_at));
  const correct = pick === correctIndex(s.orders[n]) ? 1 : 0;
  const points = score(!!correct, ms, LIMIT_S);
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
  return {
    n, correct_index: correctIndex(s.orders[n]), correct_answer: q.answer,
    quip_correct: q.quip_correct, quip_wrong: q.quip_wrong,
    explanation: q.explanation, more_fact: q.more_fact, about: q.about,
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

/** Všichni, kdo den dohráli, i hosté. Z nich se počítá „lepší než X % hráčů“. */
export const dohrali = (env, den) => zPameti(env, 'den:' + den, 30000, async () => (await env.DB.prepare(
  `SELECT h.hrac, h.soutez, h.score, h.spravne, h.cas_ms, u.nick FROM denni_hraci h LEFT JOIN users u ON u.id = h.user_id
    WHERE h.den = ? AND h.dokonceno_at IS NOT NULL ORDER BY h.score DESC, h.cas_ms, h.dokonceno_at`).bind(den).all()).results);

/** Pořadí dne: JEN hráči s přezdívkou. Při stejných bodech rozhoduje celkový čas. */
export const poradiDne = async (env, den) => (await dohrali(env, den)).filter(r => r.soutez).map((r, i) => ({ ...r, misto: i + 1 }));
/** Je `a` v pořadí před `b`? */
export const lepsi = (a, b) => a.score > b.score || (a.score === b.score && a.cas_ms < b.cas_ms);

/** Pořadí týdne (pondělí až neděle): součet bodů ze soutěžních dnů. */
export const tyden = (env, od) => zPameti(env, 'tyden:' + od, 60000, async () => (await env.DB.prepare(
  `SELECT h.user_id AS hrac, u.nick, SUM(h.score) AS score, COUNT(*) AS dnu, SUM(h.cas_ms) AS cas
     FROM denni_hraci h JOIN users u ON u.id = h.user_id
    WHERE h.den BETWEEN ? AND ? AND h.dokonceno_at IS NOT NULL AND h.soutez = 1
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
