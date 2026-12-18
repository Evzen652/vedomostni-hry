import { dohrali, poradiDne, posunDen, zacatekDne, konecDne, lepsi } from './denni.js';
import { PREZDIVKY } from './kviz-komparz.js';

/**
 * KOMPARZ DENNÍ DESÍTKY (2026-12-16). Hráč nad „Zatím tu není nikdo s přezdívkou.“: „to tam být
 * nesmí… aspoň dvacet fejkových, než se to rozjede“. Stejné rozhodnutí jako komparz živých
 * večerů (2026-11-09), jen bez účtů a bez odpovědí:
 *
 *  - Falešní hráči NEJSOU v databázi. Přimíchají se jen do zobrazeného pořadí dne a týdne
 *    a do srovnání „N. místo“ / „lepší než X %“ (api/denni/[den]/vysledek.js). Zrušení = tenhle
 *    soubor a pár řádků tam.
 *  - VÍTĚZ DNE I TÝDNE JE VŽDYCKY ČLOVĚK: každý falešný má vlastní strop pod úrovní nejlepšího
 *    skutečného hráče s přezdívkou (55–93 %, ať se nedělá shluk těsně pod ním jako u večerů).
 *    vitezDne, minulý týden na úvodu i příspěvek na Facebooku a Instagramu čtou databázi,
 *    falešné tedy nikdy nevidí. Úvod komparz používá jen k počtu hráčů a „moje místo“ (vceraSKomparzem).
 *  - V POŘADÍ JE VŽDY ASPOŇ CIL HRÁČŮ (hráč 18. 12.: „vždy musí být min. 27 lidí“), i hned po
 *    půlnoci. Prvních CIL je proto vidět od začátku dne a další 3 až 9 přibývají do 23:30.
 *  - Až den předtím hrálo CIL a víc skutečných lidí s přezdívkou, komparz jen doplňuje do CIL.
 *  - Deterministické podle data, takže všichni vidí totéž a obnovení stránky nic nezmění.
 *  - Přezdívka shodná se skutečným hráčem se vynechá.
 */
export const CIL = 27;

const OSOBY = [
  ...PREZDIVKY,
  'GlobeTrotter', 'Mapová Myš', 'Fidži Fanda', 'Pepa z Kolína', 'Bajkalská Ryba', 'Severka',
  'Toulavá Bota', 'Zuzka Zeměpisná', 'Pražský Holub', 'Horolezec Honza', 'Lucka z Lucemburska',
  'Sombrero', 'Tundra', 'Ruda z Rudné', 'Rovník', 'Babička z Brna', 'Kokosový Ořech',
  'Vítr z Patagonie', 'Zelený Čaj', 'Sopka', 'Lama z Peru', 'Pouštní Liška', 'Batoh',
  'Polární Medvěd', 'Dobrodruh na gauči',
];

function hash(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  h ^= h >>> 16; h = Math.imul(h, 0x85ebca6b); h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35); h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

/**
 * Falešní hráči dne `den` viditelní v čase `now`.
 * `lidi` = skuteční, kdo den dohráli (řádky z dohrali), `vcera` = kolik lidí s přezdívkou hrálo předchozí den.
 */
