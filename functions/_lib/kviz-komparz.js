import { correctIndex, score, BASE_POINTS, BONUS_MAX } from './game.js';
import { koloOtazky } from './kviz.js';

/**
 * KOMPARZ — FALEŠNÍ HRÁČI PRVNÍCH VEČERŮ (2026-11-09, hráč vědomě: „ať je to věrohodné…
 * aspoň první 4 hry“). Prázdný kvíz neláká; dokud se nesejdou skuteční lidé, doplní ho
 * „komparz“: hráči s vymyšlenými přezdívkami, kteří se během týdne přihlašují a večer
 * opravdu odpovídají (řádky v kviz_hraci / kviz_odpovedi), takže sedí počet přihlášených,
 * „Odpovědělo X z Y“, „Správně X z Y“, průběžné pořadí, výsledky i karta ke sdílení.
 *
 * TVRDÁ POJISTKA: komparz NIKDY nepředběhne nejlepšího skutečného hráče. Po každé
 * otázce má každý falešný hráč skóre OSTŘE menší než nejlepší skutečný; kdyby správná
 * odpověď tu hranici přetáhla, počítá se mu jako špatná. Titul večera tak vždycky získá
 * člověk. Do stropu se počítá každý přihlášený člověk, i s nulou, než poprvé odpoví.
 * (Bez skutečných hráčů hraje komparz volně — nikdo nepřijde o nic.)
 *
 * Všechno je DETERMINISTICKÉ (hash z id kvízu, hráče a otázky), takže souběžná volání
 * vyrobí totéž a INSERT OR IGNORE nic nezdvojí. Odpovědi komparzu se dopočítávají až po
 * KONCI KOLA (2026-12-09: kolo jde vlastním tempem), kdy už jsou odpovědi skutečných hráčů hotové.
 *
 * Zapnuto pro prvních KOMPARZ_VECERU skutečných večerů (počítají se skončené kvízy,
 * vývojové `kdev…` ne). Vypnutí hned = KOMPARZ_VECERU = 0. Účty komparzu mají `is_bot = 1`,
 * takže se jimi nejde přihlásit ani je vyzvat a do online žebříčku nepatří.
 * Lokální test: POST /api/kviz/dev { komparz: true } založí kvíz `kdevk…` s komparzem.
 */
export const KOMPARZ_VECERU = 4;
const PREFIX = 'komparz-';

// Přezdívky jako u hospodského kvízu: týmy, rodiny i jednotlivci. Žádné skutečné osoby.
export const PREZDIVKY = [
  'Toulaví sloni', 'Batůžkáři z Budějic', 'Kompas nefunguje', 'Rodina Kubíčkových',
  'Tři v jednom stanu', 'Zeměžrouti', 'Sever je nahoře', 'Kvízoví vandráci',
  'Zase ten Bajkal', 'Kufr na kolečkách', 'Teta z Kanady', 'Vandr bez mapy',
  'Kapitán Kotva', 'Jižní kříž', 'Lednová Lhota', 'Holky z Hané',
  'Pivní globetrotteři', 'Dálkoví plavci', 'Mapa a Kompas', 'Cestovní horečka',
  'honza_na_cestach', 'Zuzka z Fidži', 'Strejda Atlas', 'Bludní Holanďané',
];

function hash(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
// Kostka pro ODPOVĚDI komparzu (2026-12-09). Holé FNV-1a dává pro řetězce lišící se jen koncem
// („kvíz + hráč + ':' + n“) silně korelovaná čísla: síla hráčů vycházela jen 0,31 nebo 0,75
// a trefy všechno-nebo-nic (v simulaci 40 z 40 i 0 z 40). Finalizér murmur3 bity promíchá.
// Samotný hash() zůstává beze změny: řídí výběr přezdívek a počty přihlášených, a jeho změna
// by u už založeného kvízu přeskupila, kdo z komparzu je přihlášený.
function promichat(h) {
  h ^= h >>> 16; h = Math.imul(h, 0x85ebca6b);
  h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35);
  h ^= h >>> 16;
  return h >>> 0;
}
const kostka = s => promichat(hash(s)) / 4294967296;
const mez = (x, a, b) => Math.max(a, Math.min(b, x));
const jeKomparz = id => typeof id === 'string' && id.startsWith(PREFIX);

