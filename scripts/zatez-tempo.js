// Zátěžový test živého kvízu s KOLEM VLASTNÍM TEMPEM (2026-12-10). Nahrazuje zatez-kviz.js
// a simulace-vecera.js, které chodí otázku po otázce podle starých slotů.
//
//   KVIZ_API=https://cestokviz-test.pages.dev/api node scripts/zatez-tempo.js [hracu=50] [kol=2] [na_kolo=10]
//
// Běží JEN proti lokálnímu serveru nebo proti testovacímu projektu *.pages.dev — nikdy proti
// cestokviz.cz (tam ani není /api/kviz/dev). Testovací projekt má vlastní databázi.
//
// Každý virtuální hráč dělá přesně to, co klient kviz.js:
//   GET /kviz (úvod) → POST prihlasit → na startu kola pro každou otázku GET q/n, chvíli
//   přemýšlí, POST odpoved (vrací odhalení), chvíli čte, další → po dohrání čeká →
//   v přestávce GET poradi (i s úspěšností pro rozbor) + GET odhaleni/n jen u nestihnutých otázek
//   → po posledním kole GET poradi a GET karta.
// Měří chyby a doby odezvy podle typu požadavku, počet požadavků na hráče a hlídá,
// že titul vyhrál člověk a komparz je pod ním.
const fs = require('fs');
const path = require('path');
const B = process.env.KVIZ_API || 'http://localhost:8788/api';
if (!/localhost|127\.0\.0\.1|cestokviz-test\.pages\.dev/.test(B)) {
  console.error('Zátěž jen proti lokálnímu serveru nebo testovacímu projektu cestokviz-test.'); process.exit(1);
}
const N = +(process.argv[2] || 50), KOL = +(process.argv[3] || 2), NA_KOLO = +(process.argv[4] || 10);
const TEMPO = { za_s: +(process.env.ZA_S || 40), kol: KOL, na_kolo: NA_KOLO, limit_s: 12, odhaleni_s: 4, prestavka_s: 25, komparz: true };
const PIN = '4821';

const odpovedi = {};
for (const f of fs.readdirSync(path.join(__dirname, '..', 'data', 'questions')))
  for (const q of JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', 'questions', f), 'utf8'))) odpovedi[q.id] = q.answer;

const doby = {}, chyby = {};
let pozadavku = 0;
// Hodiny počítače se serverem nesedí (naměřeno 2026-12-10: o 132 s napřed), stejně jako klient
// se tedy řídíme serverovým časem.
let posun = 0;
const ted = () => Date.now() + posun;
const spi = ms => new Promise(r => setTimeout(r, Math.max(0, ms)));
async function api(p, opts = {}, token) {
  const h = { 'content-type': 'application/json' };
  if (token) h.authorization = 'Bearer ' + token;
  const klic = (opts.method || 'GET') + ' ' + p.replace(/kdev\w+/, ':id').replace(/\/\d+(\?|$)/, '/:n$1').replace(/\?.*/, '');
  const t0 = Date.now();
  pozadavku++;
  try {
    const r = await fetch(B + p, { method: opts.method || 'GET', headers: h, body: opts.body ? JSON.stringify(opts.body) : undefined });
    let b = null; try { b = await r.json(); } catch (e) { /* prázdné tělo */ }
    (doby[klic] = doby[klic] || []).push(Date.now() - t0);
    if (r.status >= 500 || r.status === 0 || (r.ok && b === null)) chyby[r.status + ' ' + klic] = (chyby[r.status + ' ' + klic] || 0) + 1;
    return { s: r.status, b };
  } catch (e) {
    chyby['síť ' + klic] = (chyby['síť ' + klic] || 0) + 1;
    return { s: 0, b: null };
  }
}
const pct = (a, p) => { const s = a.slice().sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(s.length * p))]; };

// Povaha hráče: p = šance trefy, rychlost = medián přemýšlení jako podíl limitu.
function povaha(i) {
  const r = (i * 9301 + 49297) % 233280 / 233280;
  return { p: 0.4 + 0.45 * r, rychlost: 0.15 + 0.6 * ((i * 7919) % 100) / 100, cteni: 2000 + ((i * 131) % 7) * 1000 };
}

