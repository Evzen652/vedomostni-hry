"use strict";
/* Service worker Cestokvízu.
 *
 * PROČ VŮBEC: appka se roky popisovala jako „offline-first", ale v prohlížeči offline
 * NIKDY nefungovala — service worker ani manifest neexistovaly (CLAUDE.md 2026-08-28).
 * „Offline" tu odjakživa znamenalo *soběstačná* (žádná runtime volání cizích API), ne
 * *bez připojení*. Tohle je první verze, která to slovo naplňuje doopravdy, a zároveň
 * podmínka pro zabalení do Google Play.
 *
 * ZÁSADA, KTERÁ TU VÁŽÍ NEJVÍC: špatně napsaný service worker umí appku zamrazit na
 * staré verzi a hráč se z toho sám nedostane — smazat cache přes nastavení prohlížeče
 * nikoho nenapadne. Proto je tu všechno postavené tak, aby se to samo spravilo:
 *
 *   - Skořápka (HTML, JS, CSS, malé JSONy) jede „SÍŤ NEJDŘÍV" (od 2026-12-08, v4): vždy
 *     se zeptá serveru (304 přes ETag je levné) a ze cache podá jen bez připojení nebo
 *     když síť neodpoví do 4 s. Po nasazení tedy hráč dostane nový kód HNED při prvním
 *     otevření. Do v3 tu bylo „stale-while-revalidate" — podalo starou verzi a novou až
 *     napříště, a 8. 12. nová verze naskočila dokonce až na TŘETÍ načtení, což je u kvízu
 *     s pevným časem nepřijatelné (hráč: „ať se to načte hned"). Pojistka proti
 *     zamrznutí tím zůstává: o verzi rozhoduje server, ne cache.
 *   - Obrázky a data otázek jedou „cache-first" — jsou velké a mění se zřídka, takže
 *     stahovat je znovu při každém zobrazení by na mobilních datech bylo drahé.
 *     ⚠ PLATÍ SE ZA TO TÍMHLE: když se přegeneruje ILUSTRACE (a to se u tohohle projektu
 *     děje po dávkách), hráč s naplněnou cache uvidí starou, dokud se nezvýší `VERZE`.
 *     Při nasazení dávky obrázků se tedy MUSÍ zvednout `VERZE` níž.
 *   - `/api/` se necachuje VŮBEC. Online hra na něm stojí a odpovědi jsou vázané na
 *     přihlášeného hráče — cache by tu mohla podat cizí data nebo rozbitou partii.
 *
 * `skipWaiting()` se OD v4 VOLÁ (do v3 schválně ne — „vyměnit skripty pod rozehranou
 * hrou"). Ta obava se ukázala jako planá: přepnutí service workeru nemění kód, který
 * už v otevřené stránce běží, mění jen to, kdo obsluhuje DALŠÍ požadavky. Naopak bez něj
 * nová verze čekala, až hráč zavře VŠECHNY karty — a na telefonu karta Cestokvízu
 * zůstává otevřená dny, takže by stará „stale" verze vydržela neomezeně dlouho.
 * `hra.html` po převzetí stránku jednou znovu načte (jen krátce po otevření, viz tam).
 */

// Zvedni při nasazení, které mění obrázky (cache-first). Staré cache se pak samy smažou.
// Skořápka VERZI nepotřebuje — jde ze sítě (v4).
// v3 (2026-12-07): revalidace skořápky bez HTTP cache.
// v4 (2026-12-08): skořápka ze sítě nejdřív, skipWaiting, zápis do cache přes waitUntil.
const VERZE = "v6";

const C_SKORAPKA = "cestokviz-skorapka-" + VERZE;
const C_TRVALE = "cestokviz-trvale-" + VERZE;
const C_OBRAZKY = "cestokviz-obrazky-" + VERZE;
const NASE_CACHE = [C_SKORAPKA, C_TRVALE, C_OBRAZKY];

// Strop pro ilustrace k otázkám. Fond má přes 3 700 obrázků po ~220 kB, tedy skoro
// 800 MB — uložit všechno nejde. 300 kusů je ~66 MB, což pokryje stovky odehraných
// otázek a na telefonu to není nezdvořilé.
const STROP_OBRAZKU = 300;