/**
 * Kolik falešných hráčů má být přihlášeno v čase `now`. Týden předem 4–7, na začátku
 * 14–20 a poslední hodinu ještě 1–3 „opozdilci“. Od začátku večera se už nemění.
 */
export function cilKomparzu(k, now) {
  const h = hash(k.id), t = Math.min(now, k.starts_at);
  const od = 4 + h % 4, na = 14 + (h >>> 3) % 7;
  const zbyva = mez((k.starts_at - t) / (7 * 86400000), 0, 1);
  const pozde = Math.round((1 + h % 3) * mez(1 - (k.starts_at - t) / 3600000, 0, 1));
  return Math.min(PREZDIVKY.length, Math.round(od + (na - od) * (1 - zbyva)) + pozde);
}

async function aktivni(env, k) {
  if (k.id.startsWith('kdevk')) return true;
  if (k.id.startsWith('kdev') || KOMPARZ_VECERU <= 0) return false;
  const r = await env.DB.prepare(
    "SELECT COUNT(*) AS n FROM kvizy WHERE konec_at <= ? AND id NOT LIKE 'kdev%'").bind(k.starts_at).first();
  return r.n < KOMPARZ_VECERU;
}

// Pořadí přezdívek je pro každý večer jiné (jinak by se pokaždé přihlásili titíž první).
function poradiPrezdivek(k) {
  return PREZDIVKY.map((_, i) => i).sort((a, b) => hash(k.id + ':' + a) - hash(k.id + ':' + b));
}

/** Doplní přihlášky komparzu do cílového počtu. Volá se z GET /kviz, přihlášení a odhalení. */
export async function doplnKomparz(env, k, now = Date.now()) {
  if (!k || now >= k.konec_at || !(await aktivni(env, k))) return;
  const cil = cilKomparzu(k, now);
  const ma = (await env.DB.prepare(
    "SELECT COUNT(*) AS n FROM kviz_hraci WHERE kviz_id = ? AND user_id LIKE 'komparz-%'").bind(k.id).first()).n;
  if (ma >= cil) return;
  const st = [];
  for (const i of poradiPrezdivek(k).slice(0, cil)) {
    const id = PREFIX + String(i + 1).padStart(2, '0'), nick = PREZDIVKY[i];
    // Kdyby si přezdívku mezitím vzal skutečný hráč, účet komparzu nevznikne a jeho
    // přihláška se v pořadí neukáže (JOIN na users) — jen o jednoho falešného méně.
    st.push(env.DB.prepare(
      `INSERT OR IGNORE INTO users (id, nick, nick_lower, avatar, pin_hash, band, is_bot, created_at)
       VALUES (?, ?, ?, '1', '!', 'dospeli', 1, ?)`).bind(id, nick, nick.toLowerCase(), now));
    st.push(env.DB.prepare(
      `INSERT OR IGNORE INTO kviz_hraci (kviz_id, user_id, zdroj, prihlasen_at) VALUES (?, ?, 'komparz', ?)`)
      .bind(k.id, id, now));
  }
  await env.DB.batch(st);
}

/**
 * Dopočítá odpovědi komparzu na všechny otázky, jejichž kolo k `now` skončilo (nejvýš do
 * `doN`). Volá se z odhalení, pořadí, karty a z „minulého kvízu“ v GET /kviz.
 */
// Kam už je komparz dopočítaný, podle id kvízu. Paměť jednoho běžícího workeru (2026-12-10):
// na konci kola volá odhalení, pořadí i kartu většina hráčů naráz a každé volání se dřív ptalo
// databáze znovu, i když nebylo co dělat. Stav jen roste, takže stará hodnota nic nepokazí —
// nanejvýš se zeptá znovu jiný worker.
const dopocitano = new Map();

