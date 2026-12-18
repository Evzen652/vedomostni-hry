"use strict";
/**
 * HLÍDÁNÍ LIMITU ZÁPISŮ D1 (2026-12-18, rozhodl hráč: „při 70 000 to stopneme, ať se to nedotkne hráčů“).
 * Bezplatný tarif dovolí 100 000 zapsaných řádků denně za CELÝ účet (obě databáze dohromady), reset
 * o půlnoci UTC = 1:00 našeho času, v létě 2:00. Naše nahrávání smí nejvýš do 70 000, zbytek patří hráčům.
 *
 *   npm run limit                                    kolik je dnes zapsáno (od 70 000 skončí chybou)
 *   npm run db:nahraj -- <databáze> <soubor.sql>     nahraje SQL na web po dávkách a u hranice zastaví
 *
 * Spotřebu bere z analytiky Cloudflaru podle dne. `wrangler d1 info` se nehodí: ukazuje klouzavých
 * 24 hodin jedné databáze, takže po resetu hlásí včerejšek. Analytika má pár minut zpoždění, proto
 * nahrávání k ní přičítá, co samo právě zapsalo.
 */
const fs = require("fs");
const os = require("os");
const path = require("path");
const { execFileSync } = require("child_process");

const UCET = "3005fa92056c05be6e87ea85a5df5ab9";
const STROP = 70000, LIMIT = 100000;
const DAVKA = 300000;                   // znaků SQL v jedné dávce, zhruba 250 až 300 otázek
const KOREN = path.join(__dirname, "..");
const WRANGLER = path.join(KOREN, "node_modules", "wrangler", "bin", "wrangler.js");
const wrangler = (args) => execFileSync(process.execPath, [WRANGLER, ...args],
  { cwd: KOREN, env: { ...process.env, CLOUDFLARE_ACCOUNT_ID: UCET }, encoding: "utf8", maxBuffer: 64e6 });
const cislo = (n) => String(n).replace(/\B(?=(\d{3})+$)/g, " ");

/** Zapsané řádky od půlnoci UTC za celý účet. Když to nejde zjistit, hází chybu (nikdy nevrací 0). */
async function zapsanoDnes() {
  const token = process.env.CF_ANALYTIKA || JSON.parse(wrangler(["auth", "token", "--json"])).token;
  const query = "query($a:String!,$d:Date!){viewer{accounts(filter:{accountTag:$a}){d1AnalyticsAdaptiveGroups(limit:1000,filter:{date_geq:$d}){sum{rowsWritten}}}}}";
  const r = await fetch("https://api.cloudflare.com/client/v4/graphql", {
    method: "POST", headers: { authorization: "Bearer " + token, "content-type": "application/json" },
    body: JSON.stringify({ query, variables: { a: UCET, d: new Date().toISOString().slice(0, 10) } }) });
  return sectiZapisy(await r.json());
}
function sectiZapisy(o) {
  const ucet = o && o.data && o.data.viewer && o.data.viewer.accounts && o.data.viewer.accounts[0];
  if (!ucet || (o.errors && o.errors.length)) throw new Error("spotřebu D1 se nepodařilo zjistit: " + JSON.stringify(o && o.errors));
  return ucet.d1AnalyticsAdaptiveGroups.reduce((s, g) => s + g.sum.rowsWritten, 0);
}

/** Velký soubor rozdělí na dávky před INSERTy, pořadí zůstává. Menší (migrace) jde vcelku. */
function davky(sql) {
  if (sql.length <= DAVKA) return [sql];
  const ven = [""];
  for (const p of sql.split(/^(?=INSERT INTO )/m)) {
    if (ven[ven.length - 1] && ven[ven.length - 1].length + p.length > DAVKA) ven.push("");
    ven[ven.length - 1] += p;
  }
  return ven;
}

/** Nahrává, dokud se vejde pod strop. Nejdražší dosavadní dávka slouží jako odhad té další. */
async function nahraj(seznam, zapsano, proved) {
  let nove = 0, nejvic = 0;
  for (let i = 0; i < seznam.length; i++) {
    if (zapsano + nove + nejvic >= STROP) return { hotovo: i, nove, zastaveno: true };
    const n = await proved(seznam[i]);
    nove += n; nejvic = Math.max(nejvic, n);
  }
  return { hotovo: seznam.length, nove, zastaveno: false };
}

function provedNaWebu(db) {
  return (sql) => {
    const f = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "d1-")), "davka.sql");
    fs.writeFileSync(f, sql);
    try {
      const ven = wrangler(["d1", "execute", db, "--remote", "--json", "--yes", "--file", f]);
      const m = [...ven.matchAll(/"(?:Rows written|rows_written)":\s*(\d+)/g)];
      if (!m.length) throw new Error("wrangler nevrátil počet zapsaných řádků, radši končím:\n" + ven.slice(-400));
      return m.reduce((s, x) => s + Number(x[1]), 0);
    } finally { fs.rmSync(path.dirname(f), { recursive: true, force: true }); }
  };
}

async function hlavni() {
  const [krok, db, soubor] = process.argv.slice(2);
  if (krok === "nahraj") {
    if (!["zemekviz", "zemekviz-test"].includes(db) || !soubor) throw new Error("použití: npm run db:nahraj -- zemekviz-test data/d1-sync.sql");
    const zapsano = await zapsanoDnes(), seznam = davky(fs.readFileSync(soubor, "utf8"));
    console.log("Dnes zapsáno " + cislo(zapsano) + " řádků, nahrávat smíme do " + cislo(STROP) + ".");
    const v = await nahraj(seznam, zapsano, provedNaWebu(db));
    console.log(db + ": " + v.hotovo + " z " + seznam.length + " dávek, zapsáno " + cislo(v.nove) + " řádků.");
    if (v.zastaveno) throw new Error("STOP u hranice " + cislo(STROP) + ", zbytek limitu patří hráčům. Zbylé dávky nahraj po resetu (1:00, v létě 2:00) týmž příkazem.");
    return;
  }
  const n = await zapsanoDnes();
  console.log("Dnes zapsáno " + cislo(n) + " z " + cislo(LIMIT) + " řádků (naše hranice " + cislo(STROP) + ").");
  if (n >= STROP) throw new Error("dosaženo " + cislo(STROP) + " zápisů. Do resetu (1:00, v létě 2:00) nic nenahrávat.");
}

module.exports = { STROP, sectiZapisy, davky, nahraj };
if (require.main === module) hlavni().catch(e => {
  console.error((process.env.GITHUB_ACTIONS ? "::error::" : "") + e.message); process.exitCode = 1;
});
