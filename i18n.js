/* i18n.js — jazyky UI živého kvízu (2026-12-09, docs/vicejazycnost.md).
 *
 * KLÍČEM PŘEKLADU JE ČESKÝ TEXT SÁM. V kódu se píše  T("Přihlásit se na večer")  a slovník
 * jazyka (i18n/ui-{lang}.js) má  { "Přihlásit se na večer": "Sign up for the evening" }.
 * Chybějící překlad = zobrazí se čeština (nic se nerozbije, jen je to vidět a hlídá to test).
 *
 *   T(cs, {n: 3})              → text s doplněnými {n}
 *   N(n, "hráč", "hráči", "hráčů", {…})  → tvar podle čísla (Intl.PluralRules), {n} = n
 *   ZKJazyk.zeme(cc, cesky)    → název země v jazyce hráče (Intl.DisplayNames)
 *   ZKJazyk.locale()           → „cs-CZ“, „en-GB“… pro Intl formátování
 *   ZKJazyk.pasmo()            → časové pásmo pro zobrazení: Praha pro češtinu, jinak místní
 *
 * Čeština je zdroj a VÝCHOZÍ jazyk. Dokud server neřekne, že jsou zapnuté další jazyky
 * (GET /api/kviz → `jazyky`), appka je česká bez ohledu na prohlížeč hráče.
 */
window.ZKJazyk = (function () {
  "use strict";
  var LOCALE = { cs: "cs-CZ", sk: "sk-SK", pl: "pl-PL", de: "de-DE", en: "en-GB", es: "es-ES" };
  var NAZVY = { cs: "Čeština", sk: "Slovenčina", pl: "Polski", de: "Deutsch", en: "English", es: "Español" };
  var KLIC = "kz_jazyk";
  var slovniky = {};
  var dostupne = ["cs"];
  var aktualni = "cs";

  function pridej(lang, slovnik) { slovniky[lang] = slovnik; }

  // Texty mimo #qz-body: titulek karty a popisek obrázku hostitele z hra.html.
  var TITUL = "Cestokvíz — vědomostní hra o zemích světa";
  function obecne() {
    if (typeof document === "undefined" || typeof document.querySelector !== "function") return;   // testy ve vm
    document.documentElement.lang = aktualni;
    document.title = T(TITUL);
    var im = document.querySelector("#qz-host-av img");
    if (im) im.alt = T("Hostitel — sova");
    var zavri = document.getElementById("qz-close");
    if (zavri) { zavri.title = T("Domů"); zavri.setAttribute("aria-label", T("Domů")); }
  }

  // Preferovaný jazyk: ?lang= (odkaz z reklamy) > uložená volba > jazyk prohlížeče.
  function preferovany() {
    try {
      var u = new URLSearchParams(location.search).get("lang");
      if (u && LOCALE[u]) { localStorage.setItem(KLIC, u); return u; }
      var ulozeny = localStorage.getItem(KLIC);
      if (ulozeny && LOCALE[ulozeny]) return ulozeny;
    } catch (e) {}
    var nav = (navigator.languages && navigator.languages[0]) || navigator.language || "cs";
    return String(nav).slice(0, 2).toLowerCase();
  }

  /** Server řekl, které jazyky jsou zapnuté. Vrací true, když se jazyk změnil. */
  function nastavDostupne(seznam) {
    dostupne = (seznam && seznam.length ? seznam : ["cs"]).filter(function (l) { return LOCALE[l]; });
    if (dostupne.indexOf("cs") < 0) dostupne.unshift("cs");
    var p = preferovany();
    var novy = dostupne.indexOf(p) >= 0 ? p : "cs";
    var zmena = novy !== aktualni;
    aktualni = novy;
    obecne();
    return zmena;
  }

  function zvol(lang) {
    if (dostupne.indexOf(lang) < 0) return;
    aktualni = lang;
    try { localStorage.setItem(KLIC, lang); } catch (e) {}
    obecne();
  }

  function dosad(s, p) {
    if (!p) return s;
    return String(s).replace(/\{(\w+)\}/g, function (m, k) { return p[k] != null ? p[k] : m; });
  }

  function T(cs, p) {
    var s = aktualni !== "cs" && slovniky[aktualni] ? slovniky[aktualni][cs] : null;
    return dosad(typeof s === "string" ? s : cs, p);
  }

  /**
   * Tvar podle čísla. Česky (a jako klíč) tři tvary jako plur(): 1 / 2–4 / 5+.
   * Ve slovníku je pod klíčem „a|b|c“ objekt podle kategorií Intl.PluralRules
   * (one / few / many / other), např. en { one: "player", other: "players" }.
   */
  function N(n, a, b, c, p) {
    var params = Object.assign({ n: n }, p || {});
    var forms = aktualni !== "cs" && slovniky[aktualni] ? slovniky[aktualni][a + "|" + b + "|" + c] : null;
    if (forms && typeof forms === "object") {
      var kat = new Intl.PluralRules(LOCALE[aktualni]).select(n);
      var s = forms[kat] != null ? forms[kat] : (forms.other != null ? forms.other : forms.many);
      return dosad(s, params);
    }
    return dosad(n === 1 ? a : (n >= 2 && n <= 4 ? b : c), params);
  }

  function zeme(cc, cesky) {
    if (aktualni === "cs" || !cc) return cesky;
    try {
      var dn = new Intl.DisplayNames([LOCALE[aktualni]], { type: "region" });
      return dn.of(String(cc).toUpperCase()) || cesky;
    } catch (e) { return cesky; }
  }

  return {
    pridej: pridej, nastavDostupne: nastavDostupne, zvol: zvol, T: T, N: N, zeme: zeme,
    jazyk: function () { return aktualni; },
    dostupne: function () { return dostupne.slice(); },
    nazev: function (l) { return NAZVY[l] || l; },
    locale: function () { return LOCALE[aktualni]; },
    // Čech vidí pražský čas (večer je „ve 20:00“), cizinec svůj místní — Londýňan 19:00.
    pasmo: function () { return aktualni === "cs" ? "Europe/Prague" : undefined; },
    slovnik: function (l) { return slovniky[l] || null; },
  };
})();
window.T = window.ZKJazyk.T;
window.N = window.ZKJazyk.N;
