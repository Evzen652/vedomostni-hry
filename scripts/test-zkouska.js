"use strict";
/* Zámek zkušebního webu a kontrola ukládání tipů po nasazení. Bez sítě, běží i v CI. */
const http = require("http");
const fs = require("fs");
const path = require("path");
let ok = 0, chyb = 0;
const kontrola = (p, t) => { if (p) ok++; else { chyb++; console.error("  ✗ " + t); } };

/** Falešný server denní desítky: "ok" | "500" (limit databáze) | "ztraci" (přijme, neuloží). */
async function seServerem(chovani, fn) {
  const tipy = {}, ptal = [];
  const s = http.createServer((q, r) => {
    let telo = "";
    q.on("data", d => telo += d).on("end", () => {
      const posli = (stav, o) => { r.writeHead(stav, { "content-type": "application/json" }); r.end(JSON.stringify(o)); };
      if (q.url === "/api/denni") return posli(200, { denni: { id: "2026-12-18", pocet_otazek: 10, vyber: [0, 9] } });
      const m = q.url.match(/\/q\/(\d)/);
      if (m) return posli(200, { muj_tip: m[1] in tipy ? tipy[m[1]] : null });
      if (chovani === "500") return posli(500, { error: "x" });
      const b = JSON.parse(telo); ptal.push(b.n);
      if (chovani === "ok") tipy[b.n] = b.pick;
      posli(200, { prijato: true });
    });
  });
  await new Promise(h => s.listen(0, "127.0.0.1", h));
  try { return await fn("http://127.0.0.1:" + s.address().port, ptal); } finally { s.closeAllConnections(); s.close(); }
}

(async () => {
  const { zamek, klic } = await import("../functions/_lib/zkouska.js");
  const T = "https://cestokviz-test.pages.dev", env = { ZKOUSKA_HESLO: "tajne-heslo" };
  const req = (u, o) => new Request(u, o);
  const cookie = "jina=1; ck_zkouska=" + await klic("tajne-heslo");

  for (const u of ["https://cestokviz.cz/", "https://abc.zemekviz.pages.dev/", "http://localhost:8788/api/denni", "https://cestokviz-test.pages.dev.zlo.cz/"])
    kontrola(await zamek(req(u), env) === null && await zamek(req(u), {}) === null, "zámek zavřel adresu, kterou nemá: " + u);
  for (const u of [T + "/", T + "/kviz.js", T + "/verze.json", "https://1a748267.cestokviz-test.pages.dev/"]) {
    kontrola((await zamek(req(u), env))?.status === 401, "bez hesla je otevřeno: " + u);
    kontrola(await zamek(req(u, { headers: { cookie } }), env) === null, "správná cookie nepustila dál: " + u);
  }
  kontrola((await zamek(req(T + "/api/denni"), env))?.headers.get("content-type").includes("json"), "API zkušebního webu nevrací JSON");
  kontrola((await zamek(req(T + "/", { headers: { cookie } }), {}))?.status === 503, "bez nastaveného hesla zkušební web není zavřený");
  const vstup = (heslo) => zamek(req(T + "/zkouska", { method: "POST", body: new URLSearchParams({ heslo }) }), env);
  kontrola((await vstup("spatne")).status === 401 && !(await vstup("spatne")).headers.get("set-cookie"), "špatné heslo prošlo");
  const dobre = await vstup("tajne-heslo");
  kontrola(dobre.status === 303 && /ck_zkouska=[0-9a-f]{64}; .*HttpOnly; Secure/.test(dobre.headers.get("set-cookie")), "správné heslo nenastavilo cookie");

  const { kontrolaTipu } = require("./nasad.js");
  await seServerem("ok", async (web, ptal) => {
    kontrola(await kontrolaTipu(web) === 3, "kontrola tipů neprošla na zdravém serveru");
    kontrola(ptal.join() === "1,2,3", "kontrola poslala obyčejný tip na otázku s výběrem: " + ptal);
  });
  for (const [stav, popis] of [["500", "vrací 500"], ["ztraci", "tip přijme, ale neuloží"]])
    kontrola(await seServerem(stav, w => kontrolaTipu(w).then(() => false, () => true)), "kontrola tipů nepoznala server, který " + popis);

  const MW = fs.readFileSync(path.join(__dirname, "..", "functions", "_middleware.js"), "utf8");
  kontrola(/const zavreno = await zamek\(request, env\);\s+if \(zavreno\) return zavreno;/.test(MW), "middleware zámek nevolá");
  const P = require("../package.json").scripts;
  kontrola(P.deploy === "node scripts/nasad.js ostra", "npm run deploy obchází zkušební web");

  console.log(chyb ? "NEPROŠLO: " + chyb + " chyb, " + ok + " v pořádku" : "VŠE V POŘÁDKU: " + ok + " kontrol");
  process.exitCode = chyb ? 1 : 0;   // process.exit po fetch na Windows padá
})();
