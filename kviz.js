/* Cestokvíz — ŽIVÝ KVÍZ (2026-11-05). „Hospodský kvíz" ve dvou pevných termínech týdně.
 * Rozhodnutí a jejich důvody: CLAUDE.md, zápis 2026-11-05. Server: functions/_lib/kviz.js.
 *
 * Samostatný modul jako online.js: přebírá #qz-body. Když je AKTIVNI, quiz.js místo
 * rozcestníku otevře tenhle kvíz a ostatní režimy jsou schované (kód zůstává funkční).
 *
 * PRŮBĚH ŘÍDÍ HODINY. Celý večer je čistá funkce `starts_at` a čtyř délek (`casKola()`
 * je kopie serverové funkce), takže klient se serveru neptá, co se děje — spočítá si
 * to sám podle serverového času (`posun`) a ptá se jen ve chvíli, kdy něco potřebuje.
 * Kdo zavře a znovu otevře stránku, naskočí přesně tam, kde večer právě je.
 */
window.ZKKviz = (function () {
  "use strict";

  // PŘEPÍNAČ REŽIMU. true = appka je živý kvíz (rozcestník, sólo, párty, škola i online
  // liga se schovají). false = původní Cestokvíz. Čte ho i build (build-public.js):
  // při true se na web NENAHRÁVÁ data/questions, takže odpovědi nejsou veřejně.
  var AKTIVNI = true;

  // DENNÍ DESÍTKA (2026-12-13): true = appka je každý den nových 10 otázek, které si hráč
  // zahraje, kdy chce, i bez přihlášení. Živé večery (čekárna, kola, přestávky) zůstávají
  // v kódu funkční a vrátí se hodnotou false. Server: functions/_lib/denni.js.
  // Otázku, odhalení i rozbor kreslí tytéž funkce; denní den je pro ně „kvíz“ s jedním kolem
  // (K.denni) a jinou adresou na serveru (cesta()).
  var DENNI = true;

  // Odkaz „Nebo přezdívka a PIN“ pod přihlášením e-mailem / Googlem. Schovaný (hráč 9. 11.);
  // přihlášení PINem na serveru zůstává a formulář naskočí sám, když e-mail ani Google
  // nejsou k dispozici (jinak by se nešlo přihlásit vůbec). Návrat = true.
  var PIN_ODKAZ = false;

  // UKÁZKOVÝ „VÍTĚZ MINULÉHO KVÍZU“ (hráč 9. 11., vědomě i na webu). Ukáže se JEN dokud
  // neproběhl žádný skutečný večer; po prvním odehraném kvízu ho nahradí skutečné výsledky
  // ze serveru. Pozor: skok z 68 hráčů na skutečný počet bude vidět. Vypnutí = null.
  var UKAZKOVY_VITEZ ={ vitez: { nick: "Hanzelka & Zikmund", score: 6240 }, pocet: 68 };

  var API = "/api";
  var TOKEN_KEY = "zk_online_token";
  var body = null;
  var posun = 0;            // serverový čas − můj čas
  var K = null;             // aktuální kvíz
  var data = null;          // poslední odpověď GET /kviz
  var casovace = [];
  var stav = {};            // co je právě na obrazovce (faze, n)

  // ------------------------------------------------------------------ pomocníci
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function velke(s) { s = String(s || ""); return s.charAt(0).toUpperCase() + s.slice(1); }
  // Malovaná šipka — kopie handArrowSvg z quiz.js (CLAUDE.md: plochý glyf šipky v UI nikdy).
  function handArrowSvg(flip) {
    var f = flip ? ";transform:scaleX(-1)" : "";
    return '<svg style="width:1.5em;height:.95em;vertical-align:-.15em;display:inline-block' + f + '" viewBox="0 0 40 24" fill="none">' +
      '<path d="M2.5 13c9-3.4 21-2.6 29-2" stroke="currentColor" stroke-width="3.2" stroke-linecap="round"/>' +
      '<path d="M23.5 4.5c3.5 2.4 6.7 4.4 10 6.4-3.4 2.2-7 4-10.8 6.4" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  }
  var ICO_STAR = '<img src="assets/ico-star.png" alt="" style="width:1em;height:1em;vertical-align:-0.14em;flex:none;display:inline-block">';
  function say(t) {
    var el = document.getElementById("qz-host-bubble");
    if (el) { el.textContent = t || ""; el.style.display = t ? "" : "none"; }
  }
  function ted() { return Date.now() + posun; }
  // Jazyk otázek a odhalení (i18n 2026-12-09): server vrátí přeložený text, česky beze změny.
  function jazykParam() { return "?lang=" + encodeURIComponent(ZKJazyk.jazyk()); }
  // „Více o Bajkalu“: téma (about) je v datech ve tvaru, který se do věty hodí.
  function viceO(about) { return about ? T("Více o {tema}", { tema: esc(about) }) : T("Více o tom"); }
  // Vysvětlení s víc řádky (hádanky s výběrem z více možností: jedna věc na obrázku = jeden řádek)
  // se kreslí jako odrážky, hráč 16. 12.: „ideálně v bodech“. Jednořádkové zůstává odstavcem.
  function vysvetleni(text, trida) {
    var radky = String(text || "").split("\n").filter(function (r) { return r.trim(); });
    if (radky.length < 2) return '<p class="' + trida + '">' + esc(text || "") + "</p>";
    return '<ul class="' + trida + ' kz-odrazky">' + radky.map(function (r) { return "<li>" + esc(r) + "</li>"; }).join("") + "</ul>";
  }
  function token() { try { return localStorage.getItem(TOKEN_KEY); } catch (e) { return null; } }
  // Číslo hosta: podle něj server pozná výsledek hráče bez profilu. Vzniká až kliknutím na
  // Hrát, ne při návštěvě, a po přihlášení server jeho dny přepíše na profil.
  var hostVPameti = null;
  function host(zaloz) {
    var h = hostVPameti;
    try { h = localStorage.getItem("dn_host") || h; } catch (e) {}
    if (!h && zaloz) {
      h = Array.prototype.map.call(crypto.getRandomValues(new Uint8Array(16)), function (b) { return ("0" + b.toString(16)).slice(-2); }).join("");
      ulozHosta(h);
    }
    return h;
  }
  function ulozHosta(h) { hostVPameti = h; try { localStorage.setItem("dn_host", h); } catch (e) {} }
  function cesta() { return (K.denni ? "/denni/" : "/kviz/") + K.id; }

  function req(path, opts) {
    opts = opts || {};
    var h = { "content-type": "application/json" };
    var t = token();
    if (t) h.authorization = "Bearer " + t;
    if (DENNI && host()) h["x-host"] = host();
    // `limit_ms`: na mrtvém spojení umí fetch viset desítky vteřin, po limitu se vzdá jako výpadek.
    var ac = opts.limit_ms && window.AbortController ? new AbortController() : null;
    if (ac) setTimeout(function () { ac.abort(); }, opts.limit_ms);
    return fetch(API + path, { method: opts.method || "GET", headers: h, body: opts.body ? JSON.stringify(opts.body) : undefined, signal: ac ? ac.signal : undefined })
      .then(function (r) {
        return r.json().catch(function () { return null; }).then(function (b) {
          if (b && typeof b.server_now === "number") posun = b.server_now - Date.now();
          return { status: r.status, body: b };
        });
      }, function () { return { status: 0, body: null }; });
  }

  function zastav() { casovace.forEach(function (t) { clearTimeout(t); clearInterval(t); }); casovace = []; zavriLupu(); }
  function za(ms, fn) { casovace.push(setTimeout(fn, Math.max(0, ms))); }
  function kazdych(ms, fn) { casovace.push(setInterval(fn, ms)); }
  function pripojeno(el) { return el && el.isConnected; }

  // ------------------------------------------------------------------ upozornění (2026-12-09)
  // Hráč po prvním večeru: „nic mě neupozornilo, že hra začíná… že je další kolo“. Bez serveru:
  // zvonek (tón se generuje přes Web Audio, žádný soubor), vibrace, blikající titulek záložky
  // a systémové oznámení, když je stránka na pozadí. FUNGUJE JEN S OTEVŘENOU STRÁNKOU (klidně
  // v jiné záložce). Zavřenou appku by probudilo až push ze serveru. Prohlížeč smí časovače
  // skryté záložky zpomalit až na jednou za minutu, takže oznámení může přijít o chvíli později.
  var zvukCtx = null;
  function odemkniZvuk() {
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!zvukCtx && AC) zvukCtx = new AC();
      if (zvukCtx && zvukCtx.state === "suspended") zvukCtx.resume();
    } catch (e) { /* bez zvuku */ }
  }
  // Prohlížeč pustí zvuk až po gestu hráče: kontext se odemkne prvním kliknutím kamkoli.
  document.addEventListener("pointerdown", odemkniZvuk, true);
  document.addEventListener("keydown", odemkniZvuk, true);

  function zvonek() {
    if (!zvukCtx || zvukCtx.state !== "running") return;
    var t = zvukCtx.currentTime;
    // Dva tóny nahoru (G5 → C6), krátké a měkké: ozve se, ale nelekne.
    [[784, 0], [1047, 0.18]].forEach(function (x) {
      var o = zvukCtx.createOscillator(), g = zvukCtx.createGain();
      o.type = "sine";
      o.frequency.value = x[0];
      g.gain.setValueAtTime(0.0001, t + x[1]);
      g.gain.exponentialRampToValueAtTime(0.25, t + x[1] + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + x[1] + 0.9);
      o.connect(g); g.connect(zvukCtx.destination);
      o.start(t + x[1]); o.stop(t + x[1] + 1);
    });
  }

  var puvodniTitulek = null, blikani = null;
  function blikejTitulek(text) {
    if (!document.hidden) return;
    if (puvodniTitulek == null) puvodniTitulek = document.title;
    clearInterval(blikani);
    var s = true;
    document.title = text;
    blikani = setInterval(function () { s = !s; document.title = s ? text : puvodniTitulek; }, 1000);
  }
  document.addEventListener("visibilitychange", function () {
    if (document.hidden || puvodniTitulek == null) return;
    clearInterval(blikani); blikani = null;
    document.title = puvodniTitulek; puvodniTitulek = null;
  });

  function lzeOznamovat() { return "Notification" in window; }
  function oznameni(nadpis, text) {
    if (!lzeOznamovat() || Notification.permission !== "granted" || !document.hidden) return;
    var volby = { body: text, icon: "assets/icon-192.png", tag: "cestokviz", renotify: true };
    // Android Chrome `new Notification` nepustí (TypeError), chce oznámení přes service worker;
    // kliknutí na něj obslouží sw.js (notificationclick → zpátky do appky).
    if (navigator.serviceWorker && navigator.serviceWorker.controller) {
      navigator.serviceWorker.ready.then(function (r) { return r.showNotification(nadpis, volby); }).catch(function () {});
      return;
    }
    try {
      var n = new Notification(nadpis, volby);
      n.onclick = function () { window.focus(); n.close(); };
    } catch (e) { /* bez oznámení */ }
  }

  // Vypínač upozornění (2026-12-10, persony: „kdo mi chce psát na zavřený telefon, ať mi ukáže,
  // jak ho zastavím“). Platí pro zvonek, vibraci, oznámení i odběr ze serveru, pamatuje se
  // v zařízení. Povolení v prohlížeči se tím nemění (to stránka vzít zpět neumí).
  function vypnuto() { try { return localStorage.getItem("kz_upozorneni_vyp") === "1"; } catch (e) { return false; } }
  function upozorni(nadpis, text) {
    if (vypnuto()) return;
    zvonek();
    try { if (navigator.vibrate) navigator.vibrate([180, 90, 180]); } catch (e) {}
    blikejTitulek(nadpis);
    oznameni(nadpis, text);
  }

  // ODBĚR OZNÁMENÍ ZE SERVERU (web push, 2026-12-09): dorazí i se zavřenou appkou a zamčeným
  // telefonem — 15 minut před večerem a při startu (functions/_lib/push-rozesilka.js). Jen pro
  // přihlášeného hráče, s povolenými oznámeními a když server má klíče (GET /kviz → push_klic).
  // Na iPhonu jen u appky přidané na plochu (iOS 16.4+): jinde Safari PushManager nemá.
  function pushJde() {
    return !!(data && data.push_klic && data.ja && lzeOznamovat() && "serviceWorker" in navigator && "PushManager" in window);
  }
  function klicZB64u(t) {
    t = t.replace(/-/g, "+").replace(/_/g, "/");
    var bin = atob(t + "===".slice((t.length + 3) % 4)), out = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }
  function stejnyKlic(buf, klic) {
    if (!buf) return false;
    var a = new Uint8Array(buf);
    if (a.length !== klic.length) return false;
    for (var i = 0; i < a.length; i++) if (a[i] !== klic[i]) return false;
    return true;
  }
  var odberHotov = false;
  function prihlasOdber() {
    if (odberHotov || vypnuto() || !pushJde() || Notification.permission !== "granted") return;
    odberHotov = true;
    var klic = klicZB64u(data.push_klic);
    navigator.serviceWorker.ready.then(function (reg) {
      return reg.pushManager.getSubscription().then(function (s) {
        // Odběr vázaný na jiný klíč (výměna klíčů VAPID) by push služba odmítla → znovu.
        if (s && s.options && s.options.applicationServerKey && !stejnyKlic(s.options.applicationServerKey, klic)) {
          return s.unsubscribe().then(function () { return null; });
        }
        return s;
      }).then(function (s) {
        return s || reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: klic });
      });
    }).then(function (s) {
      return req("/push/odber", { method: "POST", body: { subscription: s.toJSON(), lang: ZKJazyk.jazyk() } });
    }).catch(function () { odberHotov = false; });
  }
  function zrusOdber() {
    odberHotov = false;
    if (!("serviceWorker" in navigator) || !("PushManager" in window)) return;
    navigator.serviceWorker.getRegistration().then(function (reg) {
      return reg && reg.pushManager.getSubscription();
    }).then(function (s) {
      if (!s) return;
      return req("/push/odber", { method: "DELETE", body: { endpoint: s.endpoint } }).then(function () { return s.unsubscribe(); });
    }).catch(function () {});
  }
  function iphoneBezPlochy() {
    return /iPhone|iPad|iPod/.test(navigator.userAgent) && !navigator.standalone && !("PushManager" in window);
  }

  // Řádek pod čekárnou, přestávkou a přihláškou: nabídne zapnout oznámení. Klik zároveň
  // odemkne zvuk a hned ho přehraje, ať hráč ví, co uslyší.
  function upozorneniHtml() {
    if (vypnuto()) return '<div class="kz-upozorneni" id="kz-upozorneni"><p class="kz-tichy">' + T("Upozornění jsou vypnutá.") + "</p>" +
      '<button type="button" class="kz-pinodkaz" id="kz-upozorneni-zap">' + T("Zapnout upozornění") + "</button></div>";
    var p = lzeOznamovat() ? Notification.permission : "nelze";
    // Po posledním kole už žádné kolo nezačne, zvonek zve na vyhlášení.
    var naVyhlaseni = stav.faze === "hotovo" && stav.posledni;
    var obsah = p === "granted"
      ? '<p class="kz-tichy">' + (pushJde() && !(K && ted() >= K.starts_at)
          ? T("Upozornění jsou zapnutá. Ozveme se 15 minut před začátkem a při startu, i když budeš mít appku zavřenou.")
          : naVyhlaseni ? T("Upozornění jsou zapnutá. Až začne vyhlášení, ozve se zvonek, i když budeš v jiné záložce.")
          : T("Upozornění jsou zapnutá. Až začne kolo, ozve se zvonek, i když budeš v jiné záložce.")) + "</p>"
      : p === "default"
        ? '<button class="qz-more" id="kz-upozornit">' + T("Upozornit mě, až to začne") + "</button>"
        : '<p class="kz-tichy">' + (naVyhlaseni ? T("Nech stránku otevřenou a zapni zvuk. Až začne vyhlášení, ozve se zvonek.")
          : T("Nech stránku otevřenou a zapni zvuk. Až začne kolo, ozve se zvonek.")) + "</p>";
    if (p !== "default") obsah += '<button type="button" class="kz-pinodkaz" id="kz-upozorneni-vyp">' + T("Vypnout upozornění") + "</button>";
    if (iphoneBezPlochy()) obsah += '<p class="kz-tichy">' + T("Na iPhonu si přidej Cestokvíz na plochu: Sdílet a pak Přidat na plochu. Pak ti dáme vědět, i když bude appka zavřená.") + "</p>";
    return '<div class="kz-upozorneni" id="kz-upozorneni">' + obsah + "</div>";
  }
  function zapojUpozorneni() {
    var prekresli = function () {
      var el = body.querySelector("#kz-upozorneni");
      if (pripojeno(el)) { el.outerHTML = upozorneniHtml(); zapojUpozorneni(); }
    };
    var vyp = body && body.querySelector("#kz-upozorneni-vyp");
    if (vyp) vyp.addEventListener("click", function () {
      try { localStorage.setItem("kz_upozorneni_vyp", "1"); } catch (e) {}
      zrusOdber();
      prekresli();
    });
    var zap = body && body.querySelector("#kz-upozorneni-zap");
    if (zap) zap.addEventListener("click", function () {
      try { localStorage.removeItem("kz_upozorneni_vyp"); } catch (e) {}
      odemkniZvuk();
      if (lzeOznamovat() && Notification.permission === "granted") { prihlasOdber(); zvonek(); }
      prekresli();
    });
    var b = body && body.querySelector("#kz-upozornit");
    if (!b) return;
    b.addEventListener("click", function () {
      odemkniZvuk();
      zvonek();
      var hotovo = function () {
        prihlasOdber();
        var el = body.querySelector("#kz-upozorneni");
        if (pripojeno(el)) { el.outerHTML = upozorneniHtml(); zapojUpozorneni(); }
      };
      try {
        var r = Notification.requestPermission(hotovo);
        if (r && r.then) r.then(hotovo);
      } catch (e) { hotovo(); }
    });
  }

  // Zdroj registrace z odkazu (`?zdroj=fb-streda`) — vyhodnocení reklamy bez pixelu.
  function zdroj() {
    try {
      var z = new URLSearchParams(location.search).get("zdroj");
      if (z) sessionStorage.setItem("ck_zdroj", z);
      return sessionStorage.getItem("ck_zdroj") || null;
    } catch (e) { return null; }
  }

  // ------------------------------------------------------------------ čas a datum
  // KOPIE serverových okno() a kolo() (functions/_lib/kviz.js). Změníš-li jednu, změň obě.
  // Kolo má pevné okno; uvnitř něj jde hráč vlastním tempem (2026-12-09).
  var TOLERANCE_MS = 1500;
  function oknoKola(k) { return k.na_kolo * (k.limit_s + k.odhaleni_s) * 1000; }
  function minutKola(k) { return Math.max(1, Math.round(oknoKola(k) / 60000)); }
  function casKola(k, i) {
    var od = k.starts_at + i * (oknoKola(k) + k.prestavka_s * 1000);
    return { od: od, do: od + oknoKola(k) };
  }
  // Formátovače se tvoří AŽ PŘI VOLÁNÍ (i18n 2026-12-09): jazyk se nastaví po načtení dat
  // ze serveru a hráč ho může přepnout. Čech vidí pražský čas, cizinec svůj místní
  // (ZKJazyk.pasmo() je pak undefined = místní čas prohlížeče).
  function cesky() { return ZKJazyk.jazyk() === "cs"; }
  function fmt(volby) {
    return new Intl.DateTimeFormat(ZKJazyk.locale(), Object.assign({ timeZone: ZKJazyk.pasmo() }, volby));
  }
  // „ve 20:00“, ale „v 19:00“: před číslem, které se čte od dva-/tři-/čtyř-/dvanáct-…
  // (2, 3, 4, 12, 13, 14, 20–24), je vokalizované „ve“. Hráč 9. 11. — „v 20:00“ zní cize.
  function vCas(cas) {
    var h = parseInt(cas, 10);
    return ([2, 3, 4, 12, 13, 14, 20, 21, 22, 23, 24].indexOf(h) >= 0 ? "ve " : "v ") + cas;
  }
  // Předložka u času: česky vCas(), ostatní jazyky celou frází přes slovník.
  function uCasu(cas) { return cesky() ? vCas(cas) : T("ve {cas}", { cas: cas }); }
  function kdy(ms) {
    var d = new Date(ms);
    return velke(fmt({ weekday: "long", day: "numeric", month: "long" }).format(d)) + " " +
      uCasu(fmt({ hour: "numeric", minute: "2-digit" }).format(d));
  }
  var DNY = ["neděli", "pondělí", "úterý", "středu", "čtvrtek", "pátek", "sobotu"];

  // Pražský posun proti UTC v daném okamžiku (ms) — přes formatToParts, protože Intl
  // posun přímo nevydá a letní/zimní čas se mění.
  function posunPrahy(ms) {
    var g = {};
    new Intl.DateTimeFormat("en-US", { timeZone: "Europe/Prague", hourCycle: "h23", year: "numeric", month: "numeric",
      day: "numeric", hour: "numeric", minute: "numeric", second: "numeric", weekday: "short" })
      .formatToParts(new Date(ms)).forEach(function (p) { g[p.type] = p.value; });
    var jakoUtc = Date.UTC(+g.year, +g.month - 1, +g.day, +g.hour % 24, +g.minute, +g.second);
    return { posun: jakoUtc - (ms - ms % 1000), g: g };
  }
  // Nejbližší skutečný okamžik termínu {den, hod, min} zadaného v pražském čase.
  function pristiOkamzik(x) {
    var nyni = ted();
    for (var i = 0; i <= 7; i++) {
      var p = posunPrahy(nyni + i * 86400000).g;
      if (["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(p.weekday) !== x.den) continue;
      var odhad = Date.UTC(+p.year, +p.month - 1, +p.day, x.hod, x.min || 0);
      var ms = odhad - posunPrahy(odhad).posun;
      if (ms > nyni) return ms;
    }
    return nyni;
  }
  function terminyText(t) {
    t = t || [];
    if (!cesky()) {
      // Cizinec vidí den a čas ve SVÉM pásmu (Londýňan neděli 19:00, ne 20:00).
      var oka = t.map(pristiOkamzik);
      var dny = oka.map(function (ms) { return new Intl.DateTimeFormat(ZKJazyk.locale(), { weekday: "long" }).format(new Date(ms)); });
      var casy2 = oka.map(function (ms) { return new Intl.DateTimeFormat(ZKJazyk.locale(), { hour: "numeric", minute: "2-digit" }).format(new Date(ms)); });
      var seznam = function (a) {
        try { return new Intl.ListFormat(ZKJazyk.locale(), { type: "conjunction" }).format(a); } catch (e) { return a.join(", "); }
      };
      if (t.length > 1 && casy2.every(function (c) { return c === casy2[0]; })) {
        return T("{dny} ve {cas}", { dny: seznam(dny), cas: casy2[0] });
      }
      return seznam(dny.map(function (d, i) { return T("{den} ve {cas}", { den: d, cas: casy2[i] }); }));
    }
    var cas = function (x) { return x.hod + ":" + String(x.min || 0).padStart(2, "0"); };
    // Stejný čas u všech termínů se řekne jednou: „neděli a středu ve 20:00“.
    if (t.length > 1 && t.every(function (x) { return cas(x) === cas(t[0]); })) {
      return t.map(function (x) { return DNY[x.den]; }).join(" a ") + " " + vCas(cas(t[0]));
    }
    return t.map(function (x) { return DNY[x.den] + " " + vCas(cas(x)); }).join(" a ");
  }
  // Stav večera na kartě úvodu (2026-12-10): u běžícího večera stálo celou dobu „Začínáme“.
  function stavVecera(k) {
    var t = ted();
    if (t < k.starts_at) return odpocetText(k.starts_at - t);
    for (var i = 0; i < k.kol; i++) {
      var c = casKola(k, i);
      if (t < c.od) return T("Přestávka, {kolo}. kolo začne za {cas}", { kolo: i + 1, cas: hodiny(c.od - t) });
      if (t < c.do) return T("Běží {kolo}. kolo", { kolo: i + 1 });
    }
    return T("Vyhlašujeme výsledky");
  }
  function odpocetText(ms) {
    if (ms <= 0) return T("Začínáme");
    var s = Math.floor(ms / 1000), d = Math.floor(s / 86400), h = Math.floor(s % 86400 / 3600), m = Math.floor(s % 3600 / 60);
    if (d >= 1) return h
      ? T("Za {dny} a {hodiny}", { dny: N(d, "{n} den", "{n} dny", "{n} dní"), hodiny: N(h, "{n} hodinu", "{n} hodiny", "{n} hodin") })
      : N(d, "Za {n} den", "Za {n} dny", "Za {n} dní");
    if (h >= 1) return m
      ? T("Za {hodiny} a {minuty}", { hodiny: N(h, "{n} hodinu", "{n} hodiny", "{n} hodin"), minuty: N(m, "{n} minutu", "{n} minuty", "{n} minut") })
      : N(h, "Za {n} hodinu", "Za {n} hodiny", "Za {n} hodin");
    var sek = s % 60;
    return T("Za {cas}", { cas: m + ":" + String(sek).padStart(2, "0") });
  }
  function hodiny(ms) { var s = Math.max(0, Math.ceil(ms / 1000)); return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0"); }

  // ------------------------------------------------------------------ vstup
  function open() {
    body = document.getElementById("qz-body");
    zastav();
    zdroj();
    hlidejNavrat();
    var n = zpracujNavrat();
    if (n && n.novy) return dokoncitProfil(n.novy, null);
    if (n && n.odkaz) return overOdkaz(n.odkaz);
    nacti();
  }

  // ------------------------------------------------------------------ přihlášení (2026-11-06)
  // Výsledek přihlášení přes Google i odkaz z e-mailu přichází ve FRAGMENTU adresy (#…),
  // viz functions/_lib/prihlaseni.js. Fragment se hned smaže, ať token nezůstane
  // v historii ani v záložce.
  var hlaskaPrihlaseni = "";
  // Právě proběhlo přihlášení: "zpet" (známý profil) nebo "novy". Po načtení ukáže vitejOkno().
  var cerstve = "";
  // Funkce, ne konstanta: T() se musí zavolat až po nastavení jazyka.
  function chybaPrihlaseni(kod) {
    return {
      zruseno: T("Přihlášení se nedokončilo. Zkus to znovu, nebo jinou cestou."),
      vyprselo: T("Přihlášení vypršelo. Zkus to prosím znovu."),
      google: T("Google přihlášení nepotvrdil. Zkus to prosím znovu."),
      facebook: T("Facebook přihlášení nepotvrdil. Zkus to prosím znovu."),
      nenastaveno: T("Tahle cesta přihlášení zatím není v provozu."),
    }[kod];
  }
  function ulozToken(t) { try { localStorage.setItem(TOKEN_KEY, t); } catch (e) {} }
  function zpracujNavrat() {
    var m = location.hash.match(/^#(prihlasen|novy|odkaz|prihlaseni-chyba)=([^&]+)$/);
    if (!m) return null;
    try { history.replaceState(null, "", location.pathname + location.search); } catch (e) {}
    var hodnota = decodeURIComponent(m[2]);
    if (m[1] === "prihlasen") { ulozToken(hodnota); cerstve = "zpet"; return null; }
    if (m[1] === "odkaz" && hodnota.indexOf(".") > 0) {
      // Odkaz z e-mailu otevřený v jiném prohlížeči, než kde hráč hrál (typicky uvnitř
      // Facebooku): nese číslo hosta, ať se dnešní výsledek neztratí.
      var h = hodnota.split(".");
      hodnota = h[0];
      if (/^[0-9a-f]{32}$/.test(h[1])) { ulozHosta(h[1]); chceHrat(true); }
    }
    if (m[1] === "prihlaseni-chyba") {
      // Jazyk se nastaví až po GET /kviz, proto se hláška přeloží až při zobrazení.
      hlaskaPrihlaseni = function () { return chybaPrihlaseni(hodnota) || T("Přihlášení se nepovedlo."); };
      return null;
    }
    return m[1] === "novy" ? { novy: hodnota } : { odkaz: hodnota };
  }

  function overOdkaz(t) {
    say(T("Moment, ověřuju odkaz…"));
    body.innerHTML = '<div class="qz-screen qz-end kz-wrap"><h2>' + T("Přihlašování") + '</h2><p class="kz-tichy">' + T("Moment…") + "</p></div>";
    req("/auth/odkaz/over", { method: "POST", body: { token: t } }).then(function (r) {
      if (r.status === 200 && r.body && r.body.token) { ulozToken(r.body.token); cerstve = "zpet"; return nacti(); }
      if (r.status === 200 && r.body && r.body.novy) return dokoncitProfil(r.body.novy, r.body.email);
      hlaskaPrihlaseni = velke((r.body && r.body.error) || T("Odkaz se nepodařilo ověřit."));
      nacti();
    });
  }

  /* Nový hráč z Googlu nebo e-mailu si zvolí přezdívku a potvrdí 13+. Bez toho profil
   * nevznikne (server: auth/dokoncit.js). */
  function dokoncitProfil(pruchod, email) {
    zastav();
    say(T("Vítej! Ještě jedna drobnost."));
    body.innerHTML =
      '<div class="qz-screen qz-end kz-wrap kz-dokonceni">' +
      "<h2>" + T("Ještě přezdívka") + "</h2>" +
      '<section class="kz-karta dn-ulozit"><img class="dn-ulozobr" src="assets/kviz-prezdivka-siroky.jpg" alt="" onerror="this.remove()">' +
      '<div class="kz-obsah"><p class="kz-tichy">' + (email ? T("Přihlášení přes <b>{email}</b> proběhlo.", { email: esc(email) }) : T("Přihlášení proběhlo.")) + " " +
      T("Tahle přezdívka půjde do světa: do pořadí, a když vyhraješ den, i na náš Facebook a Instagram. Skutečné jméno zůstane doma.") + "</p>" +
      '<div class="kz-prihlaska">' +
        '<input class="qz-pname-in" id="kz-nick" maxlength="20" autocomplete="nickname" aria-label="' + T("Přezdívka") + '" placeholder="' + T("Přezdívka") + '">' +
        '<label class="qz-vyzvasouhlas"><input type="checkbox" id="kz-13"> ' + T('Je mi aspoň 13 let a souhlasím s <a href="/podminky" target="_blank" rel="noopener">Podmínkami použití</a>.') + "</label>" +
        '<button class="qz-go" id="kz-hotovo" disabled>' + T("Hotovo") + "\u00a0" + handArrowSvg(false) + "</button>" +
        '<p class="qz-vyzvachyba" role="alert"></p>' +
      "</div></div></section></div>";
    var nick = body.querySelector("#kz-nick"), ch13 = body.querySelector("#kz-13"), btn = body.querySelector("#kz-hotovo");
    var chybaEl = body.querySelector(".qz-vyzvachyba");
    var hlidej = function () { btn.disabled = !(nick.value.trim().length >= 3 && ch13.checked); };
    nick.addEventListener("input", hlidej); ch13.addEventListener("change", hlidej);
    nick.focus();
    btn.addEventListener("click", function () {
      btn.disabled = true; chybaEl.textContent = "";
      req("/auth/dokoncit", { method: "POST", body: { pruchod: pruchod, nick: nick.value.trim(), age13: true } }).then(function (r) {
        if (r.status === 201 && r.body && r.body.token) { ulozToken(r.body.token); cerstve = "novy"; return nacti(); }
        if (r.status === 410) { hlaskaPrihlaseni = velke(r.body.error); return nacti(); }
        chybaEl.textContent = velke((r.body && r.body.error) || T("Profil se nepodařilo založit."));
        hlidej();
      });
    });
  }

  /* Návrat do záložky. Prohlížeč ve skryté záložce (zhasnutý telefon, jiná aplikace)
   * časovače brzdí, v Chrome po pěti minutách až na jeden za minutu — ověřeno při
   * zkoušce, kdy odhalení doběhlo o desítky vteřin později. Po návratu se proto večer
   * znovu dopočítá z času, takže hráč skočí rovnou tam, kde kvíz právě je. */
  var skryto = 0, hlida = false;
  function hlidejNavrat() {
    if (hlida) return;
    hlida = true;
    document.addEventListener("visibilitychange", function () {
      if (document.visibilityState === "hidden") { skryto = Date.now(); return; }
      if (!skryto || Date.now() - skryto < 2000) return;
      skryto = 0;
      if (!body || !body.isConnected || !body.querySelector(".kz-domu, .kz-wrap, .kz-play")) return;
      if (DENNI) {
        // Rozehranou otázku nerušit (stopky jdou dál samy). Úvod obnovit, výsledek až další den.
        if (body.querySelector(".kz-domu") || (body.querySelector(".dn-vysledek") && K && ted() >= K.konec_at)) nacti();
        return;
      }
      if (K && K.prihlasen && ted() >= K.starts_at - 15 * 60 * 1000) rozcestnik(); else nacti();
    });
  }

  function nacti() {
    zastav();
    if (DENNI) return nactiDenni();
    req("/kviz").then(function (r) {
      if (r.status !== 200) return chyba(T("Kvíz se nenačetl. Zkontroluj připojení a zkus to znovu."));
      data = r.body;
      K = data.kviz;
      // Které jazyky server zapnul (i18n 2026-12-09). Jen čeština = appka beze změny.
      ZKJazyk.nastavDostupne(data.jazyky);
      // Po obnovení stránky uprostřed kvízu by odznak ukazoval 0 až do dalšího odhalení.
      if (K && K.moje_skore != null && !stav.score) stav.score = K.moje_skore;
      // Kde v kole pokračovat: otázky, které má hráč za sebou (kolo vlastním tempem).
      // Povolená oznámení z dřívějška → odběr ze serveru obnovit (jednou za načtení).
      if (lzeOznamovat() && Notification.permission === "granted") prihlasOdber();
      if (K && K.hotove) {
        hotove = {}; trefene = {}; hotoveKviz = K.id;
        K.hotove.forEach(function (n) { hotove[n] = true; });
        (K.trefene || []).forEach(function (n) { trefene[n] = true; });
      }
      // Hráč se přihlásil znovu kvůli smazání profilu → zpátky do profilu, ne na úvod.
      if (zpetDoProfilu(false) && data.ja) { zpetDoProfilu(null); return profil(); }
      rozcestnik();
    });
  }

  // Kam teď: podle času a toho, jestli je hráč v kvízu.
  function rozcestnik() {
    zastav();
    if (!K) return domu();
    var t = ted();
    if (K.prihlasen && t >= K.starts_at) return hraj();
    if (K.prihlasen && t >= K.starts_at - 15 * 60 * 1000) return cekarna();
    domu();
  }

  function chyba(text) {
    zastav();
    say(T("Ajaj."));
    body.innerHTML = '<div class="qz-screen qz-end kz-wrap"><h2>' + T("Něco se pokazilo") + '</h2><p class="kz-tichy">' + esc(text) + "</p>" +
      '<button class="qz-go" id="kz-znovu">' + T("Zkusit znovu") + "</button></div>";
    body.querySelector("#kz-znovu").addEventListener("click", nacti);
  }

  // ------------------------------------------------------------------ úvodní strana
  function domu() {
    say(T("Vítejte u Cestokvízu! Pravidelný kvíz, pevný čas, jeden vítěz."));
    var k = K;
    // Tři údaje jako sloupce „velké číslo + popisek“ (hráč 9. 11.: „to chce strukturovaněji“);
    // řádek vět vedle sebe se četl jako jedna věta. Čekárna má dál větný seznam .kz-fakta.
    var fakt = function (cislo, popis) {
      return '<li><b class="kz-cislo">' + cislo + '</b><span>' + popis + "</span></li>";
    };
    var fakta = k ? '<ul class="kz-fakta3">' +
      fakt(N(k.kol, "{n} kolo", "{n} kola", "{n} kol"), N(k.na_kolo, "Po {n} otázce", "Po {n} otázkách", "Po {n} otázkách")) +
      fakt(T("{n} s", { n: k.limit_s }), T("Na každou otázku")) +
      fakt(T("{n} min", { n: Math.round((k.konec_at - k.starts_at) / 60000 / 5) * 5 }), T("Celý večer, zhruba")) +
      "</ul>" : "";
    var bezi = k && ted() >= k.starts_at;
    var pm = (data && data.predchozi && data.predchozi.vitez) ? data.predchozi : UKAZKOVY_VITEZ;
    var predchozi = pm && pm.vitez
      ? '<p class="kz-minule">' + T("Vítěz minulého kvízu: <b>{nick}</b> ({body}). Hráčů celkem: {pocet}.", {
          nick: esc(pm.vitez.nick), body: N(pm.vitez.score, "{n} bod", "{n} body", "{n} bodů"), pocet: pm.pocet }) +
        (pm.ja ? " " + T("Tvoje místo: <b>{misto}.</b>", { misto: pm.ja.misto }) : "") + "</p>"
      : "";
    // Přepínač jazyka (i18n 2026-12-09): jen když server zapnul víc jazyků, jinak se nekreslí
    // vůbec a česká produkce vypadá beze změny. Sedí v horním menu vedle profilu.
    var jazyky = ZKJazyk.dostupne();
    var prepinac = jazyky.length > 1
      ? '<span class="kz-jazyky" role="group" aria-label="' + T("Jazyk") + '">' + jazyky.map(function (l) {
          return '<button type="button" data-jazyk="' + esc(l) + '" lang="' + esc(l) + '" aria-pressed="' +
            (l === ZKJazyk.jazyk() ? "true" : "false") + '">' + esc(ZKJazyk.nazev(l)) + "</button>";
        }).join("") + "</span>"
      : "";
    body.innerHTML =
      '<div class="qz-screen qz-modepick kz-domu">' +
      // Cesta do profilu (2026-11-06) — hlavně kvůli smazání, které chce Google Play
      // i zásady. Stejná pilulka jako horní menu původního rozcestníku (.qz-topmenu).
      (prepinac || (data && data.ja) ? '<nav class="qz-topmenu" aria-label="' + T("Profil") + '">' + prepinac +
        (data && data.ja ? '<button class="qz-topme" id="kz-profil" title="' + T("Můj profil") + '">' + esc(data.ja) + "</button>" : "") +
        "</nav>" : "") +
      '<div class="qz-titlewrap"><div class="qz-globebg" id="qz-globebg"></div><h2>Cestokvíz</h2></div>' +
      // Podtitulek láká, ne vysvětluje (hráč 9. 11. vybral ze 5 verzí). Pravidla jsou níž
      // v „Pravidlech“, takže sem nepatří. Bez rodu („Víš“, ne „Jsi zběhlý“).
      // Dva odstavce (hráč 9. 11.: „moc nalepené na sebe“): otázka, která láká, a zvlášť kdy se hraje.
      // Přihlášenému se NEUKAZUJE (hráč 8. 12.: „je tam tohle potřeba, když už jsem registrován?“) —
      // lákat ho není na co a termín večera stojí hned pod tím na kartě.
      (data && data.ja ? "" :
        '<p class="qz-modesub">' +
        T("Víš, kde leží Fidži, čím se platí v Mongolsku a co se jí k snídani v Istanbulu? Pak jsi na správném místě.") + "</p>" +
        '<p class="qz-modesub kz-terminy">' + T("Každou {terminy} se hraje o titul cestovatele večera.",
          { terminy: esc(terminyText(data && data.terminy)) }) + "</p>") +
      (k ? '<section class="kz-karta">' +
        // Zmatený turista s prázdnou mapou (hráč 9. 11. vybral ze tří archů; parta u stolu byla
        // „nuda“). Výřez 512×512 z img/cz-k-hymna-nazev.jpg, vlastní soubor, ať karta nezávisí
        // na tom, jestli ta otázka zůstane ve fondu.
        '<img class="kz-hero" src="assets/kviz-hero.jpg" alt="" onerror="this.remove()">' +
        '<div class="kz-obsah">' +
        '<p class="kz-stitek">' + (bezi ? T("Právě běží") : T("Příští kvíz")) + "</p>" +
        '<p class="kz-datum">' + esc(kdy(k.starts_at)) + "</p>" +
        '<p class="kz-odpocet" id="kz-odpocet">' + esc(stavVecera(k)) + "</p>" +
        fakta +
        '<p class="kz-pocet" id="kz-pocet">' + pocetText(k.pocet_hracu) + "</p>" +
        '<div class="kz-prihlaska" id="kz-prihlaska"></div>' +
        pozvatHtml() +
        "</div></section>" + charitaHtml(k) : '<section class="kz-karta"><p class="kz-datum">' + T("Příští kvíz se připravuje") + "</p></section>") +
      rychlaHtml(k) +
      pravidlaHtml(k) +
      predchozi +
      '<div class="qz-legalfoot"><a href="podminky">' + T("Podmínky použití") + '</a> · <a href="soukromi">' + T("Ochrana údajů") +
        '</a> · <a href="smazani-uctu">' + T("Smazání profilu") + "</a></div>" +
      "</div>";
    if (window.ZKGlobe) window.ZKGlobe.bg();
    var pr = body.querySelector("#kz-profil");
    if (pr) pr.addEventListener("click", function () { profil(); });
    body.querySelectorAll(".kz-jazyky [data-jazyk]").forEach(function (b) {
      b.addEventListener("click", function () {
        if (b.dataset.jazyk === ZKJazyk.jazyk()) return;
        ZKJazyk.zvol(b.dataset.jazyk);
        zastav();
        domu();
        var nove = body.querySelector('.kz-jazyky [data-jazyk="' + b.dataset.jazyk + '"]');
        if (nove) nove.focus({ preventScroll: true });
      });
    });
    var rh = body.querySelector("#kz-rychla");
    if (rh) rh.addEventListener("click", function () {
      if (!window.ZKHra) return;
      zastav();            // odpočet úvodu by jinak tikal i pod hrou
      window.ZKHra.rychla(rh);
    });
    if (!k) return;
    var el = body.querySelector("#kz-odpocet");
    kazdych(1000, function () {
      if (!pripojeno(el)) return;
      el.textContent = stavVecera(k);
      if (k.prihlasen && ted() >= k.starts_at - 15 * 60 * 1000) rozcestnik();
    });
    prihlaska(body.querySelector("#kz-prihlaska"));
    var poz = body.querySelector("#kz-pozvat");
    if (poz) poz.addEventListener("click", function () { pozvat(k, body.querySelector("#kz-pozvatkam")); });
  }

  // Rychlá hra hned z úvodu (hráč 9. 11.: kdo přijde v úterý, nemá si co zahrát). Otázky
  // jsou zmrazený výběr data/rychla-hra.json, který server z kvízu vynechává; hru samotnou
  // vede quiz.js (window.ZKHra). Nadpis má třídu .t — rychlaHra() do ní napíše „Chystám otázky…“.
  // Den se skloňuje jen pro naše dva termíny; jindy „Nechceš čekat na večer?“.
  // RYCHLÁ HRA PO DOHRÁNÍ DENNÍ DESÍTKY (hráč 17. 12.: „když hráč dohraje, má vlastně šlus“).
  // Až po desáté otázce, ať nekonkuruje desítce (proto ji 13. 12. z úvodu sundal). Do pořadí se
  // nepočítá; otázky jsou veřejné a denní desítka je nebere (BEZ_RYCHLE v denni.js).
  function rychlaDenniHtml() {
    // Stejná stavba jako karta pravidel pod ní (hráč 17. 12.: „ať je to ve stejném stylu jako nad
    // tím a pod tím“): široký obrázek nahoře, nadpis, vtip, akce a šipka na středu.
    return '<button type="button" class="kz-rychla dn-rychla" id="kz-rychla">' +
      '<img src="assets/kviz-rychla-siroky.jpg" alt="" onerror="this.remove()">' +
      '<span class="kz-pravidlatext"><span class="kz-pravidlah t">' + T("Ještě nemáš dost?") + "</span>" +
      '<span class="kz-pravidlavtip">' + T("Deset otázek navíc, bez pořadí a bez stresu. Jako výlet bez itineráře.") + "</span>" +
      // Akce vypadá jako tlačítko (hráč 17. 12.: nad textem „Zahrát rychlou hru“ jen „tlačítko“).
      // Celá karta je <button>, proto je to span ve stylu tlačítka, ne vnořené tlačítko.
      '<span class="qz-go dn-hlavni dn-rychlatlac">' + T("Zahrát rychlou hru") + "\u00a0" + handArrowSvg(false) + "</span></span></button>";
  }
  function zapojRychlou() {
    var rh = body.querySelector("#kz-rychla");
    if (rh) rh.addEventListener("click", function () {
      if (!window.ZKHra) return;
      zastav();            // odpočty úvodu a výsledku by jinak tikaly i pod hrou
      window.ZKHra.rychla(rh);
    });
  }
  function rychlaHtml(k) {
    // Celé věty podle dne (pražského), ať je jde přeložit i s pádem.
    var den = k ? new Intl.DateTimeFormat("en-US", { weekday: "short", timeZone: "Europe/Prague" }).format(new Date(k.starts_at)) : "";
    var lakadlo = den === "Sun" ? T("Nechceš čekat do neděle?") : den === "Wed" ? T("Nechceš čekat do středy?") : T("Nechceš čekat na večer?");
    return '<button type="button" class="kz-rychla" id="kz-rychla">' +
      '<img src="assets/mode-quick.jpg" alt="" onerror="this.remove()">' +
      '<span class="kz-rychlatext"><span class="kz-rychlah">' + lakadlo + "</span>" +
      '<span class="t">' + T("Zahraj si rychlou hru") + "</span>" +
      '<span class="kz-rychlap">' + T("10 otázek z celého světa, hned teď a bez přihlášení.") + "</span></span>" +
      '<span class="kz-rychlasip">' + handArrowSvg(false) + "</span></button>";
  }

  // Pozvánka kamarádovi pod přihláškou (hráč 9. 11.). Místo vymyšleného počtu přihlášených
  // (u živého kvízu by se prozradil v prvním průběžném pořadí) přivádí skutečné lidi.
  // Vzor sdílení stejný jako výzva v quiz.js a parta v online.js: na dotykovém zařízení
  // systémové sdílení PŘÍMO z kliknutí (po čekání by ho prohlížeč odmítl), na počítači
  // E-mailem / WhatsApp / Zkopírovat. Odkaz nese ?zdroj=pozvanka, ať jde pozvánka změřit.
  function pozvatHtml() {
    return '<div class="kz-pozvi">' +
      '<p class="kz-tichy">' + T("Ve dvou se to lépe slaví. A lépe prohrává.") + "</p>" +
      '<button type="button" class="qz-more" id="kz-pozvat">' + T("Pozvat kamaráda") + "</button>" +
      '<div id="kz-pozvatkam"></div></div>';
  }
  function pozvat(k, kde) {
    var url = location.origin + "/hra?zdroj=pozvanka";
    var text = T("Pojď si se mnou zahrát Cestokvíz, kvíz o zemích světa. Příští večer: {kdy}. Přihlásit se dá předem:", { kdy: kdy(k.starts_at) });
    var dotyk = window.matchMedia && window.matchMedia("(pointer: coarse)").matches;
    if (dotyk && navigator.share) {
      navigator.share({ title: "Cestokvíz", text: text, url: url }).catch(function () {});
      return;
    }
    if (!kde) return;
    var zprava = text + "\n\n" + url;
    kde.innerHTML =
      '<div class="zk-psharebox">' +
        '<a class="qz-chip" href="mailto:?subject=' + encodeURIComponent(T("Zahraj si se mnou Cestokvíz")) +
          "&amp;body=" + encodeURIComponent(zprava) + '">' + T("E-mailem") + "</a>" +
        '<a class="qz-chip" href="https://wa.me/?text=' + encodeURIComponent(zprava) + '" target="_blank" rel="noopener">WhatsApp</a>' +
        '<button type="button" class="qz-chip" id="kz-pozvatcopy">' + T("Zkopírovat odkaz") + "</button>" +
      "</div>" +
      '<div class="zk-plink">' + esc(url) + "</div>";
    var kopie = kde.querySelector("#kz-pozvatcopy");
    kopie.addEventListener("click", function () {
      if (navigator.clipboard) navigator.clipboard.writeText(url).then(function () { kopie.textContent = T("Zkopírováno"); }, function () {});
    });
  }

  // Tři kroky večera, každý s ilustrací (2026-11-06, hráč: „to je dost nuda… žádné ilustrace?“).
  // Ilustrace jsou z online lobby, které je v režimu kvízu schované, takže se nikde nepotkají.
  // Pravidla (hráč 9. 11.: „Jsou někde uvedena i pravidla?“ — nebyla). Blok „Jak to probíhá“ hráč
  // zrušil („texty zbytečné“) a jeho tři ilustrace přešly sem, ke skupinám pravidel. Proto už
  // nejsou sbalená v <details>: obrázky uvnitř by nikdo neviděl.
  // Každá věta odpovídá serveru: score() v _lib/game.js (100 + až 100 za rychlost, jinak 0),
  // odpoved.js (jedna odpověď, 409 při druhé), q/[n].js (čas od chvíle, kdy si hráč otázku otevře; kolo vlastním tempem),
  // poradi() v _lib/kviz.js (RANK = stejné body, stejné místo). Změníš-li server, uprav i tohle.
  function pravidlaHtml(k) {
    var limit = k ? k.limit_s : 30, kol = k ? k.kol : 4, naKolo = k ? k.na_kolo : 10;
    var minut = Math.round(naKolo * (limit + (k ? k.odhaleni_s : 12)) / 60);
    return pravidlaObal(
      skupina("zk-tourney", T("Body"), bodyPravidla()) +
      skupina("zk-live", T("Odpovídání"), [
        N(limit, "Na každou otázku je <b>{n} vteřina</b>. Ze čtyř možností je správná vždy jedna, i když to tak občas nevypadá.",
          "Na každou otázku jsou <b>{n} vteřiny</b>. Ze čtyř možností je správná vždy jedna, i když to tak občas nevypadá.",
          "Na každou otázku je <b>{n} vteřin</b>. Ze čtyř možností je správná vždy jedna, i když to tak občas nevypadá."),
        T("Odpovědět jde <b>jen jednou</b>. Klik je jako razítko v pase, zpátky ho nesmažeš."),
        T("Otázky kola jdou <b>tvým tempem</b>. Čas běží od chvíle, kdy si otázku otevřeš, a správnou odpověď uvidíš hned. Kdo spěchá, má víc bodů, kdo si čte, víc zážitků."),
        N(minut, "Na celé kolo je <b>{n} minuta</b>. Kdo dojede dřív, počká na přestávku, a co nestihne, je za 0. Pořadí se ukáže všem naráz.",
          "Na celé kolo jsou <b>{n} minuty</b>. Kdo dojede dřív, počká na přestávku, a co nestihne, je za 0. Pořadí se ukáže všem naráz.",
          "Na celé kolo je <b>{n} minut</b>. Kdo dojede dřív, počká na přestávku, a co nestihne, je za 0. Pořadí se ukáže všem naráz.")
      ]) +
      skupina("zk-parta", T("Průběh a pořadí"), [
        N(kol, "<b>{n} kolo po {k} otázkách</b>. Mezi koly je přestávka s <b>průběžným pořadím</b>, tedy čas na čaj a na výmluvy.",
          "<b>{n} kola po {k} otázkách</b>. Mezi koly je přestávka s <b>průběžným pořadím</b>, tedy čas na čaj a na výmluvy.",
          "<b>{n} kol po {k} otázkách</b>. Mezi koly je přestávka s <b>průběžným pořadím</b>, tedy čas na čaj a na výmluvy.", { k: naKolo }),
        T("<b>Přidat se jde i během večera</b>, jen za zmeškané otázky je 0 bodů. Vlak nezastaví, ale naskočit se dá."),
        T("Hráči se stejným počtem bodů se <b>dělí o místo</b>. O slávu taky, napůl."),
        T("Hraje se <b>o slávu, ne o ceny</b>. Titul cestovatele večera se nedá vystavit na poličku, zato se s ním dá chlubit celý týden. Hrát může každý <b>od 13 let</b>."),
      ]));
  }
  function skupina(img, nadpis, body) {
      return '<div class="kz-pravidlo"><img src="assets/' + img + '.jpg" alt="" onerror="this.style.visibility=&quot;hidden&quot;">' +
        "<div><h4>" + nadpis + "</h4><ul>" + body.map(function (t) { return "<li>" + t + "</li>"; }).join("") + "</ul></div></div>";
  }
  function bodyPravidla() {
    return [
      // Každé pravidlo nejdřív věcně, pak vtip (hráč 9. 11.: „nemá to žádný vtip“).
      // Bez rodu — appka pohlaví hráče nezná.
      T("Správná odpověď: <b>100 bodů</b> a k tomu <b>až 100 za rychlost</b>, podle toho, kolik času zbývá. Odpověď v polovině času dá 150, okamžitá skoro 200. Kdo váhá do poslední vteřiny, má něco přes 100 a čisté svědomí."),
      T("Špatná odpověď nebo vypršený čas: <b>0 bodů</b>. Body se ale nikdy neodečítají, takže tip naslepo je pořád lepší než nic."),
    ];
  }
  function pravidlaObal(obsah) {
    // Na rozklik (hráč 8. 12.: „pravidla by bylo udělat až na rozklik a nějaký vtipný text
    // a ilustraci k tomu“). Zavřená ukazují jen pozvánku: sovu rozhodčí (assets/kviz-pravidla.jpg,
    // prompt v data/ui-irony-prompts.json), nadpis a vtip. Nativní <details> umí klávesnici
    // i odečítač bez JS; „Ukázat/Schovat“ a otočení šipky přepíná CSS podle [open].
    return '<details class="kz-pravidla" id="kz-pravidla">' +
      '<summary class="kz-pravidlasum">' +
      (DENNI ? '<img src="assets/kviz-pravidla-siroky.jpg" alt="" onerror="this.remove()">' : '<img src="assets/kviz-pravidla.jpg" alt="" onerror="this.remove()">') +
      '<span class="kz-pravidlatext"><span class="kz-pravidlah">' + T("Pravidla") + "</span>" +
      '<span class="kz-pravidlavtip">' + T("Kratší než podmínky u letenky. A bez příplatku za zavazadlo.") + "</span>" +
      // „Ukázat/Schovat pravidla“ je tlačítko bez šipky (hráč 17. 12.: „tlačítko. bez šipky“),
      // ve stejném stylu jako „Zahrát rychlou hru“ nad ním. Celé shrnutí zůstává klikací.
      '<span class="kz-pravidlaakce"><span class="kz-ukaz">' + T("Ukázat pravidla") + '</span><span class="kz-schovej">' + T("Schovat pravidla") + "</span></span></span>" +
      "</summary>" +
      '<div class="kz-pravidlaobsah">' + obsah +
      "</div></details>";
  }

  // Počet přihlášených je skutečný řádek po řádku — první večery v něm jsou i falešní hráči
  // („komparz“), které server sám přihlašuje (functions/_lib/kviz-komparz.js).
  function pocetText(n) {
    if (!n) return T("Zatím se nikdo nepřihlásil. Buď první.");
    return N(n, "Přihlášen {n} hráč.", "Přihlášeni {n} hráči.", "Přihlášeno {n} hráčů.");
  }

  function charitaHtml(k) {
    var c = k && k.charita;
    if (!c || !c.nazev) return "";
    return '<section class="kz-charita"><p class="kz-stitek">' + T("Hrajeme pro dobrou věc") + "</p>" +
      "<h3>" + esc(c.nazev) + "</h3>" + (c.text ? "<p>" + esc(c.text) + "</p>" : "") +
      (c.url ? '<a class="kz-charitalink" href="' + esc(c.url) + '" target="_blank" rel="noopener">' + T("Podpořit sbírku") + "</a>" : "") +
      '<p class="kz-tichy">' + T("Příspěvek je dobrovolný a na kvíz nemá žádný vliv.") + "</p></section>";
  }

  /* Přihláška do kvízu PŘÍMO NA ÚVODNÍ STRANĚ (vzor profilVeVyzve v quiz.js):
   * přihlášený vidí jedno tlačítko, ostatní přezdívku + PIN + 13+. Nová přezdívka založí
   * profil, známá přihlásí (ZKOnline.zalozNeboPrihlas). */
  function prihlaska(el) {
    var k = K;
    if (!el || !k) return;
    if (k.prihlasen) {
      chceHrat(false);
      el.innerHTML = '<p class="kz-ok">' + (data.ja ? T("Máš místo v kvízu jako <b>{nick}</b>.", { nick: esc(data.ja) }) : T("Máš místo v kvízu.")) + "</p>" +
        '<div class="kz-akce"><button class="qz-more" id="kz-kalendar">' + T("Přidat do kalendáře") + "</button>" +
        (ted() >= k.starts_at - 15 * 60 * 1000 ? '<button class="qz-go" id="kz-cekarna">' + T("Do čekárny") + "\u00a0" + handArrowSvg(false) + "</button>" : "") +
        "</div>" + upozorneniHtml();
      zapojUpozorneni();
      el.querySelector("#kz-kalendar").addEventListener("click", kalendar);
      var c = el.querySelector("#kz-cekarna");
      if (c) c.addEventListener("click", rozcestnik);
      return;
    }
    if (data.ja) {
      el.innerHTML = '<p class="kz-tichy">' + T("Pod přezdívkou <b>{nick}</b>", { nick: esc(data.ja) }) + "</p>" +
        '<button class="qz-go" id="kz-prihlasit">' + T("Chci hrát") + "\u00a0" + handArrowSvg(false) + "</button>" +
        '<p class="qz-vyzvachyba" role="alert"></p>';
      el.querySelector("#kz-prihlasit").addEventListener("click", function () { zapis(el); });
      // Přišel z přihlášení, které spustil tlačítkem u kvízu → místo rovnou zapsat.
      if (chceHrat()) { chceHrat(false); zapis(el); }
      return;
    }
    prihlasovani(el, T("Přihlas se a místo v kvízu máš jisté."));
  }

  function prihlasovani(el, uvod) {
    var P = Object.assign({}, (data && data.prihlaseni) || {});
    // Facebook čeká na schválení App Review (17. 12.): bez něj se přihlásí jen lidé s rolí v aplikaci
    // a ostatní by tlačítko poslalo do chyby. Proto ho uvidí jen ten, kdo přijde přes ?fb=1
    // (kontrolor Mety). Po schválení stačí FB_JEN_S_PARAMETREM = false.
    if (FB_JEN_S_PARAMETREM && !fbPovolen()) P.facebook = false;
    // Google odmítá přihlášení ve vestavěném prohlížeči Facebooku a Instagramu, kde se otevírají
    // odkazy z reklamy. Tlačítko by tam vedlo do chyby, takže se schová, když je jiná cesta.
    var googlem = P.google && !(vestavenyProhlizec() && (P.facebook || P.email));
    if (P.google || P.facebook || P.email) {
      el.innerHTML =
        '<p class="kz-tichy">' + uvod + "</p>" +
        (googlem ? '<button class="kz-google" id="kz-google">' + G_LOGO + T("Pokračovat přes Google") + "</button>" : "") +
        (P.facebook ? '<button class="kz-google kz-facebook" id="kz-facebook">' + F_LOGO + T("Pokračovat přes Facebook") + "</button>" : "") +
        ((googlem || P.facebook) && P.email ? '<p class="kz-nebo">' + T("Nebo e-mailem") + "</p>" : "") +
        (P.email ? '<div class="kz-emailrad" id="kz-emailrad">' +
          '<input class="qz-pname-in" id="kz-email" type="email" autocomplete="email" maxlength="254" aria-label="' + T("E-mail") + '" placeholder="' + T("Tvůj e-mail") + '">' +
          // „Poslat odkaz“ se četlo, jako by hráč odkaz někomu posílal (hráč 16. 12.: „nějak
          // jednoznačně!“). Tlačítko říká, co se stane, a řádek pod ním jak.
          '<button class="qz-more" id="kz-poslat">' + T("Přihlásit se") + "</button></div>" +
          '<p class="kz-tichy kz-emailjak" id="kz-emailjak">' + T("Pošleme ti e-mail s odkazem. Klepneš na něj a je hotovo, žádné heslo.") + "</p>" : "") +
        '<p class="qz-vyzvachyba" role="alert">' + esc(typeof hlaskaPrihlaseni === "function" ? hlaskaPrihlaseni() : hlaskaPrihlaseni) + "</p>" +
        '<p class="kz-souhlas">' + T('Přihlášením souhlasíš s <a href="/podminky" target="_blank" rel="noopener">Podmínkami použití</a> a profil je od 13 let.') + "</p>" +
        (PIN_ODKAZ ? '<button class="kz-pinodkaz" id="kz-pinukaz">' + T("Nebo přezdívka a PIN") + "</button>" +
          '<div class="kz-pinform" id="kz-pinform" hidden></div>' : "");
      hlaskaPrihlaseni = "";
      var g = el.querySelector("#kz-google");
      if (g) g.addEventListener("click", function () { chceHrat(true); location.href = API + "/auth/google"; });
      var fb = el.querySelector("#kz-facebook");
      if (fb) fb.addEventListener("click", function () { chceHrat(true); location.href = API + "/auth/facebook"; });
      var posl = el.querySelector("#kz-poslat");
      if (posl) {
        var pole = el.querySelector("#kz-email");
        var odeslat = function () { posliOdkaz(el, pole.value.trim()); };
        posl.addEventListener("click", odeslat);
        pole.addEventListener("keydown", function (e) { if (e.key === "Enter") odeslat(); });
      }
      var pinUkaz = el.querySelector("#kz-pinukaz");
      if (pinUkaz) pinUkaz.addEventListener("click", function () {
        var f = el.querySelector("#kz-pinform");
        this.remove();
        f.hidden = false;
        pinFormular(f);
        var n = f.querySelector("#kz-nick"); if (n) n.focus();
      });
      return;
    }
    pinFormular(el);
  }

  // Logo Googlu pro přihlašovací tlačítko (předepsaný tvar podle pravidel Google
  // Identity). Jediné nemalované logo v appce — značku Googlu překreslovat nesmíme.
  var G_LOGO = '<svg class="kz-glogo" viewBox="0 0 48 48" aria-hidden="true">' +
    '<path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/>' +
    '<path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/>' +
    '<path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/>' +
    '<path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/></svg>';

  // Logo Facebooku (bílé „f“ na modré #1877F2), taky předepsaná značka, ne naše malba.
  var F_LOGO = '<svg class="kz-glogo" viewBox="0 0 24 24" aria-hidden="true"><path fill="#fff" d="M24 12.07C24 5.41 18.63 0 12 0S0 5.4 0 12.07C0 18.1 4.39 23.1 10.13 24v-8.44H7.08v-3.49h3.04V9.41c0-3.02 1.8-4.7 4.54-4.7 1.31 0 2.68.24 2.68.24v2.97h-1.5c-1.5 0-1.96.93-1.96 1.89v2.26h3.32l-.53 3.5h-2.8V24C19.62 23.1 24 18.1 24 12.07"/></svg>';
  function vestavenyProhlizec() { return /FBAN|FBAV|FB_IAB|Instagram/.test(navigator.userAgent); }

  // ?fb=1 si pamatuje záložka (sessionStorage), protože adresa parametr během hry ztratí.
  var FB_JEN_S_PARAMETREM = false;   // Meta schválila App Review 17. 12. 2026
  function fbPovolen() {
    try {
      if (/[?&]fb=1(&|$)/.test(location.search)) sessionStorage.setItem("kz_fb", "1");
      return sessionStorage.getItem("kz_fb") === "1";
    } catch (e) { return /[?&]fb=1(&|$)/.test(location.search); }
  }
  fbPovolen();   // hned při načtení, než appka adresu přepíše

  // Záměr „chci hrát“ přežije odchod ke Googlu i otevření odkazu z e-mailu v nové
  // záložce (proto localStorage, ne sessionStorage). Platí hodinu.
  function chceHrat(nastavit) {
    try {
      if (nastavit === true) { localStorage.setItem("kz_chci_hrat", String(Date.now())); return true; }
      if (nastavit === false) { localStorage.removeItem("kz_chci_hrat"); return false; }
      return Date.now() - Number(localStorage.getItem("kz_chci_hrat") || 0) < 3600000;
    } catch (e) { return false; }
  }

  function posliOdkaz(el, email) {
    var chybaEl = el.querySelector(".qz-vyzvachyba");
    var btn = el.querySelector("#kz-poslat");
    if (!/^[^\s@]+@[^\s@.]+\.[^\s@]{2,}$/.test(email)) { chybaEl.textContent = T("Tohle nevypadá jako e-mail."); return; }
    chybaEl.textContent = "";
    btn.disabled = true;
    chceHrat(true);
    req("/auth/odkaz", { method: "POST", body: { email: email, host: DENNI ? host() : undefined } }).then(function (r) {
      if (!pripojeno(el)) return;
      if (r.status !== 200) {
        btn.disabled = false;
        chybaEl.textContent = velke((r.body && r.body.error) || T("Odkaz se nepodařilo poslat."));
        return;
      }
      var rad = el.querySelector("#kz-emailrad"), jak = el.querySelector("#kz-emailjak");
      if (jak) jak.remove();
      rad.outerHTML = '<p class="kz-ok kz-odeslano">' + T("Odkaz je na cestě do <b>{email}</b>.", { email: esc(email) }) + "</p>" +
        '<p class="kz-tichy">' + T("Po otevření odkazu tě appka přihlásí. Nic nedorazilo? Mrkni do hromadné pošty a spamu.") + "</p>" +
        (r.body.dev_odkaz ? '<p class="kz-tichy"><a href="' + esc(r.body.dev_odkaz) + '" id="kz-devodkaz">' + T("Otevřít odkaz (jen lokální vývoj)") + "</a></p>" : "");
      var dev = el.querySelector("#kz-devodkaz");
      if (dev) dev.addEventListener("click", function (e) { e.preventDefault(); location.href = this.href; location.reload(); });
    });
  }

  function pinFormular(el) {
    el.innerHTML =
      '<p class="kz-tichy">' + T("Stačí přezdívka a PIN. Nová přezdívka založí profil, známá tě přihlásí.") + "</p>" +
      '<div class="qz-vyzvapole">' +
        '<input class="qz-pname-in" id="kz-nick" maxlength="20" autocomplete="username" aria-label="' + T("Přezdívka") + '" placeholder="' + T("Přezdívka") + '">' +
        '<input class="qz-pname-in" id="kz-pin" type="password" inputmode="numeric" maxlength="8" autocomplete="current-password" aria-label="' + T("PIN") + '" placeholder="' + T("PIN (4 až 8 číslic)") + '">' +
      "</div>" +
      '<label class="qz-vyzvasouhlas"><input type="checkbox" id="kz-13"> ' + T('Je mi aspoň 13 let a souhlasím s <a href="/podminky" target="_blank" rel="noopener">Podmínkami použití</a>.') + "</label>" +
      '<button class="qz-go" id="kz-prihlasit" disabled>' + T("Chci hrát") + "\u00a0" + handArrowSvg(false) + "</button>" +
      '<p class="qz-vyzvachyba" role="alert"></p>';
    var btn = el.querySelector("#kz-prihlasit");
    var hlidej = function () {
      btn.disabled = !(el.querySelector("#kz-nick").value.trim() &&
        /^[0-9]{4,8}$/.test(el.querySelector("#kz-pin").value.trim()) && el.querySelector("#kz-13").checked);
    };
    el.querySelectorAll("input").forEach(function (i) { i.addEventListener("input", hlidej); i.addEventListener("change", hlidej); });
    btn.addEventListener("click", function () {
      var O = window.ZKOnline;
      if (!O || !O.zalozNeboPrihlas) return;
      btn.disabled = true;
      var chybaEl = el.querySelector(".qz-vyzvachyba"); chybaEl.textContent = "";
      O.zalozNeboPrihlas(el.querySelector("#kz-nick").value.trim(), el.querySelector("#kz-pin").value.trim()).then(function (r) {
        if (!pripojeno(el)) return;
        if (r.error) { chybaEl.textContent = velke(r.error); btn.disabled = false; return; }
        data.ja = r.nick;
        zapis(el);
      });
    });
  }

  function zapis(el) {
    if (DENNI) { chceHrat(true); cerstve = "zpet"; return nacti(); }
    var btn = el.querySelector("#kz-prihlasit");
    if (btn) btn.disabled = true;
    req("/kviz/" + K.id + "/prihlasit", { method: "POST", body: { zdroj: zdroj() } }).then(function (r) {
      if (!pripojeno(el)) return;
      if (r.status !== 200) {
        var ch = el.querySelector(".qz-vyzvachyba");
        if (ch) ch.textContent = velke((r.body && r.body.error) || T("Přihlášení do kvízu se nepovedlo."));
        if (btn) btn.disabled = false;
        return;
      }
      K.prihlasen = true;
      K.pocet_hracu = r.body.pocet_hracu;
      var p = body.querySelector("#kz-pocet");
      if (p) p.textContent = pocetText(K.pocet_hracu);
      say(T("Máš místo! Připomínku si dej do kalendáře, ať na kvíz nezapomeneš."));
      if (ted() >= K.starts_at - 15 * 60 * 1000) return rozcestnik();
      prihlaska(el);
    });
  }

  // Připomínka bez serveru a bez pošty: soubor .ics, který otevře kalendář v telefonu.
  // ------------------------------------------------------------------ profil (2026-11-06)
  // V režimu kvízu je online lobby schované, takže do profilu (a k jeho smazání, které
  // chce Google Play i zásady) nevedla žádná cesta. Tahle obrazovka je schválně menší
  // než profil online ligy: přezdívka, jak se přihlašuješ, odhlášení a smazání.
  //
  // Smazání: profil s PINem potvrdí PINem, profil z Googlu / odkazu e-mailem PIN nemá,
  // takže potvrdí ČERSTVÝM přihlášením (server: token mladší 15 minut, me.js). Když
  // čerstvé není, obrazovka nabídne přihlásit se znovu a pak hráče vrátí sem.
  function zpetDoProfilu(nastavit) {
    try {
      if (nastavit === true) { localStorage.setItem("kz_po_prihlaseni", String(Date.now())); return true; }
      if (nastavit === null) { localStorage.removeItem("kz_po_prihlaseni"); return false; }
      return Date.now() - Number(localStorage.getItem("kz_po_prihlaseni") || 0) < 30 * 60000;
    } catch (e) { return false; }
  }

  function profil(chybaText) {
    zastav();
    // Bez hostitele s bublinou (hráč 17. 12.: „zase je tam nahoře bublina s panáčkem… to jsme všude zrušili“).
    say("");
    body.innerHTML = '<div class="qz-screen qz-end kz-wrap kz-profil"><h2>' + T("Můj profil") + '</h2><p class="kz-tichy">' + T("Moment…") + "</p></div>";
    req("/me").then(function (r) {
      if (r.status === 401) { try { localStorage.removeItem(TOKEN_KEY); } catch (e) {} return nacti(); }
      if (r.status !== 200 || !r.body) return chyba(T("Profil se nenačetl. Zkontroluj připojení a zkus to znovu."));
      kresliProfil(r.body, chybaText);
    });
  }

  function kresliProfil(m, chybaText) {
    var cesty = [];
    if ((m.prihlaseni || []).indexOf("google") >= 0) cesty.push(T("Přes Google"));
    if ((m.prihlaseni || []).indexOf("facebook") >= 0) cesty.push(T("Přes Facebook"));
    if ((m.prihlaseni || []).indexOf("email") >= 0) cesty.push(T("Odkazem e-mailem"));
    if (m.ma_pin) cesty.push(T("Přezdívkou a PINem"));
    var P = (data && data.prihlaseni) || {};
    var googlem = (m.prihlaseni || []).indexOf("google") >= 0 && P.google;
    var facebookem = (m.prihlaseni || []).indexOf("facebook") >= 0 && P.facebook;
    var mailem = (m.prihlaseni || []).indexOf("email") >= 0 && P.email;

    var smazani;
    if (m.ma_pin) {
      smazani =
        '<input class="qz-pname-in" id="kz-delpin" type="password" inputmode="numeric" maxlength="8" autocomplete="current-password" aria-label="' + T("PIN") + '" placeholder="' + T("Potvrď svým PINem") + '">' +
        '<button type="button" class="zk-dangerlink" id="kz-smazat">' + T("Smazat profil natrvalo") + "</button>";
    } else if (m.cerstve) {
      smazani = '<button type="button" class="zk-dangerlink" id="kz-smazat">' + T("Smazat profil natrvalo") + "</button>";
    } else {
      smazani =
        // Hráč 17. 12.: „tohle nechápu“ („Profil nemá PIN, takže smazání potvrdíš novým přihlášením“).
        // Říká se jen, co udělat a proč, bez PINu: profil z e-mailu nebo Googlu žádný PIN nemá.
        '<p class="kz-tichy">' + (mailem && !googlem && !facebookem
          ? T("Pro jistotu ti pošleme e-mail s odkazem. Klepneš na něj, vrátíš se sem a profil smažeš.")
          : T("Pro jistotu se ještě jednou přihlas. Pak se vrátíš sem a profil smažeš.")) + "</p>" +
        '<div class="kz-akce">' +
        (googlem ? '<button class="kz-google" id="kz-reg">' + G_LOGO + T("Přihlásit se přes Google") + "</button>" : "") +
        (facebookem ? '<button class="kz-google kz-facebook" id="kz-ref">' + F_LOGO + T("Přihlásit se přes Facebook") + "</button>" : "") +
        (mailem ? '<button class="qz-more" id="kz-rem">' + (m.email ? T("Poslat potvrzení na {email}", { email: esc(m.email) }) : T("Poslat potvrzení na e-mail")) + "</button>" : "") +
        "</div>" +
        (googlem || facebookem || mailem ? "" : '<p class="kz-tichy">' + T("Tahle cesta přihlášení teď není v provozu. Napiš nám a profil smažeme ručně.") + "</p>");
    }

    // Profil vypadá jako výsledek dne (hráč 17. 12.: „je to oproti ostatnímu dost nudné, bez ilustrací“):
    // domeček vlevo nahoře, karta s obrázkem (zatím velbloud z pravidel, viz CLAUDE.md) a sekce pod čarami.
    body.innerHTML =
      '<div class="qz-screen qz-end kz-wrap kz-profil">' + tlacitkoDomu() +
      "<h2>" + T("Můj profil") + "</h2>" +
      '<section class="kz-karta dn-ulozit dn-mojemisto kz-profilkarta"><img class="dn-ulozobr" src="assets/kviz-pravidla-siroky.jpg" alt="" onerror="this.remove()">' +
      '<div class="kz-obsah"><p class="kz-stitek">' + T("Cestuješ jako") + "</p>" +
      '<p class="kz-profilnick">' + esc(m.nick) + "</p>" +
      '<p class="kz-tichy">' + (m.email
        ? T("Přihlašování: {cesty}. E-mail: {email}.", { cesty: esc(cesty.join(", ") || T("Neznámé")), email: esc(m.email) })
        : T("Přihlašování: {cesty}.", { cesty: esc(cesty.join(", ") || T("Neznámé")) })) + "</p>" +
      (chybaText ? '<p class="qz-vyzvachyba" role="alert">' + esc(velke(chybaText)) + "</p>" : "") +

      '<section class="kz-sekce dn-kartaspod"><h3>' + T("Odhlášení") + "</h3>" +
        '<p class="kz-tichy">' + T("Odpojíš se jen na tomhle zařízení. Profil i výsledky zůstávají.") + "</p>" +
        '<button class="qz-more" id="kz-odhlasit">' + T("Odhlásit se") + "</button></section>" +

      '<section class="kz-sekce dn-kartaspod"><h3>' + T("Smazání profilu") + "</h3>" +
        '<p class="kz-tichy">' + T("Zmizí přezdívka, e-mail i propojení s Googlem nebo Facebookem a vrátit to nejde. Ve starších pořadích zůstaneš jako „Smazaný hráč“, ať se ostatním nepřepíše umístění.") + "</p>" +
        '<div class="kz-smazani" id="kz-smazani">' + smazani + "</div>" +
        '<p class="kz-souhlas"><a href="smazani-uctu" target="_blank" rel="noopener">' + T("Co se smaže a co zůstane") + "</a> · " +
          '<a href="soukromi" target="_blank" rel="noopener">' + T("Ochrana údajů") + "</a></p>" +
      "</section></div></section></div>";

    body.querySelector("#kz-uvod").addEventListener("click", nacti);
    body.querySelector("#kz-odhlasit").addEventListener("click", function () {
      try { localStorage.removeItem(TOKEN_KEY); } catch (e) {}
      say(T("Odhlášeno. Profil na tebe počká."));
      nacti();
    });
    var reg = body.querySelector("#kz-reg");
    if (reg) reg.addEventListener("click", function () {
      zpetDoProfilu(true);
      location.href = API + "/auth/google";
    });
    var ref = body.querySelector("#kz-ref");
    if (ref) ref.addEventListener("click", function () {
      zpetDoProfilu(true);
      location.href = API + "/auth/facebook";
    });
    var rem = body.querySelector("#kz-rem");
    if (rem) rem.addEventListener("click", function () {
      rem.disabled = true;
      zpetDoProfilu(true);
      req("/auth/odkaz", { method: "POST", body: { sobe: true } }).then(function (r) {
        var el = body.querySelector("#kz-smazani");
        if (!pripojeno(el)) return;
        if (r.status !== 200) { rem.disabled = false; return kresliProfil(m, (r.body && r.body.error) || T("Odkaz se nepodařilo poslat.")); }
        el.innerHTML = '<p class="kz-ok">' + (m.email ? T("Odkaz je na cestě do {email}.", { email: esc(m.email) }) : T("Odkaz je na cestě do tvé schránky.")) + "</p>" +
          '<p class="kz-tichy">' + T("Po otevření odkazu tě appka vrátí sem a profil půjde smazat.") + "</p>" +
          (r.body.dev_odkaz ? '<p class="kz-tichy"><a href="' + esc(r.body.dev_odkaz) + '" id="kz-devodkaz">' + T("Otevřít odkaz (jen lokální vývoj)") + "</a></p>" : "");
        var dev = el.querySelector("#kz-devodkaz");
        if (dev) dev.addEventListener("click", function (e) { e.preventDefault(); location.href = this.href; location.reload(); });
      });
    });
    var sm = body.querySelector("#kz-smazat");
    if (sm) sm.addEventListener("click", function () {
      var pinEl = body.querySelector("#kz-delpin");
      var pin = pinEl ? pinEl.value.trim() : "";
      if (pinEl && !pin) return kresliProfil(m, T("Napiš PIN, jinak profil smazat nejde."));
      if (!window.confirm(T("Opravdu smazat profil {nick}?", { nick: m.nick }) + "\n\n" + T("Vrátit to nejde."))) return;
      sm.disabled = true;
      req("/me", { method: "DELETE", body: { pin: pin } }).then(function (r) {
        if (r.status !== 200) {
          // Čerstvost mezitím vypršela (obrazovka zůstala otevřená) → nabídne znovu přihlášení.
          if (!m.ma_pin && r.status === 401) { m.cerstve = false; return kresliProfil(m, T("Přihlášení už není čerstvé. Přihlas se prosím znovu.")); }
          return kresliProfil(m, (r.body && r.body.error) || T("Smazání se nepovedlo."));
        }
        try { localStorage.removeItem(TOKEN_KEY); } catch (e) {}
        data = null;
        zastav();
        say(T("Hotovo. Na návrat stačí nový profil."));
        body.innerHTML = '<div class="qz-screen qz-end kz-wrap kz-profil"><h2>' + T("Profil je smazaný") + "</h2>" +
          '<p class="kz-tichy">' + T("Přezdívka, e-mail i přihlášení jsou pryč. Děkujeme za hraní.") + "</p>" +
          '<button class="qz-go" id="kz-nauvod">' + T("Na úvod") + "\u00a0" + handArrowSvg(false) + "</button></div>";
        body.querySelector("#kz-nauvod").addEventListener("click", nacti);
      });
    });
  }

  function kalendar() {
    var k = K;
    var utc = function (ms) { return new Date(ms).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, ""); };
    var url = location.origin + "/";
    var ics = [
      "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Cestokviz//CS", "BEGIN:VEVENT",
      "UID:" + k.id + "@cestokviz.cz", "DTSTAMP:" + utc(Date.now()),
      "DTSTART:" + utc(k.starts_at), "DTEND:" + utc(k.konec_at),
      "SUMMARY:Cestokvíz", "DESCRIPTION:" + T("Živý kvíz o zemích světa. Hraje se na {url}", { url: url }),
      "URL:" + url,
      "BEGIN:VALARM", "TRIGGER:-PT15M", "ACTION:DISPLAY", "DESCRIPTION:" + T("Cestokvíz za 15 minut"), "END:VALARM",
      "END:VEVENT", "END:VCALENDAR",
    ].join("\r\n");
    var a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([ics], { type: "text/calendar" }));
    a.download = "cestokviz.ics";
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000);
  }

  // ------------------------------------------------------------------ čekárna
  function cekarna() {
    zastav();
    say(N(K.limit_s, "Než začneme: na otázku máš {n} vteřinu. Body jsou za správnost i za rychlost.",
      "Než začneme: na otázku máš {n} vteřiny. Body jsou za správnost i za rychlost.",
      "Než začneme: na otázku máš {n} vteřin. Body jsou za správnost i za rychlost."));
    body.innerHTML =
      '<div class="qz-screen qz-end kz-wrap kz-cekarna">' +
      '<p class="kz-stitek">' + T("Za chvíli začínáme") + "</p>" +
      '<p class="kz-velkycas" id="kz-cas">' + hodiny(K.starts_at - ted()) + "</p>" +
      '<p class="kz-pocet" id="kz-pocet">' + pocetText(K.pocet_hracu) + "</p>" +
      '<ul class="kz-fakta"><li>' + N(K.kol, "<b>{n} kolo</b> po {k} otázkách", "<b>{n} kola</b> po {k} otázkách", "<b>{n} kol</b> po {k} otázkách", { k: K.na_kolo }) + "</li>" +
        "<li>" + T("Po každém kole přestávka s průběžným pořadím") + "</li>" +
        "<li>" + N(minutKola(K), "Kolo jde tvým tempem, je na něj <b>{n} minuta</b>", "Kolo jde tvým tempem, jsou na něj <b>{n} minuty</b>", "Kolo jde tvým tempem, je na něj <b>{n} minut</b>") + "</li></ul>" +
      upozorneniHtml() + charitaHtml(K) + "</div>";
    zapojUpozorneni();
    var el = body.querySelector("#kz-cas"), minuta = K.starts_at - ted() <= 60000;
    kazdych(250, function () {
      if (!pripojeno(el)) return;
      var zbyva = K.starts_at - ted();
      el.textContent = hodiny(zbyva);
      if (zbyva <= 60000 && !minuta) { minuta = true; upozorni(T("Za minutu začínáme"), T("Cestokvíz začne za minutu. Hodně štěstí!")); }
      if (zbyva <= 0) {
        upozorni(T("Kvíz začíná!"), T("1. kolo právě začalo."));
        hraj();
      }
    });
    // Počet čekajících se obnovuje jednou za 20 s: je to nejlevnější „je tu živo".
    kazdych(20000, function () {
      req("/kviz").then(function (r) {
        var p = body.querySelector("#kz-pocet");
        if (r.status === 200 && r.body.kviz && pripojeno(p)) p.textContent = pocetText(r.body.kviz.pocet_hracu);
      });
    });
  }

  // ------------------------------------------------------------------ hra
  // KOLO VLASTNÍM TEMPEM (2026-12-09). Hráč: „čekám strašně dlouho, když vím správnou odpověď“
  // a „projel bych otázky svým tempem a pak bych klidně počkal“. Fáze večera (čekárna, kolo,
  // přestávka, vyhlášení) se dál počítá z hodin; UVNITŘ kola si hráč otázky otevírá sám,
  // odpověď vidí hned a na další jde tlačítkem. Kdo dojede dřív, čeká na přestávku, která
  // začíná pevně koncem kola (hráč: „ať to má jednotný postup“).
  function hraj() {
    zastav();
    var t = ted();
    for (var i = 0; i < K.kol; i++) {
      var c = casKola(K, i);
      if (t < c.od) return i > 0 ? prestavka(i, c.od) : cekarna();
      if (t < c.do) return hrajKolo(i);
    }
    konec();
  }

  // Které otázky má hráč za sebou (odpověděl, nebo mu vypršel čas). Po obnovení stránky
  // je pošle server (GET /kviz → hotove), během večera si je klient zapisuje sám.
  // `trefene` = které z nich trefil PŘED obnovením stránky; rozbor v paměti prohlížeče
  // obnovením zmizí, takže by „X z Y správně“ počítalo jen zbytek kola (2026-12-13).
  var hotove = {}, trefene = {}, hotoveKviz = null;
  function oznacHotovo(n) {
    if (hotoveKviz !== K.id) { hotove = {}; trefene = {}; hotoveKviz = K.id; }
    hotove[n] = true;
  }
  function jeHotovo(n) { return hotoveKviz === K.id && !!hotove[n]; }

  // Každý hráč má otázky kola v JINÉM POŘADÍ (2026-12-10, persony): kdo dohrál dřív, mohl
  // kamarádovi poslat „trojka je C“. Teď je jeho trojka jiná otázka. Pořadí je pevné pro hráče
  // a kolo (hash id kvízu, přezdívky a kola), takže po obnovení stránky zůstane stejné.
  // Server pořadí nezná a nepotřebuje: stopky běží každé otázce od jejího otevření.
  // Denní desítka jde pro všechny STEJNĚ, od lehčích k těžším: lidé si ji pak porovnávají.
  function poradiKola(i) {
    var od = i * K.na_kolo, ns = [];
    for (var n = od; n < od + K.na_kolo && n < K.pocet_otazek; n++) ns.push(n);
    if (K.denni) return ns;
    var h = 2166136261, klic = K.id + ":" + ((data && data.ja) || "") + ":" + i;
    for (var c = 0; c < klic.length; c++) { h ^= klic.charCodeAt(c); h = Math.imul(h, 16777619); }
    var nahoda = function () {   // mulberry32
      h = (h + 0x6D2B79F5) | 0;
      var t = Math.imul(h ^ (h >>> 15), 1 | h);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    for (var j = ns.length - 1; j > 0; j--) { var x = Math.floor(nahoda() * (j + 1)), y = ns[j]; ns[j] = ns[x]; ns[x] = y; }
    return ns;
  }
  // Kolikátá je otázka v hráčově pořadí (1, 2, …): to vidí v „otázka 3/10“ i v rozboru.
  function poziceVKole(n) { return poradiKola(Math.floor(n / K.na_kolo)).indexOf(n) + 1; }

  function hrajKolo(i) {
    var ns = poradiKola(i);
    for (var j = 0; j < ns.length; j++) if (!jeHotovo(ns[j])) return otazka(ns[j]);
    if (K.denni) return vysledekDne();
    koloHotovo(i);
  }

  // Konec kola přeruší cokoli, co je zrovna na obrazovce: přestávka je pro všechny stejně.
  function hlidejKonecKola(n) {
    if (K.denni) return;      // den končí půlnocí a rozehraná desítka jde dohrát i po ní
    za(casKola(K, Math.floor(n / K.na_kolo)).do - ted(), function () {
      var karta = document.querySelector(".qz-cardov"); if (karta) karta.remove();
      hraj();
    });
  }

  function otazka(n) {
    zastav();
    stav = { n: n, tip: null, score: stav.score };
    if (potrebujePredokno(n)) return predokno(n);
    hlidejKonecKola(n);
    // Na začátku kola sáhnou na server všichni naráz; rozptyl 0–600 ms je rozloží.
    // Stopky běží až od chvíle, kdy server otázku vydá, takže to nikoho nic nestojí.
    var zacatek = !K.denni && ted() - casKola(K, Math.floor(n / K.na_kolo)).od < 3000;
    za(zacatek ? Math.random() * 600 : 0, function () { stahniOtazku(n); });
  }

  // PŘEDOKNO PŘED HÁDANKOU S VÝBĚREM (hráč 17. 12.): „před tou poslední otázkou by mělo být okno,
  // kde bude vtipně řečeno, že je to těžké a že na to má víc času“. Stopky běží od chvíle, kdy server
  // otázku vydá, proto se otázka stáhne až po tlačítku. Kdo už tlačítko jednou stiskl (obnovení
  // stránky uprostřed otázky), předokno znovu nedostane: čas mu mezitím běží.
  // „Na úvod“ jako kulaté tlačítko s malovaným domečkem (hráč 17. 12.: textový odkaz v liště „tam nesedí“).
  // Lišta je tak souměrná: domeček, pořadí otázky, skóre. Text zůstává pro odečítač a jako bublina myši.
  function tlacitkoDomu() {
    return '<span class="kz-uvodobal"><button class="kz-uvod" id="kz-uvod" type="button" aria-label="' + esc(T("Na úvod")) +
      '" title="' + esc(T("Na úvod")) + '"><img src="assets/ico-domu.png" alt=""><span class="kz-uvodpopis" aria-hidden="true">' + esc(T("Domů")) + '</span></button></span>';
  }
  function klicPredokna(n) { return "dn_predokno:" + K.id + ":" + n; }
  function potrebujePredokno(n) {
    if (!K.denni || !K.vyber || K.vyber.indexOf(n) < 0) return false;
    try { return !localStorage.getItem(klicPredokna(n)); } catch (e) { return true; }
  }
  function predokno(n) {
    say("");
    body.innerHTML =
      // Stejná lišta jako u otázky (hráč 17. 12.: samotné „Na úvod“ nad obrázkem „tam nesedí“),
      // takže předokno a otázka po něm na sebe navazují.
      '<div class="qz-screen qz-play kz-play dn-predplay">' +
      '<div class="qz-top">' + tlacitkoDomu() +
        '<span class="qz-progress">' + T("Otázka {n}/{z}", { n: n + 1, z: K.na_kolo }) + "</span>" +
        '<span class="kz-skoreobal"><span class="qz-scorepill"><span class="qz-pilltext">' + T("Body:") + "</span> <b>" + (stav.score || 0) + "</b></span></span></div>" +
      '<div class="qz-end kz-wrap dn-predokno">' +
      '<img class="dn-predobr" src="assets/dn-predokno.jpg" alt="" onerror="this.remove()">' +
      "<h2>" + T("Finále pro bystré oči") + "</h2>" +
      // Jedna věta (persony 18. 12.: Tadeáš a Martin, „moc kecání, chci rovnou hrát“).
      '<p class="dn-predtext">' + T("Najdi v obrázku schované známé kousky. Máš <b>{n} vteřin</b>, čas běží až po tlačítku.", { n: K.limit_vyber_s }) + "</p>" +
      '<button class="qz-go" id="dn-pustit" type="button">' + T("Pustit se do toho") + "\u00a0" + handArrowSvg(false) + "</button></div></div>";
    body.querySelector("#kz-uvod").addEventListener("click", nacti);
    var tl = body.querySelector("#dn-pustit");
    tl.addEventListener("click", function () {
      try { localStorage.setItem(klicPredokna(n), "1"); } catch (e) { /* bez úložiště jen přijde předokno znovu */ }
      tl.disabled = true;
      if (stav.n === n) otazka(n);
    });
    tl.focus();
  }

  function stahniOtazku(n) {
    req(cesta() + "/q/" + n + jazykParam() + (K.denni && zdroj() ? "&zdroj=" + encodeURIComponent(zdroj()) : "")).then(function (r) {
      if (stav.n !== n) return;
      if (K.denni && r.status === 410) return nacti();
      if (K.denni && (r.status === 429 || r.status === 404)) return chyba(velke(r.body && r.body.error));
      if (r.status === 425) return za((r.body && r.body.za_ms) || 500, function () { stahniOtazku(n); });
      if (r.status === 403) { K.prihlasen = false; return domu(); }
      if (r.status !== 200) return za(1500, function () { if (stav.n === n) stahniOtazku(n); });
      kresliOtazku(r.body);
    });
  }

  function picframe(q) {
    if (!window.ZKPicframe) return "";
    return window.ZKPicframe.html({ id: q.id, cc: q.cc, country: q.country, section: q.section, question: q.question }, true);
  }

  function prubehText(q) {
    if (K.denni) return T("Otázka {n}/{z}", { n: q.n + 1, z: K.na_kolo });
    return T("{kolo}. kolo · otázka {n}/{z}", { kolo: q.kolo, n: poziceVKole(q.n), z: K.na_kolo }) + " · " +
      T("Kolo končí za {cas}", { cas: hodiny(q.kolo_do - ted()) });
  }

  function kresliOtazku(q) {
    stav.q = q;
    zapisRozbor(q.n, q, null);
    say(poziceVKole(q.n) === 1 && K.denni ? T("Dnešní desítka začíná. Hodně štěstí!") : poziceVKole(q.n) === 1 ? T("{kolo}. kolo začíná. Hodně štěstí!", { kolo: q.kolo }) : T("Tak schválně…"));
    body.innerHTML =
      '<div class="qz-screen qz-play kz-play">' +
      // Denní desítka: cesta na úvod (hráč 14. 12.: „jak se odsud dostanu zpět?“). Postup drží
      // server, úvod nabídne „Pokračovat od otázky N“. Živý kvíz ji nemá — odchod = zmeškané otázky.
      '<div class="qz-top">' + (K.denni ? tlacitkoDomu() : "") +
        '<span class="qz-progress" id="kz-prubeh">' + esc(prubehText(q)) + "</span>" +
        (K.denni ? '<span class="kz-skoreobal">' : "") +
        '<span class="qz-scorepill" id="kz-score"><span class="qz-pilltext">' + T("Body:") + "</span> <b>" + (stav.score || 0) + "</b></span>" +
        (K.denni ? "</span>" : "") + "</div>" +
      '<div class="qz-box" id="qz-box">' +
        // Vteřiny i číslem (2026-12-10): proužek sám neříkal, jestli jde o čas otázky, nebo kola.
        '<div class="kz-casrow"><div class="qz-timerbar" id="kz-timer"><div style="width:100%"></div></div>' +
          '<span class="kz-sec" id="kz-sec"></span></div>' +
        '<div class="qz-meta"><span class="qz-misto">' + esc(ZKJazyk.zeme(q.cc, q.country)) + " · " + esc(T(window.ZKSekce ? ZKSekce(q.section) : q.section)) + " ·</span> " + (window.ZKDiff ? window.ZKDiff.html(q) : "") + "</div>" +
        '<div class="qz-q">' + esc(q.question) + "</div>" +
        (q.vyber ? vyberHtml(q) : '<div class="qz-ans">' + q.options.map(function (o, i) {
          return '<button class="qz-a" data-i="' + i + '">' + esc(o) + "<small>" + "ABCD"[i] + "</small></button>";
        }).join("") + "</div>") +
        '<p class="kz-stav" id="kz-stav" aria-live="polite"></p>' +
      "</div>" + picframe(q) + "</div>";
    if (window.ZKPicframe) { window.ZKPicframe.wire(); }
    var uvod = body.querySelector("#kz-uvod");
    if (uvod) uvod.addEventListener("click", nacti);

    // Stopky: limit otázky od chvíle, kdy si ji hráč otevřel, nejdéle do konce kola.
    // Hodiny jsou serverové (ted()), lhůtu i otevření posílá server.
    var bar = body.querySelector("#kz-timer").firstElementChild;
    var prubeh = body.querySelector("#kz-prubeh");
    var sec = body.querySelector("#kz-sec");
    var otevreno = q.otevreno || ted();
    // Limit posílá server u každé otázky: výběr z více možností má delší než zbytek dne.
    var celkem = Math.max(1, Math.min((q.limit_s || K.limit_s) * 1000, q.lhuta - otevreno));
    kazdych(100, function () {
      if (!pripojeno(bar)) return;
      var zbyva = q.lhuta - ted();
      bar.style.width = Math.max(0, Math.min(100, zbyva / celkem * 100)) + "%";
      if (sec) { sec.textContent = Math.max(0, Math.ceil(zbyva / 1000)) + " s"; sec.classList.toggle("malo", zbyva <= 5000); }
      if (pripojeno(prubeh)) prubeh.textContent = prubehText(q);
      if (zbyva <= 0 && stav.n === q.n && stav.tip == null && !stav.vyprselo) {
        // Výběr: co hráč stihl označit, se odešle samo (server bere odpověď ještě chvilku po limitu).
        var oznacene = q.vyber ? vybrane() : [];
        if (oznacene.length) odpovez(q.n, oznacene); else vyprselo(q.n);
      }
    });
    if (q.vyber) zapojVyber(q);
    body.querySelectorAll("#qz-box .qz-a").forEach(function (b) {
      b.addEventListener("click", function () { odpovez(q.n, +b.dataset.i); });
    });
    // Obnovená stránka: na tuhle otázku už odpověděl (nebo jí vypršel čas) → rovnou odhalení.
    if (q.muj_tip != null) { stav.tip = q.muj_tip; zamkni(); odhal(q.n); }
    else if (ted() >= q.lhuta) vyprselo(q.n);
    else {
      var prvni = body.querySelector("#qz-box .qz-a, #qz-box .kz-volba");
      if (prvni) prvni.focus({ preventScroll: true });
    }
  }

  // ------------------------------------------------------------------ výběr z více možností
  // (2026-12-15) Obrázková hádanka: deset dlaždic, hráč jich označí několik a potvrdí „Hotovo“.
  // Kolik jich je správně, říká zadání i počítadlo; víc jich označit nejde, takže hádání
  // naslepo se trestá samo a server za špatně označenou nic neodečítá.
  function vyberHtml(q) {
    // Kolik se hledá, je řečeno hned nad dlaždicemi, ne až v počítadle dole (persony 18. 12.).
    var k = q.vyber ? q.vyber.kolik : 0;
    return (k ? '<p class="kz-vyberpokyn">' + N(k, "Označ {n} možnost a potvrď Hotovo.", "Označ {n} možnosti a potvrď Hotovo.", "Označ {n} možností a potvrď Hotovo.") + "</p>" : "") +
      '<div class="kz-vyber" role="group" aria-label="' + T("Možnosti") + '">' + q.options.map(function (o, i) {
      return '<button type="button" class="kz-volba" data-i="' + i + '" aria-pressed="false">' + esc(o) + "</button>";
    }).join("") + "</div>" +
      '<div class="kz-vyberakce"><span class="kz-vyberpocet" id="kz-pocet"></span>' +
      '<button class="qz-next" id="kz-hotovo" type="button" disabled>' + T("Hotovo") + "\u00a0" + handArrowSvg(false) + "</button></div>";
  }
  function vybrane() {
    return [].map.call(body.querySelectorAll("#qz-box .kz-volba.vybrano"), function (b) { return +b.dataset.i; });
  }
  function zapojVyber(q) {
    var volby = body.querySelectorAll("#qz-box .kz-volba"), pocet = body.querySelector("#kz-pocet"), hotovo = body.querySelector("#kz-hotovo");
    // Telefon: záhlaví nad obrázkem bere místo, které chybí páté řadě dlaždic. Otázka se proto
    // otevře posunutá tak, že obrázek stojí u horní hrany (tam ho drží i position: sticky).
    var ram = body.querySelector(".qz-picframe.obr");
    if (ram && window.matchMedia && window.matchMedia("(max-width: 767px)").matches) {
      // Hned to nejde: dokud se obrázek nestáhl, rám nemá výšku a stránka není kam posunout.
      var posun = function () { if (pripojeno(ram) && !body.querySelector(".kz-volba:disabled")) {
        // Jen o vzdálenost rámu od horní hrany: scrollIntoView na přichyceném prvku přejede
        // a schová pod obrázek i proužek s časem.
        var o = ram.getBoundingClientRect().top - 6, kde = document.getElementById("quiz-root");
        if (o > 0 && kde) kde.scrollTop += o;
      } };
      var obr = ram.querySelector("img");
      if (obr && !obr.complete) obr.addEventListener("load", posun);
      za(80, posun);
      // Varianta 1 (hráč 17. 12.): v rámu 340×190 px se postavy schované v davu poznat nedají.
      // Obrázek se proto na telefonu otevře rovnou zvětšený; k dlaždicím vede tlačítko v lupě.
      var hned = function () { if (pripojeno(ram) && stav.tip == null && !stav.vyprselo) otevriLupu(ram.querySelector("img"), true); };
      if (obr && !obr.complete) obr.addEventListener("load", hned); else za(0, hned);
    }
    // Zvětšení klepnutím (hráč 2026-12-15, jen u tohoto typu): postavy vzadu mají na telefonu
    // kolem 40 px a co dělají, není poznat. Rám zůstává i po odpovědi, takže jde zvětšit i potom.
    if (ram) {
      var lupa = document.createElement("button");
      lupa.type = "button"; lupa.className = "kz-lupabtn"; lupa.textContent = T("Zvětšit");
      ram.appendChild(lupa);
      ram.classList.add("kz-luparam");
      ram.addEventListener("click", function () { otevriLupu(ram.querySelector("img")); });
    }
    var prekresli = function () {
      var n = vybrane().length, plno = n >= q.vyber.kolik;
      pocet.textContent = n ? T("Vybráno {n} z {k}", { n: n, k: q.vyber.kolik }) : T("Zatím nic neoznačeno");
      hotovo.disabled = !n;
      // Plný výběr: zbylé dlaždice zešednou, ať je vidět, proč na klepnutí nereagují.
      volby.forEach(function (b) { b.classList.toggle("plno", plno && !b.classList.contains("vybrano")); });
    };
    volby.forEach(function (b) {
      b.addEventListener("click", function () {
        if (stav.tip != null || stav.vyprselo) return;
        var je = b.classList.contains("vybrano");
        if (!je && vybrane().length >= q.vyber.kolik) return;
        b.classList.toggle("vybrano", !je);
        b.setAttribute("aria-pressed", je ? "false" : "true");
        prekresli();
      });
    });
    hotovo.addEventListener("click", function () { var v = vybrane(); if (v.length) odpovez(q.n, v); });
    prekresli();
  }
  // Obrázek přes celou obrazovku. Na telefonu má plnou VÝŠKU a posouvá se do stran: na šířku
  // displeje by byl stejně velký jako v rámu. Čas otázky běží dál; konec otázky lupu zavře (zastav).
  // Malé okno nad stránkou. `akce` = další tlačítko před zavíracím: { text, klik }. `zpet` = kam vrátit fokus.
  function okno(nadpis, obsah, zavrit, akce, zpet) {
    var stare = document.querySelector(".dn-procov"); if (stare) stare.remove();
    var ov = document.createElement("div");
    ov.className = "qz-cardov dn-procov";
    ov.setAttribute("role", "dialog");
    ov.setAttribute("aria-modal", "true");
    ov.tabIndex = -1;
    ov.setAttribute("aria-label", nadpis);
    ov.innerHTML = '<div class="qz-cardbox"><div class="qz-cardbody"><h3>' + esc(nadpis) + "</h3>" + obsah +
      (akce ? '<button type="button" class="qz-go dn-oknoakce">' + akce.text + "</button>" : "") +
      (akce ? '<button type="button" class="dn-oknozavri" aria-label="' + esc(zavrit) + '" title="' + esc(zavrit) + '">×</button>'
        : '<button type="button" class="qz-cardclose">' + zavrit + "</button>") + "</div></div>";
    var zavri = function () { ov.remove(); var p = zpet && document.getElementById(zpet); if (p) p.focus({ preventScroll: true }); };
    ov.addEventListener("click", function (e) { if (e.target === ov) zavri(); });
    ov.addEventListener("keydown", function (e) {
      e.stopPropagation();
      if (e.key === "Escape") { e.preventDefault(); zavri(); }
      if (e.key === "Enter" && e.target === ov) { e.preventDefault(); ov.querySelector(".dn-oknoakce, .qz-cardclose").click(); }
    });
    ov.querySelector(".qz-cardclose, .dn-oknozavri").addEventListener("click", zavri);
    var a = ov.querySelector(".dn-oknoakce");
    if (a) a.addEventListener("click", function () { ov.remove(); akce.klik(); });
    document.getElementById("qz-shell").appendChild(ov);
    // Fokus dostane okno, ne tlačítko: po návratu z přihlášení by na tlačítku svítil rámeček pro klávesnici.
    ov.focus({ preventScroll: true });
    return ov;
  }
  // Okno „Proč se přihlásit?“ z úvodu denní desítky. Bez rodu; slibuje jen to, co appka opravdu dělá.
  function procPrihlasit() {
    okno(T("Proč se přihlásit?"), '<ul class="kz-odrazky">' + [
        T("Hrát jde i bez profilu. Jen tě pak nikdo neuvidí v pořadí."),
        T("S profilem se objevíš v pořadí dne i týdne."),
        T("Kdo má po půlnoci nejvíc bodů, je <b>vítěz dne</b>. Druhý den ho tu uvidí všichni."),
        T("Stačí e-mail, žádné heslo. Ostatní uvidí jen tvou přezdívku.")
      ].map(function (t) { return "<li>" + t + "</li>"; }).join("") + "</ul>", T("Rozumím"), null, "dn-proc");
  }
  // Potvrzení po přihlášení (hráč 18. 12.: „nikde jsem to z toho nepoznal“). Dřív se po návratu
  // z Facebooku jen objevila přezdívka v rohu. Ukáže se jednou, hned po přihlášení.
  function vitejOkno(uvod) {
    var jak = cerstve; cerstve = "";
    if (!jak || !data || !data.ja) return;
    var h = data.denni && data.denni.hrac, hrat = uvod && !(h && h.dohrano) && body.querySelector("#dn-hrat");
    var ov = okno(jak === "novy" ? T("Profil je na světě!") : T("Přihlášení se povedlo!"),
      '<p class="dn-vitejkdo">' + T("Cestuješ jako") + " <b>" + esc(data.ja) + "</b></p>" +
      '<p class="dn-vitejtext">' + (uvod ? T("Svůj profil najdeš nahoře, stačí klepnout na přezdívku.") : T("Můžeš pokračovat tam, kde to před přihlášením skončilo.")) + "</p>",
      hrat ? T("Zavřít") : T("Rozumím"),
      hrat ? { text: (h && h.hotove.length ? T("Pokračovat ve hře") : T("Hrát dnešní desítku")) + "\u00a0" + handArrowSvg(false), klik: function () { hrat.click(); } } : null,
      "kz-profil");
    ov.classList.add("dn-vitej");
  }
  // Pár starších otázek má hlášku po pásmech ({deti, starsi, dospeli}); bez toho se ukázalo „[object Object]“ (18. 12.).
  function bezOpakovani(h, trefa) {
    // I s předponou a pomlčkou („Tentokrát vedle – …“, „Odvážný tip, bohužel vedle – …“, hráč 18. 12.).
    // Bez oddělovače se nestříhá: „Vedle mísy — …“ je obrat, ne verdikt.
    var zbytek = h.replace(trefa
      ? /^(?:(?:Jupí|Bravo|Výborně|Super|Bez mrknutí oka),\s+|(?:Bez zaváhání|Bez váhání,? a|Chladnokrevně|Zaslouženě)\s+)?správně(?:[.!,]|\s*[—–-](?=\s))\s+/i
      : /^(?:[^.!?—–]{0,40},\s+(?:ale|bohužel|přesto|ovšem)\s+|(?:Ne|Škoda),\s+)?(?:tentokrát\s+)?vedle(?:,?\s+tentokrát)?(?:[.!,]|\s*[—–-](?=\s))\s+/i, "");
    return zbytek === h ? h : velke(zbytek);
  }
  function textHlasky(x) {
    if (x && typeof x === "string" && x.charAt(0) === "{") { try { x = JSON.parse(x); } catch (e) {} }
    if (x && typeof x === "object") return x.dospeli || x.starsi || x.deti || "";
    return x || "";
  }
  function zavriLupu() { var l = document.querySelector(".kz-lupa"); if (l) l.remove(); }
  function otevriLupu(img, kVyberu) {
    if (!img || !img.getAttribute("src")) return;
    zavriLupu();
    var ov = document.createElement("div");
    ov.className = "kz-lupa";
    ov.setAttribute("role", "dialog");
    ov.setAttribute("aria-label", T("Zvětšený obrázek"));
    ov.innerHTML = '<div class="kz-lupaplocha"><img src="' + esc(img.getAttribute("src")) + '" alt=""></div>' +
      '<span class="kz-lupatip">' + T("Posouvej prstem do stran") + "</span>" +
      // Otevřená sama před výběrem: tlačítko vede k odpovědím a čas je vidět, jinak by pod lupou utíkal tajně.
      (kVyberu ? '<span class="kz-lupacas" id="kz-lupacas" aria-live="off"></span>' : "") +
      '<button type="button" class="kz-lupazavri">' + (kVyberu ? T("Vybrat odpovědi") + "\u00a0" + handArrowSvg(false) : T("Zavřít")) + "</button>";
    ov.addEventListener("click", zavriLupu);
    ov.addEventListener("keydown", function (e) {
      e.stopPropagation();
      if (e.key === "Escape") { e.preventDefault(); zavriLupu(); }
    });
    document.getElementById("qz-shell").appendChild(ov);
    var plocha = ov.querySelector(".kz-lupaplocha"), velky = plocha.querySelector("img");
    var naStred = function () { plocha.scrollLeft = (plocha.scrollWidth - plocha.clientWidth) / 2; };
    if (velky.complete) naStred(); else velky.addEventListener("load", naStred);
    var cas = ov.querySelector("#kz-lupacas");
    if (cas) {
      var obnov = function () { var sec = document.getElementById("kz-sec"); if (pripojeno(cas) && sec) cas.textContent = sec.textContent; };
      obnov(); kazdych(250, obnov);
    }
    ov.querySelector(".kz-lupazavri").focus();
  }
  // „4 ze 6“: před čtyřkou, šestkou a sedmičkou se čte „ze“.
  function zPoctu(a, b) { return a + (b === 4 || b === 6 || b === 7 ? " ze " : " z ") + b; }

  function zamkni(text) {
    body.querySelectorAll("#qz-box .qz-a").forEach(function (b, i) {
      b.disabled = true;
      if (i === stav.tip) b.classList.add("kz-tip");
    });
    body.querySelectorAll("#qz-box .kz-volba, #kz-hotovo").forEach(function (b) { b.disabled = true; });
    var st = body.querySelector("#kz-stav");
    if (st) st.textContent = text || "";
  }

  // Čas vypršel: server odhalení vydá až po lhůtě i s tolerancí na síť, proto chvilka navíc.
  function vyprselo(n) {
    stav.vyprselo = true;
    zamkni(T("Čas vypršel."));
    za(TOLERANCE_MS + 200, function () { if (stav.n === n) odhal(n); });
  }

  function odpovez(n, pick) {
    if (stav.tip != null || stav.vyprselo || stav.n !== n) return;
    stav.tip = pick;
    // Než server odpoví, ať je vidět, že se něco děje (jinak se klikalo znovu, persony 2026-12-10).
    zamkni(T("Odesílám…"));
    say("");
    // VÝPADEK NESMÍ HRU ZASEKNOUT (hráč 18. 12.: zamčené odpovědi, „Tip se nepodařilo odeslat“ a nic dál).
    // Dokud běží čas otázky, tip se posílá znovu, i při chybě serveru. Potom se ukáže odhalení
    // s „Další otázka“ stejně jako po vypršení času; odhal() si na spojení počká.
    var box = body.querySelector("#qz-box");
    var konec = stav.q.lhuta + TOLERANCE_MS;
    var posli = function (pokus) {
      // Výběr z více možností posílá seznam označených, běžná otázka jedno číslo.
      req(cesta() + "/odpoved" + jazykParam(), { method: "POST", body: Array.isArray(pick) ? { n: n, picks: pick } : { n: n, pick: pick }, limit_ms: 6000 }).then(function (r) {
        if (stav.n !== n || !pripojeno(box)) return;
        // Odpověď rovnou nese odhalení (server 2026-12-09), čekat se na nic nemusí.
        if (r.status === 200) return kresliOdhaleni(r.body);
        // Už odpovězeno (dvojklik, opakování po výpadku) nebo pozdě → odhalení zvlášť.
        if (r.status === 409 || r.status === 410) {
          if (r.status === 410) zamkni(T("Tip dorazil pozdě, tahle otázka se nepočítá."));
          return odhal(n);
        }
        var docasna = r.status === 0 || r.status === 429 || r.status >= 500;
        var pauza = Math.min(600 * (pokus + 1), 2400);
        if (docasna && ted() + pauza < konec) {
          zamkni(T("Spojení vázne, zkouším to znovu…"));
          return za(pauza, function () { posli(pokus + 1); });
        }
        zamkni(T("Tip se nepodařilo odeslat."));
        // Server odhalení vydá až po lhůtě i s tolerancí.
        za(konec + 200 - ted(), function () { if (stav.n === n) odhal(n); });
      });
    };
    posli(0);
  }

  function odhal(n) {
    req(cesta() + "/odhaleni/" + n + jazykParam()).then(function (r) {
      if (stav.n !== n) return;
      if (r.status === 425) return za(Math.min((r.body && r.body.za_ms) || 500, 1000), function () { odhal(n); });
      if (r.status !== 200) return za(1000, function () { if (stav.n === n) odhal(n); });
      kresliOdhaleni(r.body);
    });
  }

  function kresliOdhaleni(a) {
    var box = body.querySelector("#qz-box");
    if (!box || stav.n !== a.n || stav.odhaleno) return;
    stav.odhaleno = true;
    zastav();
    hlidejKonecKola(a.n);
    oznacHotovo(a.n);
    zapisRozbor(a.n, null, a);
    var ja = a.ja || {};
    var trefa = ja.correct;
    var btns = box.querySelectorAll(".qz-a");
    btns.forEach(function (b, i) {
      b.disabled = true;
      b.classList.add("locked");
      // Tealový vzhled tipu patří jen do čekání na odpověď serveru; po odhalení by přebil
      // barvy ok/bad a štítek by byl nečitelný (zelený či červený text na tealu).
      b.classList.remove("kz-tip");
      var s = b.querySelector("small");
      if (i === a.correct_index) { b.classList.add("ok"); if (s) s.textContent = T("Správně"); }
      else if (i === ja.pick) { b.classList.add("bad"); if (s) s.textContent = T("Tvůj tip"); }
      else if (s) s.remove();
    });
    // Výběr: zeleně nalezené, červeně špatně označené, zelený obrys u přehlédnutých.
    // Štítek v dlaždici nese totéž slovem, barva není jediný nosič.
    var vyb = a.vyber, tipy = vyb && vyb.tipy ? vyb.tipy : [];
    if (vyb) {
      box.querySelectorAll(".kz-volba").forEach(function (b, i) {
        b.disabled = true;
        var spravna = vyb.spravne.indexOf(i) >= 0, moje = tipy.indexOf(i) >= 0;
        b.classList.remove("vybrano", "plno");
        b.classList.add("odhaleno", spravna && moje ? "ok" : moje ? "bad" : spravna ? "chybi" : "mimo");
        if (spravna || moje) b.insertAdjacentHTML("afterbegin", "<small>" + (spravna && moje ? T("Máš") : moje ? T("Není tam") : T("Uteklo ti")) + "</small>");
      });
      var akce = box.querySelector(".kz-vyberakce"); if (akce) akce.remove();
    }
    var st = box.querySelector("#kz-stav"); if (st) st.remove();
    var bar = box.querySelector(".kz-casrow") || box.querySelector("#kz-timer"); if (bar) bar.remove();
    // JEDEN HLAS HOSTITELE: verdikt patří do bubliny pod odpověďmi spolu s hláškou,
    // horní bublina u odhalení mlčí (konzultace person 2026-12-07).
    say("");
    // Výběr má vždy počet nalezených, i když hráč nic neoznačil: „Tahle ti utekla“ je jednotné
    // číslo a nad čtyřmi štítky „Uteklo ti“ zněla jako chyba (hráč 17. 12.).
    var verdikt = trefa ? T("Správně!")
      : vyb ? T("Nalezeno {p}.", { p: zPoctu(vyb.nalezeno || 0, vyb.kolik) })
      : ja.pick == null ? T("Tahle ti utekla.") : T("Tentokrát vedle.");
    if (window.ZKPicframe) window.ZKPicframe.reveal();
    var stary = stav.score || 0;
    stav.score = ja.score || 0;
    var pill = body.querySelector("#kz-score b");
    if (pill && window.ZKAnim) window.ZKAnim.cislo(pill, stary, stav.score); else if (pill) pill.textContent = stav.score;

    var hlaska = textHlasky(trefa ? a.quip_correct : ja.pick == null ? "" : a.quip_wrong);
    // Hláška nezačne tím, co už řekl tučný verdikt (personas 18. 12.: „Správně! Správně.“, „Tentokrát vedle. Vedle.“).
    hlaska = bezOpakovani(hlaska, trefa);
    // „Správně X z Y“ je až po konci kola — během něj by počítala jen ty, kdo už odpověděli.
    var podil = a.odpovedelo ? N(a.odpovedelo, "Správně {t} z {n} hráče.", "Správně {t} z {n} hráčů.", "Správně {t} z {n} hráčů.", { t: a.trefilo }) : "";
    var posledniVKole = poradiKola(Math.floor(a.n / K.na_kolo)).every(function (m) { return m === a.n || jeHotovo(m); });
    // Bublina je řeč hostitele, takže bez uvozovek; verdikt tučně na začátku.
    box.insertAdjacentHTML("beforeend",
      // Body jsou i za částečný výběr, proto se řídí ziskem, ne tím, jestli je odpověď celá správně.
      '<div class="qz-hl points kz-body">' + (ja.points > 0
        ? ICO_STAR + " " + N(ja.points, '<b id="kz-zisk">+{n}</b> bod', '<b id="kz-zisk">+{n}</b> body', '<b id="kz-zisk">+{n}</b> bodů')
        : T("Bez bodů")) + "</div>" +
      '<div class="qz-quipbox kz-hlas"><div class="qz-ht"><b>' + verdikt + "</b>" +
        (hlaska ? " " + esc(hlaska) : "") + "</div></div>" +
      '<div class="qz-frow"><div class="qz-expl">' +
        (/\n/.test(a.explanation || "") ? vysvetleni(a.explanation, "kz-explbody") : esc(a.explanation || "")) +
        (podil ? '<span class="kz-podil">' + podil + "</span>" : "") + "</div>" +
      '<div class="qz-fbtns">' +
        (a.more_fact ? '<button class="qz-more" id="kz-more">' + viceO(a.about) + "</button>" : "") +
        '<button class="qz-next" id="kz-dalsi">' + (posledniVKole ? (K.denni ? T("Mrkni, jak to dopadlo") : T("Dokončit kolo")) : T("Další otázka")) + "\u00a0" + handArrowSvg(false) + "</button>" +
      "</div></div>");
    if (window.ZKPicframe && window.ZKPicframe.podObrazek) window.ZKPicframe.podObrazek(box);
    // Zisk se přetočí od nuly souběžně s celkovým skóre nahoře, ať je vidět, že spolu souvisí.
    var zisk = body.querySelector("#kz-zisk");
    if (zisk && window.ZKAnim) window.ZKAnim.cislo(zisk, 0, ja.points, 650, "+");
    var m = body.querySelector("#kz-more");
    if (m) m.addEventListener("click", function () { vice(a); });
    var d = body.querySelector("#kz-dalsi");
    d.addEventListener("click", function () {
      var karta = document.querySelector(".qz-cardov"); if (karta) karta.remove();
      zastav();
      hrajKolo(Math.floor(a.n / K.na_kolo));
    });
    d.focus({ preventScroll: true });
    // Telefon: „Další otázka“ bývá pod okrajem obrazovky a scrollovalo se u každé ze 40 otázek
    // (persony 2026-12-10). Posune se tak, aby tlačítko bylo vidět, verdikt zůstane nad ním.
    // Až po 1,5 s: odhalení samo za 480 ms posune k ilustraci (revealPic v quiz.js, „fotka je
    // odměna“) a dřívější posun by přebilo. Takhle hráč obrázek uvidí a pak sjede k tlačítku.
    if (window.matchMedia && window.matchMedia("(max-width: 767px)").matches) {
      za(1500, function () {
        if (!pripojeno(d)) return;
        // Hádanka s výběrem: sjet k tlačítku by vyhodnocené dlaždice schovalo za přichycený obrázek
        // a hráč by neviděl, co mu uteklo. Posune se tak, aby dlaždice stály hned pod obrázkem.
        var dl = body.querySelector(".kz-vyber"), ram = body.querySelector(".qz-picframe.obr");
        if (dl && ram) {
          dl.style.scrollMarginTop = (ram.offsetHeight + 16) + "px";
          dl.scrollIntoView({ block: "start", behavior: "smooth" });
          return;
        }
        if (d.getBoundingClientRect().bottom > window.innerHeight - 8) d.scrollIntoView({ block: "end", behavior: "smooth" });
      });
    }
    // Odpočet do konce kola běží i nad odhalením (zastav() výš zrušil ten z otázky).
    var prubeh = body.querySelector("#kz-prubeh");
    if (stav.q && stav.q.n === a.n) kazdych(1000, function () { if (pripojeno(prubeh)) prubeh.textContent = prubehText(stav.q); });
  }

  // Kolo má hráč za sebou dřív, než skončilo: čeká na přestávku (pevně koncem kola).
  function koloHotovo(i) {
    zastav();
    var c = casKola(K, i), posledni = i + 1 >= K.kol;
    stav = { faze: "hotovo", posledni: posledni, score: stav.score };
    var od = i * K.na_kolo, trefy = 0, pocet = 0;
    for (var n = od; n < od + K.na_kolo && n < K.pocet_otazek; n++) {
      pocet++;
      var z = rozborKviz === K.id && rozbor[n];
      if ((z && z.a && z.a.ja && z.a.ja.correct) || (hotoveKviz === K.id && trefene[n])) trefy++;
    }
    say(posledni ? T("Hotovo! Ještě chvilku, než dojedou ostatní, a jde se vyhlašovat.")
      : T("Hotovo! Dej si čaj, ostatní ještě luští."));
    body.innerHTML =
      '<div class="qz-screen qz-end kz-wrap kz-cekarna">' +
      '<p class="kz-stitek">' + T("{kolo}. kolo máš za sebou", { kolo: i + 1 }) + "</p>" +
      "<h2>" + T("{t} z {n} správně", { t: trefy, n: pocet }) + "</h2>" +
      '<p class="kz-tichy">' + (posledni ? T("Vyhlášení začne za") : T("Přestávka s pořadím začne za")) + "</p>" +
      '<p class="kz-velkycas" id="kz-cas">' + hodiny(c.do - ted()) + "</p>" +
      '<p class="kz-tichy">' + (posledni ? T("Ostatní ještě odpovídají. Rozbor kola uvidíš hned po vyhlášení.")
        : T("Ostatní ještě odpovídají. Celý rozbor kola uvidíš v přestávce.")) + "</p>" +
      upozorneniHtml() + charitaHtml(K) + "</div>";
    zapojUpozorneni();
    var el = body.querySelector("#kz-cas");
    kazdych(250, function () {
      if (!pripojeno(el)) return;
      var z = c.do - ted();
      el.textContent = hodiny(z);
      if (z <= 0) {
        upozorni(posledni ? T("Vyhlášení!") : T("Přestávka!"),
          posledni ? T("Kvíz skončil, pojď se podívat, kdo vyhrál.") : T("Průběžné pořadí po {kolo}. kole je venku.", { kolo: i + 1 }));
        hraj();
      }
    });
  }

  function vice(a) {
    var ov = document.createElement("div");
    ov.className = "qz-cardov";
    // U výběru je „správná odpověď“ výčet šesti názvů, do nadpisu se nehodí.
    ov.innerHTML = '<div class="qz-cardbox"><div class="qz-cardbody"><h3>' + (a.vyber ? viceO(a.about) : esc(a.correct_answer || T("Více"))) + "</h3>" +
      "<p>" + esc(a.more_fact) + "</p>" + '<button class="qz-go" data-close="1">' + T("Zpět") + "</button></div></div>";
    ov.addEventListener("click", function (e) { if (e.target === ov || e.target.dataset.close) ov.remove(); });
    document.getElementById("qz-shell").appendChild(ov);
  }

  // ------------------------------------------------------------------ rozbor kola (2026-12-08)
  // Odhalení trvá ~10 s a hláška s vysvětlením se za tu dobu přečíst nedá (hráč: „jak dlouho
  // mám na to, abych to přečetl?"). Čekat, až dočtou všichni, by znamenalo dotazovat server
  // a čekat na nejpomalejšího — proti tomu stojí celý kvíz podle hodin. Proto se vysvětlení
  // dočítá v PŘESTÁVCE (4 min) a po vyhlášení: karty jako v rozboru offline hry (.zk-rev).
  // Otázky a odhalení se sbírají během kola z toho, co klient stejně stáhl; ze serveru se
  // dotahuje jen to, co chybí (obnovení stránky, pozdní příchod) — server se nemění.
  var rozbor = {}, rozborKviz = null;
  function zapisRozbor(n, q, a) {
    if (!K || n == null) return;
    if (rozborKviz !== K.id) { rozbor = {}; rozborKviz = K.id; }
    var z = rozbor[n] || (rozbor[n] = {});
    if (q) z.q = q;
    if (a) z.a = a;
  }

  function nactiRozbor(kolo, uspesnost) {
    var od = (kolo - 1) * K.na_kolo, ns = [];
    ns = poradiKola(kolo - 1);
    var kvizId = K.id;
    return Promise.all(ns.map(function (n) {
      var z = (rozborKviz === kvizId && rozbor[n]) || {};
      var vezmi = function (cesta) {
        return req("/kviz/" + kvizId + cesta + n + jazykParam()).then(function (r) { return r.status === 200 ? r.body : null; });
      };
      return Promise.all([z.q ? z.q : vezmi("/q/"), z.a ? z.a : vezmi("/odhaleni/")]).then(function (x) {
        if (!x[0] || !x[1]) return null;
        // Úspěšnost („Trefilo 12 % hráčů“) jde z pořadí, jedním dotazem pro celé kolo. Znovu
        // stahovat odhalení každé otázky přetížilo D1 (zátěžový test 2026-12-10, 50 hráčů).
        var u = uspesnost && uspesnost[n];
        if (u) x[1] = Object.assign({}, x[1], { trefilo: u[0], odpovedelo: u[1] });
        if (K && K.id === kvizId) zapisRozbor(n, x[0], x[1]);
        return { q: x[0], a: x[1] };
      });
    }));
  }

  function rozborHtml(kolo, polozky) {
    polozky = (polozky || []).filter(Boolean);
    if (!polozky.length) return "";
    var trefy = 0, denni = !kolo && !!(K && K.denni);
    // Položky jdou v hráčově pořadí (nactiRozbor bere poradiKola), číslo je tedy pořadí v seznamu.
    var karty = polozky.map(function (p, i) {
      var q = p.q, a = p.a, ja = a.ja || {};
      var ok = !!ja.correct;
      if (ok) trefy++;
      var tip = ja.pick != null && q.options ? q.options[ja.pick] : null;
      // Výběr z více možností: tip je výčet označených.
      if (a.vyber) tip = a.vyber.tipy && q.options ? a.vyber.tipy.map(function (x) { return q.options[x]; }).join(" · ") : null;
      // Hodnota za dvojtečkou začíná velkým písmenem (CLAUDE.md), proto velke().
      var stitky = '<span class="zk-tag ok">✓ ' + esc(velke(a.correct_answer)) + "</span>" +
        (ok ? "" : tip == null ? '<span class="zk-tag miss">' + T("Bez tipu") + "</span>"
          : '<span class="zk-tag miss">' + T("Tvůj tip: {tip}", { tip: esc(velke(tip)) }) + "</span>") +
        (a.odpovedelo ? '<span class="zk-tag soft kz-uspesnost">' + T("Trefilo {p} % hráčů", { p: Math.round((a.trefilo || 0) / a.odpovedelo * 100) }) + "</span>" : "");
      return '<article class="zk-rev ' + (ok ? "ok" : "miss") + '"' + (denni ? ' id="dn-q-' + (i + 1) + '"' : "") + ">" +
        // Hádanka s výběrem jde zvětšit i v přehledu (hráč 17. 12.), stejně jako u otázky.
        '<div class="zk-revpic' + (a.vyber ? ' kz-luparam" role="button" tabindex="0" aria-label="' + T("Zvětšit obrázek") : "") + '">' +
          '<img src="img/' + esc(q.id) + '.jpg" alt="" loading="lazy" onerror="this.remove()">' +
          (a.vyber ? '<span class="kz-lupabtn" aria-hidden="true">' + T("Zvětšit") + "</span>" : "") +
          '<span class="zk-revno" aria-label="' + (ok ? T("Správně") : T("Špatně")) + '">' + (ok ? "✓" : "✕") + "</span></div>" +
        '<div class="zk-revtxt">' +
          '<p class="zk-revq"><span class="zk-revn">' + (i + 1) + ".</span> " + esc(q.question) + "</p>" +
          '<div class="zk-revtags">' + stitky + "</div>" +
          (a.explanation ? vysvetleni(a.explanation, "kz-revexpl") : "") +
          (a.more_fact ? '<details class="zk-revwhy"><summary>' + (a.about ? T("Více o {tema}", { tema: esc(a.about) }) : T("Více o tom")) + "</summary><p>" +
            esc(a.more_fact) + "</p></details>" : "") +
        "</div></article>";
    }).join("");
    // Denní desítka: kostičky jsou až tady, u otázek, na které vedou (hráč 17. 12.: „tohle úplně
    // odělej, nebo to dej až k tomuhle“). Nahoře výsledku byly navíc. Číslo je pořadí otázky,
    // barva výsledek, klepnutí sjede na otázku. Počet správných nese nadpis výsledku, tady by byl podruhé.
    var tecky = denni ? '<div class="dn-tecky" role="group" aria-label="' + T("Tvoje odpovědi popořadě") + '">' +
      polozky.map(function (p, i) {
        var t = !!(p.a.ja || {}).correct;
        return '<button type="button" class="' + (t ? "ok" : "bad") + '" data-n="' + (i + 1) + '" aria-label="' +
          T("Otázka {n}", { n: i + 1 }) + ": " + (t ? T("Správně") : T("Špatně")) + '">' + (i + 1) + "</button>";
      }).join("") + "</div>" : "";
    // Denní desítka: „Rozbor“ je školní slovo (hráč 15. 12.), a obrázky jsou tu velké (.dn-rozbor).
    return '<section class="zk-revlist kz-rozbor' + (denni ? " dn-rozbor" : "") + '"><h3>' +
      (denni ? T("Dnešní otázky a odpovědi") : (kolo ? T("Rozbor {kolo}. kola", { kolo: kolo }) : T("Rozbor")) + ' <span class="zk-revsum">' +
      T("{t} z {n} správně", { t: trefy, n: polozky.length }) + "</span>") + "</h3>" + tecky + karty + "</section>";
  }

  function ukazRozbor(kolo, poradiP) {
    (poradiP || Promise.resolve(null)).then(function (r) {
      return nactiRozbor(kolo, r && r.status === 200 && r.body ? r.body.uspesnost : null);
    }).then(function (pol) {
      var el = body.querySelector("#kz-rozbor");
      if (pripojeno(el)) el.innerHTML = rozborHtml(kolo, pol);
    });
  }

  // ------------------------------------------------------------------ pořadí
  function tabulka(po) {
    var radky = (po.top || []).map(function (r) {
      return '<div class="qz-standrow' + (r.misto === 1 ? " win" : "") + (r.ja ? " zk-me" : "") + '">' +
        '<span class="qz-rank">' + r.misto + ".</span>" +
        '<span class="qz-standname">' + esc(r.nick) + "</span>" +
        '<span class="qz-standscore">' + ICO_STAR + " " + r.score + "</span></div>";
    }).join("");
    var mimo = po.ja && !(po.top || []).some(function (r) { return r.ja; })
      ? '<div class="qz-standrow zk-me"><span class="qz-rank">' + po.ja.misto + '.</span><span class="qz-standname">' + T("Ty") + "</span>" +
        '<span class="qz-standscore">' + ICO_STAR + " " + po.ja.score + "</span></div>" : "";
    return '<div class="qz-standings">' + radky + mimo + "</div>";
  }

  function prestavka(kolo, dalsiOd) {
    zastav();
    stav = { faze: "prestavka", score: stav.score };
    say(T("Přestávka! Protáhni se, za chvíli jedeme dál."));
    body.innerHTML =
      '<div class="qz-screen qz-end kz-wrap">' +
      '<p class="kz-stitek">' + T("Po {kolo}. kole", { kolo: kolo }) + "</p><h2>" + T("Průběžné pořadí") + "</h2>" +
      '<div id="kz-poradi"><p class="kz-tichy">' + T("Načítám pořadí…") + "</p></div>" +
      '<p class="kz-odpocet">' + T('{kolo}. kolo začne za <span id="kz-cas">{cas}</span>', { kolo: kolo + 1, cas: hodiny(dalsiOd - ted()) }) + "</p>" +
      upozorneniHtml() + charitaHtml(K) + '<div id="kz-rozbor"></div></div>';
    zapojUpozorneni();
    var poradiP = req("/kviz/" + K.id + "/poradi");   // jeden dotaz pro pořadí i úspěšnost v rozboru
    ukazRozbor(kolo, poradiP);
    var el = body.querySelector("#kz-cas");
    kazdych(250, function () {
      if (!pripojeno(el)) return;
      var z = dalsiOd - ted();
      el.textContent = hodiny(z);
      if (z <= 0) {
        upozorni(T("{kolo}. kolo začíná!", { kolo: kolo + 1 }), T("Přestávka skončila, jede se dál."));
        hraj();
      }
    });
    poradiP.then(function (r) {
      var box = body.querySelector("#kz-poradi");
      if (!pripojeno(box)) return;
      if (r.status !== 200) { box.innerHTML = '<p class="kz-tichy">' + T("Pořadí se teď nenačetlo.") + "</p>"; return; }
      if (r.body.ja) stav.score = r.body.ja.score;
      box.innerHTML = tabulka(r.body) +
        (r.body.ja ? '<p class="kz-tichy">' + T("Jsi na <b>{misto}. místě</b> z {pocet}.", { misto: r.body.ja.misto, pocet: r.body.pocet }) + "</p>" : "");
    });
  }

  function konec() {
    zastav();
    stav = {};
    say(T("A máme vítěze!"));
    body.innerHTML =
      '<div class="qz-screen qz-end kz-wrap">' +
      '<p class="kz-stitek">' + T("Konec kvízu") + '</p><h2 id="kz-vitez">' + T("Vyhlášení") + "</h2>" +
      '<div id="kz-poradi"><p class="kz-tichy">' + T("Načítám výsledky…") + "</p></div>" +
      '<p class="kz-tichy" id="kz-dalsikviz"></p>' +
      '<button class="qz-go" id="kz-domu">' + T("Na úvod") + "\u00a0" + handArrowSvg(false) + "</button>" +
      // Rozbor posledního kola (to nemá přestávku) stojí POD tlačítkem jako v offline hře:
      // hlavní věc vyhlášení je pořadí a karta ke sdílení, rozbor je pro zvědavé.
      '<div id="kz-rozbor"></div></div>';
    body.querySelector("#kz-domu").addEventListener("click", nacti);
    var poradiP = req("/kviz/" + K.id + "/poradi");
    ukazRozbor(Math.ceil(K.pocet_otazek / K.na_kolo), poradiP);
    poradiP.then(function (r) {
      var box = body.querySelector("#kz-poradi");
      if (!pripojeno(box)) return;
      if (r.status !== 200) { box.innerHTML = '<p class="kz-tichy">' + T("Výsledky se teď nenačetly.") + "</p>"; return; }
      var po = r.body, v = po.top && po.top[0];
      if (v) body.querySelector("#kz-vitez").textContent = T("Vítěz: {nick}", { nick: v.nick });
      box.innerHTML = tabulka(po) +
        (po.ja ? '<p class="kz-tichy">' + T("Tvoje místo: <b>{misto}.</b> z {pocet}, správně {spravne} z {otazek}.",
          { misto: po.ja.misto, pocet: po.pocet, spravne: po.ja.spravne, otazek: K.pocet_otazek }) + "</p>" : "");
    });
    var kvizId = K.id;
    // Karta potřebuje i příští termín, proto se kreslí až po obou odpovědích.
    Promise.all([req("/kviz"), req("/kviz/" + kvizId + "/karta" + jazykParam())]).then(function (rr) {
      var r = rr[0], kr = rr[1];
      var dalsi = r.status === 200 && r.body.kviz && r.body.kviz.id !== kvizId ? r.body.kviz.starts_at : null;
      var el = body.querySelector("#kz-dalsikviz");
      if (pripojeno(el) && dalsi) el.textContent = T("Příští kvíz: {kdy}.", { kdy: kdy(dalsi) });
      if (kr.status === 200) karty(kr.body, dalsi);
    });
  }

  // ------------------------------------------------------------------ karta ke sdílení (2026-11-07)
  // Po vyhlášení dostane KAŽDÝ hráč obrázek se svým výsledkem (ne jen vítěz): hráč se chlubí
  // sám sebou, ne appkou, a proto se to opravdu sdílí — a každé sdílení nese adresu
  // a příští termín. Kreslí se v prohlížeči na canvas (bez knihovny, CSP beze změny),
  // čtverec 1080 px sedí do příspěvku i do story. Druhá karta „Výsledky večera“ (top 3)
  // je pro FB stránku po kvízu; je veřejná stejně jako pořadí.
  //
  // Obrázek se připraví HNED po načtení dat, ne až po kliknutí: navigator.share chce
  // čerstvé gesto a po čekání na vykreslení by ho prohlížeč odmítl (stejná past jako
  // u výzvy v quiz.js).
  function denKvizu(ms) {
    var d = new Intl.DateTimeFormat("en-US", { timeZone: "Europe/Prague", weekday: "short" }).format(new Date(ms));
    return d === "Sun" ? T("Nedělní Cestokvíz") : d === "Wed" ? T("Středeční Cestokvíz") : T("Večerní Cestokvíz");
  }
  function datumKarty(ms) { return fmt({ day: "numeric", month: "long", year: "numeric" }).format(new Date(ms)); }

  // Hláška podle umístění. První osoba (hráč to sdílí za sebe) a bez minulého času s rodem.
  function hlaskaKarty(misto, pocet) {
    if (pocet <= 1) return T("Celý kvíz jen pro mě. Vítězství je vítězství.");
    if (misto === 1) return T("Dnes vládnu světu. Aspoň do příštího kvízu.");
    if (misto <= 3) return T("Na stupních vítězů. Mapu mám v hlavě.");
    if (misto === pocet) return T("Poslední místo. Někdo ten svět objevovat musí.");
    if (misto <= Math.ceil(pocet / 2)) return T("Lepší polovina světa. Zeměpisně i jinak.");
    return T("Svět je velký a já mám ještě rezervy.");
  }

  function trefaText(t) {
    if (!t || t.odpovedelo < 2 || t.procent > 60) return "";
    if (t.trefilo === 1) return t.about
      ? T("Trefa večera: otázka o {tema}. Kromě mě ji nedal nikdo.", { tema: t.about })
      : T("Trefa večera: otázka. Kromě mě ji nedal nikdo.");
    return t.about
      ? T("Trefa večera: otázka o {tema}. Dalo ji jen {procent} % hráčů.", { tema: t.about, procent: t.procent })
      : T("Trefa večera: otázka. Dalo ji jen {procent} % hráčů.", { procent: t.procent });
  }

  function nactiObrazek(src) {
    return new Promise(function (ok) {
      var i = new Image();
      i.onload = function () { ok(i); };
      i.onerror = function () { ok(null); };
      i.src = src;
    });
  }

  function zaobleny(c, x, y, w, h, r) {
    c.beginPath();
    c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
  }

  // Vypíše text na jeden řádek, a když se nevejde, na DVA VYVÁŽENÉ (zlom tam, kde je delší
  // řádek nejkratší) — jinak by na druhém řádku zůstalo osamělé „hráčů.“. Vrací y pod textem.
  function odstavec(c, text, x, y, max, vyska) {
    text = String(text);
    if (c.measureText(text).width <= max) { c.fillText(text, x, y); return y + vyska; }
    var slova = text.split(" "), nej = null;
    for (var i = 1; i < slova.length; i++) {
      var a = slova.slice(0, i).join(" "), b = slova.slice(i).join(" ");
      var w = Math.max(c.measureText(a).width, c.measureText(b).width);
      if (!nej || w < nej.w) nej = { a: a, b: b, w: w };
    }
    c.fillText(nej.a, x, y); c.fillText(nej.b, x, y + vyska);
    return y + 2 * vyska;
  }

  // Body s mezerou v tisících (12 345), jak se v češtině píše; jinde podle zvyklostí jazyka.
  function cislo(n) { return Number(n || 0).toLocaleString(ZKJazyk.locale()); }

  function zkrat(c, text, max) {
    text = String(text);
    if (c.measureText(text).width <= max) return text;
    while (text.length > 1 && c.measureText(text + "…").width > max) text = text.slice(0, -1);
    return text + "…";
  }

  function podklad(c, W, H) {
    var g = c.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, "#fffaf0"); g.addColorStop(1, "#f6ead2");
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    c.strokeStyle = "#e3d5b8"; c.lineWidth = 4;
    zaobleny(c, 26, 26, W - 52, H - 52, 34); c.stroke();
  }

  function ilustrace(c, img, x, y, w, h) {
    c.save();
    c.shadowColor = "rgba(120, 90, 50, .22)"; c.shadowBlur = 26; c.shadowOffsetY = 8;
    c.fillStyle = "#fffdf6"; zaobleny(c, x - 10, y - 10, w + 20, h + 20, 30); c.fill();
    c.restore();
    c.save(); zaobleny(c, x, y, w, h, 22); c.clip();
    if (img) {
      var s = Math.max(w / img.width, h / img.height);
      c.drawImage(img, x + (w - img.width * s) / 2, y + (h - img.height * s) / 2, img.width * s, img.height * s);
    } else { c.fillStyle = "#eadcc0"; c.fillRect(x, y, w, h); }
    c.restore();
  }

  // Celá ilustrace bez ořezu (hráč 9. 12.: „u obrázku není vidět hlava… dej ho klidně větší,
  // aby to bylo celé“). Rám má přesně poměr obrázku a vejde se do maxW × maxH, takže ořez
  // v ilustrace() nic neubere. Vrací spodní hranu rámu.
  function ilustraceCela(c, img, cx, y, maxW, maxH) {
    var w = maxW, h = maxH;
    if (img && img.width && img.height) {
      var s = Math.min(maxW / img.width, maxH / img.height);
      w = Math.round(img.width * s); h = Math.round(img.height * s);
    }
    ilustrace(c, img, cx - w / 2, y, w, h);
    return y + h;
  }

  function hlavicka(c, S, starts_at) {
    c.textAlign = "center"; c.textBaseline = "alphabetic";
    c.fillStyle = "#2a7f7f"; c.font = "900 64px Nunito";
    c.fillText(denKvizu(starts_at), S / 2, 118);
    c.fillStyle = "#7a6a56"; c.font = "600 32px Nunito";
    c.fillText(velke(datumKarty(starts_at)), S / 2, 164);
  }

  function paticka(c, W, H, dalsi, text) {
    c.textAlign = "center";
    c.fillStyle = "#e2725b"; c.font = "900 36px Nunito";
    c.fillText("cestokviz.cz", W / 2, H - 96);
    c.fillStyle = "#7a6a56"; c.font = "600 28px Nunito";
    c.fillText(text ? text : dalsi ? T("Zahraj si taky. Další kvíz: {kdy}", { kdy: kdy(dalsi) }) : T("Zahraj si taky. Živý kvíz o zemích světa."), W / 2, H - 56);
  }

  // Karta hráče je NA VÝŠKU 4:5 (1080×1350, formát příspěvku na Instagramu i Facebooku), aby se
  // vešla celá ilustrace i text. Dřív čtverec 1080 s pevným rámem 860×372, do kterého se obrázek
  // ořezával — čtvercové záložní mode-party.jpg přišlo o horní třetinu včetně hlav.
  // Ilustrace do 920×560 (16:9 vyjde 920×518, čtverec 560×560) a celý blok (ilustrace + texty)
  // se svisle vycentruje mezi datum (164) a patičku (~1228) — výšku textu jde spočítat předem,
  // odstavec() láme nejvýš na dva řádky. Bez toho zůstávala dole díra ~200 px.
  function kreslitKartuHrace(d, dalsi) {
    var W = 1080, H = 1350, cv = document.createElement("canvas");
    cv.width = W; cv.height = H;
    var c = cv.getContext("2d"), ja = d.ja, t = ja.trefa;
    var src = t && trefaText(t) ? "img/" + t.id + ".jpg" : "assets/mode-party.jpg";
    return nactiObrazek(src).then(function (img) {
      return img || nactiObrazek("assets/mode-party.jpg");
    }).then(function (img) {
      podklad(c, W, H);
      hlavicka(c, W, d.kviz.starts_at);
      var maxW = W - 160, maxH = 560, ih = maxH;
      if (img && img.width && img.height) ih = Math.round(img.height * Math.min(maxW / img.width, maxH / img.height));
      var hl = hlaskaKarty(ja.misto, d.pocet);
      var tt0 = trefaText(t) || (ja.nejrychlejsi_ms ? T("Nejrychlejší správná odpověď: {s} s.", {
        s: (ja.nejrychlejsi_ms / 1000).toLocaleString(ZKJazyk.locale(), { minimumFractionDigits: 1, maximumFractionDigits: 1 }) }) : "");
      c.font = "800 34px Nunito"; var hlR = c.measureText(hl).width <= W - 200 ? 1 : 2;
      c.font = "600 30px Nunito"; var ttR = tt0 ? (c.measureText(tt0).width <= W - 240 ? 1 : 2) : 0;
      var blok = ih + 244 + (ttR ? 44 * hlR + 2 + 38 * (ttR - 1) : 44 * (hlR - 1));
      var Y = Math.max(200, Math.round(164 + (1228 - 164 - (blok + 8)) / 2));
      var yb = ilustraceCela(c, img, W / 2, Y, maxW, maxH);

      // „4. místo z 23“: velké číslo, menší zbytek, celé vycentrované.
      var a = T("{misto}. místo", { misto: ja.misto }), b = T(" z {pocet}", { pocet: d.pocet });
      c.font = "900 104px Nunito"; var wa = c.measureText(a).width;
      c.font = "800 52px Nunito"; var wb = c.measureText(b).width;
      var x0 = (W - wa - wb) / 2;
      c.textAlign = "left";
      c.fillStyle = "#3d3229"; c.font = "900 104px Nunito"; c.fillText(a, x0, yb + 118);
      c.fillStyle = "#7a6a56"; c.font = "800 52px Nunito"; c.fillText(b, x0 + wa, yb + 118);

      c.textAlign = "center";
      c.fillStyle = "#3d3229"; c.font = "700 36px Nunito";
      c.fillText(T("{spravne} z {otazek} správně · {body}", { spravne: ja.spravne, otazek: d.kviz.pocet_otazek,
        body: N(ja.score, "{n} bod", "{n} body", "{n} bodů", { n: cislo(ja.score) }) }), W / 2, yb + 176);

      c.fillStyle = "#2a7f7f"; c.font = "800 34px Nunito";
      var y = odstavec(c, hl, W / 2, yb + 244, W - 200, 44);
      if (tt0) { c.fillStyle = "#7a6a56"; c.font = "600 30px Nunito"; odstavec(c, tt0, W / 2, y + 2, W - 240, 38); }
      paticka(c, W, H, dalsi);
      return cv;
    });
  }

  function kreslitKartuVecera(d, dalsi) {
    var S = 1080, cv = document.createElement("canvas");
    cv.width = cv.height = S;
    var c = cv.getContext("2d");
    return nactiObrazek("assets/zk-tourney.jpg").then(function (img) {
      podklad(c, S, S);
      hlavicka(c, S, d.kviz.starts_at);
      ilustrace(c, img, (S - 250) / 2, 206, 250, 250);
      c.textAlign = "center"; c.fillStyle = "#3d3229"; c.font = "900 56px Nunito";
      c.fillText(T("Výsledky večera"), S / 2, 540);
      var barvy = ["#d9a441", "#a7a7a7", "#c47f4a"];
      // Řádky končí nejpozději na 824 px, „Hráli…“ pod nimi a patička od ~950 px.
      (d.top || []).forEach(function (r, i) {
        var y = 572 + i * 88;
        c.fillStyle = i === 0 ? "rgba(217, 164, 65, .16)" : "rgba(255, 253, 246, .9)";
        zaobleny(c, 150, y, S - 300, 76, 20); c.fill();
        c.fillStyle = barvy[r.misto - 1] || "#7a6a56";
        c.beginPath(); c.arc(196, y + 38, 26, 0, Math.PI * 2); c.fill();
        c.fillStyle = "#fff"; c.font = "900 30px Nunito"; c.textAlign = "center"; c.fillText(String(r.misto), 196, y + 49);
        c.textAlign = "left"; c.fillStyle = "#3d3229"; c.font = "800 36px Nunito";
        c.fillText(zkrat(c, r.nick, 520), 244, y + 50);
        c.textAlign = "right"; c.fillStyle = "#7a6a56"; c.font = "700 32px Nunito";
        c.fillText(N(r.score, "{n} bod", "{n} body", "{n} bodů", { n: cislo(r.score) }), S - 176, y + 50);
      });
      c.textAlign = "center"; c.fillStyle = "#7a6a56"; c.font = "600 30px Nunito";
      c.fillText(N(d.pocet, "Hrál {n} hráč.", "Hráli {n} hráči.", "Hrálo {n} hráčů."), S / 2, 572 + (d.top || []).length * 88 + 44);
      paticka(c, S, S, dalsi);
      return cv;
    });
  }

  function doSouboru(cv, jmeno) {
    return new Promise(function (ok) {
      cv.toBlob(function (b) { ok(b ? new File([b], jmeno, { type: "image/jpeg" }) : null); }, "image/jpeg", 0.92);
    });
  }

  // „Obrázek s výsledky večera“ (top 3) je pro pořadatele na Facebook, ne pro hráče (hráč 9. 12.:
  // „co je obrázek s výsledky večera?“). Vidí ho jen zařízení, na kterém se jednou otevřela
  // adresa s ?poradatel=1 — pak si to pamatuje v localStorage (kz_poradatel).
  function jePoradatel() {
    try {
      if (/[?&]poradatel=1(&|$)/.test(location.search)) localStorage.setItem("kz_poradatel", "1");
      return localStorage.getItem("kz_poradatel") === "1";
    } catch (e) { return false; }
  }

  function umiSdiletSoubor(soubor) { return !!(soubor && navigator.canShare && navigator.canShare({ files: [soubor] })); }
  function sdilejSoubor(soubor, text) {
    if (umiSdiletSoubor(soubor)) return navigator.share({ files: [soubor], text: text }).catch(function () {});
    stahniSoubor(soubor);
  }
  function stahniSoubor(soubor) {
    if (!soubor) return;
    var r = new FileReader();
    r.onload = function () {
      var a = document.createElement("a");
      a.href = r.result; a.download = soubor.name;
      document.body.appendChild(a); a.click(); a.remove();
    };
    r.readAsDataURL(soubor);
  }

  function karty(d, dalsi) {
    var misto = body.querySelector("#kz-dalsikviz");
    if (!pripojeno(misto) || !d || !d.pocet) return;
    var poradatel = jePoradatel();
    if (!d.ja && !poradatel) return;
    var sekce = document.createElement("section");
    sekce.className = "kz-pochlub";
    sekce.innerHTML = d.ja
      ? "<h3>" + T("Pochlub se") + '</h3><p class="kz-tichy">' + T("Obrázek s tvým výsledkem. Pošli ho kamarádům, ať příště hrají s tebou.") + "</p>" +
        '<img class="kz-kartanahled" id="kz-kartaja" alt="' + T("Karta s tvým výsledkem") + '">' +
        '<div class="kz-akce" id="kz-kartaakce"></div>'
      : "";
    if (poradatel) sekce.innerHTML += '<button type="button" class="kz-pinodkaz" id="kz-kartavecer">' + T("Obrázek s výsledky večera") + "</button>";
    misto.insertAdjacentElement("afterend", sekce);

    var datum = new Date(d.kviz.starts_at).toISOString().slice(0, 10);
    var text = T("Cestokvíz, živý kvíz o zemích světa: cestokviz.cz");
    var sdilej = function (soubor) { return sdilejSoubor(soubor, text); }, stahni = stahniSoubor;

    document.fonts.load("900 64px Nunito", "Cestokvíz ěščřžýáíéůú").then(function () {
      return Promise.all([d.ja ? kreslitKartuHrace(d, dalsi) : null, kreslitKartuVecera(d, dalsi)]);
    }).then(function (cvs) {
      if (!pripojeno(sekce)) return Promise.resolve(null);
      return Promise.all([
        cvs[0] ? doSouboru(cvs[0], "cestokviz-" + datum + "-muj-vysledek.jpg") : null,
        doSouboru(cvs[1], "cestokviz-" + datum + "-vysledky.jpg"),
      ]).then(function (sb) { return { cvs: cvs, sb: sb }; });
    }).then(function (x) {
      if (!x || !pripojeno(sekce)) return;
      var vecer = sekce.querySelector("#kz-kartavecer");
      if (vecer) vecer.addEventListener("click", function () { sdilej(x.sb[1]); });
      if (!d.ja) return;
      sekce.querySelector("#kz-kartaja").src = x.cvs[0].toDataURL("image/jpeg", 0.8);
      var muze = navigator.canShare && x.sb[0] && navigator.canShare({ files: [x.sb[0]] });
      // Kde jde sdílet soubor (telefon, ale i Chrome na Windows), je hlavní akce sdílení a „Na úvod“
      // ustoupí. Velké „Stáhnout obrázek“ bylo zbytečné (hráč 9. 12.) — všude je to tichý odkaz
      // pod náhledem. Tři tlačítka vedle sebe se na počítači slepila (hráč 13. 12.).
      var domu = body.querySelector("#kz-domu");
      if (domu && muze) domu.className = "qz-more";
      var akce = sekce.querySelector("#kz-kartaakce");
      akce.innerHTML = (muze
        ? '<button class="qz-go" id="kz-sdilet">' + T("Sdílet výsledek") + "\u00a0" + handArrowSvg(false) + "</button>" : "") +
        '<button type="button" class="kz-pinodkaz" id="kz-stahnout">' + T("Uložit obrázek") + "</button>";
      var bs = akce.querySelector("#kz-sdilet");
      if (bs) bs.addEventListener("click", function () { sdilej(x.sb[0]); });
      akce.querySelector("#kz-stahnout").addEventListener("click", function () { stahni(x.sb[0]); });
    });
  }

  // ------------------------------------------------------------------ denní desítka (2026-12-13)
  function nactiDenni() {
    req("/denni").then(function (r) {
      if (r.status !== 200) return chyba(T("Kvíz se nenačetl. Zkontroluj připojení a zkus to znovu."));
      data = r.body;
      var d = data.denni, h = d.hrac;
      K = { id: d.id, denni: true, starts_at: d.starts_at, konec_at: d.konec_at, kol: 1, na_kolo: d.pocet_otazek,
        pocet_otazek: d.pocet_otazek, limit_s: d.limit_s, odhaleni_s: 0, prestavka_s: 0,
        vyber: d.vyber || [], limit_vyber_s: d.limit_vyber_s || d.limit_s };
      ZKJazyk.nastavDostupne(data.jazyky);
      hotove = {}; trefene = {}; hotoveKviz = K.id; stav = { score: h ? h.score : 0 };
      if (h) {
        h.hotove.forEach(function (n) { hotove[n] = true; });
        h.trefene.forEach(function (n) { trefene[n] = true; });
      }
      if (zpetDoProfilu(false) && data.ja) { zpetDoProfilu(null); profil(); return vitejOkno(false); }
      // Přihlásil se u výsledku → zpátky na výsledek, už s místem v pořadí.
      if (chceHrat()) { var zpet = data.ja && h && h.dohrano; if (data.ja) chceHrat(false); if (zpet) { vysledekDne(); return vitejOkno(false); } }
      domuDenni();
      vitejOkno(true);
    });
  }

  function datumDne(volby) { return velke(fmt(volby).format(new Date(K.starts_at + 12 * 3600000))); }
  function serieText(n) { return N(n, "<b>{n}</b> den v řadě", "<b>{n}</b> dny v řadě", "<b>{n}</b> dní v řadě"); }

  function domuDenni() {
    var d = data.denni, h = d.hrac, dohrano = h && h.dohrano, rozehrano = h && !dohrano && h.hotove.length > 0;
    say(""); // hostitel na úvodu nemluví a není vidět (hráč 13. 12.: „zbytečný“), viz .dn-domu v quiz.css
    var jazyky = ZKJazyk.dostupne();
    var prepinac = jazyky.length > 1
      ? '<span class="kz-jazyky" role="group" aria-label="' + T("Jazyk") + '">' + jazyky.map(function (l) {
          return '<button type="button" data-jazyk="' + esc(l) + '" lang="' + esc(l) + '" aria-pressed="' +
            (l === ZKJazyk.jazyk() ? "true" : "false") + '">' + esc(ZKJazyk.nazev(l)) + "</button>";
        }).join("") + "</span>" : "";
    var mt = data.minuly_tyden, v = data.vcera;
    // Vítěz včerejška (hráč 13. 12.: „následující den sdělujeme vítěze“). Server ho pošle až
    // 00:30, kdy už nikdo nemůže dohrávat.
    var vcera = v ? '<section class="dn-vcera"><img src="assets/kviz-vitez-siroky.jpg" alt="" onerror="this.remove()"><div>' +
      '<p class="kz-stitek">' + T("Vítěz včerejška") + '</p><p class="dn-vitez">' + esc(v.nick) + "</p>" +
      '<p class="kz-tichy">' + T("{t} z {n} správně", { t: v.spravne, n: d.pocet_otazek }) + " · " + N(v.score, "{n} bod", "{n} body", "{n} bodů", { n: cislo(v.score) }) +
        // Z kolika vyhrál (hráč 18. 12.: „není tam z kolika“). Počet je stejný jako ve výsledku dne.
        "<br>" + T("Nejlepší z {n} hráčů", { n: v.pocet }) +
        (v.moje_misto === 1 ? "<br><b>" + T("To jsi ty. Gratulujeme!") + "</b>" : v.moje_misto ? "<br>" + T("Tvoje včerejší místo: <b>{misto}.</b> z {pocet}", { misto: v.moje_misto, pocet: v.pocet }) : "") +
      "</p></div></section>" : "";
    body.innerHTML =
      '<div class="qz-screen qz-modepick kz-domu dn-domu">' +
      (prepinac || data.ja ? '<nav class="qz-topmenu" aria-label="' + T("Profil") + '">' + prepinac +
        (data.ja ? '<button class="qz-topme" id="kz-profil" title="' + T("Můj profil") + '">' + esc(data.ja) + "</button>" : "") + "</nav>" : "") +
      '<div class="qz-titlewrap"><div class="qz-globebg" id="qz-globebg"></div><h2>Cestokvíz</h2></div>' +
      (dohrano ? "" :
        '<p class="qz-modesub">' + T("Každý den deset otázek o světě. Vízum nechceme, kufr nevážíme.") + "</p>") +
      '<section class="kz-karta"><img class="kz-hero" src="assets/kviz-hero-siroky.jpg" alt="" onerror="this.remove()"><div class="kz-obsah">' +
        // MÁLO TEXTU (hráč 13. 12.: „je tam strašně moc textu“): datum, nadpis a tlačítko.
        // Limit, půlnoc, přezdívka a vítěz jsou v pravidlech a u výsledku.
        '<p class="kz-stitek">' + esc(datumDne({ weekday: "long", day: "numeric", month: "long" })) + "</p>" +
        '<p class="kz-datum">' + (dohrano ? T("{t} z {n} správně", { t: h.spravne, n: d.pocet_otazek }) : T("Dnešních {n} otázek", { n: d.pocet_otazek })) + "</p>" +
        (d.serie > 1 ? '<p class="dn-serie">' + serieText(d.serie) + "</p>" : "") +
        // Po dohrání je hlavní akce hrát dál (hráč 17. 12.: „svůj výsledek už znám… co kdyby tam bylo
        // tlačítko, které mě posune na rychlou hru, tj. o kousek dolů?“). Výsledek zůstává jako vedlejší.
        (dohrano ? '<button class="qz-go dn-hlavni" id="dn-dalsi">' + T("Chci si ještě zahrát") + "</button>" +
            '<button class="qz-more dn-vedlejsi" id="dn-hrat">' + T("Můj dnešní výsledek") + "</button>"
          : '<button class="qz-go dn-hlavni" id="dn-hrat">' + (rozehrano
          ? T("Pokračovat od otázky {n}", { n: h.hotove.length + 1 }) : T("Hrát")) + "\u00a0" + handArrowSvg(false) + "</button>") +
        (dohrano ? '<p class="kz-odpocet" id="kz-odpocet"></p>' : "") +
        (data.ja ? "" : '<div class="kz-prihlaska dn-prihlasradek"><button type="button" class="kz-pinodkaz" id="dn-prihlasit">' + T("Přihlásit se a hrát o vítěze dne") + "</button>" +
          '<button type="button" class="dn-info" id="dn-proc" aria-label="' + esc(T("Proč se přihlásit?")) + '" title="' + esc(T("Proč se přihlásit?")) + '">i</button></div>') +
        "</div></section>" + (dohrano ? rychlaDenniHtml() : "") + vcera +
      pravidlaObal(
        // Pravidla znají i obrázkové otázky, hádanku s výběrem a rychlou hru (hráč 17. 12.: „je tu
        // zmíněna rychlá hra, poznávání osob z obrázků atd.?“ — nebyly, a 30 s neplatilo pro desátou).
        skupina("zk-tourney", T("Body"), bodyPravidla().concat([
          T("U hádanky s výběrem se počítá <b>poměrná část</b>: 3 nalezené z 5 jsou tři pětiny bodů. Špatně označená možnost nic neodečítá."),
        ])) +
        skupina("zk-live", T("Odpovídání"), [
          T("Každý den od půlnoci do půlnoci je tu <b>deset nových otázek</b>, pro všechny stejných. Včerejší se nevracejí, svět je dost velký."),
          T("Odpovědět jde <b>jen jednou</b>. Klik je jako razítko v pase, zpátky ho nesmažeš."),
          N(d.limit_s, "Na každou otázku je <b>{n} vteřina</b> a běží, až když si ji otevřeš. Mezi otázkami si dej klidně čaj, jen to stihni do půlnoci.",
            "Na každou otázku jsou <b>{n} vteřiny</b> a běží, až když si ji otevřeš. Mezi otázkami si dej klidně čaj, jen to stihni do půlnoci.",
            "Na každou otázku je <b>{n} vteřin</b> a běží, až když si ji otevřeš. Mezi otázkami si dej klidně čaj, jen to stihni do půlnoci."),
          T("Desátá otázka je <b>hádanka s výběrem</b>: v obrázku se schovalo několik známých postav, filmů nebo míst a hledáš je mezi deseti možnostmi. Je na ni <b>{n} vteřin</b>.",
            { n: d.limit_vyber_s || 90 }),
        ]) +
        skupina("zk-parta", T("Pořadí"), [
          T("Hrát můžeš <b>i bez přihlášení</b>. Do pořadí se ale dostaneš jen po přihlášení."),
          T("<b>Vítězem dne</b> je přihlášený hráč s nejvíc body. Při stejných bodech rozhoduje rychlost. Jméno najdeš druhý den na úvodu."),
          T("Body se sčítají i za týden, <b>od pondělí do neděle</b>. Kdo jich má nejvíc, je cestovatel týdne."),
          T("Hraješ každý den? Počítáme ti, <b>kolik dní za sebou</b> to zvládneš. S profilem o to nepřijdeš, ani když změníš telefon."),
          T("Hraje se <b>o slávu, ne o ceny</b>."),
          T("Po dohrání si můžeš dát <b>rychlou hru</b>, 10 otázek navíc z celého světa. Do pořadí se nepočítá, je jen pro radost."),
        ])) +
      // Pozvánka na připravovanou párty hru pod pravidly (hráč 17. 12.). Jen ohlášení, nic se nespouští,
      // proto <section>, ne tlačítko. Stejná stavba jako karta pravidel nad ní.
      '<section class="dn-pripravujeme"><img src="assets/kviz-party-siroky.jpg" alt="" onerror="this.remove()">' +
        '<span class="kz-pravidlatext"><span class="kz-stitek">' + T("Připravujeme") + "</span>" +
        '<span class="kz-pravidlah">' + T("Párty hra") + "</span>" +
        '<span class="kz-pravidlavtip">' + T("Jeden telefon nebo tablet, celá parta u stolu a otázky z celého světa. Kdo prohraje, myje nádobí.") + "</span></span></section>" +
      (mt ? '<p class="kz-minule">' + T("Cestovatel minulého týdne: <b>{nick}</b> ({body})", { nick: esc(mt.vitez.nick),
        body: N(mt.vitez.score, "{n} bod", "{n} body", "{n} bodů") }) + "</p>" : "") +
      '<div class="qz-legalfoot"><a href="podminky">' + T("Podmínky použití") + '</a> · <a href="soukromi">' + T("Ochrana údajů") +
        '</a> · <a href="smazani-uctu">' + T("Smazání profilu") + "</a></div></div>";
    if (window.ZKGlobe) window.ZKGlobe.bg();
    var pr = body.querySelector("#kz-profil");
    if (pr) pr.addEventListener("click", function () { profil(); });
    body.querySelectorAll(".kz-jazyky [data-jazyk]").forEach(function (b) {
      b.addEventListener("click", function () { if (b.dataset.jazyk !== ZKJazyk.jazyk()) { ZKJazyk.zvol(b.dataset.jazyk); zastav(); domuDenni(); } });
    });
    body.querySelector("#dn-hrat").addEventListener("click", function () {
      if (ted() >= K.konec_at) return nacti();     // stránka otevřená přes půlnoc → nový den
      if (dohrano) return vysledekDne();
      host(true);
      hrajKolo(0);
    });
    zapojRychlou();
    var dalsi = body.querySelector("#dn-dalsi");
    if (dalsi) dalsi.addEventListener("click", function () {
      var rh = body.querySelector("#kz-rychla");
      if (!rh) return;
      rh.scrollIntoView({ behavior: "smooth", block: "center" });
      rh.focus({ preventScroll: true });
    });
    var prihl = body.querySelector("#dn-prihlasit"), proc = body.querySelector("#dn-proc");
    // „i“ za odkazem (hráč 17. 12.: „dej za to i s vysvětlivkou, které zobrazí v popup“). Na úvod se
    // tím nepřidává řádek textu (zápis 2026-12-13), důvody jsou schované za klepnutím.
    if (proc) proc.addEventListener("click", procPrihlasit);
    if (prihl) prihl.addEventListener("click", function () {
      var el = document.createElement("div"); el.className = "kz-prihlaska dn-prihlaseni";
      if (proc) proc.remove();
      prihl.replaceWith(el);
      prihlasovani(el, T("Přihlas se a výsledky najdeš pod svou přezdívkou."));
    });
    if (hlaskaPrihlaseni && prihl) prihl.click();   // přihlášení se nepovedlo → hned ukázat proč
    var od = body.querySelector("#kz-odpocet");
    var tik = function () {
      if (ted() >= K.konec_at) return nacti();
      if (pripojeno(od)) od.textContent = T("Nová desítka: {za}", { za: odpocetText(K.konec_at - ted()) });
    };
    if (od) tik();
    kazdych(1000, tik);
  }

  // Jak výsledek pojmenovat. Počítají se i hosté; místo v pořadí (jen hráči s přezdívkou)
  // stojí zvlášť, ať se ta dvě čísla nepletou.
  // Dokud dohrálo málo lidí, NESMÍ věta prozradit, kolik jich je (hráč 2026-12-16: „aby člověk
  // neměl pocit, že hraje sám“). „První dnešní výsledek“ i „z 3 dalších hráčů“ jsou proto pryč
  // a pod deseti hráči se mluví jen o tom, jak se hráči dařilo.
  var MALO_HRACU = 10;
  function srovnani(ja) {
    if (ja.pocet < MALO_HRACU || !ja.lepsi_nez) {
      // Pořadí má přednost před počtem správných: kdo vede, nesmí slyšet, že se mu nedařilo
      // (hráč: „když jsem první, tak proč“). Věty neprozradí, kolik lidí hrálo.
      var konec = K && K.konec_at && ted() >= K.konec_at;
      if (ja.misto === 1) return konec ? T("Nejlepší výsledek dne. Tohle se počítá.") : T("Zatím vedeš. Do půlnoci to ale může kdokoli přepsat.");
      if (ja.misto === 2 || ja.misto === 3) return konec ? T("Na stupních vítězů. Pěkná práce.") : T("Zatím na stupních vítězů. Do půlnoci se to může hnout.");
      var s = ja.spravne || 0;
      if (s >= 9) return T("Skoro celý svět v malíčku.");
      if (s >= 7) return T("Pěkná výprava. S tímhle se dá cestovat.");
      if (s >= 4) return T("Půlka světa zmapovaná, zbytek počká na zítřek.");
      return T("Dnes to byla spíš procházka v mlze. Zítra se vyjasní.");
    }
    return T("Lepší výsledek než {p} % hráčů", { p: ja.lepsi_nez });
  }

  // Výzva k profilu pod „N. místo“ (hráč 16. 12.: „těch hlášek by mělo být i víc“). Střídá se
  // PO DNECH, ne při každém načtení: kdo si stránku obnoví, nemá vidět, že se věta mění.
  // Bez rodu a bez slova „přezdívka“; kdo vede, tomu se nemluví o dohánění.
  var VYZVY_PRVNI = [
    "Zatím cestuješ inkognito. S profilem se objevíš v pořadí a ostatní uvidí, koho mají dohánět.",
    "Zatím je to vítězství bez svědků. S profilem se zapíšeš do pořadí a všichni uvidí, kdo dnes vede.",
    "Vedeš, jenže o tom zatím ví jen tvůj prohlížeč. S profilem tě uvidí v pořadí a ostatní začnou nervózně hledat atlas.",
    "Jsi první, jenže zatím bez jména na startovní listině. S profilem se zapíšeš a ostatní uvidí, koho mají porazit.",
    "Takový výsledek je škoda nechat v šuplíku. S profilem ho uvidí celé pořadí.",
    "Na prvním místě zatím sedíš bez pasu. S profilem tě uvidí všichni a budou vědět, koho mají shodit."
  ];
  var VYZVY_DALSI = [
    "Zatím cestuješ inkognito. S profilem se objevíš v pořadí a uvidíš, koho máš dohánět.",
    "Bez profilu jedeš načerno. S ním se zapíšeš do pořadí a můžeš začít předjíždět.",
    "Zatím o tom víš jen ty a tvůj prohlížeč. S profilem se zařadíš mezi ostatní cestovatele.",
    "Tohle místo je zatím jen tužkou na mapě. S profilem ho zapíšeš inkoustem a můžeš se posouvat výš.",
    "Bez profilu cestuješ bez razítek v pasu. S ním se objevíš v pořadí a uvidíš, na koho se dotahuješ.",
    "Zatím stojíš mimo startovní listinu. S profilem se do ní zapíšeš a půjdeš s ostatními do křížku."
  ];
  function vyzvaKProfilu(prvni) {
    // Pořadové číslo dne od roku 1970: každý den další věta, po šesti dnech znovu od začátku.
    var sada = prvni ? VYZVY_PRVNI : VYZVY_DALSI, d = /^(\d{4})-(\d\d)-(\d\d)$/.exec(String((K && K.id) || ""));
    var den = d ? Math.round(Date.UTC(+d[1], d[2] - 1, +d[3]) / 864e5) : 0;
    return T(sada[den % sada.length]);
  }

  function vysledekDne() {
    zastav();
    body.innerHTML = '<div class="qz-screen qz-end kz-wrap dn-vysledek"><p class="kz-tichy">' + T("Načítám výsledky…") + "</p></div>";
    req(cesta() + "/vysledek" + jazykParam()).then(function (r) {
      if (!pripojeno(body) || !body.querySelector(".dn-vysledek")) return;
      // Poslední otázce ještě dobíhá tolerance na síť, za chvilku bude dohráno.
      if (r.status === 425) return za(1000, vysledekDne);
      if (r.status !== 200) return chyba(T("Výsledky se teď nenačetly."));
      kresliVysledekDne(r.body);
    });
  }

  function kresliVysledekDne(d) {
    var ja = d.ja, celkem = K.pocet_otazek, poPulnoci = ted() >= K.konec_at;
    // „Trefilo 100 % hráčů“ od jednoho člověka nic neříká; úspěšnost až od pěti odpovědí.
    d.rozbor.forEach(function (p) { if (p.a.odpovedelo < 5) p.a.odpovedelo = 0; });
    // Hostitel na výsledku dne mlčí a není vidět (hráč 16. 12.): výkon hodnotí věta pod
    // kostičkami a sova by to říkala podruhé. Viz .dn-vysledek v quiz.css.
    say("");
    var datumHtml = '<p class="kz-stitek dn-datum">' + esc(datumDne({ weekday: "long", day: "numeric", month: "long" })) + "</p>";
    // Výzva k přihlášení má být lákavá, ne formulář (hráč 15. 12.: „musí to být atraktivní,
    // abych měl chuť se registrovat“): vítěz v autě, velké místo a co za to hráč dostane.
    // Body patří k místu na kartě (hráč 17. 12.: „body tam dej taky“ / „to jsem chtěl přidat k obrázku“),
    // u hosta i u přihlášeného; řádek pod srovnáním je pak bez nich.
    var bodyKarty = '<p class="dn-ulozbody">' + ICO_STAR + " " + N(ja.score, "<b>{n}</b> bod", "<b>{n}</b> body", "<b>{n}</b> bodů") + "</p>";
    var bodyNaKarte = d.host ? !poPulnoci : !!d.poradi.ja;
    var bodyRadek = bodyNaKarte ? (d.serie > 1 ? '<p class="kz-tichy">' + serieText(d.serie) + "</p>" : "")
      : '<p class="kz-tichy">' + N(ja.score, "<b>{n}</b> bod", "<b>{n}</b> body", "<b>{n}</b> bodů") +
        (d.serie > 1 ? " · " + serieText(d.serie) : "") + "</p>";
    // Datum a srovnání jsou na kartě pod dělicí čarou (hráč 17. 12.: „to dej taky k obrázku… třeba
    // pod nějakou dělící čáru“), ať výsledek dne drží pohromadě a nerozsype se do volných řádků.
    // Odpočet do nové desítky taky (hráč 17. 12.: „tohle patří taky k obrázku“).
    var odpocetHtml = '<p class="kz-odpocet" id="kz-odpocet"></p>';
    var spodekKarty = '<div class="dn-kartaspod">' + datumHtml + '<p class="dn-srovnani">' + esc(srovnani(ja)) + "</p>" + bodyRadek + odpocetHtml + "</div>";
    var kartaHtml = '<section class="kz-karta dn-ulozit"><img class="dn-ulozobr" src="assets/kviz-vitez-siroky.jpg" alt="" onerror="this.remove()">' +
        '<div class="kz-obsah">' +
        (poPulnoci ? '<p class="dn-uloznadpis">' + T("Zítra o vítěze dne") + "</p>"
          : '<p class="kz-stitek">' + T("V dnešním pořadí by to bylo") + "</p>" +
            '<p class="dn-ulozmisto">' + T("<b>{misto}.</b> místo", { misto: ja.misto }) + "</p>" +
            bodyKarty +
            '<p class="dn-uloztext">' + vyzvaKProfilu(ja.misto === 1) + "</p>") +
        spodekKarty +
        '<div class="kz-prihlaska" id="dn-prihlaska"></div></div></section>';
    // Přihlášený hráč v pořadí dostane tutéž kartu bez výzvy (hráč 17. 12.: „po přihlášení zmizela
    // ta část s obrázkem?“ → „přidej kartu“). Místo se tím z řádku pod body stěhuje sem.
    var mojeKarta = !d.host && d.poradi.ja ? '<section class="kz-karta dn-ulozit dn-mojemisto"><img class="dn-ulozobr" src="assets/kviz-vitez-siroky.jpg" alt="" onerror="this.remove()">' +
        // „Z 28 cestovatelů v dnešním pořadí“ hráč 17. 12. vrátil („češtinsky dost divné“): počet
        // patří k místu („3. místo z 28“), štítek říká kde a věta pod tím jen to, že se může hnout.
        '<div class="kz-obsah"><p class="kz-stitek">' + (poPulnoci ? T("Konečné pořadí dne") : T("V dnešním pořadí")) + "</p>" +
        '<p class="dn-ulozmisto">' + T("<b>{misto}.</b> místo", { misto: ja.misto }) +
          ' <span class="dn-ulozz">' + T("z {pocet}", { pocet: ja.v_poradi }) + "</span></p>" +
        bodyKarty +
        (poPulnoci ? "" : '<p class="dn-uloztext">' + T("Do půlnoci se to ještě může hnout.") + "</p>") + spodekKarty + "</div></section>" : "";
    var karta = d.host ? kartaHtml : mojeKarta;
    body.innerHTML =
      '<div class="qz-screen qz-end kz-wrap dn-vysledek">' +
      // Cesta zpět je domeček vlevo nahoře jako u otázek (hráč 17. 12.: „na úvod se tam nehodí…
      // používejme ten domeček, ale dej ho někde nahoru“), ne tlačítko mezi odpočtem a pořadím.
      tlacitkoDomu() +
      // Hráč bez profilu (hráč 17. 12.: „ideálně by to začínalo rovnou tímhle, max nad to 6 z 10“)
      // vidí nahoře jen počet správných a hned kartu s místem; datum a kostičky jdou pod ni.
      (karta ? "" : datumHtml) +
      "<h2>" + T("{t} z {n} správně", { t: ja.spravne, n: celkem }) + "</h2>" +
      (karta ? karta : '<p class="dn-srovnani">' + esc(srovnani(ja)) + "</p>" + bodyRadek) +
      (d.poradi.ja && !mojeKarta ? '<p class="dn-misto">' + T("Dnešní místo: <b>{misto}.</b> z {pocet}", { misto: ja.misto, pocet: ja.v_poradi }) + "</p>" : "") +
      (karta ? "" : odpocetHtml) +
      // Pořadí hned pod kartou s místem, rychlá hra až za ním (persony 18. 12.: Ondrovi jde hlavně o pořadí).
      '<section class="dn-poradi"><div class="dn-prepinac" role="group" aria-label="' + T("Pořadí") + '">' +
        '<button type="button" data-p="poradi" aria-pressed="true">' + T("Dnešní pořadí") + "</button>" +
        '<button type="button" data-p="tyden" aria-pressed="false">' + T("Pořadí týdne") + '</button></div><div id="kz-poradi"></div></section>' +
      rychlaDenniHtml() +
      rozborHtml(0, d.rozbor) + "</div>";
    body.querySelector("#kz-uvod").addEventListener("click", nacti);
    zapojRychlou();
    var kresliPoradi = function (co) {
      var po = d[co], el = body.querySelector("#kz-poradi");
      el.innerHTML = po.top.length || po.ja ? tabulka(po) : "";
      // Prázdné pořadí nesmí působit, že nikdo nehraje (hráč 16. 12.). Server ho plní komparzem,
      // takže tohle nastane jen výjimečně; i pak věta mluví o čase, ne o samotě.
      if (!po.top.length) el.insertAdjacentHTML("beforeend", '<p class="kz-tichy">' + T("Den teprve začal, pořadí se plní během dne.") + "</p>");
      if (co === "poradi" && po.top.length) el.insertAdjacentHTML("beforeend", '<p class="kz-tichy">' + T("V pořadí jsou jen hráči s profilem. Při stejných bodech rozhoduje rychlost. Vítěze vyhlásíme po půlnoci.") + "</p>");
      if (co === "tyden") el.insertAdjacentHTML("beforeend", '<p class="kz-tichy">' + T("Body se sčítají od pondělí do neděle. Počítají se jen hráči s profilem.") + "</p>");
      body.querySelectorAll(".dn-prepinac button").forEach(function (b) { b.setAttribute("aria-pressed", b.dataset.p === co ? "true" : "false"); });
    };
    body.querySelectorAll(".dn-prepinac button").forEach(function (b) { b.addEventListener("click", function () { kresliPoradi(b.dataset.p); }); });
    kresliPoradi("poradi");
    var login = body.querySelector("#dn-prihlaska");
    if (login) prihlasovani(login, T("Založ si profil, stačí e-mail. Přezdívku vybereš hned potom, klidně Kapitán Kompas."));
    body.querySelectorAll(".dn-rozbor .zk-revpic.kz-luparam").forEach(function (r) {
      var otevri = function () { otevriLupu(r.querySelector("img")); };
      r.addEventListener("click", otevri);
      r.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); otevri(); } });
    });
    // Kostička sjede na svou otázku v přehledu a krátce ji zvýrazní.
    body.querySelectorAll(".dn-tecky button").forEach(function (b) {
      b.addEventListener("click", function () {
        var cil = body.querySelector("#dn-q-" + b.dataset.n);
        if (!cil) return;
        cil.scrollIntoView({ behavior: "smooth", block: "center" });
        cil.classList.add("dn-zvyrazni");
        za(1600, function () { cil.classList.remove("dn-zvyrazni"); });
      });
    });
    var od = body.querySelector("#kz-odpocet");
    var odpocet = function () {
      if (!pripojeno(od)) return;
      od.textContent = ted() >= K.konec_at ? T("Nová desítka je tady.") : T("Nová desítka: {za}", { za: odpocetText(K.konec_at - ted()) });
    };
    odpocet(); kazdych(1000, odpocet);
    // Sekce „Pochlub se“ s kartou ke sdílení je pryč (hráč 16. 12.: „lidi se nechtějí chlubit… uděláme
    // to za ně na fb i insta“). Vítěze dne zveřejňuje budík, functions/_lib/fb-vitez.js.
  }

  return {
    aktivni: AKTIVNI, open: open, stop: zastav,
    pristi: function () { return K && !K.denni ? { kdy: kdy(K.starts_at), prihlasen: !!K.prihlasen } : null; },
    denni: function () { return !!(K && K.denni); },
  };
})();
