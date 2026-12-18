"use strict";
/* Brzda nahrávání do D1. Bez sítě, běží i v CI. */
const fs = require("fs"), path = require("path");
const { STROP, sectiZapisy, davky, nahraj } = require("./limit-d1.js");
let ok = 0, chyb = 0;
const kontrola = (p, t) => { if (p) ok++; else { chyb++; console.error("  ✗ " + t); } };
const hazi = (f) => { try { f(); return false; } catch (e) { return true; } };

(async () => {
  kontrola(STROP === 70000, "hranice není 70 000 (rozhodl hráč)");
  const odp = (g) => ({ data: { viewer: { accounts: [{ d1AnalyticsAdaptiveGroups: g.map(n => ({ sum: { rowsWritten: n } })) }] } } });
  kontrola(sectiZapisy(odp([60000, 15000])) === 75000, "nesčítá obě databáze účtu");
  kontrola(sectiZapisy(odp([])) === 0, "den bez zápisů není nula");
  for (const o of [null, {}, { data: null, errors: [{ message: "auth" }] }, { data: { viewer: { accounts: [] } } }])
    kontrola(hazi(() => sectiZapisy(o)), "nezjištěná spotřeba prošla jako nula: " + JSON.stringify(o));

  let volano = 0;
  const po = (n) => async () => { volano++; return n; };
  let v = await nahraj(Array(30).fill("x"), 0, po(5000));
  kontrola(v.zastaveno && v.nove <= STROP, "nahrávání přejelo hranici: " + v.nove);
  volano = 0; v = await nahraj(["x"], STROP, po(1));
  kontrola(v.zastaveno && volano === 0, "nad hranicí se přesto nahrávalo");
  v = await nahraj(Array(30).fill("x"), 10000, po(0));
  kontrola(!v.zastaveno && v.hotovo === 30, "nahrávání beze změn se zbytečně zastavilo");

  const sync = "CREATE TABLE x (id TEXT);\n" + Array.from({ length: 1000 }, (_, i) => "INSERT INTO questions (id) VALUES\n('" + i + "', '" + "a".repeat(1000) + "');\n").join("");
  const d = davky(sync);
  kontrola(d.length >= 4 && d.every(x => x.length <= 300000) && d.join("") === sync, "velký soubor se nedělí, nebo se něco ztratilo");
  const migrace = "CREATE TABLE a (b TEXT);\nINSERT INTO a VALUES ('x');\n";
  kontrola(davky(migrace).length === 1 && davky(migrace)[0] === migrace, "migrace se rozdělila");

  for (const f of ["sync-d1-questions.js", "i18n/sync-d1.js"]) {
    const s = fs.readFileSync(path.join(__dirname, f), "utf8");
    kontrola(/db:nahraj/.test(s) && !/d1 execute zemekviz --remote --file/.test(s), f + " radí nahrávat mimo brzdu");
  }
  console.log(chyb ? "NEPROŠLO: " + chyb + " chyb, " + ok + " v pořádku" : "VŠE V POŘÁDKU: " + ok + " kontrol");
  process.exitCode = chyb ? 1 : 0;
})();