export async function doplnOdpovedi(env, k, now = Date.now(), doN = Infinity) {
  if (!k) return;
  let posledni = -1;
  while (posledni + 1 < k.question_ids.length && posledni + 1 <= doN && koloOtazky(k, posledni + 1).do <= now) posledni++;
  if (posledni < 0) return;
  if ((dopocitano.get(k.id) ?? -1) >= posledni) return;
  const hraci = (await env.DB.prepare(
    "SELECT user_id FROM kviz_hraci WHERE kviz_id = ? AND user_id LIKE 'komparz-%' ORDER BY user_id").bind(k.id).all()).results
    .map(r => r.user_id);
  if (!hraci.length) { dopocitano.set(k.id, posledni); return; }
  // Kam je komparz dopočítaný, se čte u POSLEDNÍHO z nich přes primární klíč (2026-12-10).
  // Dřív MAX přes `user_id LIKE 'komparz-%'`, což pokaždé přečetlo všechny odpovědi večera:
  // zátěžový test na Cloudflaru tak vyčerpal denní limit čtení D1 (5 milionů řádků) za celý
  // účet a shodil i produkci. Odpovědi se zapisují po otázkách a poslední z komparzu u každé
  // otázky až po ostatních, takže jeho maximum je bezpečná spodní hranice za všechny.
  const hotovo = (await env.DB.prepare(
    'SELECT MAX(q_index) AS m FROM kviz_odpovedi WHERE kviz_id = ? AND user_id = ?').bind(k.id, hraci[hraci.length - 1]).first()).m;
  const od = hotovo == null ? 0 : hotovo + 1;
  if (od > posledni) { dopocitano.set(k.id, hotovo); return; }

  // Průběžné skóre všech hráčů před první dopočítávanou otázkou.
  const skore = {};
  for (const r of (await env.DB.prepare(
    'SELECT user_id, SUM(points) AS s FROM kviz_odpovedi WHERE kviz_id = ? AND q_index < ? GROUP BY user_id')
    .bind(k.id, od).all()).results) skore[r.user_id] = r.s;
  // Odpovědi skutečných hráčů na dopočítávané otázky (jsou po uzávěrce, už se nezmění).
  const skutecne = (await env.DB.prepare(
    "SELECT user_id, q_index, points FROM kviz_odpovedi WHERE kviz_id = ? AND q_index >= ? AND q_index <= ? AND user_id NOT LIKE 'komparz-%'")
    .bind(k.id, od, posledni).all()).results;
  // Pásmo otázky: puberťácké jsou lehčí, komparz je trefuje častěji.
  const ids = k.question_ids.slice(od, posledni + 1);
  const pasma = {};
  for (const r of (await env.DB.prepare(
    `SELECT id, band FROM questions WHERE id IN (${ids.map(() => '?').join(',')})`).bind(...ids).all()).results) pasma[r.id] = r.band;

  // Přihlášení lidé se do stropu počítají i s NULOU, než poprvé odpovědí (2026-12-09). Dřív
  // se strop bral jen z těch, kdo už odpověděli — přihlášený, ale mlčící (nebo později
  // dorazivší) člověk tak nechal komparz hrát volně a ten si nahrál náskok, který by člověk
  // nedohnal: titul mohl vyhrát falešný hráč. Volně hraje komparz jen večer úplně bez lidí.
  for (const r of (await env.DB.prepare(
    "SELECT user_id FROM kviz_hraci WHERE kviz_id = ? AND user_id NOT LIKE 'komparz-%'").bind(k.id).all()).results) {
    if (skore[r.user_id] == null) skore[r.user_id] = 0;
  }

  const st = [];
  for (let n = od; n <= posledni; n++) {
    for (const r of skutecne) if (r.q_index === n) skore[r.user_id] = (skore[r.user_id] || 0) + r.points;
    // Strop = nejlepší přihlášený člověk (i s nulou). Bez lidí hraje komparz volně.
    let strop = Infinity;
    for (const [u, s] of Object.entries(skore)) if (!jeKomparz(u)) strop = strop === Infinity ? s : Math.max(strop, s);
    const order = k.orders[n], spravna = correctIndex(order);
    const spatna = [0, 1, 2, 3].filter(i => i !== spravna);
    for (const u of hraci) {
      const sila = 0.3 + 0.45 * kostka(k.id + u);                     // 30–75 % trefa
      const p = mez(sila + (pasma[k.question_ids[n]] === 'starsi' ? 0.12 : -0.04), 0.1, 0.92);
      let trefa = kostka(k.id + u + ':' + n) < p;
      const x = kostka(u + ':' + n + ':ms');
      let ms = Math.round((trefa ? 2500 : 4000) + Math.pow(x, 1.4) * (k.limit_s * 1000 * 0.82));
      let body = score(trefa, ms, k.limit_s);
      const ted = skore[u] || 0;
      // Každý z komparzu má VLASTNÍ strop, 60–97 % nejlepšího člověka (2026-12-10). Se společným
      // stropem se všichni nahrnuli těsně pod vedoucího (521, 520, 518, 518, 515…) a pořadí
      // vypadalo nastrčeně — persony to poznaly všechny. Takhle se drží každý ve své výšce.
      // Nouzově platí strop společný jen pro PRVNÍ body (ted 0): na začátku večera se pod vlastní
      // strop nevejde ani základ 100 a celý komparz by měl nuly. Později už ne — kdo jednou skončil
      // těsně pod vedoucím, nouzový strop by ho tam držel napořád (ověřeno: 355, 355, 353 proti 357).
      let horni = strop === Infinity ? Infinity : Math.floor(strop * (0.6 + 0.37 * kostka(k.id + u + ':strop')));
      if (horni !== Infinity && ted === 0 && BASE_POINTS >= horni) horni = strop;
      if (trefa && ted + body >= horni) {
        // Nikdy před nejlepšího člověka. Dřív se taková odpověď prostě počítala jako špatná,
        // takže když lidé měli málo bodů, měl celý komparz v přestávce nuly (2026-12-09,
        // zkušební večer: člověk 106, osmnáct falešných hráčů 0). Teď je to „správně, ale
        // pomaleji“: body se srazí pod nejlepšího člověka, když se tam vejde aspoň základ,
        // a rozprostřou se, ať nemají všichni totéž. Jinak jako dřív špatně.
        const volno = horni - ted - 1 - BASE_POINTS;   // kolik bonusu se ještě vejde
        if (volno >= 0) {
          const limitMs = k.limit_s * 1000;
          const cil = BASE_POINTS + Math.floor(kostka(u + ':' + n + ':pod') * (Math.min(volno, BONUS_MAX) + 1));
          ms = Math.min(limitMs - 1, Math.round(limitMs - (cil - BASE_POINTS) / BONUS_MAX * limitMs));
          body = score(true, ms, k.limit_s);
          while (ted + body >= horni && ms < limitMs - 1) { ms = Math.min(limitMs - 1, ms + Math.ceil(limitMs / BONUS_MAX)); body = score(true, ms, k.limit_s); }
          if (ted + body >= horni) { trefa = false; body = 0; }
        } else { trefa = false; body = 0; }
      }
      skore[u] = ted + body;
      const pick = trefa ? spravna : spatna[Math.floor(kostka(u + ':' + n + ':pick') * 3)];
      st.push(env.DB.prepare(
        `INSERT OR IGNORE INTO kviz_odpovedi (kviz_id, user_id, q_index, pick, ms, correct, points)
         VALUES (?, ?, ?, ?, ?, ?, ?)`).bind(k.id, u, n, pick, ms, trefa ? 1 : 0, body));
    }
  }
  // Po dávkách — celý večer naráz (24 × 40 řádků) by byl na jednu dávku D1 zbytečně velký.
  for (let i = 0; i < st.length; i += 100) await env.DB.batch(st.slice(i, i + 100));
  await env.DB.prepare(
    `UPDATE kviz_hraci SET
       score   = (SELECT COALESCE(SUM(points), 0)  FROM kviz_odpovedi o WHERE o.kviz_id = kviz_hraci.kviz_id AND o.user_id = kviz_hraci.user_id),
       spravne = (SELECT COALESCE(SUM(correct), 0) FROM kviz_odpovedi o WHERE o.kviz_id = kviz_hraci.kviz_id AND o.user_id = kviz_hraci.user_id)
     WHERE kviz_id = ? AND user_id LIKE 'komparz-%'`).bind(k.id).run();
  dopocitano.set(k.id, posledni);
}
