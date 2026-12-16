// Test zveřejnění vítěze dne na Facebooku a Instagramu (functions/_lib/fb-vitez.js) bez sítě:
// skutečná SQLite (node:sqlite) s tabulkou z migrace, falešné Graph API zaznamenává požadavky.
// Spuštění: npm run test:fb   (Node 22+, kvůli node:sqlite)
let ok = 0, chyb = 0;
const kontrola = (podminka, popis, detail) => {
  if (podminka) ok++; else { chyb++; console.log("  CHYBA  " + popis + (detail ? " (" + detail + ")" : "")); }
};

// Skutečná SQLite s tabulkou přímo z migrace: testuje se opravdové SQL zámku.
// (Falešná databáze, která SQL jen napodobovala, propustila mutaci zámku.)
function databaze() {
  const { DatabaseSync } = require("node:sqlite");
  const db = new DatabaseSync(":memory:");
  db.exec(require("fs").readFileSync(require("path").join(__dirname, "..", "migrations", "2026-12-16-fb-vitez.sql"), "utf8"));
  const prepare = sql => ({ bind: (...a) => ({ async run() { return { meta: { changes: Number(db.prepare(sql).run(...a).changes) } }; } }) });
  const radek = (den, kanal) => db.prepare("SELECT * FROM fb_prispevky WHERE den = ? AND kanal = ?").get(den, kanal);
  const pocet = () => db.prepare("SELECT COUNT(*) n FROM fb_prispevky").get().n;
  return { prepare, radek, pocet };
}

// Falešné Graph API. `chyby` = { "photos": "token vypršel", ... } nebo funkce vyhazující výjimku.
function graf(chyby = {}) {
  const pozadavky = [];
  const f = async (url, o) => {
    const telo = Object.fromEntries(new URLSearchParams(o.body)), cast = url.split("/").pop();
    pozadavky.push({ url, cast, telo });
    if (chyby[cast]) return { ok: false, status: 400, json: async () => ({ error: { message: chyby[cast] } }) };
    const body = cast === "photos" ? { id: "9", post_id: "123456_9" } : cast === "media" ? { id: "kontejner-1" } : { id: "ig-77" };
    return { ok: true, status: 200, json: async () => body };
  };
  const kolik = cast => pozadavky.filter(p => p.cast === cast).length;
  return { f, pozadavky, kolik };
}

