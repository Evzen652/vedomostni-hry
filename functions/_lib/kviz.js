/**
 * ŽIVÝ KVÍZ (2026-11-05) — „hospodský kvíz" ve dvou pevných termínech týdně.
 * Rozhodnutí a jejich důvody: CLAUDE.md, zápis 2026-11-05.
 *
 * KVÍZ ŘÍDÍ HODINY, NE DOTAZOVÁNÍ. Celý průběh večera je čistá funkce `starts_at`
 * a čtyř délek uložených u kvízu (`kolo()`), takže klient nepotřebuje se serveru
 * neustále ptát, co se děje — spočítá si to sám a server se ptá jen ve chvíli, kdy
 * něco potřebuje (otázku, odpověď, pořadí). Uvnitř kola jde hráč vlastním tempem
 * (od 2026-12-09, viz okno()). Vychází to ~125 požadavků na hráče
 * za večer. Dotazování po 2 s, jako má živý duel, by sto hráčů za jediný večer
 * přetáhlo přes denní limit 100 000 požadavků bezplatného Cloudflare.
 *
 * Kvíz se ZAKLÁDÁ SÁM: `zajistiDalsi()` při prvním dotazu na /api/kviz vytvoří
 * nejbližší termín z `TERMINY`, i s výběrem 40 otázek. Id je odvozené z data
 * (`k202611081900`), takže dva souběžné požadavky nezaloží dva kvízy — vyhraje
 * `INSERT OR IGNORE` a otázky si zapíše jen ten, kdo kvíz opravdu založil.
 */
import { shuffledOrder, correctIndex } from './game.js';
import { podminkaPrekladu, preloz } from './jazyky.js';
import { bezKonfliktu, REZERVA, jenCtyri } from './pool.js';
import { RYCHLA_HRA } from './rychla-hra.js';

// Otázky rychlé hry jsou veřejně na webu i s odpověďmi (2026-11-09), takže je kvíz nesmí
// vybrat nikdy. Id hlídá generátor (jen [a-z0-9-]), proto je smí SQL nést jako literály —
// 500 vazeb by přetáhlo limit D1 na počet parametrů.
export const BEZ_RYCHLE = RYCHLA_HRA.length
  ? ` AND id NOT IN (${RYCHLA_HRA.map(id => "'" + id + "'").join(',')})` : '';

/** Pravidelné termíny v pražském čase. `den`: 0 = neděle … 6 = sobota.
 *  Oba ve 20:00 (hráč 8. 12.: „sjednoť čas“; dřív neděle 19:00 — koliduje s večeří a dětmi). */
export const TERMINY = [
  { den: 0, hod: 20, min: 0 },   // neděle 20:00
  { den: 3, hod: 20, min: 0 },   // středa 20:00 — „pro dobrou věc" (sbírka se zadává u kvízu)
];
/** Výchozí tempo večera (odsouhlaseno 2026-11-05: ~45 min). */
export const VYCHOZI = { kol: 4, na_kolo: 10, limit_s: 30, odhaleni_s: 12, prestavka_s: 240 };
/** Kolik po uzávěrce se ještě přijme odpověď (síť). Odhalení se vydá až po ní. */
export const TOLERANCE_MS = 1500;
/** Kolik hráčů ukázat v průběžném pořadí. */
export const TOP = 10;

const ZONA = 'Europe/Prague';
const DNY = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };

// Formátovač se staví JEDNOU. Konstrukce Intl.DateTimeFormat s časovou zónou je drahá
// (načítá data ICU) a dalsiTermin() ho volá ~20× na požadavek — první verze tak
// trávila na GET /api/kviz stovky ms CPU, což by v produkci narazilo na limit Workers.
let formatovac = null;
/** Pražský kalendářní den a čas pro daný okamžik. */
export function prahaCasti(ms) {
  if (!formatovac) formatovac = new Intl.DateTimeFormat('en-GB', {
    timeZone: ZONA, year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', weekday: 'short', hourCycle: 'h23',
  });
  const p = {};
  for (const x of formatovac.formatToParts(new Date(ms))) p[x.type] = x.value;
  return { y: +p.year, m: +p.month, d: +p.day, h: +p.hour, min: +p.minute, den: DNY[p.weekday] };
}

