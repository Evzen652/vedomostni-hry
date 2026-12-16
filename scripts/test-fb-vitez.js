// Test zveřejnění vítěze dne na Facebooku (functions/_lib/fb-vitez.js) bez sítě a bez D1:
// falešná databáze drží jen tabulku fb_prispevky, falešný Facebook zaznamenává požadavky.
// Spuštění: npm run test:fb
let ok = 0, chyb = 0;
const kontrola = (podminka, popis, detail) => {
  if (podminka) ok++; else { chyb++; console.log("  CHYBA  " + popis + (detail ? " (" + detail + ")" : "")); }
};

// Skutečná SQLite (node:sqlite) s tabulkou přímo z migrace: testuje se opravdové SQL zámku.
function falesnaDb() {
  const { DatabaseSync } = require("node:sqlite");
  const db = new DatabaseSync(":memory:");
  db.exec(require("fs").readFileSync(require("path").join(__dirname, "..", "migrations", "2026-12-16-fb-vitez.sql"), "utf8"));
  const prepare = sql => ({ bind: (...a) => ({ async run() { return { meta: { changes: Number(db.prepare(sql).run(...a).changes) } }; } }) });
  const radky = { get: den => db.prepare("SELECT * FROM fb_prispevky WHERE den = ?").get(den),
    get size() { return db.prepare("SELECT COUNT(*) n FROM fb_prispevky").get().n; } };
  return { prepare, radky };
}

function falesnyFacebook(odpovedi) {
  const pozadavky = [];
  const f = async (url, o) => {
    pozadavky.push({ url, telo: Object.fromEntries(new URLSearchParams(o.body)) });
    const odp = odpovedi.length > 1 ? odpovedi.shift() : odpovedi[0];
    return { ok: odp.status === 200, status: odp.status, json: async () => odp.body };
  };
  return { f, pozadavky };
}

