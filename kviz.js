/* Cestokvíz — ŽIVÝ KVÍZ (2026-11-05). „Hospodský kvíz" ve dvou pevných termínech týdně.
 * Rozhodnutí a jejich důvody: CLAUDE.md, zápis 2026-11-05. Server: functions/_lib/kviz.js.
 *
 * Samostatný modul jako online.js: přebírá #qz-body. Když je AKTIVNI, quiz.js místo
 * rozcestníku otevře tenhle kvíz a ostatní režimy jsou schované (kód zůstává funkční).
 *
 * PRŮBĚH ŘÍDÍ HODINY. Celý večer je čistá funkce `starts_at` a čtyř délek (`casy()`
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
  function plur(n, a, b, c) { return n === 1 ? a : (n >= 2 && n <= 4 ? b : c); }
  function ted() { return Date.now() + posun; }
  function token() { try { return localStorage.getItem(TOKEN_KEY); } catch (e) { return null; } }

  function req(path, opts) {
    opts = opts || {};
    var h = { "content-type": "application/json" };
    var t = token();
    if (t) h.authorization = "Bearer " + t;
    return fetch(API + path, { method: opts.method || "GET", headers: h, body: opts.body ? JSON.stringify(opts.body) : undefined })
      .then(function (r) {
        return r.json().catch(function () { return null; }).then(function (b) {
          if (b && typeof b.server_now === "number") posun = b.server_now - Date.now();
          return { status: r.status, body: b };
        });
      }, function () { return { status: 0, body: null }; });
  }

  function zastav() { casovace.forEach(function (t) { clearTimeout(t); clearInterval(t); }); casovace = []; }
  function za(ms, fn) { casovace.push(setTimeout(fn, Math.max(0, ms))); }
  function kazdych(ms, fn) { casovace.push(setInterval(fn, ms)); }
  function pripojeno(el) { return el && el.isConnected; }

  // Zdroj registrace z odkazu (`?zdroj=fb-streda`) — vyhodnocení reklamy bez pixelu.
  function zdroj() {
    try {
      var z = new URLSearchParams(location.search).get("zdroj");
      if (z) sessionStorage.setItem("ck_zdroj", z);
      return sessionStorage.getItem("ck_zdroj") || null;
    } catch (e) { return null; }
  }

  // ------------------------------------------------------------------ čas a datum
  // KOPIE serverové casy() (functions/_lib/kviz.js). Změníš-li jednu, změň obě.
  var TOLERANCE_MS = 1500;
  function casy(k, n) {
    var naOtazku = (k.limit_s + k.odhaleni_s) * 1000;
    var kolo = Math.floor(n / k.na_kolo), i = n % k.na_kolo;
    var otevreno = k.starts_at + kolo * (k.na_kolo * naOtazku + k.prestavka_s * 1000) + i * naOtazku;
    var uzaverka = otevreno + k.limit_s * 1000;
    return { otevreno: otevreno, uzaverka: uzaverka, odhaleni_od: uzaverka + TOLERANCE_MS, odhaleni_do: uzaverka + k.odhaleni_s * 1000 };
  }
  var fmtDen = new Intl.DateTimeFormat("cs-CZ", { timeZone: "Europe/Prague", weekday: "long", day: "numeric", month: "long" });
  var fmtCas = new Intl.DateTimeFormat("cs-CZ", { timeZone: "Europe/Prague", hour: "numeric", minute: "2-digit" });
  function kdy(ms) { return velke(fmtDen.format(new Date(ms))) + " v " + fmtCas.format(new Date(ms)); }
  var DNY = ["neděli", "pondělí", "úterý", "středu", "čtvrtek", "pátek", "sobotu"];
  function terminyText(t) {
    return (t || []).map(function (x) { return DNY[x.den] + " v " + x.hod + ":" + String(x.min || 0).padStart(2, "0"); })
      .join(" a ");
  }
  function odpocetText(ms) {
    if (ms <= 0) return "Začínáme";
    var s = Math.floor(ms / 1000), d = Math.floor(s / 86400), h = Math.floor(s % 86400 / 3600), m = Math.floor(s % 3600 / 60);
    if (d >= 1) return "Za " + d + " " + plur(d, "den", "dny", "dní") + (h ? " a " + h + " " + plur(h, "hodinu", "hodiny", "hodin") : "");
    if (h >= 1) return "Za " + h + " " + plur(h, "hodinu", "hodiny", "hodin") + (m ? " a " + m + " " + plur(m, "minutu", "minuty", "minut") : "");
    var sek = s % 60;
    return "Za " + m + ":" + String(sek).padStart(2, "0");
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
  var CHYBY_PRIHLASENI = {
    zruseno: "Přihlášení se nedokončilo. Zkus to znovu, nebo jinou cestou.",
    vyprselo: "Přihlášení vypršelo. Zkus to prosím znovu.",
    google: "Google přihlášení nepotvrdil. Zkus to prosím znovu.",
    nenastaveno: "Přihlášení přes Google zatím není v provozu.",
  };
  function ulozToken(t) { try { localStorage.setItem(TOKEN_KEY, t); } catch (e) {} }
  function zpracujNavrat() {
    var m = location.hash.match(/^#(prihlasen|novy|odkaz|prihlaseni-chyba)=([^&]+)$/);
    if (!m) return null;
    try { history.replaceState(null, "", location.pathname + location.search); } catch (e) {}
    var hodnota = decodeURIComponent(m[2]);
    if (m[1] === "prihlasen") { ulozToken(hodnota); return null; }
    if (m[1] === "prihlaseni-chyba") {
      hlaskaPrihlaseni = CHYBY_PRIHLASENI[hodnota] || "Přihlášení se nepovedlo.";
      return null;
    }
    return m[1] === "novy" ? { novy: hodnota } : { odkaz: hodnota };
  }

  function overOdkaz(t) {
    say("Moment, ověřuju odkaz…");
    body.innerHTML = '<div class="qz-screen qz-end kz-wrap"><h2>Přihlašování</h2><p class="kz-tichy">Moment…</p></div>';
    req("/auth/odkaz/over", { method: "POST", body: { token: t } }).then(function (r) {
      if (r.status === 200 && r.body && r.body.token) { ulozToken(r.body.token); return nacti(); }
      if (r.status === 200 && r.body && r.body.novy) return dokoncitProfil(r.body.novy, r.body.email);
      hlaskaPrihlaseni = velke((r.body && r.body.error) || "Odkaz se nepodařilo ověřit.");
      nacti();
    });
  }

  /* Nový hráč z Googlu nebo e-mailu si zvolí přezdívku a potvrdí 13+. Bez toho profil
   * nevznikne (server: auth/dokoncit.js). */
  function dokoncitProfil(pruchod, email) {
    zastav();
    say("Vítej! Ještě jedna drobnost.");
    body.innerHTML =
      '<div class="qz-screen qz-end kz-wrap kz-dokonceni">' +
      "<h2>Ještě přezdívka</h2>" +
      '<p class="kz-tichy">' + (email ? "Přihlášení přes <b>" + esc(email) + "</b> proběhlo. " : "Přihlášení proběhlo. ") +
      "Pod přezdívkou tě uvidí ostatní v pořadí. Skutečné jméno se nikde neukazuje.</p>" +
      '<div class="kz-prihlaska">' +
        '<input class="qz-pname-in" id="kz-nick" maxlength="20" autocomplete="nickname" aria-label="Přezdívka" placeholder="Přezdívka">' +
        '<label class="qz-vyzvasouhlas"><input type="checkbox" id="kz-13"> Je mi aspoň 13 let a souhlasím s <a href="/podminky" target="_blank" rel="noopener">Podmínkami použití</a>.</label>' +
        '<button class="qz-go" id="kz-hotovo" disabled>Hotovo ' + handArrowSvg(false) + "</button>" +
        '<p class="qz-vyzvachyba" role="alert"></p>' +
      "</div></div>";
    var nick = body.querySelector("#kz-nick"), ch13 = body.querySelector("#kz-13"), btn = body.querySelector("#kz-hotovo");
    var chybaEl = body.querySelector(".qz-vyzvachyba");
    var hlidej = function () { btn.disabled = !(nick.value.trim().length >= 3 && ch13.checked); };
    nick.addEventListener("input", hlidej); ch13.addEventListener("change", hlidej);
    nick.focus();
    btn.addEventListener("click", function () {
      btn.disabled = true; chybaEl.textContent = "";
      req("/auth/dokoncit", { method: "POST", body: { pruchod: pruchod, nick: nick.value.trim(), age13: true } }).then(function (r) {
        if (r.status === 201 && r.body && r.body.token) { ulozToken(r.body.token); return nacti(); }
        if (r.status === 410) { hlaskaPrihlaseni = velke(r.body.error); return nacti(); }
        chybaEl.textContent = velke((r.body && r.body.error) || "Profil se nepodařilo založit.");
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
      if (K && K.prihlasen && ted() >= K.starts_at - 15 * 60 * 1000) rozcestnik(); else nacti();
    });
  }

  function nacti() {
    zastav();
    req("/kviz").then(function (r) {
      if (r.status !== 200) return chyba("Kvíz se nenačetl. Zkontroluj připojení a zkus to znovu.");
      data = r.body;
      K = data.kviz;
      // Po obnovení stránky uprostřed kvízu by odznak ukazoval 0 až do dalšího odhalení.
      if (K && K.moje_skore != null && !stav.score) stav.score = K.moje_skore;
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
    say("Ajaj.");
    body.innerHTML = '<div class="qz-screen qz-end kz-wrap"><h2>Něco se pokazilo</h2><p class="kz-tichy">' + esc(text) + "</p>" +
      '<button class="qz-go" id="kz-znovu">Zkusit znovu</button></div>';
    body.querySelector("#kz-znovu").addEventListener("click", nacti);
  }

  // ------------------------------------------------------------------ úvodní strana
  function domu() {
    say("Vítejte u Cestokvízu! Pravidelný kvíz, pevný čas, jeden vítěz.");
    var k = K;
    var fakta = k ? '<ul class="kz-fakta">' +
      "<li><b>" + k.kol + " " + plur(k.kol, "kolo", "kola", "kol") + "</b> po " + k.na_kolo + " otázkách</li>" +
      "<li><b>" + k.limit_s + " vteřin</b> na otázku</li>" +
      "<li>Asi <b>" + Math.round((k.konec_at - k.starts_at) / 60000 / 5) * 5 + " minut</b></li></ul>" : "";
    var bezi = k && ted() >= k.starts_at;
    var predchozi = data && data.predchozi && data.predchozi.vitez
      ? '<p class="kz-minule">Vítěz minulého kvízu: <b>' + esc(data.predchozi.vitez.nick) + "</b> (" +
        data.predchozi.vitez.score + " " + plur(data.predchozi.vitez.score, "bod", "body", "bodů") + "). Hráčů celkem: " +
        data.predchozi.pocet + "." +
        (data.predchozi.ja ? " Tvoje místo: <b>" + data.predchozi.ja.misto + ".</b>" : "") + "</p>"
      : "";
    body.innerHTML =
      '<div class="qz-screen qz-modepick kz-domu">' +
      // Cesta do profilu (2026-11-06) — hlavně kvůli smazání, které chce Google Play
      // i zásady. Stejná pilulka jako horní menu původního rozcestníku (.qz-topmenu).
      (data && data.ja ? '<nav class="qz-topmenu" aria-label="Profil"><button class="qz-topme" id="kz-profil" title="Můj profil">' +
        esc(data.ja) + "</button></nav>" : "") +
      '<div class="qz-titlewrap"><div class="qz-globebg" id="qz-globebg"></div><h2>Cestokvíz</h2></div>' +
      '<p class="qz-modesub">Živý kvíz o zemích světa. Každou ' + esc(terminyText(data && data.terminy)) +
      ". Odpovídá se na čas a na konci vyhlásíme vítěze.</p>" +
      (k ? '<section class="kz-karta">' +
        '<img class="kz-hero" src="assets/mode-party.jpg" alt="" onerror="this.remove()">' +
        '<div class="kz-obsah">' +
        '<p class="kz-stitek">' + (bezi ? "Právě běží" : "Příští kvíz") + "</p>" +
        '<p class="kz-datum">' + esc(kdy(k.starts_at)) + "</p>" +
        '<p class="kz-odpocet" id="kz-odpocet">' + esc(odpocetText(k.starts_at - ted())) + "</p>" +
        fakta +
        '<p class="kz-pocet" id="kz-pocet">' + pocetText(k.pocet_hracu) + "</p>" +
        '<div class="kz-prihlaska" id="kz-prihlaska"></div>' +
        "</div></section>" + charitaHtml(k) : '<section class="kz-karta"><p class="kz-datum">Příští kvíz se připravuje</p></section>') +
      krokyHtml(k) +
      predchozi +
      '<div class="qz-legalfoot"><a href="podminky">Podmínky použití</a> · <a href="soukromi">Ochrana údajů</a> · <a href="smazani-uctu">Smazání profilu</a></div>' +
      "</div>";
    if (window.ZKGlobe) window.ZKGlobe.bg();
    var pr = body.querySelector("#kz-profil");
    if (pr) pr.addEventListener("click", function () { profil(); });
    if (!k) return;
    var el = body.querySelector("#kz-odpocet");
    kazdych(1000, function () {
      if (!pripojeno(el)) return;
      el.textContent = odpocetText(k.starts_at - ted());
      if (k.prihlasen && ted() >= k.starts_at - 15 * 60 * 1000) rozcestnik();
    });
    prihlaska(body.querySelector("#kz-prihlaska"));
  }

  // Tři kroky večera, každý s ilustrací (2026-11-06, hráč: „to je dost nuda… žádné ilustrace?“).
  // Ilustrace jsou z online lobby, které je v režimu kvízu schované, takže se nikde nepotkají.
  function krokyHtml(k) {
    var limit = k ? k.limit_s : 30;
    var krok = function (img, nadpis, text) {
      return '<li><img src="assets/' + img + '.jpg" alt="" onerror="this.style.visibility=&quot;hidden&quot;">' +
        "<b>" + nadpis + "</b><span>" + text + "</span></li>";
    };
    return '<section class="kz-kroky"><h3>Jak to probíhá</h3><ol>' +
      krok("zk-parta", "Přihlas se předem", "Přes Google nebo e-mail, za pár vteřin. Připomínku si dej do kalendáře, ať ti večer neuteče.") +
      krok("zk-live", "Odpovídej na čas", limit + " vteřin na otázku. Body za správnou odpověď i za rychlost.") +
      krok("zk-tourney", "Vyhlásíme vítěze", "Mezi koly průběžné pořadí, na konci jeden vítěz. Odnese si jen slávu, ale velkou.") +
      "</ol></section>";
  }

  function pocetText(n) {
    if (!n) return "Zatím se nikdo nepřihlásil. Buď první.";
    return "Přihlášen" + plur(n, "", "i", "o") + " " + n + " " + plur(n, "hráč", "hráči", "hráčů") + ".";
  }

  function charitaHtml(k) {
    var c = k && k.charita;
    if (!c || !c.nazev) return "";
    return '<section class="kz-charita"><p class="kz-stitek">Hrajeme pro dobrou věc</p>' +
      "<h3>" + esc(c.nazev) + "</h3>" + (c.text ? "<p>" + esc(c.text) + "</p>" : "") +
      (c.url ? '<a class="kz-charitalink" href="' + esc(c.url) + '" target="_blank" rel="noopener">Podpořit sbírku</a>' : "") +
      '<p class="kz-tichy">Příspěvek je dobrovolný a na kvíz nemá žádný vliv.</p></section>';
  }

  /* Přihláška do kvízu PŘÍMO NA ÚVODNÍ STRANĚ (vzor profilVeVyzve v quiz.js):
   * přihlášený vidí jedno tlačítko, ostatní přezdívku + PIN + 13+. Nová přezdívka založí
   * profil, známá přihlásí (ZKOnline.zalozNeboPrihlas). */
  function prihlaska(el) {
    var k = K;
    if (!el || !k) return;
    if (k.prihlasen) {
      chceHrat(false);
      el.innerHTML = '<p class="kz-ok">Máš místo v kvízu' + (data.ja ? " jako <b>" + esc(data.ja) + "</b>" : "") + ".</p>" +
        '<div class="kz-akce"><button class="qz-more" id="kz-kalendar">Přidat do kalendáře</button>' +
        (ted() >= k.starts_at - 15 * 60 * 1000 ? '<button class="qz-go" id="kz-cekarna">Do čekárny ' + handArrowSvg(false) + "</button>" : "") +
        "</div>";
      el.querySelector("#kz-kalendar").addEventListener("click", kalendar);
      var c = el.querySelector("#kz-cekarna");
      if (c) c.addEventListener("click", rozcestnik);
      return;
    }
    if (data.ja) {
      el.innerHTML = '<p class="kz-tichy">Pod přezdívkou <b>' + esc(data.ja) + "</b></p>" +
        '<button class="qz-go" id="kz-prihlasit">Chci hrát ' + handArrowSvg(false) + "</button>" +
        '<p class="qz-vyzvachyba" role="alert"></p>';
      el.querySelector("#kz-prihlasit").addEventListener("click", function () { zapis(el); });
      // Přišel z přihlášení, které spustil tlačítkem u kvízu → místo rovnou zapsat.
      if (chceHrat()) { chceHrat(false); zapis(el); }
      return;
    }
    var P = (data && data.prihlaseni) || {};
    if (P.google || P.email) {
      el.innerHTML =
        '<p class="kz-tichy">Přihlas se a místo v kvízu máš jisté.</p>' +
        (P.google ? '<button class="kz-google" id="kz-google">' + G_LOGO + "Pokračovat přes Google</button>" : "") +
        (P.google && P.email ? '<p class="kz-nebo">Nebo e-mailem</p>' : "") +
        (P.email ? '<div class="kz-emailrad" id="kz-emailrad">' +
          '<input class="qz-pname-in" id="kz-email" type="email" autocomplete="email" maxlength="254" aria-label="E-mail" placeholder="Tvůj e-mail">' +
          '<button class="qz-more" id="kz-poslat">Poslat odkaz</button></div>' : "") +
        '<p class="qz-vyzvachyba" role="alert">' + esc(hlaskaPrihlaseni) + "</p>" +
        '<p class="kz-souhlas">Přihlášením souhlasíš s <a href="/podminky" target="_blank" rel="noopener">Podmínkami použití</a> a profil je od 13 let.</p>' +
        '<button class="kz-pinodkaz" id="kz-pinukaz">Nebo přezdívka a PIN</button>' +
        '<div class="kz-pinform" id="kz-pinform" hidden></div>';
      hlaskaPrihlaseni = "";
      var g = el.querySelector("#kz-google");
      if (g) g.addEventListener("click", function () { chceHrat(true); location.href = API + "/auth/google"; });
      var posl = el.querySelector("#kz-poslat");
      if (posl) {
        var pole = el.querySelector("#kz-email");
        var odeslat = function () { posliOdkaz(el, pole.value.trim()); };
        posl.addEventListener("click", odeslat);
        pole.addEventListener("keydown", function (e) { if (e.key === "Enter") odeslat(); });
      }
      el.querySelector("#kz-pinukaz").addEventListener("click", function () {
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
    if (!/^[^\s@]+@[^\s@.]+\.[^\s@]{2,}$/.test(email)) { chybaEl.textContent = "Tohle nevypadá jako e-mail."; return; }
    chybaEl.textContent = "";
    btn.disabled = true;
    chceHrat(true);
    req("/auth/odkaz", { method: "POST", body: { email: email } }).then(function (r) {
      if (!pripojeno(el)) return;
      if (r.status !== 200) {
        btn.disabled = false;
        chybaEl.textContent = velke((r.body && r.body.error) || "Odkaz se nepodařilo poslat.");
        return;
      }
      var rad = el.querySelector("#kz-emailrad");
      rad.outerHTML = '<p class="kz-ok kz-odeslano">Odkaz je na cestě do <b>' + esc(email) + "</b>.</p>" +
        '<p class="kz-tichy">Po otevření odkazu tě appka přihlásí. Nic nedorazilo? Mrkni do hromadné pošty a spamu.</p>' +
        (r.body.dev_odkaz ? '<p class="kz-tichy"><a href="' + esc(r.body.dev_odkaz) + '" id="kz-devodkaz">Otevřít odkaz (jen lokální vývoj)</a></p>' : "");
      var dev = el.querySelector("#kz-devodkaz");
      if (dev) dev.addEventListener("click", function (e) { e.preventDefault(); location.href = this.href; location.reload(); });
    });
  }

  function pinFormular(el) {
    el.innerHTML =
      '<p class="kz-tichy">Stačí přezdívka a PIN. Nová přezdívka založí profil, známá tě přihlásí.</p>' +
      '<div class="qz-vyzvapole">' +
        '<input class="qz-pname-in" id="kz-nick" maxlength="20" autocomplete="username" aria-label="Přezdívka" placeholder="Přezdívka">' +
        '<input class="qz-pname-in" id="kz-pin" type="password" inputmode="numeric" maxlength="8" autocomplete="current-password" aria-label="PIN" placeholder="PIN (4 až 8 číslic)">' +
      "</div>" +
      '<label class="qz-vyzvasouhlas"><input type="checkbox" id="kz-13"> Je mi aspoň 13 let a souhlasím s <a href="/podminky" target="_blank" rel="noopener">Podmínkami použití</a>.</label>' +
      '<button class="qz-go" id="kz-prihlasit" disabled>Chci hrát ' + handArrowSvg(false) + "</button>" +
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
    var btn = el.querySelector("#kz-prihlasit");
    if (btn) btn.disabled = true;
    req("/kviz/" + K.id + "/prihlasit", { method: "POST", body: { zdroj: zdroj() } }).then(function (r) {
      if (!pripojeno(el)) return;
      if (r.status !== 200) {
        var ch = el.querySelector(".qz-vyzvachyba");
        if (ch) ch.textContent = velke((r.body && r.body.error) || "Přihlášení do kvízu se nepovedlo.");
        if (btn) btn.disabled = false;
        return;
      }
      K.prihlasen = true;
      K.pocet_hracu = r.body.pocet_hracu;
      var p = body.querySelector("#kz-pocet");
      if (p) p.textContent = pocetText(K.pocet_hracu);
      say("Máš místo! Připomínku si dej do kalendáře, ať na kvíz nezapomeneš.");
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
    say("Tvůj profil. Ostatní z něj vidí jen přezdívku v pořadí.");
    body.innerHTML = '<div class="qz-screen qz-end kz-wrap kz-profil"><h2>Můj profil</h2><p class="kz-tichy">Moment…</p></div>';
    req("/me").then(function (r) {
      if (r.status === 401) { try { localStorage.removeItem(TOKEN_KEY); } catch (e) {} return nacti(); }
      if (r.status !== 200 || !r.body) return chyba("Profil se nenačetl. Zkontroluj připojení a zkus to znovu.");
      kresliProfil(r.body, chybaText);
    });
  }

  function kresliProfil(m, chybaText) {
    var cesty = [];
    if ((m.prihlaseni || []).indexOf("google") >= 0) cesty.push("Přes Google");
    if ((m.prihlaseni || []).indexOf("email") >= 0) cesty.push("Odkazem e-mailem");
    if (m.ma_pin) cesty.push("Přezdívkou a PINem");
    var P = (data && data.prihlaseni) || {};
    var googlem = (m.prihlaseni || []).indexOf("google") >= 0 && P.google;
    var mailem = (m.prihlaseni || []).indexOf("email") >= 0 && P.email;

    var smazani;
    if (m.ma_pin) {
      smazani =
        '<input class="qz-pname-in" id="kz-delpin" type="password" inputmode="numeric" maxlength="8" autocomplete="current-password" aria-label="PIN" placeholder="Potvrď svým PINem">' +
        '<button type="button" class="zk-dangerlink" id="kz-smazat">Smazat profil natrvalo</button>';
    } else if (m.cerstve) {
      smazani = '<button type="button" class="zk-dangerlink" id="kz-smazat">Smazat profil natrvalo</button>';
    } else {
      smazani =
        '<p class="kz-tichy">Profil nemá PIN, takže smazání potvrdíš novým přihlášením. Pak tě vrátíme sem.</p>' +
        '<div class="kz-akce">' +
        (googlem ? '<button class="kz-google" id="kz-reg">' + G_LOGO + "Přihlásit se přes Google</button>" : "") +
        (mailem ? '<button class="qz-more" id="kz-rem">Poslat odkaz na ' + esc(m.email || "e-mail") + "</button>" : "") +
        "</div>" +
        (googlem || mailem ? "" : '<p class="kz-tichy">Tahle cesta přihlášení teď není v provozu. Napiš nám a profil smažeme ručně.</p>');
    }

    body.innerHTML =
      '<div class="qz-screen qz-end kz-wrap kz-profil">' +
      '<button class="qz-back" id="kz-zpet">' + handArrowSvg(true) + " Zpět na kvíz</button>" +
      "<h2>Můj profil</h2>" +
      '<p class="kz-profilnick">' + esc(m.nick) + "</p>" +
      '<p class="kz-tichy">Přihlašování: ' + esc(cesty.join(", ") || "Neznámé") +
        (m.email ? ". E-mail: " + esc(m.email) : "") + ".</p>" +
      (chybaText ? '<p class="qz-vyzvachyba" role="alert">' + esc(velke(chybaText)) + "</p>" : "") +

      '<section class="kz-sekce"><h3>Odhlášení</h3>' +
        '<p class="kz-tichy">Odpojíš se jen na tomhle zařízení. Profil i místo v kvízu zůstávají.</p>' +
        '<button class="qz-more" id="kz-odhlasit">Odhlásit se</button></section>' +

      '<section class="kz-sekce"><h3>Smazání profilu</h3>' +
        '<p class="kz-tichy">Zmizí přezdívka, e-mail i propojení s Googlem a z nadcházejících kvízů tě odhlásíme. ' +
        "V pořadí odehraných večerů zůstaneš jako „Smazaný hráč“, ať se ostatním nepřepíše umístění. Vrátit to nejde.</p>" +
        '<div class="kz-smazani" id="kz-smazani">' + smazani + "</div>" +
        '<p class="kz-souhlas"><a href="smazani-uctu" target="_blank" rel="noopener">Co se smaže a co zůstane</a> · ' +
          '<a href="soukromi" target="_blank" rel="noopener">Ochrana údajů</a></p>' +
      "</section></div>";

    body.querySelector("#kz-zpet").addEventListener("click", nacti);
    body.querySelector("#kz-odhlasit").addEventListener("click", function () {
      try { localStorage.removeItem(TOKEN_KEY); } catch (e) {}
      say("Odhlášeno. Profil na tebe počká.");
      nacti();
    });
    var reg = body.querySelector("#kz-reg");
    if (reg) reg.addEventListener("click", function () {
      zpetDoProfilu(true);
      location.href = API + "/auth/google";
    });
    var rem = body.querySelector("#kz-rem");
    if (rem) rem.addEventListener("click", function () {
      rem.disabled = true;
      zpetDoProfilu(true);
      req("/auth/odkaz", { method: "POST", body: { sobe: true } }).then(function (r) {
        var el = body.querySelector("#kz-smazani");
        if (!pripojeno(el)) return;
        if (r.status !== 200) { rem.disabled = false; return kresliProfil(m, (r.body && r.body.error) || "Odkaz se nepodařilo poslat."); }
        el.innerHTML = '<p class="kz-ok">Odkaz je na cestě do ' + esc(m.email || "tvé schránky") + ".</p>" +
          '<p class="kz-tichy">Po otevření odkazu tě appka vrátí sem a profil půjde smazat.</p>' +
          (r.body.dev_odkaz ? '<p class="kz-tichy"><a href="' + esc(r.body.dev_odkaz) + '" id="kz-devodkaz">Otevřít odkaz (jen lokální vývoj)</a></p>' : "");
        var dev = el.querySelector("#kz-devodkaz");
        if (dev) dev.addEventListener("click", function (e) { e.preventDefault(); location.href = this.href; location.reload(); });
      });
    });
    var sm = body.querySelector("#kz-smazat");
    if (sm) sm.addEventListener("click", function () {
      var pinEl = body.querySelector("#kz-delpin");
      var pin = pinEl ? pinEl.value.trim() : "";
      if (pinEl && !pin) return kresliProfil(m, "Napiš PIN, jinak profil smazat nejde.");
      if (!window.confirm("Opravdu smazat profil " + m.nick + "?\n\nVrátit to nejde.")) return;
      sm.disabled = true;
      req("/me", { method: "DELETE", body: { pin: pin } }).then(function (r) {
        if (r.status !== 200) {
          // Čerstvost mezitím vypršela (obrazovka zůstala otevřená) → nabídne znovu přihlášení.
          if (!m.ma_pin && r.status === 401) { m.cerstve = false; return kresliProfil(m, "Přihlášení už není čerstvé. Přihlas se prosím znovu."); }
          return kresliProfil(m, (r.body && r.body.error) || "Smazání se nepovedlo.");
        }
        try { localStorage.removeItem(TOKEN_KEY); } catch (e) {}
        data = null;
        zastav();
        say("Hotovo. Na návrat stačí nový profil.");
        body.innerHTML = '<div class="qz-screen qz-end kz-wrap kz-profil"><h2>Profil je smazaný</h2>' +
          '<p class="kz-tichy">Přezdívka, e-mail i přihlášení jsou pryč. Děkujeme za hraní.</p>' +
          '<button class="qz-go" id="kz-nauvod">Na úvod ' + handArrowSvg(false) + "</button></div>";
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
      "SUMMARY:Cestokvíz", "DESCRIPTION:Živý kvíz o zemích světa. Hraje se na " + url,
      "URL:" + url,
      "BEGIN:VALARM", "TRIGGER:-PT15M", "ACTION:DISPLAY", "DESCRIPTION:Cestokvíz za 15 minut", "END:VALARM",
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
    say("Než začneme: na otázku máš " + K.limit_s + " vteřin. Body jsou za správnost i za rychlost.");
    body.innerHTML =
      '<div class="qz-screen qz-end kz-wrap kz-cekarna">' +
      '<p class="kz-stitek">Za chvíli začínáme</p>' +
      '<p class="kz-velkycas" id="kz-cas">' + hodiny(K.starts_at - ted()) + "</p>" +
      '<p class="kz-pocet" id="kz-pocet">' + pocetText(K.pocet_hracu) + "</p>" +
      '<ul class="kz-fakta"><li><b>' + K.kol + " " + plur(K.kol, "kolo", "kola", "kol") + "</b> po " + K.na_kolo + " otázkách</li>" +
        "<li>Po každém kole přestávka s průběžným pořadím</li>" +
        "<li>Kdo se připojí pozdě, naskočí do běžící otázky</li></ul>" +
      charitaHtml(K) + "</div>";
    var el = body.querySelector("#kz-cas");
    kazdych(250, function () {
      if (!pripojeno(el)) return;
      var zbyva = K.starts_at - ted();
      el.textContent = hodiny(zbyva);
      if (zbyva <= 0) hraj();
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
  // Fáze se počítá z času. Každá obrazovka si naplánuje další krok na konec své fáze.
  function hraj() {
    zastav();
    var t = ted(), celkem = K.pocet_otazek;
    for (var n = 0; n < celkem; n++) {
      var c = casy(K, n);
      if (t < c.otevreno) {
        if (n > 0 && n % K.na_kolo === 0) return prestavka(n / K.na_kolo, c.otevreno);
        return cekarna();
      }
      if (t < c.odhaleni_do) return otazka(n);
    }
    konec();
  }

  function otazka(n) {
    zastav();
    stav = { n: n, tip: null, score: stav.score };
    var c = casy(K, n);
    // Rozptyl 0–600 ms: všichni hráči by jinak sáhli na server ve stejné milisekundě.
    // Čas se měří od otevření otázky, takže to stojí nejvýš ~2 body ze 100 bonusových.
    var rozptyl = ted() < c.uzaverka ? Math.random() * 600 : 0;
    za(rozptyl, function () { stahniOtazku(n, c); });
  }

  function stahniOtazku(n, c) {
    req("/kviz/" + K.id + "/q/" + n).then(function (r) {
      if (stav.n !== n) return;
      if (r.status === 425) return za((r.body && r.body.za_ms) || 500, function () { stahniOtazku(n, c); });
      if (r.status === 403) { K.prihlasen = false; return domu(); }
      if (r.status !== 200) return za(1500, function () { if (stav.n === n) stahniOtazku(n, c); });
      kresliOtazku(r.body, c);
    });
  }

  function picframe(q) {
    if (!window.ZKPicframe) return "";
    return window.ZKPicframe.html({ id: q.id, cc: q.cc, country: q.country, section: q.section }, true);
  }

  function kresliOtazku(q, c) {
    stav.q = q;
    say(q.v_kole === 1 ? q.kolo + ". kolo začíná. Hodně štěstí!" : "Tak schválně…");
    body.innerHTML =
      '<div class="qz-screen qz-play kz-play">' +
      '<div class="qz-top"><span class="qz-progress">' + q.kolo + ". kolo · otázka " + q.v_kole + "/" + K.na_kolo + "</span>" +
        '<span class="qz-scorepill" id="kz-score">' + ICO_STAR + " <b>" + (stav.score || 0) + "</b></span></div>" +
      '<div class="qz-box" id="qz-box">' +
        '<div class="qz-timerbar" id="kz-timer"><div style="width:100%"></div></div>' +
        '<div class="qz-meta">' + esc(q.country) + " · " + esc(q.section) + (window.ZKDiff ? " · " + window.ZKDiff.html(q) : "") + "</div>" +
        '<div class="qz-q">' + esc(q.question) + "</div>" +
        '<div class="qz-ans">' + q.options.map(function (o, i) {
          return '<button class="qz-a" data-i="' + i + '">' + esc(o) + "<small>" + "ABCD"[i] + "</small></button>";
        }).join("") + "</div>" +
        '<p class="kz-stav" id="kz-stav" aria-live="polite"></p>' +
      "</div>" + picframe(q) + "</div>";
    if (window.ZKPicframe) { window.ZKPicframe.wire(); window.ZKPicframe.globe(q.cc); }

    var bar = body.querySelector("#kz-timer").firstElementChild;
    var limit = K.limit_s * 1000;
    kazdych(100, function () {
      var zbyva = c.uzaverka - ted();
      bar.style.width = Math.max(0, Math.min(100, zbyva / limit * 100)) + "%";
      if (zbyva <= 0) zamkni(true);
    });
    body.querySelectorAll("#qz-box .qz-a").forEach(function (b) {
      b.addEventListener("click", function () { odpovez(q.n, +b.dataset.i); });
    });
    if (q.muj_tip != null) { stav.tip = q.muj_tip; zamkni(false); }
    else if (ted() >= c.uzaverka) zamkni(true);
    else {
      var prvni = body.querySelector("#qz-box .qz-a");
      if (prvni) prvni.focus({ preventScroll: true });
    }
    za(c.odhaleni_od - ted(), function () { odhal(q.n); });
  }

  function zamkni(casVyprsel) {
    var btns = body.querySelectorAll("#qz-box .qz-a");
    btns.forEach(function (b, i) {
      b.disabled = true;
      if (i === stav.tip) { b.classList.add("kz-tip"); var s = b.querySelector("small"); if (s) s.textContent = "Tvůj tip"; }
    });
    var st = body.querySelector("#kz-stav");
    if (st) st.textContent = stav.tip != null ? "Tip je odeslaný. Správnou odpověď uvidí všichni naráz." :
      (casVyprsel ? "Čas vypršel." : "");
  }

  function odpovez(n, pick) {
    if (stav.tip != null || stav.n !== n) return;
    stav.tip = pick;
    zamkni(false);
    say("Tip odeslán. Teď se čeká na ostatní…");
    var posli = function (pokus) {
      req("/kviz/" + K.id + "/odpoved", { method: "POST", body: { n: n, pick: pick } }).then(function (r) {
        if (r.status === 0 && pokus < 2) return za(600, function () { posli(pokus + 1); });
        if (r.status === 200 || r.status === 409) return;
        var st = body.querySelector("#kz-stav");
        if (st && stav.n === n) st.textContent = r.status === 410 ? "Tip dorazil pozdě, tahle otázka se nepočítá." : "Tip se nepodařilo odeslat.";
      });
    };
    posli(0);
  }

  function odhal(n) {
    req("/kviz/" + K.id + "/odhaleni/" + n).then(function (r) {
      if (stav.n !== n) return;
      if (r.status === 425) return za((r.body && r.body.za_ms) || 400, function () { odhal(n); });
      if (r.status !== 200) return za(1000, function () { if (stav.n === n) odhal(n); });
      kresliOdhaleni(r.body);
    });
  }

  function kresliOdhaleni(a) {
    var box = body.querySelector("#qz-box");
    if (!box) return;
    zastav();
    var ja = a.ja || {};
    var trefa = ja.correct;
    var btns = box.querySelectorAll(".qz-a");
    btns.forEach(function (b, i) {
      b.disabled = true;
      b.classList.add("locked");
      // Tealový vzhled tipu patří jen do čekání na odhalení; po něm by přebil
      // barvy ok/bad a štítek by byl nečitelný (zelený či červený text na tealu).
      b.classList.remove("kz-tip");
      var s = b.querySelector("small");
      if (i === a.correct_index) { b.classList.add("ok"); if (s) s.textContent = "Správně"; }
      else if (i === ja.pick) { b.classList.add("bad"); if (s) s.textContent = "Tvůj tip"; }
      else if (s) s.remove();
    });
    var st = box.querySelector("#kz-stav"); if (st) st.remove();
    var bar = box.querySelector("#kz-timer"); if (bar) bar.remove();
    say(trefa ? "Správně!" : ja.pick == null ? "Tahle ti utekla." : "Tentokrát vedle.");
    if (window.ZKPicframe) window.ZKPicframe.reveal();
    var stary = stav.score || 0;
    stav.score = ja.score || 0;
    var pill = body.querySelector("#kz-score b");
    if (pill && window.ZKAnim) window.ZKAnim.cislo(pill, stary, stav.score); else if (pill) pill.textContent = stav.score;

    var hlaska = trefa ? a.quip_correct : ja.pick == null ? "" : a.quip_wrong;
    var podil = a.odpovedelo ? "Správně " + a.trefilo + " z " + a.odpovedelo + " " + plur(a.odpovedelo, "hráče", "hráčů", "hráčů") + "." : "";
    var c = casy(K, a.n);
    var posledniVKole = (a.n + 1) % K.na_kolo === 0;
    var dalsi = a.n + 1 >= K.pocet_otazek ? "Vyhlášení" : posledniVKole ? "Přestávka" : "Další otázka";
    box.insertAdjacentHTML("beforeend",
      '<div class="qz-hl points kz-body">' + (trefa ? "+" + ja.points + " " + plur(ja.points, "bod", "body", "bodů") : "Bez bodů") + "</div>" +
      (hlaska ? '<div class="qz-quipbox"><div class="qz-ht">„' + esc(hlaska) + "“</div></div>" : "") +
      '<div class="qz-frow"><div class="qz-expl">' + esc(a.explanation || "") +
        (podil ? '<span class="kz-podil">' + podil + "</span>" : "") + "</div>" +
      '<div class="qz-fbtns">' +
        (a.more_fact ? '<button class="qz-more" id="kz-more">Více o ' + esc(a.about || "tom") + "</button>" : "") +
        '<p class="kz-dalsi" id="kz-dalsi">' + dalsi + " za " + Math.max(0, Math.ceil((c.odhaleni_do - ted()) / 1000)) + " s</p>" +
      "</div></div>");
    if (window.ZKPicframe && window.ZKPicframe.podObrazek) window.ZKPicframe.podObrazek(box);
    var m = body.querySelector("#kz-more");
    if (m) m.addEventListener("click", function () { vice(a); });
    var d = body.querySelector("#kz-dalsi");
    kazdych(250, function () {
      if (pripojeno(d)) d.textContent = dalsi + " za " + Math.max(0, Math.ceil((c.odhaleni_do - ted()) / 1000)) + " s";
    });
    za(c.odhaleni_do - ted(), function () {
      var karta = document.querySelector(".qz-cardov"); if (karta) karta.remove();
      hraj();
    });
  }

  function vice(a) {
    var ov = document.createElement("div");
    ov.className = "qz-cardov";
    ov.innerHTML = '<div class="qz-cardbox"><div class="qz-cardbody"><h3>' + esc(a.correct_answer || "Více") + "</h3>" +
      "<p>" + esc(a.more_fact) + "</p>" + '<button class="qz-go" data-close="1">Zpět</button></div></div>';
    ov.addEventListener("click", function (e) { if (e.target === ov || e.target.dataset.close) ov.remove(); });
    document.getElementById("qz-shell").appendChild(ov);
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
      ? '<div class="qz-standrow zk-me"><span class="qz-rank">' + po.ja.misto + '.</span><span class="qz-standname">Ty</span>' +
        '<span class="qz-standscore">' + ICO_STAR + " " + po.ja.score + "</span></div>" : "";
    return '<div class="qz-standings">' + radky + mimo + "</div>";
  }

  function prestavka(kolo, dalsiOd) {
    zastav();
    stav = { faze: "prestavka", score: stav.score };
    say("Přestávka! Protáhni se, za chvíli jedeme dál.");
    body.innerHTML =
      '<div class="qz-screen qz-end kz-wrap">' +
      '<p class="kz-stitek">Po ' + kolo + ". kole</p><h2>Průběžné pořadí</h2>" +
      '<div id="kz-poradi"><p class="kz-tichy">Načítám pořadí…</p></div>' +
      '<p class="kz-odpocet">' + (kolo + 1) + '. kolo začne za <span id="kz-cas">' + hodiny(dalsiOd - ted()) + "</span></p>" +
      charitaHtml(K) + "</div>";
    var el = body.querySelector("#kz-cas");
    kazdych(250, function () {
      if (!pripojeno(el)) return;
      var z = dalsiOd - ted();
      el.textContent = hodiny(z);
      if (z <= 0) hraj();
    });
    req("/kviz/" + K.id + "/poradi").then(function (r) {
      var box = body.querySelector("#kz-poradi");
      if (!pripojeno(box)) return;
      if (r.status !== 200) { box.innerHTML = '<p class="kz-tichy">Pořadí se teď nenačetlo.</p>'; return; }
      if (r.body.ja) stav.score = r.body.ja.score;
      box.innerHTML = tabulka(r.body) +
        (r.body.ja ? '<p class="kz-tichy">Jsi na <b>' + r.body.ja.misto + ". místě</b> z " + r.body.pocet + ".</p>" : "");
    });
  }

  function konec() {
    zastav();
    stav = {};
    say("A máme vítěze!");
    body.innerHTML =
      '<div class="qz-screen qz-end kz-wrap">' +
      '<p class="kz-stitek">Konec kvízu</p><h2 id="kz-vitez">Vyhlášení</h2>' +
      '<div id="kz-poradi"><p class="kz-tichy">Načítám výsledky…</p></div>' +
      '<p class="kz-tichy" id="kz-dalsikviz"></p>' +
      '<button class="qz-go" id="kz-domu">Na úvod ' + handArrowSvg(false) + "</button></div>";
    body.querySelector("#kz-domu").addEventListener("click", nacti);
    req("/kviz/" + K.id + "/poradi").then(function (r) {
      var box = body.querySelector("#kz-poradi");
      if (!pripojeno(box)) return;
      if (r.status !== 200) { box.innerHTML = '<p class="kz-tichy">Výsledky se teď nenačetly.</p>'; return; }
      var po = r.body, v = po.top && po.top[0];
      if (v) body.querySelector("#kz-vitez").textContent = "Vítěz: " + v.nick;
      box.innerHTML = tabulka(po) +
        (po.ja ? '<p class="kz-tichy">Tvoje místo: <b>' + po.ja.misto + ".</b> z " + po.pocet + ", správně " + po.ja.spravne + " z " + K.pocet_otazek + ".</p>" : "");
    });
    req("/kviz").then(function (r) {
      var el = body.querySelector("#kz-dalsikviz");
      if (pripojeno(el) && r.status === 200 && r.body.kviz && r.body.kviz.id !== K.id) {
        el.textContent = "Příští kvíz: " + kdy(r.body.kviz.starts_at) + ".";
      }
    });
  }

  return { aktivni: AKTIVNI, open: open, stop: zastav };
})();
