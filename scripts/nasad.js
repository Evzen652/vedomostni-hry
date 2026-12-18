"use strict";
/**
 * NASAZENÍ VE DVOU KROCÍCH (2026-12-18, rozhodl hráč):
 *   npm run zkouska   testy + sestavení + nasazení na zamčený zkušební web
 *   npm run deploy    na cestokviz.cz pošle PŘESNĚ to, co leží na zkušebním webu
 *   npm run kontrola  jen ověří, že ostrý web ukládá tipy
 *
 * Ostré nasazení nic nesestavuje. Bere balíček odložený při zkoušce (.zkouska/) a porovná jeho
 * otisk s tím, co je na zkušebním webu, takže ven nejde nic, co hráč neviděl. Odmítne se, když:
 *   - balíček není ten ze zkušebního webu (mezitím zkoušela něco jiného jiná session),
 *   - commit není na origin/master, nebo by ostrý web vrátil zpátky (chybí v něm, co už je venku),
 *   - ostrá databáze nemá sloupec, který zkušební má (zapomenutá migrace),
 *   - na ostrém webu jsou ilustrace, které v balíčku chybí.
 */
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const { execFileSync } = require("child_process");

const KOREN = path.join(__dirname, "..");
const BALIK = path.join(KOREN, ".zkouska");
const UCET = "3005fa92056c05be6e87ea85a5df5ab9";
const ZKOUSKA = { projekt: "cestokviz-test", vetev: "main", web: "https://cestokviz-test.pages.dev",
  db: "zemekviz-test", dbId: "e9bffca1-9de8-42f4-9500-46a98f826c55" };
const OSTRY = { projekt: "zemekviz", vetev: "master", web: "https://cestokviz.cz",
  db: "zemekviz", dbId: "70ea7dcf-aec5-4145-959b-d4753acfed35" };
const TESTY = ["validate", "test:offline", "test:pool", "test:fb", "test:komparz-denni", "test:auth",
  "test:facebook", "test:jazyky", "test:zkouska", "test:limit"];

const pockej = (ms) => new Promise(r => setTimeout(r, ms));
function konec(zprava) { throw new Error(zprava); }
const git = (...a) => execFileSync("git", a, { cwd: KOREN, encoding: "utf8" }).trim();
const gitOk = (...a) => { try { execFileSync("git", a, { cwd: KOREN, stdio: "ignore" }); return true; } catch (e) { return false; } };
const PROSTREDI = { ...process.env, CLOUDFLARE_ACCOUNT_ID: UCET };
const WRANGLER = path.join(KOREN, "node_modules", "wrangler", "bin", "wrangler.js");
const wrangler = (args, volby) => execFileSync(process.execPath, [WRANGLER, ...args],
  { cwd: KOREN, env: PROSTREDI, encoding: "utf8", maxBuffer: 64e6, ...volby });