/**
 * Pražský místní čas → UTC milisekundy. Odchylka se zjistí z Intl a ověří se ještě
 * jednou na výsledku, ať sedí i v týdnu přechodu na letní/zimní čas.
 */
export function prahaNaUtc(y, m, d, h, min) {
  const odhad = Date.UTC(y, m - 1, d, h, min);
  const posun = t => { const c = prahaCasti(t); return Date.UTC(c.y, c.m - 1, c.d, c.h, c.min) - t; };
  let t = odhad - posun(odhad);
  t = odhad - posun(t);
  return t;
}

/**
 * KOLO VLASTNÍM TEMPEM (2026-12-09, hráč: „projel bych otázky svým tempem a pak bych klidně
 * počkal“). Dřív šla otázka za otázkou podle společných hodin (30 s + 12 s odhalení), takže
 * kdo odpověděl za pět vteřin, čekal naprázdno. Teď má KOLO pevné okno a uvnitř něj si hráč
 * otázky otevírá sám; stopky každé otázky běží od chvíle, kdy si ji otevřel (`kviz_otevreno`),
 * a odpověď se mu ukáže hned. Přestávka začíná pevně koncem okna (hráč: „ať to má jednotný
 * postup“), ne až dojedou všichni.
 *
 * Okno = na_kolo × (limit + odhalení), tedy stejná délka jako dřív — večer trvá pořád stejně
 * a už založené kvízy (sloupce v DB) se nemusí měnit.
 */
export function okno(k) { return k.na_kolo * (k.limit_s + k.odhaleni_s) * 1000; }

/** Délka celého večera v ms. */
export function delka(k) {
  return k.kol * okno(k) + (k.kol - 1) * k.prestavka_s * 1000;
}

/** Okno i-tého kola (0 … kol-1): od kdy jde otevírat otázky a kdy kolo končí. */
export function kolo(k, i) {
  const od = k.starts_at + i * (okno(k) + k.prestavka_s * 1000);
  return { od, do: od + okno(k) };
}

/** Okno kola, do kterého patří n-tá otázka. */
export const koloOtazky = (k, n) => kolo(k, Math.floor(n / k.na_kolo));

/** Do kdy smí hráč odpovědět na otázku otevřenou v `otevreno_at`: limit, nejdéle do konce kola. */
export function lhuta(k, n, otevreno_at) {
  return Math.min(otevreno_at + k.limit_s * 1000, koloOtazky(k, n).do);
}

/** Kolik kol je k danému okamžiku celých za námi. */
export function hotovaKola(k, now) {
  let n = 0;
  for (let i = 0; i < k.kol; i++) if (now >= kolo(k, i).do) n = i + 1;
  return n;
}

/** Nejbližší pravidelný termín, který ještě neskončil. */
export function dalsiTermin(now, d = delka(VYCHOZI)) {
  let nej = null;
  for (let posun = 0; posun <= 8; posun++) {
    const c = prahaCasti(now + posun * 86400000);
    for (const t of TERMINY) {
      if (t.den !== c.den) continue;
      const start = prahaNaUtc(c.y, c.m, c.d, t.hod, t.min);
      if (start + d <= now) continue;
      if (!nej || start < nej.start) nej = { start, c, t };
    }
  }
  return nej;
}

const dva = x => String(x).padStart(2, '0');
export const idTerminu = (c, t) => `k${c.y}${dva(c.m)}${dva(c.d)}${dva(t.hod)}${dva(t.min)}`;

/** Řádek z DB → objekt s čísly (D1 vrací INTEGER jako number, ale pro jistotu). */
export function kvizZRadku(r) {
  if (!r) return null;
  return {
    id: r.id, starts_at: +r.starts_at, konec_at: +r.konec_at,
    kol: +r.kol, na_kolo: +r.na_kolo, limit_s: +r.limit_s, odhaleni_s: +r.odhaleni_s,
    prestavka_s: +r.prestavka_s, question_ids: JSON.parse(r.question_ids),
    orders: JSON.parse(r.orders), charita: r.charita ? JSON.parse(r.charita) : null,
  };
}