(async () => {
  const { zverejniVitezeDne, textPrispevku, OPAKOVANI_MS, OBRAZEK } = await import("../functions/_lib/fb-vitez.js");
  // 17. 12. 2026 9:00 v Praze = 8:00 UTC; zveřejňuje se vítěz 16. 12.
  const RANO = Date.UTC(2026, 11, 17, 8, 0), BRZY = Date.UTC(2026, 11, 17, 5, 0), DEN = "2026-12-16";
  const vitez = async (env, den) => (den === DEN ? { nick: "Kapitán Kompas", score: 1650, spravne: 8, pocet: 37 } : null);
  const env = (db, jen) => Object.assign({ DB: db },
    jen !== "ig" ? { FB_PAGE_ID: "123456" } : {}, jen !== "fb" ? { IG_USER_ID: "1784" } : {}, { FB_PAGE_TOKEN: "tajny-token" });

  // 1) Bez klíčů nedělá nic, ani nesahá do databáze.
  {
    const g = graf();
    const v = await zverejniVitezeDne({ DB: null, FB_PAGE_TOKEN: "x" }, RANO, vitez, g.f);
    kontrola(v.stav === "vypnuto" && g.pozadavky.length === 0, "bez čísla stránky ani Instagramu se něco poslalo", v.stav);
  }
  // 2) Před osmou se neposílá.
  {
    const db = databaze(), g = graf();
    const v = await zverejniVitezeDne(env(db), BRZY, vitez, g.f);
    kontrola(v.stav === "brzy" && g.pozadavky.length === 0, "příspěvek odešel před osmou ráno", v.stav);
  }
  // 3) Ráno odejde na každý kanál právě jeden příspěvek, i když budík běží každou minutu.
  {
    const db = databaze(), g = graf();
    const a = await zverejniVitezeDne(env(db), RANO, vitez, g.f);
    const b = await zverejniVitezeDne(env(db), RANO + 60000, vitez, g.f);
    const c = await zverejniVitezeDne(env(db), RANO + 5 * 3600000, vitez, g.f);
    kontrola(a.stav === "zverejneno" && g.kolik("photos") === 1 && g.kolik("media") === 1 && g.kolik("media_publish") === 1,
      "vítěz se nezveřejnil na obou sítích, nebo odešel víckrát", JSON.stringify(a));
    kontrola(b.stav === "hotovo-uz" && c.stav === "hotovo-uz" && g.pozadavky.length === 3, "další spuštění budíku poslalo příspěvek znovu");
    kontrola(db.radek(DEN, "fb").post_id === "123456_9" && db.radek(DEN, "ig").post_id === "ig-77", "čísla příspěvků se neuložila");
    const fb = g.pozadavky.find(p => p.cast === "photos"), ig = g.pozadavky.find(p => p.cast === "media"),
      pub = g.pozadavky.find(p => p.cast === "media_publish");
    kontrola(fb.url === "https://graph.facebook.com/123456/photos", "Facebook jde jinam než na fotky stránky", fb.url);
    kontrola(ig.url === "https://graph.facebook.com/1784/media" && pub.telo.creation_id === "kontejner-1",
      "Instagram nejde přes kontejner a jeho zveřejnění", ig.url);
    kontrola(fb.telo.url === "https://cestokviz.cz" + OBRAZEK && ig.telo.image_url === fb.telo.url && fb.telo.access_token === "tajny-token",
      "chybí token nebo veřejná adresa obrázku", fb.telo.url);
    kontrola(/Kapitán Kompas/.test(fb.telo.caption) && /16\. prosince/.test(fb.telo.caption) && /8 z 10/.test(fb.telo.caption),
      "text příspěvku nemá přezdívku, datum nebo výsledek", fb.telo.caption);
    kontrola(/#cestokviz/.test(ig.telo.caption) && /v profilu/.test(ig.telo.caption) && !/#/.test(fb.telo.caption),
      "Instagram nemá štítky a odkaz v profilu, nebo je má i Facebook");
  }
  // 4) Obrázek má poměr, který Instagram přijme (4:5 až 1,91:1).
  {
    const sharp = (() => { try { return require("sharp"); } catch (e) { return null; } })();
    if (sharp) {
      const m = await sharp(require("path").join(__dirname, "..", OBRAZEK)).metadata();
      const p = m.width / m.height;
      kontrola(p >= 0.8 && p <= 1.91 && m.width >= 320 && m.format === "jpeg", "obrázek vítěze Instagram odmítne (poměr, šířka nebo formát)", m.width + "×" + m.height);
    }
  }
  // 5) Text nikdy neprozradí počet hráčů a nic nezůstane jako {zástupka}.
  for (let d = 1; d <= 10; d++) {
    const den = "2026-12-" + String(d).padStart(2, "0");
    for (const k of ["fb", "ig"]) {
      const t = textPrispevku(den, { nick: "Lenka", spravne: 7, pocet: 37 }, k);
      kontrola(!/\{|\}/.test(t) && !/37/.test(t) && !/hráč[ůi]/.test(t.replace("hráči Lenka", "")),
        "text příspěvku prozrazuje počet hráčů nebo má nedosazenou zástupku", t);
    }
  }
  // 6) Den bez vítěze: nic se nepošle a nic se nezamkne (vítěz může přibýt jen do 00:30).
  {
    const db = databaze(), g = graf();
    const v = await zverejniVitezeDne(env(db), RANO, async () => null, g.f);
    kontrola(v.stav === "bez-viteze" && g.pozadavky.length === 0 && db.pocet() === 0, "bez vítěze se něco poslalo nebo zamklo");
  }
  // 7) Chyba jedné sítě: uloží se, druhá síť proběhne, opakuje se po pauze a nejvýš třikrát.
  {
    const db = databaze(), g = graf({ media: "účet není firemní" });
    const a = await zverejniVitezeDne(env(db), RANO, vitez, g.f);
    kontrola(a.kanaly.fb.stav === "zverejneno" && a.kanaly.ig.stav === "chyba" && /firemní/.test(db.radek(DEN, "ig").chyba),
      "chyba Instagramu zablokovala Facebook, nebo se neuložila", JSON.stringify(a.kanaly));
    kontrola(g.kolik("media_publish") === 0, "po neúspěšném kontejneru se Instagram přesto zveřejňoval");
    const hned = await zverejniVitezeDne(env(db), RANO + 60000, vitez, g.f);
    kontrola(hned.stav === "hotovo-uz" && g.kolik("media") === 1, "po chybě se zkouší hned další minutu");
    let t = RANO;
    for (let i = 0; i < 5; i++) { t += OPAKOVANI_MS + 1000; await zverejniVitezeDne(env(db), t, vitez, g.f); }
    kontrola(g.kolik("media") === 3 && g.kolik("photos") === 1, "nepovedený příspěvek se zkoušel jinak než třikrát", g.kolik("media"));
  }
  // 8) Jen jeden kanál zapnutý: druhý se nezkouší.
  {
    const db = databaze(), g = graf();
    await zverejniVitezeDne(env(db, "fb"), RANO, vitez, g.f);
    kontrola(g.kolik("photos") === 1 && g.kolik("media") === 0 && db.pocet() === 1, "s klíči jen pro Facebook se zkoušel i Instagram");
  }
  // 9) Výpadek sítě nesmí shodit budík.
  {
    const db = databaze();
    const v = await zverejniVitezeDne(env(db), RANO, vitez, async () => { throw new Error("síť nejede"); });
    kontrola(v.stav === "chyba" && /síť nejede/.test(v.kanaly.fb.chyba), "výpadek sítě shodil zveřejnění", v.stav);
  }
  // 10) Budík volá zveřejnění a chyba jedné části neshodí druhou.
  {
    const src = require("fs").readFileSync(require("path").join(__dirname, "..", "push-worker", "index.js"), "utf8");
    kontrola(/zverejniVitezeDne\(env, now\)/.test(src) && (src.match(/\.catch\(/g) || []).length >= 2,
      "budík nevolá zveřejnění vítěze, nebo chyba jedné části shodí druhou");
  }

  console.log("\n" + (chyb ? "NEPROŠLO: " + chyb + " chyb, " + ok + " v pořádku" : "VŠE V POŘÁDKU: " + ok + " kontrol"));
  process.exit(chyb ? 1 : 0);
})();