function soubory(dir, rel = "") {
  return fs.readdirSync(path.join(dir, rel), { withFileTypes: true }).flatMap(d => {
    const r = rel ? rel + "/" + d.name : d.name;
    return d.isDirectory() ? soubory(dir, r) : [r];
  });
}
/** Otisk celého balíčku (statika i server). verze.json ho nese, takže se do něj nepočítá. */
function otisk(balik) {
  const h = crypto.createHash("sha256");
  for (const f of soubory(balik).filter(f => /^(dist|functions)\//.test(f) && f !== "dist/verze.json").sort()) {
    h.update(f + "\0").update(crypto.createHash("sha256").update(fs.readFileSync(path.join(balik, f))).digest());
  }
  return h.digest("hex");
}

/** Cookie zkušebního webu; heslo je v .dev.vars (negituje se). Stejný otisk jako functions/_lib/zkouska.js. */
function cookieZkousky() {
  const vars = path.join(KOREN, ".dev.vars");
  const m = fs.existsSync(vars) && fs.readFileSync(vars, "utf8").match(/^ZKOUSKA_HESLO=(.+)$/m);
  if (!m) konec("v .dev.vars chybí ZKOUSKA_HESLO, bez něj se na zkušební web nedá podívat.");
  return "ck_zkouska=" + crypto.createHash("sha256").update("cestokviz-zkouska:" + m[1].trim()).digest("hex");
}
async function verze(cil) {
  const r = await fetch(cil.web + "/verze.json?cb=" + Date.now(), { headers: cil === ZKOUSKA ? { cookie: cookieZkousky() } : {} });
  // Neznámá cesta vrací index.html s kódem 200, proto rozhoduje obsah, ne stav.
  try { return JSON.parse(await r.text()); } catch (e) { return null; }
}
async function pockejNaVerzi(cil, cekany) {
  for (let i = 0; i < 24; i++) {
    const v = await verze(cil);
    if (v && v.otisk === cekany) return true;
    await pockej(5000);
  }
  return false;
}
function nasad(cil, v) {
  fs.writeFileSync(path.join(BALIK, "wrangler.toml"), [
    `name = "${cil.projekt}"`, 'compatibility_date = "2026-08-24"', 'pages_build_output_dir = "dist"', "",
    "[[d1_databases]]", 'binding = "DB"', `database_name = "${cil.db}"`, `database_id = "${cil.dbId}"`, ""].join("\n"));
  wrangler(["pages", "deploy", "dist", "--project-name", cil.projekt, "--branch", cil.vetev,
    "--commit-hash", v.commit, "--commit-message", v.popis, "--commit-dirty=true"], { cwd: BALIK, stdio: "inherit" });
}
function schema(cil) {
  const sql = "SELECT m.name || '.' || p.name AS s FROM sqlite_master m JOIN pragma_table_info(m.name) p " +
    "WHERE m.type = 'table' AND m.name NOT LIKE '\\_cf%' ESCAPE '\\' AND m.name NOT LIKE 'sqlite%'";
  const ven = wrangler(["d1", "execute", cil.db, "--remote", "--json", "--command", sql]);
  return JSON.parse(ven.slice(ven.indexOf("[")))[0].results.map(r => r.s);
}

/**
 * Projde ostrým webem jako anonymní host: otevře otázku, pošle tip a přečte ho ZPÁTKY. Výpadek
 * 18. 12. 2026 totiž vypadal zdravě: web i otázky se načítaly, jen se neuložil jediný tip. Blokování
 * bylo nárazové, proto tři tipy. Host nedohraje, takže se do pořadí ani do počtu hráčů nedostane.
 */
async function kontrolaTipu(web, hlavicky = {}) {
  const h = { ...hlavicky, "x-host": crypto.randomBytes(16).toString("hex"), "content-type": "application/json" };
  const zadej = async (cesta, volby) => {
    const r = await fetch(web + cesta, { headers: h, ...volby });
    const text = await r.text();
    let telo; try { telo = JSON.parse(text); } catch (e) { telo = null; }
    if (!r.ok || !telo) throw new Error(cesta + " vrátilo " + r.status + ": " + text.slice(0, 160));
    return telo;
  };
  const { denni } = await zadej("/api/denni");
  const bezne = [...Array(denni.pocet_otazek).keys()].filter(n => !denni.vyber.includes(n)).slice(0, 3);
  for (const n of bezne) {
    await zadej(`/api/denni/${denni.id}/q/${n}?zdroj=kontrola`);
    await zadej(`/api/denni/${denni.id}/odpoved`, { method: "POST", body: JSON.stringify({ n, pick: 0 }) });
    const zpet = await zadej(`/api/denni/${denni.id}/q/${n}`);
    if (zpet.muj_tip !== 0) throw new Error("tip na otázku " + (n + 1) + " server přijal, ale neuložil");
  }
  return bezne.length;
}
async function ohlasKontrolu(web, hlavicky) {
  try {
    console.log("Ukládání tipů funguje (" + await kontrolaTipu(web, hlavicky) + " ze 3 ověřené zpětným přečtením): " + web);
  } catch (e) {
    console.error("\nPOZOR, TIPY SE NEUKLÁDAJÍ na " + web + "\n" + e.message +
      "\nSpotřeba databáze: npx wrangler d1 info zemekviz. Návrat kódu: docs/nasazeni.md, Když se to pokazí.");
    process.exitCode = 1;
  }
}

async function naZkousku() {
  // Rozdělané změny by šly na zkoušku, ale v commitu by nebyly. .claude je nastavení počítače.
  const rozdelane = git("status", "--porcelain", "--", ".", ":(exclude).claude");
  if (rozdelane) konec("rozdělané změny nejsou v commitu:\n" + rozdelane);
  cookieZkousky();
  const npm = (s) => execFileSync("npm run -s " + s, { cwd: KOREN, stdio: "inherit", shell: true });
  for (const t of TESTY) npm(t);
  execFileSync(process.execPath, ["scripts/test-push.js", "--bez-serveru"], { cwd: KOREN, stdio: "inherit" });
  npm("build");

  fs.rmSync(BALIK, { recursive: true, force: true });
  fs.mkdirSync(BALIK);
  fs.cpSync(path.join(KOREN, "dist"), path.join(BALIK, "dist"), { recursive: true });
  fs.cpSync(path.join(KOREN, "functions"), path.join(BALIK, "functions"), { recursive: true });
  const v = { commit: git("rev-parse", "HEAD"), popis: git("log", "-1", "--format=%s"), otisk: otisk(BALIK), cas: new Date().toISOString() };
  fs.writeFileSync(path.join(BALIK, "dist", "verze.json"), JSON.stringify(v));
  nasad(ZKOUSKA, v);
  if (!await pockejNaVerzi(ZKOUSKA, v.otisk)) konec("zkušební web pořád neukazuje novou verzi.");
  await ohlasKontrolu(ZKOUSKA.web, { cookie: cookieZkousky() });
  console.log("\nKe zkoušce: " + ZKOUSKA.web + "  (" + v.commit.slice(0, 7) + " " + v.popis + ")\nNa ostrý web až na výslovné slovo hráče: npm run deploy");
}

async function naOstro() {
  const soubor = path.join(BALIK, "dist", "verze.json");
  if (!fs.existsSync(soubor)) konec("tady není vyzkoušený balíček. Nejdřív npm run zkouska.");
  const v = JSON.parse(fs.readFileSync(soubor, "utf8"));
  if (otisk(BALIK) !== v.otisk) konec("balíček se od zkoušky změnil. Znovu npm run zkouska.");
  const naZkusebnim = await verze(ZKOUSKA);
  if (!naZkusebnim || naZkusebnim.otisk !== v.otisk) konec("na zkušebním webu je jiná verze (" +
    (naZkusebnim ? naZkusebnim.commit.slice(0, 7) + " " + naZkusebnim.popis : "žádná") + "), než jakou mám tady.");

  git("fetch", "-q", "origin");
  if (git("rev-parse", "origin/master") !== v.commit) konec("origin/master není na vyzkoušeném commitu " + v.commit.slice(0, 7) + ".");
  const venku = await verze(OSTRY);
  if (venku && !gitOk("merge-base", "--is-ancestor", venku.commit, v.commit)) {
    konec("na ostrém webu je " + venku.commit.slice(0, 7) + " (" + venku.popis + ") a vyzkoušená verze ho neobsahuje.");
  }
  const ma = new Set(schema(OSTRY));
  const chybi = schema(ZKOUSKA).filter(s => !ma.has(s));
  if (chybi.length) konec("ostrá databáze nemá " + chybi.join(", ") + ". Nejdřív migrace.");
  const bezIlustrace = JSON.parse(fs.readFileSync(path.join(BALIK, "dist", "data", "bez-ilustrace.json"), "utf8"));
  const venkuBez = new Set(await (await fetch(OSTRY.web + "/data/bez-ilustrace.json?cb=" + Date.now())).json());
  const ztracene = [];
  for (const id of bezIlustrace.filter(id => !venkuBez.has(id))) {
    const r = await fetch(OSTRY.web + "/img/" + id + ".jpg", { method: "HEAD" });
    if ((r.headers.get("content-type") || "").startsWith("image/")) ztracene.push(id);
  }
  if (ztracene.length) konec("z webu by zmizely ilustrace: " + ztracene.join(", "));

  nasad(OSTRY, v);
  if (!await pockejNaVerzi(OSTRY, v.otisk)) konec("ostrý web pořád neukazuje novou verzi.");
  console.log("Na ostrém webu je " + v.commit.slice(0, 7) + " " + v.popis);
  await ohlasKontrolu(OSTRY.web);
}

module.exports = { otisk, kontrolaTipu };
if (require.main === module) {
  const krok = { zkouska: naZkousku, ostra: naOstro, kontrola: () => ohlasKontrolu(process.argv[3] || OSTRY.web) }[process.argv[2]];
  if (!krok) { console.error("Použití: node scripts/nasad.js zkouska | ostra | kontrola"); process.exit(1); }
  krok().catch(e => { console.error("\nZASTAVENO: " + e.message); process.exitCode = 1; });
}