/**
 * 40 otázek na večer. Bere se jen z otázek, které v žádném kvízu ještě nepadly
 * (`kviz_pouzite`) — po večeru se mají uvolnit do archivu, takže se nesmí vrátit.
 * V D1 jsou jen otázky s ilustrací (`sync-d1-questions.js` → `hratelne.js`).
 *
 * Večer jde OD LEHČÍHO K TĚŽŠÍMU: kandidáti se seřadí podle pásma a hvězdiček,
 * rozdělí na kola a teprve uvnitř kola se zamíchají. Hospodský kvíz se tak rozjede
 * na otázkách, na které zná odpověď většina stolu.
 *
 * DĚTSKÉ OTÁZKY SE NEBEROU (rozhodl hráč 2026-11-06). Kvíz je večerní a pro dospělé;
 * dětské otázky padaly kvůli řazení na začátek večera a nesly štítek „Pro děti".
 * Fond tím klesl z 4 594 na 3 368 (puberťáci + dospělí).
 *
 * OTÁZKY RYCHLÉ HRY SE NEBEROU (2026-11-09) — jsou veřejně na webu, viz BEZ_RYCHLE.
 * Fond tím klesl na 2 868.
 */
export async function vyberOtazky(env, pocet) {
  // Mezinárodní večer: jen otázky přeložené do všech zapnutých jazyků (docs/vicejazycnost.md).
  const preklad = podminkaPrekladu(env);
  const kandidati = (await env.DB.prepare(
    `SELECT id, band, difficulty FROM questions
      WHERE band != 'deti'${jenCtyri()}
        AND id NOT IN (SELECT question_id FROM kviz_pouzite)${BEZ_RYCHLE}${preklad}
      ORDER BY RANDOM() LIMIT ?`).bind(pocet + 4 * REZERVA).all()).results;
  const ids = bezKonfliktu(kandidati.map(r => r.id), pocet);
  if (ids.length < pocet) return null;
  const vaha = { starsi: 0, dospeli: 3 };
  const podleId = Object.fromEntries(kandidati.map(r => [r.id, (vaha[r.band] ?? 6) + (+r.difficulty || 1)]));
  return ids.sort((a, b) => podleId[a] - podleId[b]);
}