(async () => {
  const { zverejniVitezeDne, textPrispevku, OPAKOVANI_MS } = await import("../functions/_lib/fb-vitez.js");
  // 17. 12. 2026 9:00 v Praze = 8:00 UTC; zveřejňuje se vítěz 16. 12.
  const RANO = Date.UTC(2026, 11, 17, 8, 0), BRZY = Date.UTC(2026, 11, 17, 5, 0);
  const vitez = async (env, den) => (den === "2026-12-16" ? { nick: "Kapitán Kompas", score: 1650, spravne: 8, pocet: 3 } : null);
  const env = (db) => ({ DB: db, FB_PAGE_ID: "123456", FB_PAGE_TOKEN: "tajny-token" });

  // 1) Bez klíčů nedělá nic, ani nesahá do databáze.
  {
    const fb = falesnyFacebook([{ status: 200, body: { post_id: "1_2" } }]);
    const v = await zverejniVitezeDne({ DB: null }, RANO, vitez, fb.f);
    kontrola(v.stav === "vypnuto" && fb.pozadavky.length === 0, "bez FB_PAGE_ID a FB_PAGE_TOKEN se něco poslalo", v.stav);
  }
  // 2) Před osmou se neposílá.
  {
    const db = falesnaDb(), fb = falesnyFacebook([{ status: 200, body: { post_id: "1_2" } }]);
    const v = await zverejniVitezeDne(env(db), BRZY, vitez, fb.f);
    kontrola(v.stav === "brzy" && fb.pozadavky.length === 0, "příspěvek odešel před osmou ráno", v.stav);
  }
  // 3) Ráno odejde právě jeden příspěvek, i když budík běží každou minutu.
  {
    const db = falesnaDb(), fb = falesnyFacebook([{ status: 200, body: { id: "9", post_id: "123456_9" } }]);
    const a = await zverejniVitezeDne(env(db), RANO, vitez, fb.f);
    const b = await zverejniVitezeDne(env(db), RANO + 60000, vitez, fb.f);
    const c = await zverejniVitezeDne(env(db), RANO + 5 * 3600000, vitez, fb.f);
    kontrola(a.stav === "zverejneno" && fb.pozadavky.length === 1, "vítěz se nezveřejnil, nebo odešel víckrát", a.stav + " / " + fb.pozadavky.length);
    kontrola(b.stav === "hotovo-uz" && c.stav === "hotovo-uz", "druhé spuštění budíku poslalo příspěvek znovu");
    kontrola(db.radky.get("2026-12-16").post_id === "123456_9", "číslo příspěvku se neuložilo");
    const p = fb.pozadavky[0];
    kontrola(p.url === "https://graph.facebook.com/123456/photos", "příspěvek jde jinam než na fotky stránky", p.url);
    kontrola(p.telo.access_token === "tajny-token" && /^https:\/\/cestokviz\.cz\/assets\/.+\.jpg$/.test(p.telo.url),
      "chybí token nebo veřejná adresa obrázku", p.telo.url);
    kontrola(/Kapitán Kompas/.test(p.telo.caption) && /16\. prosince/.test(p.telo.caption) && /8 z 10/.test(p.telo.caption),
      "text příspěvku nemá přezdívku, datum nebo výsledek", p.telo.caption);
  }
  // 4) Text nikdy neprozradí počet hráčů (vítěz má pocet: 37) a nic nezůstane jako {zástupka}.
  for (let d = 1; d <= 10; d++) {
    const den = "2026-12-" + String(d).padStart(2, "0");
    const t = textPrispevku(den, { nick: "Lenka", spravne: 7, pocet: 37 });
    kontrola(!/\{|\}/.test(t) && !/37/.test(t) && !/hráč[ůi]/.test(t.replace("hráči Lenka", "")),
      "text příspěvku prozrazuje počet hráčů nebo má nedosazenou zástupku", t);
  }
  // 5) Den bez vítěze: nic se nepošle a nic se nezamkne (vítěz může přibýt jen do 00:30).
  {
    const db = falesnaDb(), fb = falesnyFacebook([{ status: 200, body: { post_id: "1" } }]);
    const v = await zverejniVitezeDne(env(db), RANO, async () => null, fb.f);
    kontrola(v.stav === "bez-viteze" && fb.pozadavky.length === 0 && db.radky.size === 0, "bez vítěze se něco poslalo nebo zamklo");
  }
  // 6) Chyba Facebooku: uloží se, zopakuje se až po pauze a nejvýš třikrát celkem.
  {
    const db = falesnaDb(), fb = falesnyFacebook([{ status: 400, body: { error: { message: "token vypršel" } } }]);
    const a = await zverejniVitezeDne(env(db), RANO, vitez, fb.f);
    const hned = await zverejniVitezeDne(env(db), RANO + 60000, vitez, fb.f);
    kontrola(a.stav === "chyba" && /token vypršel/.test(db.radky.get("2026-12-16").chyba), "chyba Facebooku se neuložila", a.stav);
    kontrola(hned.stav === "hotovo-uz" && fb.pozadavky.length === 1, "po chybě se zkouší hned další minutu");
    let t = RANO;
    for (let i = 0; i < 5; i++) { t += OPAKOVANI_MS + 1000; await zverejniVitezeDne(env(db), t, vitez, fb.f); }
    kontrola(fb.pozadavky.length === 3, "nepovedený příspěvek se zkoušel jinak než třikrát", fb.pozadavky.length);
  }
  // 7) Výpadek sítě nesmí shodit budík.
  {
    const db = falesnaDb();
    const v = await zverejniVitezeDne(env(db), RANO, vitez, async () => { throw new Error("síť nejede"); });
    kontrola(v.stav === "chyba" && /síť nejede/.test(v.chyba), "výpadek sítě shodil zveřejnění", v.stav);
  }
  // 8) Budík volá zveřejnění a chyba jedné části neshodí druhou.
  {
    const src = require("fs").readFileSync(require("path").join(__dirname, "..", "push-worker", "index.js"), "utf8");
    kontrola(/zverejniVitezeDne\(env, now\)/.test(src) && (src.match(/\.catch\(/g) || []).length >= 2,
      "budík nevolá zveřejnění vítěze, nebo chyba jedné části shodí druhou");
  }

  console.log("\n" + (chyb ? "NEPROŠLO: " + chyb + " chyb, " + ok + " v pořádku" : "VŠE V POŘÁDKU: " + ok + " kontrol"));
  process.exit(chyb ? 1 : 0);
})();