// Soubory, bez kterých se appka nerozběhne. Ověřeno, že všechny existují; kdyby se
// seznam rozešel s realitou, `npm run validate` to nahlásí jako chybu.
const SKORAPKA = [
  "/hra",
  "/quiz.css",
  "/quiz.js",
  "/online.js",
  "/kviz.js",
  "/i18n.js",
  "/i18n/ui-sk.js",
  "/i18n/ui-pl.js",
  "/i18n/ui-de.js",
  "/i18n/ui-en.js",
  "/i18n/ui-es.js",
  "/manifest.json",
  "/assets/three.min.js",
  "/assets/fonts/nunito-latin.woff2",
  "/assets/fonts/nunito-latin-ext.woff2",
  "/assets/logo.jpg",
  "/assets/earth.jpg",
  "/assets/icon-192.png",
  "/data/fondy.json",
  "/data/questions-index.json",
  "/data/konflikty.json",
  "/data/bez-ilustrace.json",
];

self.addEventListener("install", (e) => {
  e.waitUntil((async () => {
    const cache = await caches.open(C_SKORAPKA);
    // Záměrně po jednom, ne `addAll`: ten při JEDINÉM nedostupném souboru odmítne celou
    // instalaci a appka zůstane bez service workeru úplně. Radši neúplná cache než žádná.
    await Promise.all(SKORAPKA.map(u =>
      cache.add(new Request(u, { cache: "reload" })).catch(err =>
        console.warn("[sw] nepodařilo se předcachovat " + u, err))));
    // Převzít stránky hned, nečekat na zavření všech karet (viz hlavička).
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", (e) => {
  e.waitUntil((async () => {
    for (const jmeno of await caches.keys()) {
      if (jmeno.startsWith("cestokviz-") && !NASE_CACHE.includes(jmeno)) await caches.delete(jmeno);
    }
    // Převezme i karty, které se načetly ještě bez service workeru — jinak by první
    // návštěva po instalaci zůstala neobsloužená a offline by fungovalo až napodruhé.
    await self.clients.claim();
  })());
});

// Uloží jen to, co je k uložení bezpečné. `type === "basic"` vyřadí odpovědi z cizích
// zdrojů a neprůhledné odpovědi, u kterých se ani nepozná, jestli vyšly.
function ulozitelna(odpoved) {
  return odpoved && odpoved.ok && odpoved.type === "basic";
}

async function omezPocet(cache, strop) {
  const klice = await cache.keys();
  if (klice.length <= strop) return;
  // Cache API vrací klíče v pořadí vložení, takže mazání od začátku je FIFO. Pravé LRU
  // by chtělo vlastní evidenci přístupů; u ilustrací to nestojí za tu složitost.
  for (const k of klice.slice(0, klice.length - strop)) await cache.delete(k);
}

// Odpověď jde do stránky HNED; uložení a úklid starých obrázků běží až potom (`e.waitUntil`).
// Dřív se čekalo na `cache.put` (celé stažení) i na `omezPocet` nad stovkami položek, a teprve
// pak se obrázek ukázal — ilustrace po odpovědi naskakovala se zpožděním (2026-12-14).
async function cacheFirst(e, jmenoCache, strop) {
  const req = e.request;
  const cache = await caches.open(jmenoCache);
  const z = await cache.match(req);
  if (z) return z;
  const odpoved = await fetch(req);
  if (ulozitelna(odpoved)) {
    const kopie = odpoved.clone();
    e.waitUntil(cache.put(req, kopie).then(() => strop && omezPocet(cache, strop)).catch(() => {}));
  }
  return odpoved;
}

// Jak dlouho se na síť čeká, než se podá uložená verze. Kvíz bez sítě stejně nepojede,
// takže tohle je pojistka pro hodně pomalou linku, ne běžná cesta.
const LIMIT_SITE_MS = 4000;

function sitNejdriv(e) {
  const req = e.request;
  // `cache: "no-cache"` je NUTNÉ, ne kosmetika (2026-12-07): Cloudflare posílá CSS/JS
  // s `max-age=14400` (4 h, nastavení zóny přebíjí i naše `_headers`), takže holé
  // `fetch(req)` podalo z HTTP cache prohlížeče zase starou verzi. Takhle se prohlížeč
  // vždy zeptá serveru; když se nic nezměnilo, vrátí se jen levné 304 (ETag).
  const sit = fetch(req, { cache: "no-cache" });
  // Zápis do cache drží service worker naživu přes waitUntil — bez toho ho prohlížeč smí
  // uspat dřív, než zápis doběhne (v3 neměla, cache pak zůstávala pozadu). Kopie odpovědi
  // se dělá HNED po příchodu, než si tělo přečte stránka (pak by clone() selhalo).
  e.waitUntil(sit.then(odpoved => {
    const kopie = ulozitelna(odpoved) ? odpoved.clone() : null;
    return kopie && caches.open(C_SKORAPKA).then(c => c.put(req, kopie));
  }).catch(() => {}));
  e.respondWith((async () => {
    const zCache = caches.open(C_SKORAPKA).then(c => c.match(req));
    const casovac = new Promise(res => setTimeout(() => res("cas"), LIMIT_SITE_MS));
    try {
      const prvni = await Promise.race([sit, casovac]);
      if (prvni !== "cas") return prvni;
      // Síť je pomalá: podej uloženou verzi, a když žádná není, počkej na síť.
      return (await zCache) || (await sit);
    } catch (_) {
      // Bez připojení: uložená verze, jinak prázdná odpověď (hra si s chybějícím
      // souborem poradí stejně jako dřív).
      return (await zCache) || new Response("", { status: 504, statusText: "offline" });
    }
  })());
}

// Oznámení ze serveru (web push, 2026-12-09, functions/_lib/push-rozesilka.js): přijde
// zašifrované, prohlížeč ho rozšifruje a tady se jen ukáže. Prohlížeče vyžadují, aby každá
// zpráva push skončila viditelným oznámením — jinak oprávnění odeberou.
self.addEventListener("push", (e) => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (x) { d = { body: e.data ? e.data.text() : "" }; }
  e.waitUntil(self.registration.showNotification(d.title || "Cestokvíz", {
    body: d.body || "", icon: "/assets/icon-192.png", badge: "/assets/icon-192.png",
    tag: d.tag || "cestokviz", renotify: true, data: { url: d.url || "/hra" },
  }));
});

// Kliknutí na oznámení (ze serveru i z kviz.js → oznameni): vrátí hráče do otevřené appky,
// a když žádná otevřená není, otevře ji.
self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  const url = (e.notification.data && e.notification.data.url) || "/hra";
  e.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((okna) => {
    for (const o of okna) if ("focus" in o) return o.focus();
    return self.clients.openWindow ? self.clients.openWindow(url) : null;
  }));
});

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // Online hra: nikdy necachovat. Odpovědi jsou vázané na přihlášeného hráče a na stav
  // konkrétní partie — podat je ze cache by znamenalo cizí data nebo rozbitou hru.
  if (url.pathname.startsWith("/api/")) return;

  // Přechod na stránku. Nejdřív síť (ať se po nasazení chytne nová verze), a když není
  // připojení, podá se uložená skořápka — jinak by hráč offline viděl chybovou stránku
  // prohlížeče místo hry.
  if (req.mode === "navigate") {
    e.respondWith((async () => {
      try {
        const odpoved = await fetch(req);
        if (ulozitelna(odpoved)) (await caches.open(C_SKORAPKA)).put(req, odpoved.clone());
        return odpoved;
      } catch (_) {
        const cache = await caches.open(C_SKORAPKA);
        return (await cache.match(req)) || (await cache.match("/hra")) ||
          new Response("Offline a hra není uložená.", { status: 503, headers: { "Content-Type": "text/plain; charset=utf-8" } });
      }
    })());
    return;
  }

  if (url.pathname.startsWith("/img/")) {
    e.respondWith(cacheFirst(e, C_OBRAZKY, STROP_OBRAZKU));
    return;
  }

  if (url.pathname.startsWith("/assets/") ||
      url.pathname.startsWith("/data/questions/") ||
      url.pathname.startsWith("/data/cards/")) {
    e.respondWith(cacheFirst(e, C_TRVALE));
    return;
  }

  sitNejdriv(e);
});