function zamichej(a) {
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

/** Založí kvíz s daným id, začátkem a tempem. Vrací true, když ho založil TENHLE volající. */
export async function zalozKviz(env, id, starts_at, tempo, charita = null) {
  const k = { ...VYCHOZI, ...tempo, starts_at };
  const pocet = k.kol * k.na_kolo;
  const serazene = await vyberOtazky(env, pocet);
  if (!serazene) return false;
  const ids = [];
  for (let kolo = 0; kolo < k.kol; kolo++) ids.push(...zamichej(serazene.slice(kolo * k.na_kolo, (kolo + 1) * k.na_kolo)));
  const now = Date.now();
  const r = await env.DB.prepare(
    `INSERT OR IGNORE INTO kvizy (id, starts_at, konec_at, kol, na_kolo, limit_s, odhaleni_s, prestavka_s,
                                  question_ids, orders, charita, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
    .bind(id, starts_at, starts_at + delka(k), k.kol, k.na_kolo, k.limit_s, k.odhaleni_s, k.prestavka_s,
          JSON.stringify(ids), JSON.stringify(ids.map(() => shuffledOrder())),
          charita ? JSON.stringify(charita) : null, now).run();
  if (!r.meta.changes) return false;
  await env.DB.batch(ids.map(q => env.DB.prepare(
    'INSERT OR IGNORE INTO kviz_pouzite (question_id, kviz_id, pouzito_at) VALUES (?, ?, ?)').bind(q, id, now)));
  return true;
}

/** Postará se, aby nejbližší pravidelný termín existoval. */
export async function zajistiDalsi(env, now = Date.now()) {
  const t = dalsiTermin(now);
  if (!t) return;
  const id = idTerminu(t.c, t.t);
  const je = await env.DB.prepare('SELECT 1 FROM kvizy WHERE id = ?').bind(id).first();
  if (!je) await zalozKviz(env, id, t.start, {});
}

/** Kvíz, který právě běží, jinak nejbližší budoucí. */
export async function aktualni(env, now = Date.now()) {
  return kvizZRadku(await env.DB.prepare(
    'SELECT * FROM kvizy WHERE konec_at > ? ORDER BY starts_at LIMIT 1').bind(now).first());
}

/** Pořadí: top N + pozice hráče. Shodné skóre = stejné místo. */
export async function poradi(env, kvizId, meId) {
  // Jedním dotazem: RANK() dá stejné místo stejnému skóre, COUNT(*) OVER () počet hráčů.
  // Hráč se přidá k top N výběrem `user_id = ?`, ať se jeho místo nemusí dopočítávat zvlášť.
  const radky = (await env.DB.prepare(
    `SELECT * FROM (
       SELECT h.user_id, u.nick, h.score, h.spravne,
              RANK() OVER (ORDER BY h.score DESC) AS misto,
              ROW_NUMBER() OVER (ORDER BY h.score DESC, h.spravne DESC, h.zdroj = 'komparz', h.prihlasen_at) AS poradi,
              COUNT(*) OVER () AS pocet
         FROM kviz_hraci h JOIN users u ON u.id = h.user_id
        WHERE h.kviz_id = ?)
      WHERE poradi <= ? OR user_id = ? ORDER BY poradi`)
    .bind(kvizId, TOP, meId || '').all()).results;
  const pocet = radky.length ? radky[0].pocet : 0;
  const top = radky.filter(r => r.poradi <= TOP).map(r => ({
    misto: r.misto, nick: r.nick, score: r.score, spravne: r.spravne, ja: r.user_id === meId,
  }));
  const m = meId ? radky.find(r => r.user_id === meId) : null;
  const ja = m ? { misto: m.misto, score: m.score, spravne: m.spravne } : null;
  return { pocet, top, ja };
}

/** Veřejný popis kvízu pro klienta (bez otázek). */
export function verejny(k) {
  return {
    id: k.id, starts_at: k.starts_at, konec_at: k.konec_at, kol: k.kol, na_kolo: k.na_kolo,
    limit_s: k.limit_s, odhaleni_s: k.odhaleni_s, prestavka_s: k.prestavka_s,
    pocet_otazek: k.question_ids.length, charita: k.charita,
  };
}

/**
 * Odhalení n-té otázky pro hráče `meId` (nebo bez hráče): správná odpověď, hlášky,
 * vysvětlení a jeho výsledek. Sdílí ho odpověď (hráč ho dostane hned, 2026-12-09)
 * a GET odhaleni/:n. Statistika „Správně X z Y“ je jen po konci kola — dřív by
 * počítala hráče, kteří na otázku teprve přijdou, a skákala by.
 */
export async function odhaleniOtazky(env, k, n, meId, lang, now = Date.now()) {
  const q = await preloz(env, await env.DB.prepare(
    'SELECT answer, quip_correct, quip_wrong, explanation, more_fact, about FROM questions WHERE id = ?')
    .bind(k.question_ids[n]).first(), k.question_ids[n], lang);
  if (!q) return null;
  let odpovedelo = null, trefilo = null, hracu = null;
  if (now >= kolo(k, Math.floor(n / k.na_kolo)).do) {
    const st = await env.DB.prepare(
      `SELECT COUNT(*) AS odpovedelo, COALESCE(SUM(correct), 0) AS trefilo
         FROM kviz_odpovedi WHERE kviz_id = ? AND q_index = ?`).bind(k.id, n).first();
    odpovedelo = st.odpovedelo; trefilo = st.trefilo;
    hracu = (await env.DB.prepare('SELECT COUNT(*) AS n FROM kviz_hraci WHERE kviz_id = ?').bind(k.id).first()).n;
  }
  let ja = null;
  if (meId) {
    const h = await env.DB.prepare('SELECT score FROM kviz_hraci WHERE kviz_id = ? AND user_id = ?')
      .bind(k.id, meId).first();
    if (h) {
      const o = await env.DB.prepare(
        'SELECT pick, correct, points, ms FROM kviz_odpovedi WHERE kviz_id = ? AND user_id = ? AND q_index = ?')
        .bind(k.id, meId, n).first();
      ja = { pick: o ? o.pick : null, correct: !!(o && o.correct), points: o ? o.points : 0,
             ms: o ? o.ms : null, score: h.score };
    }
  }
  return {
    n, correct_index: correctIndex(k.orders[n]), correct_answer: q.answer,
    quip_correct: q.quip_correct, quip_wrong: q.quip_wrong,
    explanation: q.explanation, more_fact: q.more_fact, about: q.about,
    odpovedelo, trefilo, hracu, ja, server_now: now,
  };
}