export function komparzDne(den, lidi, vcera, now) {
  const n = vcera < CIL ? CIL + 3 + Math.floor(hash(den + ':pocet') * 7)
    : Math.max(0, CIL - lidi.filter(r => r.soutez).length);
  if (!n) return [];
  const jmena = new Set(lidi.filter(r => r.nick).map(r => r.nick.toLowerCase()));
  const strop = Math.max(0, ...lidi.filter(r => r.soutez).map(r => r.score));
  const zacatek = zacatekDne(den), konec = konecDne(den);
  const poradi = OSOBY.map(nick => ({ nick, k: hash(den + ':' + nick) })).sort((a, b) => a.k - b.k);
  const ven = [];
  // Nejdřív se vybere, KDO dnes hraje (pevně pro celý den), a teprve pak se podle času rozhodne,
  // kdo už je vidět. Obráceně by falešný hráč během dne zmizel, když by ho předběhl jiný.
  const dnes = poradi.filter(({ nick }) => !jmena.has(nick.toLowerCase())).slice(0, n);
  for (const [i, { nick }] of dnes.entries()) {
    const k = x => hash(den + ':' + nick + ':' + x);
    // Prvních CIL je vidět hned od půlnoci, zbytek dohraje v 6:30–23:30 pražského dne.
    const kdy = i < CIL ? zacatek : Math.min(konec - 60000, zacatek + (6.5 + k('kdy') * 17) * 3600000);
    if (now < kdy) continue;
    // Většinou 4 až 8 správně, za každou 100 bodů a bonus za rychlost.
    let spravne = Math.max(1, Math.min(10, Math.round(2 + k('a') * 4 + k('b') * 4)));
    let score = Math.round(spravne * (110 + k('rychlost') * 70));
    // Strop: nikdy nad nejlepším skutečným hráčem s přezdívkou, každý jinak hluboko pod ním.
    if (strop > 0) {
      const horni = Math.floor(strop * (0.55 + k('strop') * 0.38));
      if (score > horni) { score = horni; spravne = Math.min(spravne, Math.max(0, Math.floor(score / 110))); }
    }
    ven.push({ hrac: 'komparz:' + nick, nick, score, spravne, cas_ms: Math.round(90000 + k('cas') * 160000), soutez: 1, komparz: true });
  }
  return ven;
}

/** Komparz dne načtený z databáze (skuteční hráči dne a předchozího dne). */
export async function komparzDneZDb(env, den, now) {
  const [lidi, pred] = await Promise.all([dohrali(env, den), dohrali(env, posunDen(den, -1))]);
  return komparzDne(den, lidi, pred.filter(r => r.soutez).length, now);
}

/** Skuteční + komparz, seřazení jako pořadí (bez ohledu na misto ve vstupu), s novým místem. */
export function smichej(radky, komparz) {
  return [...radky, ...komparz].sort((a, b) => (lepsi(a, b) ? -1 : lepsi(b, a) ? 1 : 0)).map((r, i) => ({ ...r, misto: i + 1 }));
}

/** Vítěz včerejška pro úvod: vítěze určila databáze, komparz mění jen počet hráčů a hráčovo místo. */
export async function vceraSKomparzem(env, den, hrac, vitez, now) {
  if (!vitez) return null;
  const p = smichej(await poradiDne(env, den), await komparzDneZDb(env, den, now));
  const ja = vitez.moje_misto && p.find(r => r.hrac === hrac);
  return { ...vitez, pocet: p.length, moje_misto: ja ? ja.misto : null };
}

/**
 * Pořadí týdne s komparzem. `lidiTyden` = řádky z tyden() (skuteční), dny od pondělí `od` do dneška.
 * Falešný hráč sbírá body ze dnů, kdy byl v komparzu; strop je opět pod nejlepším člověkem týdne.
 */
export async function tydenSKomparzem(env, od, lidiTyden, now) {
  const dny = [];
  for (let i = 0; i < 7; i++) { const d = posunDen(od, i); if (zacatekDne(d) <= now) dny.push(d); }
  const soucty = new Map();
  for (const d of dny) {
    for (const r of await komparzDneZDb(env, d, now)) {
      const s = soucty.get(r.nick) || { hrac: r.hrac, nick: r.nick, score: 0, dnu: 0, cas: 0, komparz: true };
      s.score += r.score; s.dnu++; s.cas += r.cas_ms; soucty.set(r.nick, s);
    }
  }
  const jmena = new Set(lidiTyden.map(r => (r.nick || '').toLowerCase()));
  const strop = Math.max(0, ...lidiTyden.map(r => r.score));
  const komparz = [...soucty.values()].filter(s => !jmena.has(s.nick.toLowerCase())).map(s => {
    if (strop > 0) { const horni = Math.floor(strop * (0.55 + hash(od + ':' + s.nick + ':tyden') * 0.38)); if (s.score > horni) s.score = horni; }
    return s;
  });
  return [...lidiTyden, ...komparz]
    .sort((a, b) => b.score - a.score || b.dnu - a.dnu || a.cas - b.cas)
    .map((r, i) => ({ ...r, misto: i + 1 }));
}