async function hrac(i, k) {
  const nick = 'Zatez' + (Date.now() % 100000) + '_' + i;
  const reg = await api('/auth/register', { method: 'POST', body: { nick, pin: PIN, band: 'dospeli', age13: true } });
  if (!reg.b || !reg.b.token) return { nick, chyba: 'registrace ' + reg.s };
  const T = reg.b.token, pv = povaha(i);
  await api('/kviz', {}, T);
  await api('/kviz/' + k.id + '/prihlasit', { method: 'POST' }, T);
  const okno = NA_KOLO * (TEMPO.limit_s + TEMPO.odhaleni_s) * 1000;
  let body = 0;
  for (let kolo = 0; kolo < KOL; kolo++) {
    const od = k.starts_at + kolo * (okno + TEMPO.prestavka_s * 1000), konec = od + okno;
    await spi(od - ted() + Math.random() * 600);      // rozptyl jako klient
    const poradi = [...Array(NA_KOLO).keys()].map(j => kolo * NA_KOLO + j).sort(() => Math.random() - 0.5);
    const nestihl = [];
    for (const n of poradi) {
      if (ted() > konec - 500) { nestihl.push(n); continue; }
      const q = await api('/kviz/' + k.id + '/q/' + n, {}, T);
      if (q.s !== 200) continue;
      const mysleni = Math.min(TEMPO.limit_s * 1000 - 800, Math.max(600, pv.rychlost * TEMPO.limit_s * 1000 * (0.5 + Math.random())));
      await spi(mysleni);
      const spravna = q.b.options.indexOf(odpovedi[q.b.id]);
      const pick = Math.random() < pv.p ? spravna : (spravna + 1 + Math.floor(Math.random() * 3)) % 4;
      const o = await api('/kviz/' + k.id + '/odpoved', { method: 'POST', body: { n, pick } }, T);
      if (o.s === 200 && o.b && o.b.ja) body = o.b.ja.score || body;
      await spi(Math.min(pv.cteni, Math.max(0, konec - ted() - 200)));
    }
    await spi(konec - ted() + 300 + Math.random() * 1500);
    await api('/kviz/' + k.id + '/poradi', {}, T);
    // Rozbor bere úspěšnost z pořadí; odhalení stahuje jen u otázek, které hráč nestihl.
    for (const n of nestihl) await api('/kviz/' + k.id + '/odhaleni/' + n, {}, T);
  }
  const karta = await api('/kviz/' + k.id + '/karta', {}, T);
  return { nick, body, misto: karta.b && karta.b.ja && karta.b.ja.misto };
}

(async () => {
  const h = await api('/kviz');
  if (h.b && h.b.server_now) posun = h.b.server_now - Date.now();
  console.log('Posun hodin proti serveru: ' + posun + ' ms');
  const z = await api('/kviz/dev', { method: 'POST', body: TEMPO });
  if (z.s !== 201) { console.error('Zkušební večer nevznikl:', z.s, z.b); process.exit(1); }
  const k = z.b;
  const okno = NA_KOLO * (TEMPO.limit_s + TEMPO.odhaleni_s);
  const delka = KOL * okno + (KOL - 1) * TEMPO.prestavka_s;
  console.log(`Zkušební večer ${k.id} na ${B}: ${N} hráčů, ${KOL} × ${NA_KOLO} otázek, kolo ${okno} s, večer ~${Math.round(delka / 60)} min, start za ${TEMPO.za_s} s`);
  const t0 = Date.now();
  const vysledky = await Promise.all([...Array(N).keys()].map(i => spi(i * 150).then(() => hrac(i, k))));
  const konec = await api('/kviz/' + k.id + '/poradi');
  console.log(`\nHotovo za ${Math.round((Date.now() - t0) / 1000)} s.`);
  console.log(`Požadavků: ${pozadavku} (${Math.round(pozadavku / N)} na hráče; večer o 4 kolech ≈ ${Math.round(pozadavku / N * 4 / KOL)} na hráče)`);
  const nereg = vysledky.filter(v => v.chyba).length;
  if (nereg) console.log('Neregistrováno:', nereg);
  console.log('\nDoby odezvy (ms)          počet   p50   p95   max');
  for (const [k2, a] of Object.entries(doby).sort())
    console.log('  ' + k2.padEnd(26) + String(a.length).padStart(5) + String(pct(a, 0.5)).padStart(6) + String(pct(a, 0.95)).padStart(6) + String(Math.max(...a)).padStart(6));
  console.log('\nChyby serveru (5xx, síť, prázdné tělo):', Object.keys(chyby).length ? chyby : 'žádné');
  if (konec.b && konec.b.top) {
    const top = konec.b.top;
    console.log('\nVýsledky (top 10):');
    for (const r of top) console.log(`  ${String(r.misto).padStart(2)}. ${(r.nick.startsWith('Zatez') ? '[člověk]  ' : '[komparz] ') + r.nick.padEnd(22)} ${r.score}`);
    const vitezClovek = top[0].nick.startsWith('Zatez');
    console.log('\nTitul má člověk:', vitezClovek ? 'ANO' : 'NE  ← CHYBA');
    console.log('Hráčů v pořadí:', konec.b.pocet);
  }
})().catch(e => { console.error('Zátěž spadla:', e); process.exit(1); });
