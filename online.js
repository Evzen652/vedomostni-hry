/* Cestokvíz — online režim (docs/online-rezim.md).
 *
 * Samostatný modul: přebírá #qz-body a vrací ho zpátky přes onExit. Do quiz.js
 * kvůli tomu sahá jen jedna dlaždice na výběru režimu. Vzhled se nedělá znovu —
 * recykluje se stejné CSS jako offline část (.qz-screen, .qz-box, .qz-ans…),
 * aby online nepůsobil jako přilepený cizí kus.
 *
 * Offline část appky tenhle soubor nepotřebuje; když server neběží, online se
 * jen nedá otevřít a zbytek hry funguje dál.
 */
window.ZKOnline = (function () {
  "use strict";

  var API = "/api";
  var TOKEN_KEY = "zk_online_token";
  var body, exitCb;
  var S = {};
  var timer = null, poll = null;

  // Obrázek na kartě přihlášení i obnovy PINu. Nahrazuje dřívější `landing-hero.jpg`
  // (dědictví po landing.html, v původním „hezkém" stylu appky, ne v ironickém).
  // Vygenerováno ručně v Gemini appce (ne přes gen-irony-images.js) a ořezáno
  // přes scripts/crop-gemini-frame.ps1 na čtvercovou dlaždici 512×512 — 2026-08-31.
  var AUTH_HERO = "assets/auth-hero.jpg";

  // ---------------------------------------------------------------- pomocníci
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  // Malovaná ručně kreslená šipka — JEDINÁ šipka v celé appce (2026-09-03). Appka je
  // celá malovaná, takže plochý typografický glyf „→"/„←" v ní působí jako cizí těleso
  // (stejný důvod, proč skóre přešlo z SVG hvězdy na malovanou ico-star.png). Kopie
  // `handArrowSvg` z quiz.js — offline i online část kreslí TOTOŽNOU šipku; když se
  // doodle změní, uprav OBĚ. `flip` otočí doleva (pro „Zpět"). Výstup je bajtově shodný.
  function handArrowSvg(flip) {
    var f = flip ? ";transform:scaleX(-1)" : "";
    return '<svg style="width:1.5em;height:.95em;vertical-align:-.15em;display:inline-block' + f + '" viewBox="0 0 40 24" fill="none">' +
      '<path d="M2.5 13c9-3.4 21-2.6 29-2" stroke="currentColor" stroke-width="3.2" stroke-linecap="round"/>' +
      '<path d="M23.5 4.5c3.5 2.4 6.7 4.4 10 6.4-3.4 2.2-7 4-10.8 6.4" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  }
  // Skóre hry se všude ukazuje s malovanou hvězdou (assets/ico-star.png), stejně jako sólo
  // (`scorePillHtml`/`ICO_STAR` v quiz.js) — dřív měl online „N b" a sólo „★ N", což hráč
  // vytkl jako nejednotné (2026-09-03). Rating (číslo bez „b") hvězdu nedostává, není to skóre.
  var ICO_STAR = '<img src="assets/ico-star.png" alt="" style="width:1em;height:1em;vertical-align:-0.14em;flex:none;display:inline-block">';
  function starScore(n) { return ICO_STAR + " <b>" + n + "</b>"; }
  // Průběžné skóre ve hře nese i slovo (hráč 18. 12.: samotná hvězdička nic neříká).
  function pillScore(n) { return '<span class="qz-pilltext">Body:</span> <b>' + n + "</b>"; }

  // Ghost soupeř se hráči ukazuje pod LIDSKÝM jménem, ne pod přezdívkou bota („Chytrá
  // sova (ligový)" = jasný NPC signál). Účet bota se NEPŘEJMENOVÁVÁ (nick_lower je UNIQUE,
  // baking jmen do účtů by je zabral reálným hráčům) — jméno je jen ZOBRAZENÍ, odvozené
  // z id hry: stabilní v rámci jedné hry (stejné na všech místech i při dotazování),
  // ale různé hru od hry. Server pořád posílá is_bot (rozbor/žebříček to potřebují),
  // jen ho tady nekreslíme. Mechanika (kdo to doopravdy je) se nemění — viz CLAUDE.md.
  var LIDSKA_JMENA = [
    "Honza", "Terka", "Pepa", "Klára", "Vojta", "Zuzka", "Adam", "Bára", "Matěj", "Eliška",
    "Tomáš", "Verča", "Ondra", "Nikol", "Filip", "Denisa", "Kuba", "Anička", "Lukáš", "Míša",
    "Petr", "Katka", "David", "Lucka", "Standa", "Péťa", "Radek", "Simča", "Marek", "Terezka",
    "Vašek", "Janča", "Ríša", "Domča", "Klárka", "Honzík",
  ];
  function souperJmeno(rawNick, isBot, klic) {
    if (!isBot) return rawNick;
    var h = 0, s = String(klic || "");
    for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
    return LIDSKA_JMENA[h % LIDSKA_JMENA.length];
  }
  function say(t) {
    var el = document.getElementById("qz-host-bubble");
    if (el) { el.textContent = t || ""; el.style.display = t ? "" : "none"; }
  }
  // Token HOSTA z turnaje pro partu (2026-10-05). Když je nastavený, `req()` posílá jeho,
  // ne hlavní přihlášení — host tak hraje, aniž by se na zařízení přepsal čí profil.
  // Nastavuje ho jen renderParta(); každý odchod z turnaje ho nuluje (opustPartu, open,
  // renderLobby), jinak by lobby volalo /me s hostovským tokenem.
  var hostToken = null;
  var token = {
    get: function () {
      if (hostToken) return hostToken;
      try { return localStorage.getItem(TOKEN_KEY); } catch (e) { return null; }
    },
    // `zk_seen` přežije i odhlášení: rozlišuje „na tomhle zařízení už někdo hrál"
    // od „úplně nový hráč". Podle toho se volí výchozí obrazovka (přihlášení vs. registrace).
    set: function (t) { try { localStorage.setItem(TOKEN_KEY, t); localStorage.setItem("zk_seen", "1"); } catch (e) {} },
    clear: function () { try { localStorage.removeItem(TOKEN_KEY); } catch (e) {} },
  };
  function znamyHrac() { try { return localStorage.getItem("zk_seen") === "1"; } catch (e) { return false; } }

  /* 5. pád přezdívky pro oslovení („Kuba" → „Kubo").
   *
   * CLAUDE.md má tvrdou lekci, že český pád se v kódu odvodit nedá — proto je 6. pád
   * u otázek uložený v datech (pole `about`). Tady to uložit nejde: přezdívku si píše
   * hráč sám. Řešení je proto ÚMYSLNĚ NEÚPLNÉ: použijí se jen pravidla, která v češtině
   * prakticky nemají výjimku, a **u všeho ostatního se jméno z pozdravu VYNECHÁ**.
   * „Ahoj!" je lepší než „Ahoj Petre" (správně je Petře) — chyba ve jméně je vidět,
   * chybějící jméno ne.
   *
   * Schválně NEOŠETŘENÉ (padají na pozdrav bez jména): -r (Petr → Petře, ale Viktor →
   * Viktore) a -el (Pavel → Pavle, ale Daniel → Danieli) — obojí má dvě různá pravidla
   * podle toho, co je před koncovkou, a splést se dá u velmi běžných jmen.
   * Vynechává se taky všechno, co není jedno slovo z písmen — generované dětské
   * přezdívky („Veselý krtek 20") ani „xXx_Alex" se skloňovat nemají.
   */
  function vokativ(nick) {
    var n = String(nick == null ? "" : nick).trim();
    if (!/^[A-Za-zÁ-Žá-ž]{2,20}$/.test(n)) return null;      // ne jedno slovo z písmen
    var m = n.toLowerCase();
    if (/[aá]$/.test(m)) return n.slice(0, -1) + "o";         // Kuba→Kubo, Eva→Evo, Péťa→Péťo
    if (/ek$/.test(m)) return n.slice(0, -2) + "ku";          // Marek→Marku, Radek→Radku
    if (/[ščžjřťďň]$/.test(m)) return n + "i";                // Tomáš→Tomáši, Ondřej→Ondřeji
    if (/(ch|[kgh])$/.test(m)) return n + "u";                // Vojtěch→Vojtěchu, Dominik→Dominiku
    if (/[oeiuyáéíóúý]$/.test(m)) return n;                   // Ivo, Marie, Jiří — beze změny
    if (/el$/.test(m) || /r$/.test(m)) return null;           // dvojznačné, radši nic
    if (/[dtnmvzsbpfl]$/.test(m)) return n + "e";             // Jan→Jane, Martin→Martine, Adam→Adame
    return null;
  }
  /* Pozdrav: se jménem, když ho umíme oslovit, jinak bez něj. */
  function pozdrav(nick, zbytek) {
    var v = vokativ(nick);
    return v ? "Ahoj " + esc(v) + ", " + zbytek : "Ahoj, " + zbytek;
  }

  /* Uvítání v lobby. Dřív tu byl jen proužek „Kuba · PUBERŤÁCI · Rating 1500 · Zatím
   * nezahráno" — z toho hráč nepoznal, proti komu bude hrát ani co je rating.
   *
   * JEDNA SADA TEXTŮ, NE TŘI PODLE PÁSMA (2026-09-25). Do té doby se uvítání větvilo
   * na děti/puberťáky/dospělé a každá verze začínala tím, v jaké lize hráč je. Online
   * se ale na pásmo přestalo ptát úplně (viz zápis v CLAUDE.md), takže ta věta
   * pojmenovávala něco, co hráč nevolí, nevidí a nemůže změnit — a u dvou zbylých
   * pásem se navíc lišila jen nálepkou. Slot po ní nezmizel, jen říká to, co má:
   * jaké otázky přijdou. Tón zůstal ten dospělý (sarkasmus, absurdní kontrast),
   * protože online je od 2026-09-10 od 13 let.
   *
   * POZOR: v textech NESMÍ být minulý čas s rodem („zapsal ses", „věděl jsi") — appka
   * pohlaví hráče nezná. Stejné pravidlo jako u `_verdikt` v fondy.json.
   */
  var LOBBY_TEXTY = {
    uvod: "vítej v aréně vědomostí. Držíme palce.",
    // JEN HLÁŠKA, ŽÁDNÉ VYSVĚTLOVÁNÍ RATINGU (2026-09-30). Do té doby tu stály dvě věty
    // o tom, že soupeře vybíráme podle ratingu a že rating začíná na 1500 — hráč to
    // označil za informaci, která nikoho nezajímá, a má pravdu: je to mechanika, ne
    // důvod, proč sem člověk přišel. Rating vidí v Profilu a v Žebříčku, kde ho hledá.
    // Tón je dospělý (online je od 13 let) a NESMÍ tu být minulý čas s rodem
    // („prospal jsi“) — appka pohlaví hráče nezná, stejně jako u `_verdikt` ve fondy.json.
    hlaska: "Tady se ukáže, co ze zeměpisu opravdu zbylo.",
  };

  function req(path, opts) {
    opts = opts || {};
    var headers = {};
    if (opts.body !== undefined) headers["content-type"] = "application/json";
    var t = token.get();
    if (t) headers.authorization = "Bearer " + t;
    return fetch(API + path, {
      method: opts.method || "GET",
      headers: headers,
      body: opts.body === undefined ? undefined : JSON.stringify(opts.body),
    }).then(function (r) {
      return r.json().catch(function () { return null; }).then(function (b) {
        return { status: r.status, body: b };
      });
    }).catch(function () {
      // Text čte HRÁČ, ne vývojář — dřív tu stálo „Běží `npm run dev`?“.
      return { status: 0, body: { error: "Nemám spojení. Zkontroluj připojení k internetu a zkus to znovu." } };
    });
  }

  function stopAll() {
    if (timer) { clearInterval(timer); timer = null; }
    if (poll) { clearInterval(poll); poll = null; }
  }

  /* Odchod z fronty na živý duel.
   *
   * `POST /match` zapíše hráče do fronty, ale `DELETE` posílalo do 2026-09-04 JEN tlačítko
   * „Zrušit hledání". Kdo z čekárny odešel křížkem, zavřel záložku nebo obnovil stránku,
   * zůstal ve frontě — mohl být spárován do hodnocené hry, o které se nikdy nedozvěděl.
   * (Druhou polovinu téhle díry zavírá expireStaleGames: hra, ve které někdo neodpověděl
   * ani jednou, se od téhož data nevyrovnává. Tohle brání tomu, aby vůbec vznikla.)
   *
   * `veFronte` schválně mimo S: `S` se přepisuje při refreshMe a tohle musí přežít.
   */
  var veFronte = false;
  function opustFrontu(pouzitBeacon) {
    if (!veFronte) return;
    veFronte = false;
    // Při zavírání stránky nemá běžný fetch šanci doběhnout — prohlížeč ho zruší.
    // `keepalive` ho pustí i po zániku dokumentu; sendBeacon umí jen POST, takže se
    // pro DELETE nehodí. Token jde hlavičkou stejně jako v req().
    if (pouzitBeacon && typeof fetch === "function") {
      try {
        fetch(API + "/match", { method: "DELETE", keepalive: true,
          headers: { Authorization: "Bearer " + (localStorage.getItem(TOKEN_KEY) || "") } });
      } catch (e) { /* zavírá se stránka, není komu to hlásit */ }
      return;
    }
    req("/match", { method: "DELETE" });
  }

  // Obnoví S.me z /me a teprve při úspěchu spustí pokračování. Do 2026-09-03 pět míst
  // dělalo `S.me = m.body` bez kontroly stavu — při 5xx nebo výpadku je body null, S.me
  // se přepsalo na null a renderLobby() spadl na S.me.ratings: mrtvá obrazovka bez hlášky.
  // Když nemáme použitelný profil, jde se na přihlášení; jinak zůstane ten dosavadní.
  function refreshMe(pokracuj) {
    return req("/me").then(function (m) {
      if (m.status === 200 && m.body) { S.me = m.body; return pokracuj(); }
      if (m.status === 401) token.clear();
      if (!S.me || !S.me.band) return renderAuth();
      return renderLobby((m.body && m.body.error) || "Profil se nepodařilo obnovit, zkus to prosím znovu.");
    });
  }

  function errBox(msg) {
    // Hlášky serveru jsou malými písmeny (skládají se i do vět), ale v appce text
    // malým začínat nesmí (pravidlo v CLAUDE.md) — velké písmeno nasazuje až zobrazení.
    if (!msg) return "";
    msg = String(msg);
    return '<div class="qz-setnote" style="color:var(--bad,#cf5f4e)">' + esc(msg.charAt(0).toUpperCase() + msg.slice(1)) + "</div>";
  }

  // Vlastní kopie — plur() v quiz.js žije uvnitř tamní closure a ven nevede.
  function plur(n, one, few, many) {
    n = Math.abs(n);
    if (n === 1) return one;
    if (n >= 2 && n <= 4) return few;
    return many;
  }

  function backBar(label, onBack) {
    setTimeout(function () {
      var b = body.querySelector("#zk-back");
      if (b) b.addEventListener("click", onBack);
    }, 0);
    return '<button class="qz-back" id="zk-back">' + handArrowSvg(true) + " " + esc(label) + "</button>";
  }

  // ---------------------------------------------------------------- vstup
  // Pozvánka na souboj žije v URL (?duel=…) až do chvíle, kdy se hráč připojí —
  // joinFromLink ji pak z adresy smaže. Nepřihlášený tedy projde přihlášením
  // a teprve potom se propadne do souboje, místo aby skončil v lobby.
  function pendingDuel() {
    return new URLSearchParams(location.search).get("duel");
  }

  // `kam` = kam hráč z rozcestníku míří ("hrat", "parta", "zebricek", "vyzvy", "profil").
  // Lobby je od 2026-10-13 schované (LOBBY_SKRYTE), takže po přihlášení se jde rovnou sem.
  function open(onExit, kam) {
    body = document.getElementById("qz-body");
    exitCb = onExit;
    cil = kam || null;
    stopAll();
    hostToken = null;
    var obnova = pendingReset();
    if (obnova) return renderResetPin(obnova);
    // Pozvánka do turnaje pro partu jde PŘED kontrolou přihlášení: pozvaný profil mít nemusí.
    var parta = pendingParta();
    if (parta) return renderParta(parta);
    if (!token.get()) return renderAuth();
    return req("/me").then(function (r) {
      if (r.status !== 200) { token.clear(); return renderAuth(); }
      S.me = r.body;
      var duel = pendingDuel();
      if (duel) return joinFromLink(duel);
      renderLobby();
    });
  }

  // Výzva kamaráda (quiz.js, ?vyzva=) chce profil u odesílatele i u příjemce (hráč
  // 2026-10-13). Profil se zakládá PŘÍMO V BLOKU VÝZVY, ne na obrazovce ligy — hráč
  // nechtěl „nikam odcházet“. Nejdřív registrace; když přezdívka existuje (409), zkusí
  // se přihlášení se stejným PINem. Vrací { nick } nebo { error }.
  function zalozNeboPrihlas(nick, pin) {
    return req("/auth/register", { method: "POST", body: { band: "dospeli", nick: nick, pin: pin, age13: true } })
      .then(function (r) {
        if (r.status === 409) return req("/auth/login", { method: "POST", body: { nick: nick, pin: pin } });
        return r;
      })
      .then(function (r) {
        if (r.status !== 200 && r.status !== 201) return { error: (r.body && r.body.error) || "Nepovedlo se." };
        token.set(r.body.token);
        S.me = r.body;
        nabidniUlozeni(nick, pin);
        return { nick: (r.body && r.body.nick) || nick };
      });
  }

  // Kdo je na tomhle zařízení přihlášený (přezdívka), nebo null. Bez překreslování obrazovky —
  // výsledek sóla se ptá dopředu, ať „Poslat výzvu“ sdílí hned v rámci kliknutí
  // (navigator.share po čekání na síť prohlížeč odmítne, chce čerstvé gesto).
  function kdoJsem() {
    if (!token.get()) return Promise.resolve(null);
    return req("/me").then(function (r) {
      if (r.status !== 200) return null;
      S.me = r.body;
      return r.body.nick || null;
    }, function () { return null; });
  }

  function leave() {
    stopAll();
    if (exitCb) exitCb();
  }

  // ---------------------------------------------------------------- přihlášení
  // `stav` = { band, nick } vyplněné před chybou. Obrazovka se překresluje celá,
  // takže bez tohohle by hráč po překlepu v PINu psal přezdívku a klikal dlaždici
  // znovu. PIN se schválně nevrací — heslo se po chybě vždycky maže.
  function renderAuth(mode, msg, stav) {
    // Novému hráči se ukáže rovnou ZALOŽENÍ hráče, ne přihlášení. Dřív tu bylo natvrdo
    // "login", takže první, co člověk bez účtu uviděl, byl formulář „přezdívka + PIN"
    // pro vracející se, a registrace byla jen tichý odkaz v patičce.
    mode = mode || (znamyHrac() ? "login" : "register");
    stav = stav || {};
    stopAll();
    var vyzva = !!pendingDuel();
    say(vyzva
      ? "Někdo tě vyzval na souboj. Přihlas se a jdeme na to."
      : mode === "register"
        ? "Založ si profil — stačí přezdívka a PIN, ať se ti počítá rating."
        : "Online hraní chce jméno. Stačí přezdívka a PIN.");
    var isReg = mode === "register";
    var podtitul = vyzva
      ? "Někdo tě vyzval na souboj — přihlas se a jde se hrát."
      : isReg
        ? "Stačí přezdívka a PIN. E-mail je nepovinný — je jen pro případ, že PIN zapomeneš."
        : "Vítej zpátky. Zadej přezdívku a PIN.";
    // Jedna karta: obrázek → nadpis → pole → jediná barevná akce → tiché odkazy.
    body.innerHTML =
      '<div class="qz-screen qz-setup zk-wrap zk-auth">' +
      backBar("Zpět", leave) +
      '<div class="zk-authcard">' +
      // Dva sloupce, ale jen přes CSS: v HTML jde pořadí za sebou přesně jako dřív,
      // takže na mobilu vypadá obrazovka stejně a od 900 px se obrázek s nadpisem
      // odsune vlevo a formulář vedle něj. Bez tohohle byla registrace na širokém
      // monitoru úzký proužek uprostřed — .zk-wrap má strop 640 px.
      '<div class="zk-authgrid">' +
      '<div class="zk-authside">' +
        '<img class="zk-authhero" src="' + AUTH_HERO + '" alt="" data-fb="hide">' +
        '<div class="zk-authtag">Světová online liga</div>' +
        "<h2>" + (isReg ? "Nový profil" : "Přihlášení") + "</h2>" +
        '<div class="zk-sub">' + esc(podtitul) + "</div>" +
      "</div>" +
      '<div class="zk-authmain">' +
        // Po nepovedeném přihlášení nabídneme obnovu PINu přímo pod hláškou (2026-09-15,
        // přání hráče) — malý odkaz u pole PIN v tu chvíli nikdo nehledá.
        (msg ? '<div class="zk-autherr">' + errBox(msg) +
          (isReg ? "" : '<button type="button" class="zk-linkbtn zk-errforgot" id="zk-errforgot">Obnovit PIN e-mailem</button>') +
          "</div>" : "") +
        // Skutečný <form> (2026-10-03, hráč: „bylo by fajn, aby si to pamatovalo“). Bez něj
        // správce hesel v prohlížeči nepozná, že jde o přihlášení, a jméno s PINem nenabídne
        // uložit. Odeslání řeší posluchač `submit` níž (preventDefault — stránka se nepřenačte).
        '<form class="zk-form" id="zk-authform" novalidate>' +
          // Volba pásma („Kdo bude hrát?") z registrace zmizela 2026-09-15: po vyřazení dětí
          // zbyly jen Puberťáci a Dospělí a hráč ji měl za zbytečnou. Od 2026-09-25 se online
          // na pásmo neptá NIKDE — každý nový profil je Dospělí a nedá se to přepnout.
          '<div class="zk-field" id="zk-nickwrap">' +
            '<label class="qz-fieldlabel" for="zk-nick">Jméno nebo přezdívka</label>' +
            '<input class="qz-pname-in" id="zk-nick" maxlength="20" autocomplete="username" placeholder="Jak ti mají říkat" value="' +
              esc(stav.nick || "") + '">' +
          "</div>" +
          '<div class="zk-field">' +
            '<div class="zk-labelrow">' +
              '<label class="qz-fieldlabel" for="zk-pin">PIN (4 až 8 číslic)</label>' +
              // Zapomenutý PIN patří k poli s PINem, ne mezi hlavní akce dole.
              (isReg ? "" : '<button type="button" class="zk-linkbtn zk-forgot" id="zk-forgot">Zapomenutý PIN?</button>') +
            "</div>" +
            '<input class="qz-pname-in" id="zk-pin" type="password" inputmode="numeric" maxlength="8" autocomplete="' +
              (isReg ? "new-password" : "current-password") + '" placeholder="••••">' +
          "</div>" +
          // E-mail je pořád NEPOVINNÝ a slouží jedinému účelu: obnově zapomenutého PINu
          // (rozhodnutí 2026-08-25). Nově se ale nabízí rovnou při zakládání, ne až
          // v Účtu — kdo ho vyplní až po tom, co PIN zapomněl, má smůlu. Pole je pod PINem,
          // logicky navazuje na "kdyby ti PIN vypadl z hlavy" (2026-08-31).
          (isReg
            ? '<div class="zk-field">' +
                '<label class="qz-fieldlabel" for="zk-email">E-mail <span class="zk-opt">Nepovinný</span></label>' +
                '<input class="qz-pname-in" id="zk-email" type="email" maxlength="254" autocomplete="email" placeholder="Kdyby ti PIN vypadl z hlavy" value="' +
                  esc(stav.email || "") + '">' +
                '<div class="qz-setnote zk-mailnote" id="zk-mailnote">' +
                  "Jediné, k čemu ho použijeme, je obnova zapomenutého PINu. Můžeš ho nechat prázdný " +
                  "a doplnit později v Profilu.</div>" +
              "</div>"
            : "") +
          // Potvrzení věku a podmínek (2026-09-10). Jedno zaškrtávátko pro obojí — hráč
          // souhlas vyjadřuje, ne jen čte patičku. Server bez něj profil nezaloží (age13).
          (isReg
            ? '<label class="zk-agree"><input type="checkbox" id="zk-agree"> ' +
                '<span>Je mi aspoň 13 let a souhlasím s podmínkami použití.</span></label>'
            : "") +
          '<button class="qz-go" id="zk-go"' + (isReg ? " disabled" : "") + ">" +
            (isReg ? "Založit profil" : "Přihlásit se") + " " + handArrowSvg(false) + "</button>" +
        "</form>" +
        // Appka hráče OSLOVUJE, neodbavuje ho. Původní „Už tu hráče máš?" znělo
        // jako formulář na úřadě; tohle je otázka, kterou by položil člověk.
        '<div class="zk-authfoot">' +
          (isReg ? "Už se známe? " : "Ještě se neznáme? ") +
          '<button type="button" class="zk-linkbtn" id="zk-switch">' +
            (isReg ? "Přihlas se" : "Založ si profil") + "</button>" +
        "</div>" +
        // Právní odkazy (2026-09-10). V nové kartě, jinak by hráč uprostřed registrace
        // přišel o rozepsaný formulář. Odkazy jsou samostatné popisky, ne kus věty:
        // text uvnitř <a> uprostřed věty by začínal malým písmenem a sken velkých
        // písmen (viz CLAUDE.md) by ho oprávněně hlásil.
        '<div class="zk-legal">' +
          '<a href="podminky" target="_blank" rel="noopener">Podmínky použití</a> · ' +
          '<a href="soukromi" target="_blank" rel="noopener">Ochrana údajů</a>' +
        "</div>" +
      "</div>" +   // .zk-authmain
      "</div>" +   // .zk-authgrid
      "</div></div>";

    // Chybějící obrázek nesmí nechat v kartě díru ani rozbitou ikonu.
    body.querySelectorAll(".zk-authcard img[data-fb]").forEach(function (im) {
      im.addEventListener("error", function () {
        if (im.dataset.fb === "hide") { im.style.display = "none"; return; }
        var s = document.createElement("span");
        s.className = "zk-fb";
        s.textContent = im.dataset.fb;
        if (im.parentNode) im.parentNode.replaceChild(s, im);
      });
    });

    // Nový profil je vždy Dospělí (2026-09-15). Dřív se pásmo schválně nepředvybíralo,
    // aby se dítě nezapsalo mezi dospělé — děti ale profil od 2026-09-10 nemají.
    var band = "dospeli";
    var goBtn = body.querySelector("#zk-go");
    // „Založit profil“ čeká jen na potvrzení věku a podmínek.
    var agreeEl = body.querySelector("#zk-agree");
    function syncGo() { if (isReg) goBtn.disabled = !(agreeEl && agreeEl.checked); }
    if (agreeEl) agreeEl.addEventListener("change", syncGo);
    // Obě cesty na obnovu si vezmou už napsané jméno, ať ho hráč nepíše podruhé.
    function naObnovu() { var nick = (body.querySelector("#zk-nick") || {}).value || ""; renderForgot("", "", nick); }
    ["#zk-forgot", "#zk-errforgot"].forEach(function (sel) {
      var el = body.querySelector(sel);
      if (el) el.addEventListener("click", naObnovu);
    });
    body.querySelector("#zk-switch").addEventListener("click", function () {
      renderAuth(isReg ? "login" : "register");
    });
    // Enter odesílá formulář sám (implicitní odeslání <form>) a se zablokovaným tlačítkem
    // neodešle — dřív to dělal ruční posluchač keydown, který by teď odeslal dvakrát.
    // Po chybě kurzor rovnou do PINu (ten se maže), jinak fokus jen na velkém
    // displeji — na mobilu by hned po otevření vyskočila klávesnice přes půl obrazovky.
    if (msg) {
      body.querySelector("#zk-pin").focus();
    } else if (!isReg && window.matchMedia && window.matchMedia("(min-width: 900px)").matches) {
      body.querySelector("#zk-nick").focus();
    }
    body.querySelector("#zk-authform").addEventListener("submit", function (e) {
      e.preventDefault();
      if (goBtn.disabled) return;
      var nick = (body.querySelector("#zk-nick") || {}).value || "";
      var pin = body.querySelector("#zk-pin").value || "";
      var path = isReg ? "/auth/register" : "/auth/login";
      var mailEl = body.querySelector("#zk-email");
      var email = mailEl ? mailEl.value.trim() : "";
      var payload = isReg ? { band: band, pin: pin, nick: nick, age13: true } : { nick: nick, pin: pin };
      // Prázdný e-mail se neposílá vůbec, ať ho server nemusí odlišovat od vyplněného.
      if (isReg && email) payload.email = email;
      req(path, { method: "POST", body: payload }).then(function (r) {
        if (r.status !== 200 && r.status !== 201) {
          // Po chybě se vrací i vyplněný e-mail — jinak by ho hráč po překlepu v PINu psal znovu.
          return renderAuth(mode, (r.body && r.body.error) || "Nepovedlo se.", { band: band, nick: nick, email: email });
        }
        token.set(r.body.token);
        S.me = r.body;
        nabidniUlozeni(nick, pin);
        refreshMe(function () {
          var parta = pendingParta();
          if (parta) return renderParta(parta);
          var duel = pendingDuel();
          if (duel) return joinFromLink(duel);
          renderLobby();
        });
      });
    });
  }

  // Výslovná nabídka „Uložit heslo?“ (Credential Management API — Chrome, Edge, Android).
  // Spoléhat jen na detekci formuláře nestačí: po odeslání se obrazovka překreslí přes
  // innerHTML a prohlížeč to nemusí poznat jako úspěšné přihlášení. Kde API není (Firefox,
  // Safari), zbývá detekce <form>. Selhání se tiše ignoruje — přihlášení už proběhlo.
  function nabidniUlozeni(nick, pin) {
    try {
      if (window.PasswordCredential && navigator.credentials && navigator.credentials.store) {
        navigator.credentials.store(new window.PasswordCredential({ id: nick, password: pin, name: nick }))
          .catch(function () {});
      }
    } catch (e) {}
  }

  // ---------------------------------------------------------------- účet
  // E-mail je NEPOVINNÝ a slouží jedinému účelu: obnově zapomenutého PINu.
  // Bez něj se PIN obnovit nedá — proto to obrazovka říká rovnou, ne až bude pozdě.
  //
  // Vzhled se sem SCHVÁLNĚ nekopíruje z přihlašovací karty. Auth karta je vstupní
  // bod s jednou úlohou a jedinou barevnou akcí; účet je nastavení uvnitř lobby
  // a má dvě nezávislé věci (e-mail / odhlášení), které se nesmí slít dohromady.
  // Sdílené zůstává všechno ostatní: papír, rámečky, velikost polí, chybová lišta.
  //
  // Volá se i přímo z dlaždice v lobby (`on("zk-account", renderAccount)`), takže
  // prvním argumentem bývá MouseEvent — odtud ty kontroly na `typeof === "string"`.
  function renderAccount(msg, hotovo) {
    stopAll();
    var m = S.me || {};
    var maDeti = m.band === "deti";
    say(m.email
      ? "E-mail máš uložený. Když zapomeneš PIN, pošleme na něj odkaz."
      : "E-mail je nepovinný. Bez něj ale zapomenutý PIN nikdo neobnoví.");
    body.innerHTML =
      '<div class="qz-screen qz-setup zk-wrap zk-acc">' +
      backBar("Zpět", renderLobby) +
      "<h2>Profil</h2>" +
      // Kdo je přihlášený, se hráč nikde jinde v nastavení nedozví — a odhlašovací
      // tlačítko dole má smysl až ve chvíli, kdy je vidět, koho vlastně odhlašuje.
      // Odznak s pásmem vedle přezdívky tu byl do 2026-09-25: pojmenovával nastavení,
      // které se týž den přestalo dát měnit, takže z něj zbyl štítek bez obsahu i akce.
      '<div class="zk-idrow">' +
        '<span class="zk-idnick">' + esc(m.nick || "") + "</span>" +
      "</div>" +
      (typeof msg === "string" && msg ? '<div class="zk-autherr">' + errBox(msg) + "</div>" : "") +
      (typeof hotovo === "string" && hotovo ? '<div class="zk-okbox">' + esc(hotovo) + "</div>" : "") +

      '<div class="zk-sect">' +
        '<h3>E-mail pro obnovu PINu' +
          (maDeti ? '<span class="zk-h3note">vyplní rodič</span>' : "") + "</h3>" +
        '<div class="zk-sectnote">Nepovinný a k ničemu jinému ho nepoužijeme. Kdyby ti PIN vypadl z hlavy, ' +
          "přijde na něj odkaz na nastavení nového. Bez e-mailu se profil obnovit nedá.</div>" +
        (m.email
          ? '<div class="zk-status on"><span class="zk-statusico">✓</span><div>' +
              "<b>" + esc(m.email) + "</b>" +
              '<span class="d">Sem dorazí odkaz, když si na PIN nevzpomeneš.</span></div></div>'
          : '<div class="zk-status off"><span class="zk-statusico">!</span><div>' +
              "<b>Zatím žádný</b>" +
              '<span class="d">Zapomenutý PIN by nešlo obnovit — profil i s ratingem by byl pryč.</span></div></div>') +
        '<div class="zk-form">' +
          '<div class="zk-field">' +
            '<label class="qz-fieldlabel" for="zk-email">' + (m.email ? "Nová adresa" : "E-mailová adresa") + "</label>" +
            '<input class="qz-pname-in" id="zk-email" type="email" maxlength="254" autocomplete="email" placeholder="Např. adresa@priklad.cz">' +
          "</div>" +
          '<div class="zk-field">' +
            '<label class="qz-fieldlabel" for="zk-epin">Potvrď svým PINem</label>' +
            '<input class="qz-pname-in" id="zk-epin" type="password" inputmode="numeric" maxlength="8" autocomplete="current-password" placeholder="••••">' +
            '<div class="qz-setnote">Ptáme se na PIN i u přihlášeného hráče — jinak by stačilo ' +
              "odemčené zařízení a profil se dá převést na cizí adresu.</div>" +
          "</div>" +
          '<button class="qz-go" id="zk-esave">' + (m.email ? "Změnit e-mail" : "Uložit e-mail") + " " + handArrowSvg(false) + "</button>" +
        "</div>" +
        // Mazání je tichý odkaz, ne druhé tlačítko: dřív mělo stejnou šířku i váhu
        // jako uložení, takže obě akce vypadaly jako rovnocenná nabídka.
        (m.email ? '<button type="button" class="zk-dangerlink" id="zk-edel">Smazat e-mail z profilu</button>' : "") +
      "</div>" +

      // VOLBA PÁSMA TU BÝVALA A JE PRYČ (2026-09-25, přání hráče). Online se na pásmo
      // neptá vůbec: registrace zakládá všechny jako „dospělé" (2026-09-15) a dětské
      // pásmo online neexistuje (13+, 2026-09-10), takže ta dlaždice nabízela jedinou
      // skutečnou alternativu — odejít do menšího fondu a začít s ratingem od nuly.
      // Při dnešní velikosti základny je dělení hráčů na dvě fronty čistá ztráta.
      // Pásma zůstávají v sólu a v párty, kde se volí v prohlížeči a s účtem nesouvisí.
      '<div class="zk-sect">' +
        "<h3>Přihlášení</h3>" +
        '<div class="zk-sectnote">Odhlášením se odpojíš jen z tohohle zařízení. Profil, rating i ' +
          "historie zůstávají — vrátíš se přezdívkou a PINem.</div>" +
        '<button type="button" class="qz-back" id="zk-logout">Odhlásit — přepnout na jiný profil</button>' +
      "</div>" +

      // Mazání profilu (2026-09-07). Appka ho do té doby neuměla vůbec, a je to
      // podmínka obou obchodů i povinnost v EU. Text říká rovnou, co se stane
      // s odehranými hrami — tichý „účet je pryč" by lhal, protože hry zůstávají.
      '<div class="zk-sect">' +
        "<h3>Smazání profilu</h3>" +
        '<div class="zk-sectnote">Zmizí přezdívka, e-mail, výzvy ' +
          "i rating — profil tím zmizí ze žebříčků. Odehrané hry zůstanou soupeřům " +
          "v historii, ale už nepůjde poznat, že byly tvoje: budou vedené jako " +
          "„Smazaný hráč“. Vrátit to nejde a přihlásit se zpátky taky ne.</div>" +
        '<div class="zk-form">' +
          '<div class="zk-field">' +
            '<label class="qz-fieldlabel" for="zk-delpin">Potvrď svým PINem</label>' +
            '<input class="qz-pname-in" id="zk-delpin" type="password" inputmode="numeric" maxlength="8" autocomplete="current-password" placeholder="••••">' +
          "</div>" +
        "</div>" +
        '<button type="button" class="zk-dangerlink" id="zk-accdel">Smazat profil natrvalo</button>' +
        '<div class="zk-legal"><a href="smazani-uctu" target="_blank" rel="noopener">Co se smaže a co zůstane</a> · ' +
          '<a href="soukromi" target="_blank" rel="noopener">Ochrana údajů</a></div>' +
      "</div></div>";

    function ulozit(metoda) {
      var pin = body.querySelector("#zk-epin").value || "";
      var telo = metoda === "DELETE" ? { pin: pin }
                                     : { email: body.querySelector("#zk-email").value || "", pin: pin };
      req("/auth/email", { method: metoda, body: telo }).then(function (r) {
        if (r.status !== 200) return renderAccount((r.body && r.body.error) || "Nepovedlo se.");
        refreshMe(function () {
          // Bez potvrzení se po překreslení nezmění nic než maskovaná adresa v šedém
          // řádku — hráč pak neví, jestli uložení prošlo, nebo se nic nestalo.
          renderAccount("", metoda === "DELETE"
            ? "E-mail smazaný. Zapomenutý PIN teď obnovit nejde."
            : "Hotovo, e-mail uložený.");
        });
      });
    }
    body.querySelector("#zk-esave").addEventListener("click", function () { ulozit("PUT"); });
    var del = body.querySelector("#zk-edel");
    if (del) del.addEventListener("click", function () { ulozit("DELETE"); });
    body.querySelector("#zk-logout").addEventListener("click", function () {
      token.clear(); S = {}; renderAuth();
    });

    // Smazání profilu. Potvrzení je NAVÍC k PINu: PIN chrání před cizím člověkem
    // u odemčeného zařízení, tohle před vlastním překliknutím — akce je nevratná
    // a na rozdíl od odhlášení se z ní nedá vrátit ničím.
    body.querySelector("#zk-accdel").addEventListener("click", function () {
      var pin = body.querySelector("#zk-delpin").value || "";
      if (!pin) return renderAccount("Napiš PIN, jinak profil smazat nejde.");
      if (!window.confirm("Opravdu smazat profil " + (m.nick || "") + "?\n\n" +
          "Přezdívka, e-mail, výzvy i rating zmizí. Odehrané hry zůstanou soupeřům " +
          "v historii jako „Smazaný hráč“. Vrátit to nejde.")) return;
      req("/me", { method: "DELETE", body: { pin: pin } }).then(function (r) {
        if (r.status !== 200) return renderAccount((r.body && r.body.error) || "Nepovedlo se.");
        token.clear(); S = {};
        // Druhý parametr renderAuth je hláška nad formulářem (jediné místo, kam se
        // po smazání dá něco napsat — profil, ze kterého se to dělalo, už neexistuje).
        renderAuth("register", "Profil je smazaný. Kdyby ses vrátil, začneš načisto.");
      });
    });

    // Enter kdekoli ve dvojici polí odesílá — jinak by hráč po PINu musel trefit tlačítko.
    body.querySelectorAll(".zk-sect .qz-pname-in").forEach(function (inp) {
      inp.addEventListener("keydown", function (e) { if (e.key === "Enter") ulozit("PUT"); });
    });
  }

  // ---------------------------------------------------------------- zapomenutý PIN
  // Plnohodnotný krok přihlašovacího toku (kliká se sem přímo z přihlašovací karty),
  // takže tatáž karta. Hero fotku ale NEMÁ: hráč ji viděl před vteřinou na obrazovce,
  // ze které přišel, a druhá kopie by jen odsunula jediné pole pod okraj displeje.
  // Kontext tu nese štítek + nadpis, ne obrázek.
  function renderForgot(msg, hotovo, nick) {
    stopAll();
    say(hotovo
      ? "Mrkni do pošty. Odkaz platí půl hodiny."
      : "Odkaz na obnovu pošleme na e-mail, který máš u profilu.");
    body.innerHTML =
      '<div class="qz-screen qz-setup zk-wrap zk-auth">' +
      backBar("Zpět", function () { renderAuth("login"); }) +
      '<div class="zk-authcard zk-nohero">' +
        '<div class="zk-authtag">Obnova PINu</div>' +
        "<h2>Zapomenutý PIN</h2>" +
        '<div class="zk-sub">' +
          (hotovo
            ? "Dál to pokračuje v e-mailu."
            : "Napiš přezdívku. Na e-mail u profilu pošleme odkaz, kterým si nastavíš nový PIN.") +
        "</div>" +
        (typeof msg === "string" && msg ? '<div class="zk-autherr">' + errBox(msg) + "</div>" : "") +
        (hotovo
          // Po odeslání formulář mizí: opakované klikání na „Poslat odkaz" nic
          // nepřidá (server má na účet limit 3 odkazy za hodinu) a jen by mátlo.
          ? '<div class="zk-donebox"><span class="zk-doneico">✓</span>' +
              '<div class="zk-donetext">' + esc(hotovo) + "</div></div>" +
            '<button class="qz-go" id="zk-fback">Zpět na přihlášení ' + handArrowSvg(false) + '</button>' +
            '<div class="zk-authnote">Odkaz platí půl hodiny od odeslání.</div>' +
            '<div class="zk-authfoot">Překlep v přezdívce? ' +
              '<button type="button" class="zk-linkbtn" id="zk-fagain">Zkusit jinou přezdívku</button></div>'
          : '<div class="zk-form">' +
              '<div class="zk-field">' +
                '<label class="qz-fieldlabel" for="zk-fnick">Jméno nebo přezdívka</label>' +
                '<input class="qz-pname-in" id="zk-fnick" maxlength="20" autocomplete="username" placeholder="Jak ti říkáme" value="' +
                  esc(nick || "") + '">' +
              "</div>" +
              '<button class="qz-go" id="zk-fgo">Poslat odkaz ' + handArrowSvg(false) + '</button>' +
            "</div>" +
            '<div class="zk-authfoot">Profil bez e-mailu obnovit nejde. ' +
              '<button type="button" class="zk-linkbtn" id="zk-fnew">Založ si nový profil</button></div>') +
      "</div></div>";

    function odeslat() {
      var nick = body.querySelector("#zk-fnick").value || "";
      req("/auth/reset", { method: "POST", body: { nick: nick } }).then(function (r) {
        if (r.status !== 200) return renderForgot((r.body && r.body.error) || "Nepovedlo se.");
        renderForgot("", (r.body && r.body.zprava) || "Pokud profil e-mail má, odkaz je na cestě.");
      });
    }
    var go = body.querySelector("#zk-fgo");
    if (go) {
      go.addEventListener("click", odeslat);
      body.querySelector("#zk-fnick").addEventListener("keydown", function (e) {
        if (e.key === "Enter") odeslat();
      });
    }
    var znovu = body.querySelector("#zk-fagain");
    if (znovu) znovu.addEventListener("click", function () { renderForgot(); });
    var novy = body.querySelector("#zk-fnew");
    if (novy) novy.addEventListener("click", function () { renderAuth("register"); });
    var zpet = body.querySelector("#zk-fback");
    if (zpet) zpet.addEventListener("click", function () { renderAuth("login"); });
  }

  // ---------------------------------------------------------------- nový PIN z odkazu
  // Odkaz z e-mailu míří na /?obnova=TOKEN. Stejně jako u pozvánky na souboj se
  // parametr po použití z adresy maže, ať se obrazovka nevrací při dalším otevření.
  function pendingReset() {
    return new URLSearchParams(location.search).get("obnova");
  }

  // Jediná obrazovka appky, na kterou se dá přijít zvenčí a bez kontextu — hráč sem
  // spadne rovnou z odkazu v e-mailu, často na cizím zařízení a klidně za týden.
  // Proto jako jediná z obnovovacího toku DRŽÍ hero fotku i celou hlavičku karty:
  // musí sama o sobě říct, kam přišel a co se po něm chce, ne jen ukázat pole.
  function renderResetPin(tok, msg) {
    stopAll();
    say("Nastav si nový PIN. Starý už platit nebude.");
    function zahodOdkaz() { history.replaceState(null, "", location.pathname); }
    body.innerHTML =
      '<div class="qz-screen qz-setup zk-wrap zk-auth">' +
      backBar("Zpět", function () { zahodOdkaz(); renderAuth("login"); }) +
      '<div class="zk-authcard">' +
        '<img class="zk-authhero" src="' + AUTH_HERO + '" alt="" data-fb="hide">' +
        '<div class="zk-authtag">Obnova PINu</div>' +
        "<h2>Nový PIN</h2>" +
        '<div class="zk-sub">Odkaz z e-mailu platí. Zvol si nový PIN — starý přestane ' +
          "platit a rovnou tě přihlásíme.</div>" +
        (typeof msg === "string" && msg ? '<div class="zk-autherr">' + errBox(msg) + "</div>" : "") +
        '<div class="zk-form">' +
          '<div class="zk-field">' +
            '<label class="qz-fieldlabel" for="zk-npin">Nový PIN (4 až 8 číslic)</label>' +
            '<input class="qz-pname-in" id="zk-npin" type="password" inputmode="numeric" maxlength="8" autocomplete="new-password" placeholder="••••">' +
          "</div>" +
          '<button class="qz-go" id="zk-ngo">Nastavit a přihlásit ' + handArrowSvg(false) + '</button>' +
        "</div>" +
        // Odkaz je jednorázový a půl hodiny platný, takže „vypršel" je běžný konec,
        // ne výjimka — cesta k novému musí být rovnou tady, ne až v chybové hlášce.
        '<div class="zk-authfoot">Odkaz už nefunguje? ' +
          '<button type="button" class="zk-linkbtn" id="zk-nagain">Nech si poslat nový</button></div>' +
      "</div></div>";

    body.querySelectorAll(".zk-authcard img[data-fb]").forEach(function (im) {
      im.addEventListener("error", function () { im.style.display = "none"; });
    });

    var znovu = body.querySelector("#zk-nagain");
    if (znovu) znovu.addEventListener("click", function () { zahodOdkaz(); renderForgot(); });

    var pinIn = body.querySelector("#zk-npin");
    var goBtn = body.querySelector("#zk-ngo");
    pinIn.addEventListener("keydown", function (e) { if (e.key === "Enter") goBtn.click(); });
    goBtn.addEventListener("click", function () {
      var pin = pinIn.value || "";
      req("/auth/reset/confirm", { method: "POST", body: { token: tok, pin: pin } }).then(function (r) {
        if (r.status !== 200) return renderResetPin(tok, (r.body && r.body.error) || "Nepovedlo se.");
        zahodOdkaz();
        token.set(r.body.token);
        refreshMe(renderLobby);
      });
    });
  }

  // ---------------------------------------------------------------- rozcestník
  // Ikony utilit. Vlastní kopie schválně: ICO_* v quiz.js jsou uzavřené v tamní closure
  // a online.js na ně nedosáhne. Držet je drobné a jednobarevné — utility se NEMAJÍ
  // tvářit jako herní režimy, od toho jsou nahoře malované dlaždice.
  var ICO_BOARD = '<svg viewBox="0 0 24 24" fill="none"><path d="M5 20V11M12 20V5M19 20v-6" stroke="#2a7f7f" stroke-width="2.4" stroke-linecap="round"/></svg>';
  var ICO_FRIENDS = '<svg viewBox="0 0 24 24" fill="none"><circle cx="9" cy="8" r="3.2" stroke="#2a7f7f" stroke-width="2"/><path d="M3.5 19c0-3 2.5-4.8 5.5-4.8s5.5 1.8 5.5 4.8" stroke="#2a7f7f" stroke-width="2" stroke-linecap="round"/><path d="M16 6.2a3.2 3.2 0 010 6M17.5 14.6c2.1.5 3.5 2.1 3.5 4.4" stroke="#2a7f7f" stroke-width="2" stroke-linecap="round"/></svg>';
  var ICO_ACCOUNT = '<svg viewBox="0 0 24 24" fill="none"><circle cx="12" cy="8" r="3.4" stroke="#2a7f7f" stroke-width="2"/><path d="M5 19.5c0-3.4 3.1-5.5 7-5.5s7 2.1 7 5.5" stroke="#2a7f7f" stroke-width="2" stroke-linecap="round"/></svg>';

  // Datum pro razítko „denní pětku už mám za sebou". Server je zdrojem pravdy (vrací
  // `already_played`), tohle je jen nápověda do dlaždice, aby se hráč nemusel proklikat.
  function dnesniDatum() {
    var d = new Date();
    return d.getFullYear() + "-" + (d.getMonth() + 1) + "-" + d.getDate();
  }
  function dailyHotovo() { try { return localStorage.getItem("zk_daily_done") === dnesniDatum(); } catch (e) { return false; } }
  function oznacDailyHotovo() { try { localStorage.setItem("zk_daily_done", dnesniDatum()); } catch (e) {} }

  // `msg` je chybová hláška, ale renderLobby se na šesti místech předává rovnou jako
  // klikací handler (`backBar("Zpět", renderLobby)`), takže dostane MouseEvent — a ten
  // by se přes esc() vykreslil jako červené „[object MouseEvent]". Ostatní obrazovky
  // (renderAccount, renderTournaments, renderVyzvy) ten guard mají; tady chyběl.
  // LOBBY JE SCHOVANÉ (hráč 2026-10-13: „ja tu obrazovku vlastně nechápu“). Na rozcestníku
  // jsou místo něj dvě dlaždice — Online proti soupeřům a Turnaj pro partu — a tichý řádek
  // Žebříček · Výzvy · Profil. Denní pětka, Souboj na odkaz a Turnaj z appky zmizely, ale
  // kód i server zůstávají: návrat je `LOBBY_SKRYTE = false`. Všech ~30 míst, která
  // „vracejí do lobby“, tak místo toho vede tam, kam hráč mířil, nebo na rozcestník.
  var LOBBY_SKRYTE = true;
  var cil = null;
  var CILE = {
    hrat: function () { startQueue(); },
    parta: function () { renderPartaNew(); },
    zebricek: function () { renderBoard(); },
    vyzvy: function () { renderVyzvy(); },
    profil: function () { renderAccount(); },
  };

  function renderLobby(msg) {
    if (typeof msg !== "string") msg = "";
    if (LOBBY_SKRYTE) {
      var c = cil; cil = null;
      if (c && CILE[c]) return CILE[c]();
      stopAll();
      hostToken = null;
      leave();
      if (msg) say(msg.charAt(0).toUpperCase() + msg.slice(1));
      return;
    }
    stopAll();
    hostToken = null;
    var v = vokativ(S.me.nick);
    say(v ? "Vítej zpátky, " + v + "." : "Vítej zpátky!");
    var hotovo = dailyHotovo();
    var t = LOBBY_TEXTY;

    body.innerHTML =
      '<div class="qz-screen qz-modepick zk-wrap zk-lobby">' +
      // Jen „Zpět“: `leave` vede na rozcestník režimů, ne do rozehrané hry, takže
      // „Zpět do hry“ slibovalo něco jiného, než dělalo. Na právních stránkách ta
      // formulace zůstává — ty stojí mimo appku a opravdu vedou zpátky do ní.
      backBar("Zpět", leave) +
      // Glóbus za nadpisem jako na rozcestníku (2026-10-05) — bez něj byla lobby
      // proti ostatním obrazovkám „dost chudá“ (hráč). Obal a třídy jsou TYTÉŽ jako
      // v quiz.js, takže glóbus se centruje na nadpis stejným pravidlem.
      '<div class="qz-titlewrap"><div class="qz-globebg" id="qz-globebg"></div>' +
      "<h2>Světová online liga</h2></div>" +
      errBox(msg) +
      // Uvítání místo dřívějšího proužku „Kuba · PUBERŤÁCI · Rating 1500 · Zatím
      // nezahráno" — ten byl sice úsporný, ale hráč z něj nepoznal, co která věc znamená.
      '<div class="zk-welcome">' +
        '<p class="zk-wel-hi">' + pozdrav(S.me.nick, t.uvod) + "</p>" +
        '<p class="zk-wel-l">' + t.hlaska + "</p>" +
      "</div>" +
      // Příchozí výzvy a hry, kde je hráč na tahu. Dotahují se ASYNCHRONNĚ až po
      // vykreslení, takže lobby kvůli nim na síť nečeká — a když nic není, zůstane
      // místo prázdné a hráč bez aktivity nic navíc nevidí.
      '<div id="zk-social"></div>' +
      // JEDNA hlavní akce — hráč přišel hrát, ne spravovat účet.
      // Popisek říká MECHANIKU, ne slib (sousední dlaždice taky: „Pět otázek, jeden
      // pokus"). Čísla musí sedět s TIME_CONTROLS.blesk ve functions/_lib/game.js —
      // startQueue níž posílá time_control "blesk" (10 otázek, 10 s na každou).
      '<button class="zk-hero" id="zk-live">' +
        dlazdiceObr("zk-live", "🎯") +
        '<span class="zk-herotext"><span class="t">Hrát teď</span>' +
        // Nezlomitelná mezera před „každou": na telefonu se popisek láme na dva řádky
        // a bez ní zůstane na druhém osamocené slovo. Takhle vyjde „…deset vteřin" /
        // „na každou." Na desktopu je to jeden řádek, takže tam nemění nic.
        '<span class="d">Deset otázek, deset vteřin na&nbsp;každou.</span></span>' +
        '<span class="zk-heroarrow">' + handArrowSvg(false) + '</span>' +
      "</button>" +
      // další způsoby hry
      '<div class="zk-plays">' +
        hraciDlazdice("zk-daily", "Denní pětka", hotovo ? "Dnes hotovo ✓" : "Pět otázek, jeden pokus", "🗓") +
        hraciDlazdice("zk-link", "Souboj na odkaz", "Pošli odkaz kamarádovi", "✉") +
        hraciDlazdice("zk-tourney", "Turnaj", "Co nejvíc kol za daný čas", "🏆") +
        // Turnaj pro partu (2026-10-05): kamarádi z odkazu, i bez profilu.
        hraciDlazdice("zk-parta", "Turnaj pro partu", "Pozvi kamarády, každý hraje z domova", "👥") +
      "</div>" +
      // utility — tichý řádek s drobnou ikonou, bez rámečků: nemají soupeřit s hraním
      '<div class="zk-utils">' +
        utilTlacitko("zk-board", "Žebříček", ICO_BOARD) +
        utilTlacitko("zk-vyzvy", "Výzvy", ICO_FRIENDS) +
        utilTlacitko("zk-account", "Profil", ICO_ACCOUNT) +
      "</div></div>";

    on("zk-live", startQueue);
    on("zk-link", createLink);
    on("zk-daily", startDaily);
    on("zk-tourney", renderTournaments);
    on("zk-parta", function () { renderPartaNew(); });
    on("zk-board", renderBoard);
    on("zk-vyzvy", renderVyzvy);
    on("zk-account", renderAccount);
    if (window.ZKGlobe) ZKGlobe.bg();
    nactiSocialni();
  }

  // Doplní do lobby příchozí výzvy a hry na tahu. Guard na `#zk-social` je nutný, ne
  // opatrnický: odpověď může dorazit, až hráč z lobby odešel, a kreslit do odpojeného
  // DOMu je přesně ta třída chyby, kvůli které appka 2026-08-30 padala (insertAdjacentHTML
  // nad null).
  function nactiSocialni() {
    req("/challenge").then(function (r) {
      var kde = body.querySelector("#zk-social");
      if (!kde || r.status !== 200) return;
      var prichozi = r.body.prichozi || [], naTahu = r.body.na_tahu || [];
      if (!prichozi.length && !naTahu.length) return;
      kde.className = "zk-social";
      kde.innerHTML =
        (naTahu.length ? '<div class="zk-rowlist">' + naTahu.map(radekNaTahu).join("") + "</div>" : "") +
        (prichozi.length ? '<div class="zk-rowlist">' + prichozi.map(radekPrichozi).join("") + "</div>" : "");
      napojVyzvy(kde, renderLobby);
    });
  }

  // Obrázek dlaždice s emoji fallbackem — stejný vzor jako offline rozcestník v quiz.js,
  // takže chybějící ilustrace appku nerozbije, jen spadne na emoji.
  function dlazdiceObr(name, emoji) {
    return '<span class="zk-ic"><img src="assets/' + name + '.jpg" alt="" ' +
           "onerror=\"this.style.display='none';this.nextElementSibling.style.display='flex'\">" +
           '<span class="zk-ic-fb" style="display:none">' + emoji + "</span></span>";
  }
  function hraciDlazdice(id, t, d, emoji) {
    return '<button class="zk-play" id="' + id + '">' + dlazdiceObr(id, emoji) +
           '<span class="t">' + esc(t) + '</span><span class="d">' + esc(d) + "</span></button>";
  }
  function utilTlacitko(id, t, ico) {
    return '<button class="zk-util" id="' + id + '">' + ico + "<span>" + esc(t) + "</span></button>";
  }
  function on(id, fn) {
    var el = body.querySelector("#" + id);
    if (el) el.addEventListener("click", fn);
  }

  // ---------------------------------------------------------------- fronta
  function startQueue() {
    stopAll();
    say("Hledám soupeře…");
    body.innerHTML =
      '<div class="qz-screen qz-setup zk-wrap">' +
      backBar("Zrušit hledání", function () {
        // stopAll() PRVNÍ, ještě před DELETE — jinak dotazování na /match tiká dál a jeho
        // odpověď může dorazit dřív než DELETE a vtáhnout hráče do hodnocené hry, kterou
        // právě zrušil (okno stovek ms z dvousekundového cyklu).
        stopAll();
        veFronte = false;               // DELETE se posílá rovnou tady, ne přes opustFrontu
        req("/match", { method: "DELETE" }).then(function (r) {
          // Souběh: zrušil jsem hledání v tutéž chvíli, kdy mě někdo spároval. Server to
          // pozná a vrátí matched — jdeme do té hry, ne do lobby, jinak by visela do
          // expirace a připsala se jako prohra za partii, kterou jsem nikdy neviděl.
          if (r.body && r.body.matched) return beginGame(r.body.game_id, "duel", r.body.opponent);
          renderLobby();
        });
      }) +
      "<h2>Hledám soupeře</h2>" +
      '<div class="qz-setcard" style="text-align:center">' +
        '<div class="zk-radar"><span></span><span></span><span></span></div>' +
        '<div class="qz-q" id="zk-qstat">Hledám soupeře…</div>' +
        '<div class="qz-setnote">Páruje se uvnitř tvého pásma.</div>' +
        // Tlačítko pro netrpělivé: přeskočí těch pár vteřin hledání a nastoupí hned.
        '<button class="qz-back" id="zk-bot" style="width:100%;justify-content:center;margin-top:.7rem">Nechce se ti čekat? Hrát hned ' + handArrowSvg(false) + '</button>' +
      "</div></div>";

    var stat = body.querySelector("#zk-qstat");
    var botBtn = body.querySelector("#zk-bot");

    // Řídká základna: dva lidé se ve stejném okně skoro nepotkají, takže po pár vteřinách
    // hledání nastoupí soupeř AUTOMATICKY — hráč nečeká na nikoho. Reálný člověk se stihne
    // spárovat dřív (větev matched), tuhle chvíli hlásí server přes offer_bot. `vzato`
    // hlídá, ať se souboj založí právě jednou (poll i klik nesmí střelit dvakrát).
    var vzato = false;
    function vezmiSoupere() {
      if (vzato) return;
      vzato = true;
      stopAll();
      veFronte = false;                 // PUT frontu ruší sám, ať se odchod neposílá dvakrát
      stat.textContent = "Soupeř nalezen!";
      // PUT /match, ne oklika přes vlastní hru na odkaz. Do 2026-09-06 se tu opouštěla
      // fronta, zakládala hra typu `odkaz` a do ní se pouštěl bot přes /game/:id/bot —
      // jenže ten hru odznačí jako NEHODNOCENOU, takže veškerý provoz hlavního režimu
      // byl mimo rating (naměřeno: po celé partii dál 1500 / RD 350 / 0 her) a v historii
      // se hlavní režim tvářil jako souboj na odkaz.
      req("/match", { method: "PUT", body: { time_control: "blesk" } }).then(function (r) {
        if (r.status !== 200) return renderLobby((r.body && r.body.error) || "Nepovedlo se.");
        var o = r.body.opponent || {};
        var jmeno = souperJmeno(o.nick || "", o.is_bot, r.body.game_id);
        say("Nastoupil " + jmeno + ".");
        beginGame(r.body.game_id, "duel", { nick: jmeno, avatar: o.avatar });
      });
    }
    botBtn.addEventListener("click", vezmiSoupere);

    req("/match", { method: "POST", body: { time_control: "blesk" } }).then(function (r) {
      if (r.status !== 200) return renderLobby((r.body && r.body.error) || "Nepovedlo se.");
      // Spárování frontu ruší samo (server řádek smaže), takže příznak jen u čekání.
      if (r.body.matched) return beginGame(r.body.game_id, "duel", r.body.opponent);
      veFronte = true;
      var waited = 0;
      poll = setInterval(function () {
        waited += 2;
        req("/match").then(function (p) {
          if (!p.body) return;
          if (p.body.matched) { stopAll(); veFronte = false; return beginGame(p.body.game_id, "duel", p.body.opponent); }
          if (p.body.offer_bot) return vezmiSoupere();
          stat.textContent = "Hledám soupeře… " + waited + " s";
        });
      }, 2000);
    });
  }

  // ---------------------------------------------------------------- souboj na odkaz
  function createLink(withBot) {
    stopAll();
    req("/game", { method: "POST", body: { mode: "odkaz", time_control: "blesk" } }).then(function (r) {
      if (r.status !== 201) return renderLobby((r.body && r.body.error) || "Nepovedlo se.");
      var id = r.body.id;
      if (withBot === true) {
        return req("/game/" + id + "/bot", { method: "POST" }).then(function (b) {
          var jmeno = souperJmeno((b.body && b.body.bot && b.body.bot.nick) || "", true, id);
          say("Nastoupil " + jmeno + ".");
          beginGame(id, "odkaz", { nick: jmeno });
        });
      }
      odkazNaHru(id);
    });
  }

  /**
   * Obrazovka „pošli odkaz a hraj" u souboje na odkaz. Dřív ji sdílela i odveta proti
   * člověku (jméno soupeře a nadpis „Odveta" byly parametry), jenže od 2026-09-26 je
   * odveta i vyzvání podle přezdívky VÝZVA — soupeř se o ní dozví v lobby, odkaz netřeba.
   */
  function odkazNaHru(id) {
      var url = location.origin + location.pathname + "?duel=" + id;
      say("Pošli odkaz a hraj. Soupeř dostane stejné otázky.");
      // Pořadí akcí je schválně obrácené proti původnímu stavu: hrát se dá HNED,
      // čekání na kamaráda není podmínka. Kopírování odkazu je tichá vedlejší akce.
      body.innerHTML =
        '<div class="qz-screen qz-setup zk-wrap">' +
        backBar("Zpět", renderLobby) +
        "<h2>Souboj na odkaz</h2>" +
        '<div class="qz-setcard zk-form">' +
          '<button class="qz-go" id="zk-play">Zahrát si svoji půlku ' + handArrowSvg(false) + '</button>' +
          '<div class="qz-setnote" style="margin:.7rem 0 .2rem">' +
            "Soupeř dostane stejné otázky ve stejném pořadí. Jeho výsledek uvidíš, až dohrajete oba.</div>" +
          '<label class="qz-fieldlabel" for="zk-url">Odkaz pro soupeře</label>' +
          '<input class="qz-pname-in" id="zk-url" readonly value="' + esc(url) + '">' +
          '<button class="qz-back" id="zk-copy" style="margin:.6rem 0 0">Zkopírovat odkaz</button>' +
        "</div></div>";
      body.querySelector("#zk-copy").addEventListener("click", function () {
        var inp = body.querySelector("#zk-url");
        inp.select();
        try { navigator.clipboard.writeText(url); } catch (e) { try { document.execCommand("copy"); } catch (e2) {} }
        this.textContent = "Zkopírováno";
      });
      body.querySelector("#zk-play").addEventListener("click", function () {
        beginGame(id, "odkaz", null);
      });
  }

  function joinFromLink(id) {
    stopAll();
    req("/game/" + id + "/join", { method: "POST" }).then(function (r) {
      history.replaceState(null, "", location.pathname);
      if (r.status !== 200) return renderLobby((r.body && r.body.error) || "K souboji se nejde připojit.");
      say("Jsi v souboji. Stejné otázky jako soupeř.");
      beginGame(id, "odkaz", null);
    });
  }

  // ---------------------------------------------------------------- denní pětka
  function startDaily() {
    stopAll();
    req("/daily").then(function (r) {
      if (r.status !== 200 && r.status !== 201) {
        return renderLobby((r.body && r.body.error) || "Nepovedlo se.");
      }
      if (r.body.already_played) {
        oznacDailyHotovo();          // ať to dlaždice v lobby ukáže rovnou, bez prokliku
        say("Dnešní pětku už máš za sebou.");
        return showResult(r.body.game_id, "daily");
      }
      say("Pět otázek, pro všechny dnes stejných. Jeden pokus.");
      beginGame(r.body.game_id, "daily", null);
    });
  }

  // ---------------------------------------------------------------- hra
  function beginGame(id, mode, opponent, tournamentId) {
    stopAll();
    S.game = { id: id, mode: mode, n: 0, opponent: opponent, score: 0, tournamentId: tournamentId || null };
    req("/game/" + id).then(function (r) {
      if (r.status !== 200) return zpetDoOnline((r.body && r.body.error) || "Hra se nenačetla.");
      S.game.total = r.body.total;
      S.game.n = r.body.me.answered;
      S.game.score = r.body.me.score;
      if (r.body.me.done) return showResult(id, mode, tournamentId);
      nextQuestion();
    });
  }

  /* Rám s vlajkou země a ilustrací u otázky. Online si otázku kreslí sám, rám si půjčuje.
   * Kreslí ho quiz.js přes `window.ZKPicframe`; když modul chybí (samostatně nasazený
   * online, jiný pořádek skriptů), vrátí se prázdný řetězec a mřížka `.qz-play` dá kartě
   * obě sloupce — přesně jako dřív. Proto to nikde nekontroluje `if` navíc.
   *
   * `cc` posílá server od téhož data; u starší rozehrané hry chybět může, takže se
   * dobere z prefixu `id` (`se-k-…`), jinak by v rámu chyběla vlajka. */
  function picframe(q) {
    if (!window.ZKPicframe) return "";
    // `true` = ilustraci stáhnout až po odpovědi. Kreslí odpověď, takže přednačtená by
    // šla otevřít ze síťového provozu předem — u serverových otázek jediná cesta k odpovědi.
    return window.ZKPicframe.html({
      id: q.id, cc: q.cc || String(q.id || "").split("-")[0],
      country: q.country, section: q.section, question: q.question,
    }, true);
  }
  function zapojPicframe(q) {
    if (!window.ZKPicframe) return;
    window.ZKPicframe.wire();
  }

  /* Hlášky pro vypršení času.
   *
   * Server u neodpovězené otázky posílá `quip_wrong`, jenže ta je podle standardu
   * (2026-08-15) psaná jako reakce na KONKRÉTNÍ špatný tip — u kondora tedy „Mimo
   * tentokrát…", ačkoli hráč nic nevybral. Takový text mluví o něčem, co se nestalo.
   * Offline hra tohle řeší odjakživa vlastním fondem, online ho jen nikdy nepoužil.
   *
   * Fond se NEKOPÍRUJE do kódu — bere se z `data/fondy.json`, tedy z téhož souboru,
   * ze kterého ho čte quiz.js (`timeoutReveal`). Dvě kopie hlášek by se rozešly.
   * Načítá se jednou a dopředu (při otázce), aby vykreslení odpovědi nečekalo na síť;
   * dokud nedoběhne nebo když selže, platí `TIMEOUT_ZALOHA`. */
  var timeoutQuips = null;
  var TIMEOUT_ZALOHA = "Čas vypršel — tahle otázka ti ujela.";
  function nactiTimeoutQuips() {
    if (timeoutQuips) return;
    fetch("data/fondy.json")
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (f) { timeoutQuips = (f && f.timeout) || []; })
      .catch(function () { timeoutQuips = []; });
  }
  function timeoutQuip() {
    var f = timeoutQuips || [];
    return f.length ? f[Math.floor(Math.random() * f.length)] : TIMEOUT_ZALOHA;
  }

  function nextQuestion() {
    stopAll();
    nactiTimeoutQuips();
    var g = S.game;
    if (g.n >= g.total) return showResult(g.id, g.mode, g.tournamentId);

    req("/game/" + g.id + "/q/" + g.n).then(function (r) {
      if (r.status !== 200) return zpetDoOnline((r.body && r.body.error) || "Otázka se nenačetla.");
      var q = r.body;
      say("Tak schválně…");
      body.innerHTML =
        '<div class="qz-screen qz-play">' +
        '<div class="qz-top"><span class="qz-progress">Otázka ' + (q.n + 1) + "/" + q.total + "</span>" +
          '<span class="qz-scorepill" id="zk-score">' + pillScore(g.score) + "</span>" +
          '<span class="qz-meta zk-oppbar" id="zk-opp"></span></div>' +
        '<div class="qz-box" id="qz-box">' +
          '<div class="qz-timerbar" id="zk-timer"><div style="width:100%"></div></div>' +
          // Štítek obtížnosti kreslí quiz.js (`window.ZKDiff`) — SVG hvězd se nekopíruje.
          // Když modul chybí, řádek prostě zůstane bez štítku, stejně jako do teď.
          '<div class="qz-meta"><span class="qz-misto">' + esc(q.country) + " · " + esc(window.ZKSekce ? ZKSekce(q.section) : q.section) + " ·</span> " +
            (window.ZKDiff ? window.ZKDiff.html(q) : "") + "</div>" +
          '<div class="qz-q">' + esc(q.question) + "</div>" +
          '<div class="qz-ans">' + q.options.map(function (o, i) {
            return '<button class="qz-a" data-i="' + i + '">' + esc(o) +
                   "<small>" + "ABCD"[i] + "</small></button>";
          }).join("") + "</div>" +
        "</div>" + picframe(q) + "</div>";
      zapojPicframe(q);

      // Drží, jestli už mám tuhle otázku za sebou — proužek podle toho hlásí „už odpověděl"
      // (má smysl jen dokud sám přemýšlím). Online nemá offline `S.answered`; na ten se tu
      // omylem odkazoval kód pro proužek a fungoval jen náhodou, protože undefined je falsy.
      S.odpovezeno = false;
      var started = Date.now();
      var bar = body.querySelector("#zk-timer").firstElementChild;
      var limitMs = q.limit_s * 1000;
      timer = setInterval(function () {
        var left = limitMs - (Date.now() - started);
        bar.style.width = Math.max(0, (left / limitMs) * 100) + "%";
        if (left <= 0) { clearInterval(timer); timer = null; submit(q, -1, limitMs); }
      }, 100);

      body.querySelectorAll("#qz-box .qz-a").forEach(function (btn) {
        btn.addEventListener("click", function () {
          submit(q, +btn.dataset.i, Date.now() - started);
        });
      });

      // Fokus na první odpověď, stejně jako offline (quiz.js). Obrazovka se překresluje
      // přes innerHTML, takže fokus jinak spadne na začátek stránky a hráč se u KAŽDÉ
      // otázky protabovává odshora. `preventScroll`, ať to nehne pohledem.
      var prvni = body.querySelector("#qz-box .qz-a");
      if (prvni) prvni.focus({ preventScroll: true });

      // Sledovat soupeře i v „odkaz" hrách — sem patří „Hrát teď" s ghostem, tedy
      // nejběžnější způsob, jak se do hry vůbec dostat. Bez toho se nestahovaly ani
      // jeho výsledky po otázkách, takže souboj pod odpovědí neměl z čeho vzniknout.
      if (g.mode === "duel" || g.mode === "turnaj" || g.mode === "odkaz") watchOpponent();
    });
  }

  /* Průběh soupeře během živého duelu — obdoba šachových hodin.
   *
   * Do 2026-09-04 tu stálo jen „Marek: 3/10 · ★ 250". Čísla se sice hýbala, ale hráč
   * z nich nepoznal, JESTLI SOUPEŘE PRÁVĚ DOSTAL — a bez toho to není souboj, jen dvě
   * skóre vedle sebe. Nově proužek říká rozdíl slovy („Vedeš o 120") a hlásí, když
   * soupeř na aktuální otázku už odpověděl, což je ten správný tlak na spěch.
   * Poslední výsledek soupeře po otázkách drží `S.oppAnswers` pro kartu po odpovědi.
   */
  function watchOpponent() {
    var el = body.querySelector("#zk-opp");
    if (!el) return;
    poll = setInterval(function () {
      req("/game/" + S.game.id + "/live").then(function (r) {
        // Odpojený element znamená, že hráč z obrazovky odešel — dotazování se musí ZASTAVIT,
        // ne jen přeskočit zápis. Dřív tu byl holý `return`, takže interval běžel donekonečna.
        if (!el.isConnected) { if (poll) { clearInterval(poll); poll = null; } return; }
        var o = r.body && r.body.opponent;
        if (!o) return;
        S.oppAnswers = o.answers || [];
        S.oppNick = souperJmeno(o.nick, o.is_bot, S.game.id);

        var casti = [esc(S.oppNick)];
        if (o.score != null && r.body.me) {
          var rozdil = r.body.me.score - o.score;
          casti.push(rozdil > 0 ? "vedeš o " + rozdil
                   : rozdil < 0 ? "ztrácíš " + (-rozdil)
                   : "je to nerozhodně");
        } else {
          // U souboje na odkaz (a tedy i u ghosta) server celkové skóre soupeře
          // NEPOSÍLÁ — soupeř většinou už dohrál, takže by to byla přesná meta,
          // na kterou stačí dojet. Postup po otázkách metu neprozradí.
          casti.push(o.answered + "/" + S.game.total);
        }
        // „Dohrál" má přednost: u ghosta odehraje bot celou hru hned při založení,
        // takže by u KAŽDÉ otázky svítilo „už odpověděl" a byl by to jen šum.
        if (o.done) casti.push("dohrál");
        else if (!S.odpovezeno && o.answered > S.game.n) casti.push("už odpověděl");
        el.innerHTML = casti.join(" · ");
      });
    }, 2000);
  }

  /* Srovnání s soupeřem na PRÁVĚ ZODPOVĚZENÉ otázce — jádro toho, aby duel byl souboj.
   *
   * Bez tohohle hráč viděl jen svoje „Správně!" a pak někde v rohu skóre, které se
   * občas změnilo. Nepoznal, jestli soupeře na téhle otázce dostal, ani jestli byl
   * rychlejší. Teď to stojí přímo pod odpovědí, tedy tam, kam se dívá.
   *
   * Data chodí z `/live` (viz watchOpponent) a server je posílá jen pro otázky, na které
   * hráč UŽ ODPOVĚDĚL — dřív by to byla nápověda. Dotazování běží po 2 s, takže hned po
   * odpovědi tam soupeřův výsledek být nemusí: pak se ukáže „ještě přemýšlí", což je taky
   * informace. U souboje na odkaz (soupeř hraje jindy) se nekreslí nic.
   */
  function souboj(n, mojeSpravne, mojeMs) {
    // Všechny režimy se soupeřem, tedy VČETNĚ „odkaz" — pod ten spadá i „Hrát teď"
    // s ghost soupeřem, což je nejčastější cesta do hry vůbec. Podmínka tu nejdřív
    // byla jen na duel/turnaj a souboj se proto v praxi skoro nikdy nevykreslil.
    // Sólo a denní pětka soupeře nemají, tam se nekreslí nic.
    if (!S.game || (S.game.mode !== "duel" && S.game.mode !== "turnaj" && S.game.mode !== "odkaz")) return "";
    var jmeno = S.oppNick || "Soupeř";
    var jeho = (S.oppAnswers || []).filter(function (x) { return x.n === n; })[0];

    var mujRadek = '<span class="zk-duel-me">Ty: ' +
      (mojeSpravne ? '<b class="ok">✓ správně</b>' : '<b class="bad">✗ vedle</b>') +
      (mojeSpravne ? " za " + cas(mojeMs) : "") + "</span>";

    var jehoRadek;
    if (!jeho) {
      jehoRadek = '<span class="zk-duel-opp">' + esc(jmeno) + ": <i>ještě přemýšlí…</i></span>";
    } else {
      // Rychlejší byl ten, kdo trefil dřív. Porovnává se jen když trefili OBA — jinak
      // je „o 0,3 s rychlejší" u špatné odpovědi spíš výsměch než informace.
      var kdoDrive = (mojeSpravne && jeho.correct)
        ? (mojeMs < jeho.ms ? " <b class='ok'>— byl(a) jsi rychlejší</b>" : " <b class='bad'>— byl rychlejší</b>")
        : "";
      jehoRadek = '<span class="zk-duel-opp">' + esc(jmeno) + ": " +
        (jeho.correct ? '<b class="ok">✓ správně</b> za ' + cas(jeho.ms) : '<b class="bad">✗ vedle</b>') +
        kdoDrive + "</span>";
    }
    return '<div class="zk-duel">' + mujRadek + jehoRadek + "</div>";
  }
  function cas(ms) { return (Math.round(ms / 100) / 10).toFixed(1).replace(".", ",") + " s"; }

  /* „Ještě přemýšlí…" se musí umět DOPLNIT. Dotazování běží po 2 s, takže hned po mé
   * odpovědi soupeřův výsledek na téže otázce většinou ještě nemám — a karta se sama
   * překreslí až u další otázky, takže by tam ta věta zůstala viset i potom, co soupeř
   * dávno odpověděl. Doptáváme se po vteřině, nejvýš patnáctkrát (u blesku je limit
   * 10 s, takže i nejpomalejší soupeř se do toho vejde). Slot `timer` je volný —
   * časovač otázky skončil odesláním — a `stopAll()` ho uklidí při odchodu. */
  function doplnSouboj(n, mojeSpravne, mojeMs) {
    if (timer) { clearInterval(timer); timer = null; }
    var pokusu = 0;
    timer = setInterval(function () {
      var box = body.querySelector(".zk-duel");
      if (!box || !box.isConnected || ++pokusu > 15) { clearInterval(timer); timer = null; return; }
      if ((S.oppAnswers || []).some(function (x) { return x.n === n; })) {
        box.outerHTML = souboj(n, mojeSpravne, mojeMs);
        clearInterval(timer); timer = null;
      }
    }, 1000);
  }

  // Odeslání odpovědi je nejdražší request celé hry: když selže, hráč přijde o rozehranou
  // partii. Proto se výpadek sítě (status 0) jednou zopakuje — teprve pak to vzdáme.
  // Chybové odpovědi serveru (4xx/5xx) se neopakují, ty by dopadly stejně.
  function odesliOdpoved(path, opts, pokus) {
    return req(path, opts).then(function (r) {
      if (r.status !== 0 || (pokus || 0) >= 1) return r;
      return new Promise(function (s) { setTimeout(s, 700); })
        .then(function () { return odesliOdpoved(path, opts, (pokus || 0) + 1); });
    });
  }

  function submit(q, pick, ms) {
    if (timer) { clearInterval(timer); timer = null; }
    S.odpovezeno = true;
    body.querySelectorAll("#qz-box .qz-a").forEach(function (b) { b.disabled = true; });

    odesliOdpoved("/game/" + S.game.id + "/answer", {
      method: "POST", body: { n: q.n, pick: pick, ms: Math.round(ms) },
    }).then(function (r) {
      if (r.status !== 200) return zpetDoOnline((r.body && r.body.error) || "Odpověď neprošla.");
      var a = r.body;
      S.game.score = a.score;
      S.game.n = a.answered;

      // Guard MUSÍ být před say()/reveal()/vykreslením — hráč mohl mezitím odejít
      // (křížek, zpět) a odpověď dorazila až potom. Dřív byl až za say(), takže na
      // rozcestníku problesklo „Správně!" v bublině hostitele. Stav (skóre) se ale
      // zapsat MÁ i tak, proto je guard až za jeho aktualizací.
      var box = body.querySelector("#qz-box");
      if (!box) return;

      // `locked` + štítek místo kolečka A–D: totéž, co dělá offline `answer()`. Bez toho
      // zůstane odznak tealovým kolečkem a zelený/červený text v něm má kontrast 1,45:1,
      // takže správnost nese fakticky jen barva rámečku (viz .qz-a.locked v quiz.css).
      var btns = body.querySelectorAll("#qz-box .qz-a");
      btns.forEach(function (b, i) {
        b.classList.add("locked");
        var s = b.querySelector("small");
        if (i === a.correct_index) { b.classList.add("ok"); if (s) s.textContent = "Správně"; }
        else if (i === pick) { b.classList.add("bad"); if (s) s.textContent = "Tvůj tip"; }
        else if (s) s.remove();
      });
      say(a.correct ? "Správně!" : pick === -1 ? "Čas vypršel." : "Tentokrát vedle.");
      // Ilustrace je odměna za odpověď, ne nápověda — do téhle chvíle je v rámu vlajka.
      if (window.ZKPicframe) window.ZKPicframe.reveal();
      // Skóre se v praporku PŘETÁČÍ ze starého na nové, stejně jako offline (2026-09-07).
      // Dopočítávání dělá quiz.js přes `ZKAnim`, ať je ta logika v appce jen jednou;
      // když modul chybí (samostatně nasazený online), spadne to na dosavadní přepis.
      var pill = body.querySelector("#zk-score");
      if (pill) {
        var cislo = pill.querySelector("b");
        if (cislo && window.ZKAnim) window.ZKAnim.cislo(cislo, Number(cislo.textContent) || 0, a.score);
        else pill.innerHTML = pillScore(a.score);
      }

      var more = a.more_fact
        ? '<button class="qz-more" id="zk-more">Více o ' + esc(a.about || "tom") +
          ' <span class="qz-more-ico">💡</span></button>'
        : "";
      // Ilustrace se do karty UŽ NEVKLÁDÁ. Bývala tu proto, že online neměl rám s glóbem
      // a jinde by se obrázek neobjevil — od 2026-09-03 rám má (viz picframe() výš), takže
      // by se ilustrace kreslila dvakrát vedle sebe. Odhaluje ji `ZKPicframe.reveal()`
      // o kus níž, pořád až po odpovědi: obrázek často odpověď prozradí (kapr ve vaně
      // napoví, kam se dává kapr).
      // Při vypršení času nesmí jít do karty `quip_wrong` — ta reaguje na tip, který
      // hráč neudělal (viz nactiTimeoutQuips výš).
      var hlaska = pick === -1 ? timeoutQuip() : (a.quip || "");
      box.insertAdjacentHTML("beforeend", souboj(q.n, a.correct, ms) +
        // `.qz-ht` jako offline, ne `.qz-hlaska`: ten zlatý box offline po odpovědi VĚDOMĚ
        // zrušil (komentář u .qz-quipbox v quiz.css — „moc oddělených boxů"), a `.qz-hlaska`
        // navíc nemá vlastní font-size, takže online hláška běžela na zděděných 16 px místo
        // clamp(16px, 2.1vw, 20px). Uvozovky patří k citaci stejně jako offline.
        '<div class="qz-quipbox"><div class="qz-ht">„' + esc(hlaska) + "“</div></div>" +
        '<div class="qz-frow"><div class="qz-expl">' + esc(a.explanation || "") + "</div>" +
        '<div class="qz-fbtns">' + more +
        '<button class="qz-next" id="zk-next">' +
          (a.done ? "Výsledek" : "Další otázka") + " " + handArrowSvg(false) + "</button></div></div>");

      // Soupeřův výsledek na téhle otázce dorazí až dalším dotazem — doplň ho, až přijde.
      if (S.game.mode === "duel" || S.game.mode === "turnaj" || S.game.mode === "odkaz") {
        doplnSouboj(q.n, a.correct, ms);
      }

      body.querySelector("#zk-next").addEventListener("click", function () {
        if (a.done) showResult(S.game.id, S.game.mode, S.game.tournamentId);
        else nextQuestion();
      });
      // Vysvětlení a tlačítka pod ilustraci, stejně jako offline (2026-09-06). Bez toho
      // zůstal online souboj u starého chování: rám lícoval s vysokou kartou a kolem
      // ilustrace byly rozmazané pruhy (naměřeno 418×635 rám proti 412×235 obrázku),
      // takže dvě půlky téže appky vypadaly různě. Stěhování dělá quiz.js, ať je logika
      // na jednom místě — online má jen ten samý obal z `ZKPicframe.html`.
      if (window.ZKPicframe && window.ZKPicframe.podObrazek) window.ZKPicframe.podObrazek(box);

      var m = body.querySelector("#zk-more");
      if (m) m.addEventListener("click", function () { showMore(a); });
    });
  }

  /** Náhradní karta „Více o…" — bez fotky, postavená z more_fact (CLAUDE.md 2026-07-31). */
  function showMore(a) {
    var ov = document.createElement("div");
    ov.className = "qz-cardov";
    ov.innerHTML =
      '<div class="qz-cardbox"><div class="qz-cardbody">' +
      "<h3>" + esc(a.correct_answer || a.about || "Více") + "</h3>" +
      "<p>" + esc(a.more_fact) + "</p>" +
      '<button class="qz-go" data-close="1">Zpět ke hře</button>' +
      "</div></div>";
    ov.addEventListener("click", function (e) {
      if (e.target === ov || e.target.dataset.close) ov.remove();
    });
    document.getElementById("qz-shell").appendChild(ov);
  }

  // ---------------------------------------------------------------- výsledek
  function showResult(id, mode, tournamentId) {
    stopAll();
    req("/game/" + id).then(function (r) {
      if (r.status !== 200) return zpetDoOnline("Výsledek se nenačetl.", mode === "parta" ? tournamentId : null);
      var g = r.body;
      if (mode === "daily") oznacDailyHotovo();   // razítko pro dlaždici v lobby
      var waiting = g.waiting_for_opponent ||
        (g.players.length > 1 && !g.players.every(function (p) { return p.done; }));

      var head;
      // Bez minulého času s rodem („Vyhrál jsi!" platilo jen pro kluky) — appka pohlaví nezná.
      if (g.result === "vyhra") { head = "Výhra je tvoje!"; }
      else if (g.result === "prohra") { head = "Tentokrát soupeř."; }
      else if (g.result === "remiza") { head = "Remíza."; }
      else if (waiting) { head = "Máš odehráno. Čeká se na soupeře."; }
      else { head = "Dohráno."; }
      say(head);

      var isParta = mode === "parta" && tournamentId;
      // V turnaji pro partu je ve hře jen sám hráč — a host má technickou přezdívku
      // `host:…`, takže řádek se jménem se nekreslí. Pořadí je v přehledu turnaje.
      var rows = isParta ? "" : g.players.map(function (p) {
        return '<div class="qz-standrow"><span class="qz-standname">' +
          // Klíč jména je `id` z parametru, NE S.game.id: sem se dá dojít i cestou, která
          // beginGame() nikdy nevolala (denní pětka už odehraná → startDaily jde rovnou
          // na showResult), a tam je S.game undefined → výjimka a mrtvé tlačítko.
          esc(souperJmeno(p.nick, p.is_bot, id)) + "</span>" +
          '<span class="qz-standscore">' + (p.score == null ? "—" : starScore(p.score)) + "</span></div>";
      }).join("");

      // Rozbor jako karty s ilustrací (přání hráče 2026-09-26: „ilustrace a strukturovanější,
      // příliš mnoho vět"). Dřív to byl odstavec na otázku: otázka, „Správně: …", tvůj tip,
      // soupeř a celé vysvětlení za sebou — u deseti otázek zeď textu. Teď nese každá karta
      // jen otázku a krátké štítky; vysvětlení je schované pod „Proč?" pro toho, koho zajímá.
      // Štítky nemají minulý čas s rodem („nestihl jsi", „trefil") — appka pohlaví hráče
      // ani soupeře nezná a soupeř-bot má jméno z mužské i ženské zásoby.
      var polozky = g.review || [];
      var trefy = polozky.filter(function (it) { return it.pick === it.correct_index; }).length;
      var review = polozky.map(function (it, i) {
        var mine = it.pick === it.correct_index;
        var stitky =
          '<span class="zk-tag ok">✓ ' + esc(it.options[it.correct_index]) + "</span>" +
          (it.pick >= 0 && !mine ? '<span class="zk-tag miss">Tvůj tip: ' + esc(it.options[it.pick]) + "</span>" : "") +
          (it.pick === -1 ? '<span class="zk-tag miss">Čas vypršel</span>' : "") +
          (it.opponent ? '<span class="zk-tag soft">Soupeř: ' + (it.opponent.correct ? "Trefa" : "Vedle") + "</span>" : "");
        // Obrázek je jen ozdoba navíc: když chybí, schová se a karta zůstane textová.
        var pic = it.id
          ? '<img src="img/' + esc(it.id) + '.jpg" alt="" loading="lazy" onerror="this.remove()">'
          : "";
        return '<article class="zk-rev ' + (mine ? "ok" : "miss") + '">' +
          '<div class="zk-revpic">' + pic +
            '<span class="zk-revno" aria-label="' + (mine ? "Správně" : "Špatně") + '">' + (mine ? "✓" : "✕") + "</span>" +
          "</div>" +
          '<div class="zk-revtxt">' +
            '<p class="zk-revq"><span class="zk-revn">' + (i + 1) + ".</span> " + esc(it.question) + "</p>" +
            '<div class="zk-revtags">' + stitky + "</div>" +
            (it.explanation
              ? '<details class="zk-revwhy"><summary>Proč?</summary><p>' + esc(it.explanation) + "</p></details>"
              : "") +
          "</div></article>";
      }).join("");

      var isTurnaj = mode === "turnaj" && tournamentId;
      var note = isParta ? "Turnaj pro partu — jak si vedeš proti ostatním, ukáže pořadí."
        : isTurnaj ? "Turnajové kolo — body se přičetly do žebříčku turnaje."
        : !g.rated ? "Nehodnocená hra."
        : waiting ? "Hodnocená hra — rating se přepočítá, až dohrajete oba."
        : "Hodnocená hra — rating se přepočítal.";
      // Pořadí obrácené: v turnaji jde o to odehrát co nejvíc kol, takže „Další kolo" je
      // hlavní akce a odchod do přehledu ta tichá. Dřív to bylo naopak — pokračovat
      // ve hře vypadalo slabší než z turnaje odejít.
      var buttons = isParta
        ? '<button class="qz-next" id="zk-ptable">Pořadí turnaje ' + handArrowSvg(false) + '</button>'
        : isTurnaj
        ? '<button class="qz-more" id="zk-tback">Zpět do turnaje</button>' +
          '<button class="qz-next" id="zk-tnext">Další kolo ' + handArrowSvg(false) + '</button>'
        : (g.status === "done" && g.players.length > 1
            ? '<button class="qz-more" id="zk-rematch">Odveta</button>' : "") +
          '<button class="qz-more" id="zk-lobby">Domů</button>' +
          '<button class="qz-next" id="zk-again">Hrát znovu ' + handArrowSvg(false) + '</button>';

      body.innerHTML =
        '<div class="qz-screen qz-end zk-wrap">' +
        "<h2>" + esc(head) + "</h2>" +
        '<div class="qz-endscore">' + starScore(g.me.score) + "</div>" +
        (rows ? '<div class="zk-rowlist">' + rows + "</div>" : "") +
        '<div class="qz-setnote">' + note + "</div>" +
        (review
          ? '<section class="zk-revlist"><h3>Rozbor <span class="zk-revsum">' + trefy + " z " + polozky.length +
              " správně</span></h3>" + review + "</section>"
          : "") +
        '<div class="qz-fbtns" style="margin-top:1.2rem">' + buttons + "</div></div>";

      on("zk-lobby", function () {
        refreshMe(renderLobby);
      });
      on("zk-again", startQueue);
      on("zk-rematch", function () {
        req("/game/" + id + "/rematch", { method: "POST" }).then(function (rr) {
          // Proti ČLOVĚKU je odveta od 2026-09-26 výzva: soupeř ji uvidí v lobby a hra
          // vznikne až jeho přijetím. Do té doby server soupeře rovnou zapsal do hry, aniž
          // by mu to oznámil, a klient to obcházel odkazem, který se musel poslat ručně.
          // Výsledek (i chybu „už vyzvaného máš") ukazuje obrazovka Výzvy, kde je vidět,
          // co čeká na odpověď.
          if (rr.body && rr.body.challenge) return renderVyzvy("", "", vyzvaOdeslana(rr.body.vyzvan));
          if (rr.status === 409 || rr.status === 429) return renderVyzvy(rr.body && rr.body.error);
          if (rr.status !== 201) return renderLobby((rr.body && rr.body.error) || "Odveta nešla založit.");
          // Proti botovi se hraje rovnou — ten už svou půlku odehrál při založení.
          beginGame(rr.body.id, "odkaz", null);
        });
      });
      on("zk-tnext", function () { tournamentPlay(tournamentId); });
      on("zk-ptable", function () { renderParta(tournamentId); });
      on("zk-tback", function () { renderTournament(tournamentId); });
    });
  }

  // ---------------------------------------------------------------- turnaj pro partu
  // (2026-10-05, přání hráče) Zakladatel pozve kamarády odkazem, všichni hrají STEJNÝCH
  // deset otázek online, každý kdy chce v okně od–do, a porovná se pořadí. Pozvaný
  // nemusí mít profil: napíše jméno a hraje jako HOST. Hostův token se drží zvlášť pro
  // každý turnaj (`zk_parta_<id>`) a do req() se podstrkuje přes `hostToken`.
  //
  // Pozvánka je JEDNO tlačítko bez kopírování (přání hráče): na telefonu otevře systémové
  // sdílení (WhatsApp, SMS, Messenger…), na počítači nabídne e-mail a WhatsApp
  // s předvyplněnou zprávou. Nic se neposílá z našeho serveru — pošta zatím nefunguje.
  function pendingParta() {
    return new URLSearchParams(location.search).get("parta");
  }
  function partaToken(id, nastav) {
    var k = "zk_parta_" + id;
    try {
      if (nastav) localStorage.setItem(k, nastav);
      return localStorage.getItem(k);
    } catch (e) { return nastav || null; }
  }
  function partaOdkaz(id) { return location.origin + "/hra?parta=" + encodeURIComponent(id); }

  // Odchod z turnaje: zapomenout hostovský token a parametr v adrese, jinak by obnovení
  // stránky vracelo zpátky do turnaje a lobby volalo /me s tokenem hosta.
  function opustPartu() {
    stopAll();
    hostToken = null;
    if (pendingParta()) history.replaceState(null, "", location.pathname);
    // Hráč s profilem jde do lobby, host (nebo kdo profil na zařízení nemá) na rozcestník.
    if (!token.get()) return leave();
    refreshMe(renderLobby);
  }

  // Chyba uprostřed hry: hráč turnaje pro partu se vrací do turnaje, ne do lobby.
  function zpetDoOnline(msg, partaId) {
    var pid = partaId || (S.game && S.game.mode === "parta" && S.game.tournamentId);
    if (pid) return renderParta(pid, msg);
    renderLobby(msg);
  }

  function velkym(t) { t = String(t); return t.charAt(0).toUpperCase() + t.slice(1); }
  // „dnes v 18:30“ / „zítra v 9:05“ / „12. 10. v 18:30“. Malým písmenem, protože se to
  // skládá do vět; za dvojtečkou se nasazuje velké přes velkym().
  function kdy(ts) {
    var d = new Date(ts), dnes = new Date(), zitra = new Date();
    zitra.setDate(zitra.getDate() + 1);
    var hm = d.getHours() + ":" + ("0" + d.getMinutes()).slice(-2);
    if (d.toDateString() === dnes.toDateString()) return "dnes v " + hm;
    if (d.toDateString() === zitra.toDateString()) return "zítra v " + hm;
    return d.getDate() + ". " + (d.getMonth() + 1) + ". v " + hm;
  }
  // Hodnota pro <input type="datetime-local"> v místním čase.
  function prodatum(ts) {
    var d = new Date(ts), dv = function (n) { return ("0" + n).slice(-2); };
    return d.getFullYear() + "-" + dv(d.getMonth() + 1) + "-" + dv(d.getDate()) + "T" + dv(d.getHours()) + ":" + dv(d.getMinutes());
  }

  var PARTA_DELKY = [
    { h: 1, t: "Hodina" }, { h: 24, t: "Den" }, { h: 72, t: "3 dny" }, { h: 168, t: "Týden" },
  ];

  function renderPartaNew(msg, stav) {
    stopAll();
    hostToken = null;
    stav = stav || { delka: 24, pozdeji: false, start: "", name: "" };
    say("Pozvi partu. Každý odehraje stejné otázky, kdy se mu to hodí.");
    body.innerHTML =
      '<div class="qz-screen qz-setup zk-wrap zk-partanew">' +
      backBar("Zpět", renderLobby) +
      "<h2>Turnaj pro partu</h2>" +
      '<p class="zk-partalead">Pošleš kamarádům odkaz a každý odehraje stejných deset otázek, ' +
        "kdy se mu to hodí. Profil k tomu nepotřebují. Kdo nasbírá nejvíc bodů, vyhrává.</p>" +
      errBox(msg) +
      '<div class="qz-setcard zk-form zk-partaform">' +
        '<label class="qz-fieldlabel" for="zk-pname">Název turnaje</label>' +
        '<input class="qz-pname-in" id="zk-pname" maxlength="40" autocomplete="off" placeholder="Turnaj ' +
          esc(S.me.nick) + '" value="' + esc(stav.name) + '">' +
        '<div class="qz-fieldlabel">Kdy začne</div>' +
        '<div class="qz-bands" id="zk-pstart">' +
          '<button type="button" class="qz-chip' + (stav.pozdeji ? "" : " on") + '" data-pozdeji="0">Hned</button>' +
          '<button type="button" class="qz-chip' + (stav.pozdeji ? " on" : "") + '" data-pozdeji="1">Později</button>' +
        "</div>" +
        '<input type="datetime-local" class="qz-pname-in zk-pwhen" id="zk-pstartat"' +
          (stav.pozdeji ? "" : " hidden") + ' value="' + esc(stav.start) + '">' +
        '<div class="qz-fieldlabel">Jak dlouho se dá hrát</div>' +
        '<div class="qz-bands" id="zk-pdelka">' + PARTA_DELKY.map(function (d) {
          return '<button type="button" class="qz-chip' + (d.h === stav.delka ? " on" : "") + '" data-h="' + d.h + '">' + d.t + "</button>";
        }).join("") + "</div>" +
        '<p class="zk-pshrnuti" id="zk-pshrnuti"></p>' +
        '<button class="qz-go" id="zk-pcreate">Založit a pozvat ' + handArrowSvg(false) + "</button>" +
      "</div></div>";

    var startEl = body.querySelector("#zk-pstartat");
    function zacatek() {
      if (!stav.pozdeji) return Date.now();
      var t = new Date(startEl.value).getTime();
      return isFinite(t) ? t : NaN;
    }
    function shrn() {
      var z = zacatek();
      var el = body.querySelector("#zk-pshrnuti");
      if (!isFinite(z)) { el.textContent = "Vyber, kdy turnaj začne."; return; }
      el.innerHTML = "Začátek: <b>" + (stav.pozdeji ? esc(velkym(kdy(z))) : "Hned") + "</b><br>" +
        "Konec: <b>" + esc(velkym(kdy(z + stav.delka * 3600000))) + "</b>";
    }
    body.querySelectorAll("#zk-pstart .qz-chip").forEach(function (b) {
      b.addEventListener("click", function () {
        stav.pozdeji = b.dataset.pozdeji === "1";
        body.querySelectorAll("#zk-pstart .qz-chip").forEach(function (x) { x.classList.toggle("on", x === b); });
        startEl.hidden = !stav.pozdeji;
        // Výchozí „později“ je příští celá hodina — ať hráč nezačíná od prázdného pole.
        if (stav.pozdeji && !startEl.value) {
          var d = new Date(Date.now() + 3600000); d.setMinutes(0, 0, 0);
          startEl.value = prodatum(d.getTime());
        }
        shrn();
      });
    });
    startEl.addEventListener("input", shrn);
    body.querySelectorAll("#zk-pdelka .qz-chip").forEach(function (b) {
      b.addEventListener("click", function () {
        stav.delka = Number(b.dataset.h);
        body.querySelectorAll("#zk-pdelka .qz-chip").forEach(function (x) { x.classList.toggle("on", x === b); });
        shrn();
      });
    });
    shrn();

    body.querySelector("#zk-pcreate").addEventListener("click", function () {
      var tl = this;
      stav.name = body.querySelector("#zk-pname").value.trim();
      stav.start = startEl.value;
      var z = zacatek();
      if (!isFinite(z)) return renderPartaNew("Vyber, kdy turnaj začne.", stav);
      tl.disabled = true;
      var data = { ends_at: z + stav.delka * 3600000 };
      if (stav.pozdeji) data.starts_at = z;
      if (stav.name) data.name = stav.name;
      req("/parta", { method: "POST", body: data }).then(function (r) {
        if (r.status !== 201) return renderPartaNew((r.body && r.body.error) || "Turnaj se nepodařilo založit.", stav);
        renderParta(r.body.id, "", true);
      });
    });
  }

  function renderParta(id, msg, pozvatHned) {
    stopAll();
    if (pendingParta() !== id) history.replaceState(null, "", location.pathname + "?parta=" + encodeURIComponent(id));
    hostToken = partaToken(id) || null;
    req("/parta/" + id).then(function (r) {
      if (r.status !== 200) {
        say("Tenhle turnaj tu není.");
        body.innerHTML = '<div class="qz-screen qz-end zk-wrap">' + backBar("Zpět", opustPartu) +
          "<h2>Turnaj nenalezen</h2>" +
          // U 404 hláška serveru („turnaj nenalezen“) jen opakuje nadpis — ukáže se
          // jen u jiné chyby (výpadek sítě, chyba serveru), kde nese novou informaci.
          (r.status === 404 ? "" : errBox((r.body && r.body.error) || "Turnaj se nenačetl.")) +
          '<div class="qz-setnote">Možná už skončil a smazal se, nebo je odkaz neúplný.</div></div>';
        return;
      }
      var p = r.body;
      var ja = p.me;
      say(p.status === "hotovo" ? "Turnaj skončil. Tady je pořadí."
        : !ja ? "Někdo tě zve do turnaje. Napiš jméno a hraj."
        : ja.done ? "Máš odehráno. Uvidíme, co ostatní."
        : p.status === "planovany" ? "Turnaj ještě nezačal."
        : "Deset otázek, dvacet vteřin na každou. Hodně štěstí.");

      // Pořadí: dohraní s body (a pořadím), pak rozehraní, pak kdo ještě nezačal.
      var poradi = 0;
      var rows = p.players.map(function (h) {
        var cislo = h.done ? (++poradi) + "." : "";
        // Bez minulého času s rodem („nehrál“) — appka pohlaví hráčů nezná.
        var vpravo = h.done ? starScore(h.score) : h.playing ? "Rozehráno" : "Ještě nezačato";
        return '<div class="qz-standrow' + (h.me ? " zk-me" : "") + (h.done && poradi === 1 ? " win" : "") + '">' +
          '<span class="qz-rank">' + cislo + "</span>" +
          '<span class="qz-standname">' + esc(h.name) + (h.name === p.owner ? ' <span class="zk-ptag">Pořadatel</span>' : "") + "</span>" +
          '<span class="qz-standscore' + (h.done ? "" : " zk-pwait") + '">' + vpravo + "</span></div>";
      }).join("");

      var cas = '<div class="zk-pcas">' +
        (p.status === "planovany" ? "Začíná " + esc(kdy(p.starts_at)) + ", konec " + esc(kdy(p.ends_at))
          : p.status === "bezi" ? "Hraje se do " + esc(kdy(p.ends_at))
          : "Turnaj skončil " + esc(kdy(p.ends_at))) +
        " · " + p.total + " otázek, " + p.limit_s + " s na každou</div>";

      // Hlavní akce podle toho, kdo se dívá.
      var akce = "";
      if (!ja) {
        if (p.status === "hotovo") {
          akce = '<div class="qz-setnote">Turnaj už skončil, přidat se nejde.</div>';
        } else if (p.account) {
          akce = '<button class="qz-go" id="zk-pjoin">Přidat se jako ' + esc(p.account.nick) + " " + handArrowSvg(false) + "</button>";
        } else {
          akce =
            '<form class="zk-pguest" id="zk-pguest" autocomplete="off">' +
              '<label class="qz-fieldlabel" for="zk-gname">Tvoje jméno</label>' +
              '<input class="qz-pname-in" id="zk-gname" maxlength="20" placeholder="Např. Jana">' +
              '<label class="zk-agree"><input type="checkbox" id="zk-gagree"> ' +
                '<span>Je mi aspoň 13 let a souhlasím s <a href="podminky.html" target="_blank" rel="noopener">podmínkami použití</a>.</span></label>' +
              '<button class="qz-go" id="zk-gjoin" disabled>' +
                (p.status === "bezi" ? "Hrát" : "Přidat se") + " " + handArrowSvg(false) + "</button>" +
            "</form>" +
            '<button type="button" class="zk-linkbtn" id="zk-plogin">Mám profil, přihlásím se</button>';
        }
      } else if (ja.done) {
        akce = '<button class="qz-more" id="zk-presult">Moje odpovědi</button>';
      } else if (p.status === "planovany") {
        akce = '<div class="qz-setnote">Turnaj začne ' + esc(kdy(p.starts_at)) +
          ". Pak se sem vrať přes stejný odkaz.</div>";
      } else if (p.status === "bezi" || ja.game_id) {
        akce = '<button class="qz-go" id="zk-pplay">' + (ja.game_id ? "Pokračovat ve hře" : "Hrát") + " " +
          handArrowSvg(false) + "</button>";
      } else {
        akce = '<div class="qz-setnote">Turnaj skončil dřív, než se hra rozjela.</div>';
      }
      var pozvat = ja && p.status !== "hotovo"
        ? '<button class="qz-more zk-pinvite" id="zk-pinvite">Pozvat kamarády</button><div id="zk-pshare"></div>'
        : "";

      body.innerHTML =
        '<div class="qz-screen qz-end zk-wrap zk-parta">' +
        backBar("Zpět", opustPartu) +
        '<div class="zk-ptitle">Turnaj pro partu</div>' +
        "<h2>" + esc(p.name) + "</h2>" +
        cas +
        errBox(msg) +
        '<div class="zk-pakce">' + akce + pozvat + "</div>" +
        '<h3 class="zk-vnadpis">Pořadí</h3>' +
        '<div class="zk-rowlist">' + rows + "</div>" +
        "</div>";

      on("zk-pjoin", function () { partaPridat(id, {}); });
      on("zk-pplay", function () { partaHraj(id); });
      on("zk-presult", function () {
        S.game = { mode: "parta", tournamentId: id };
        showResult(ja.game_id, "parta", id);
      });
      on("zk-plogin", function () { hostToken = null; renderAuth("login"); });
      on("zk-pinvite", function () { partaPozvat(p, body.querySelector("#zk-pshare")); });

      var form = body.querySelector("#zk-pguest");
      if (form) {
        var jm = body.querySelector("#zk-gname"), sou = body.querySelector("#zk-gagree"), tl = body.querySelector("#zk-gjoin");
        var hlidej = function () { tl.disabled = !(sou.checked && jm.value.trim().length >= 2); };
        jm.addEventListener("input", hlidej);
        sou.addEventListener("change", hlidej);
        form.addEventListener("submit", function (e) {
          e.preventDefault();
          if (tl.disabled) return;
          tl.disabled = true;
          partaPridat(id, { name: jm.value.trim(), age13: true });
        });
      }
      if (pozvatHned && ja) partaPozvat(p, body.querySelector("#zk-pshare"));

      // Pořadí se samo obnovuje, ať je vidět, jak dohrávají ostatní. Jen pro účastníky —
      // pozvanému by překreslení smazalo rozepsané jméno.
      if (ja && p.status !== "hotovo") {
        poll = setInterval(function () {
          if (!body.querySelector(".zk-parta") || body.querySelector("#zk-pshare a, #zk-pshare button")) return;
          renderParta(id);
        }, 30000);
      }
    });
  }

  function partaPridat(id, data) {
    req("/parta/" + id + "/join", { method: "POST", body: data }).then(function (r) {
      if (r.status !== 200 && r.status !== 201) return renderParta(id, (r.body && r.body.error) || "Přidat se nepovedlo.");
      if (r.body.token) { partaToken(id, r.body.token); hostToken = r.body.token; }
      // Když turnaj běží, jde se rovnou hrát — kvůli tomu sem pozvaný přišel.
      req("/parta/" + id).then(function (d) {
        if (d.status === 200 && d.body.status === "bezi") return partaHraj(id);
        renderParta(id);
      });
    });
  }

  function partaHraj(id) {
    stopAll();
    req("/parta/" + id + "/play", { method: "POST" }).then(function (r) {
      if (r.status !== 200 && r.status !== 201) return renderParta(id, (r.body && r.body.error) || "Hra se nespustila.");
      beginGame(r.body.game_id, "parta", null, id);
    });
  }

  function partaPozvat(p, kde) {
    var url = partaOdkaz(p.id);
    var text = "Pojď si zahrát Cestokvíz! Turnaj „" + p.name + "“: deset otázek o zemích světa, " +
      "každý hraje, kdy se mu to hodí. Konec " + kdy(p.ends_at) + ".";
    // Na telefonu systémové sdílení (WhatsApp, SMS, Messenger…). Na počítači ho schválně
    // nepoužíváme: dialog sdílení ve Windows je těžkopádný a lidé ho neznají.
    var dotyk = window.matchMedia && window.matchMedia("(pointer: coarse)").matches;
    if (dotyk && navigator.share) {
      navigator.share({ title: "Cestokvíz", text: text, url: url }).catch(function () {});
      return;
    }
    if (!kde) return;
    var zprava = text + "\n\n" + url;
    kde.innerHTML =
      '<div class="zk-psharebox">' +
        '<a class="qz-chip" href="mailto:?subject=' + encodeURIComponent("Turnaj v Cestokvízu: " + p.name) +
          "&amp;body=" + encodeURIComponent(zprava) + '">E-mailem</a>' +
        '<a class="qz-chip" href="https://wa.me/?text=' + encodeURIComponent(zprava) + '" target="_blank" rel="noopener">WhatsApp</a>' +
        '<button type="button" class="qz-chip" id="zk-pcopy">Zkopírovat odkaz</button>' +
      "</div>" +
      '<div class="zk-plink">' + esc(url) + "</div>";
    var kopie = kde.querySelector("#zk-pcopy");
    kopie.addEventListener("click", function () {
      var hotovo = function () { kopie.textContent = "Zkopírováno"; };
      if (navigator.clipboard) navigator.clipboard.writeText(url).then(hotovo, function () {});
    });
  }


  // ---------------------------------------------------------------- turnaj (aréna)
  function statusLabel(t) {
    if (t.status === "planovany") return "Začíná brzy";
    if (t.status === "bezi") return "Běží";
    return "Skončil";
  }
  var TC_LABEL = { blesk: "Blesk", klasika: "Klasika" };

  // Zbývající čas turnaje. Nad hodinu stačí minuty, pod hodinu se počítají vteřiny —
  // v poslední minutě je rozdíl mezi „1 min" a „12 s" pro hráče zásadní.
  function zbyvaText(endsAt) {
    var s = Math.max(0, Math.round((endsAt - Date.now()) / 1000));
    if (s >= 3600) return Math.floor(s / 3600) + " h " + Math.floor((s % 3600) / 60) + " min";
    if (s >= 60) return Math.floor(s / 60) + " min " + (s % 60) + " s";
    return s + " s";
  }

  function renderTournaments(msg) {
    stopAll();
    say("Turnaj: kdo za daný čas nasbírá nejvíc bodů z jednotlivých kol.");
    req("/tournament?band=" + S.me.band).then(function (r) {
      // Výpadek (status 0/5xx) se dřív tvářil jako „žádný turnaj neběží". msg feeduje errBox níž.
      if (r.status !== 200) msg = (r.body && r.body.error) || "Turnaje se nepodařilo načíst, zkus to prosím znovu.";
      var list = (r.body && r.body.tournaments) || [];
      body.innerHTML =
        '<div class="qz-screen qz-setup zk-wrap">' +
        backBar("Zpět", renderLobby) +
        "<h2>Turnaje</h2>" +
        errBox(typeof msg === "string" ? msg : "") +
        // Běžící turnaje jsou NAHOŘE, zakládání pod nimi: přidat se k rozjetému turnaji
        // je běžnější než zakládat vlastní. Dřív byl formulář první věc na obrazovce.
        (list.length
          ? '<div class="zk-rowlist">' + list.map(function (t) {
              return '<button type="button" class="qz-standrow zk-trow" data-id="' + t.id + '">' +
                '<span class="qz-standname">' + esc(t.name) + " · " + (TC_LABEL[t.time_control] || t.time_control) + "</span>" +
                '<span class="qz-standscore">' + statusLabel(t) + "</span></button>";
            }).join("") + "</div>"
          : '<div class="qz-setnote">Zatím tu žádný turnaj neběží — založ první a hraj rovnou, ' +
            "soupeř nastoupí hned.</div>") +
        '<div class="qz-setcard zk-form" style="margin-top:.8rem">' +
          '<div class="qz-fieldlabel">Založit nový</div>' +
          // Popisky u obou polí — dřív to byly dva holé selecty a nedalo se poznat, co je co.
          '<label class="qz-fieldlabel" for="zk-tc" style="font-weight:600">Tempo</label>' +
          '<select class="qz-pname-in" id="zk-tc">' +
            '<option value="blesk">Blesk (10 otázek, 10 s)</option>' +
            '<option value="klasika">Klasika (15 otázek, 20 s)</option>' +
          "</select>" +
          '<label class="qz-fieldlabel" for="zk-dur" style="font-weight:600">Jak dlouho potrvá</label>' +
          '<select class="qz-pname-in" id="zk-dur">' +
            '<option value="15">15 minut</option>' +
            '<option value="30">30 minut</option>' +
            '<option value="60">60 minut</option>' +
          "</select>" +
          '<button class="qz-go" id="zk-tcreate">Založit turnaj ' + handArrowSvg(false) + '</button>' +
          '<div class="qz-setnote">Turnaj začne hned. Kola jsou nehodnocená — body se sčítají ' +
          "jen uvnitř turnaje.</div>" +
        "</div>" +
        "</div>";

      body.querySelector("#zk-tcreate").addEventListener("click", function () {
        var tc = body.querySelector("#zk-tc").value;
        var dur = parseInt(body.querySelector("#zk-dur").value, 10);
        req("/tournament", { method: "POST", body: { time_control: tc, duration_min: dur } }).then(function (rr) {
          if (rr.status !== 201) return renderTournaments((rr.body && rr.body.error) || "Nepovedlo se.");
          renderTournament(rr.body.id);
        });
      });
      body.querySelectorAll(".zk-trow").forEach(function (b) {
        b.addEventListener("click", function () { renderTournament(b.dataset.id); });
      });
    });
  }

  function renderTournament(id, msg) {
    stopAll();
    req("/tournament/" + id).then(function (r) {
      if (r.status !== 200) return renderTournaments((r.body && r.body.error) || "Turnaj se nenačetl.");
      var t = r.body;
      say(t.status === "bezi" ? "Turnaj běží — hraj kola, dokud to jde."
        : t.status === "planovany" ? "Turnaj ještě nezačal."
        : "Turnaj skončil.");

      var rows = (t.standings || []).map(function (p) {
        return '<div class="qz-standrow' + (p.rank === 1 ? " win" : "") + '"><span class="qz-rank">' + p.rank + ".</span>" +
          '<span class="qz-standname">' + esc(p.nick) + "</span>" +
          '<span class="qz-standscore">' + starScore(p.score) + " · " + p.games_played + " " +
            plur(p.games_played, "kolo", "kola", "kol") + "</span></div>";
      }).join("");

      var action = "";
      if (t.status === "bezi" && !t.joined) action = '<button class="qz-go" id="zk-tjoin">Připojit se ' + handArrowSvg(false) + '</button>';
      else if (t.status === "bezi" && t.joined) action = '<button class="qz-go" id="zk-tplay">Hrát další kolo ' + handArrowSvg(false) + '</button>';
      else if (t.status === "planovany" && !t.joined) action = '<button class="qz-go" id="zk-tjoin">Připojit se předem ' + handArrowSvg(false) + '</button>';
      else if (t.status === "planovany" && t.joined) action = '<div class="qz-setnote">Jsi přihlášený, čekej na start.</div>';
      // Skončený turnaj měl nulovou akci — jen tabulku a slepý konec.
      else action = '<button class="qz-go" id="zk-tnew">Založit nový turnaj ' + handArrowSvg(false) + '</button>';

      body.innerHTML =
        '<div class="qz-screen qz-end zk-wrap">' +
        backBar("Zpět na turnaje", renderTournaments) +
        "<h2>" + esc(t.name) + "</h2>" +
        errBox(typeof msg === "string" ? msg : "") +
        '<div class="qz-meta" style="text-align:center;margin-bottom:.6rem">' +
          esc(TC_LABEL[t.time_control] || t.time_control) + " · " + statusLabel(t) +
          // Odpočet do konce. `ends_at` API vracelo odjakživa, klient ho jen nepoužíval,
          // takže hráč netušil, kolik času mu na další kola zbývá.
          (t.status === "bezi" ? ' · zbývá <b id="zk-tleft">' + zbyvaText(t.ends_at) + "</b>" : "") +
        "</div>" +
        (action ? '<div class="qz-setcard" style="text-align:center;margin-bottom:1rem">' + action + "</div>" : "") +
        (rows ? '<div class="zk-rowlist">' + rows + "</div>"
              : '<div class="qz-setnote">Ještě nikdo neodehrál kolo.</div>') +
        "</div>";

      on("zk-tjoin", function () {
        req("/tournament/" + id + "/join", { method: "POST" }).then(function (rr) {
          renderTournament(id, rr.status === 200 ? "" : (rr.body && rr.body.error) || "Nepovedlo se.");
        });
      });
      on("zk-tplay", function () { tournamentPlay(id); });
      on("zk-tnew", renderTournaments);

      // Odpočet tiká po vteřině; `timer` je slot, který stopAll() uklidí při odchodu.
      if (t.status === "bezi") {
        timer = setInterval(function () {
          var el = body.querySelector("#zk-tleft");
          if (!el) { clearInterval(timer); timer = null; return; }
          if (t.ends_at - Date.now() <= 0) { clearInterval(timer); timer = null; return renderTournament(id); }
          el.textContent = zbyvaText(t.ends_at);
        }, 1000);
      }
    });
  }

  function tournamentPlay(id) {
    stopAll();
    say("Hledám soupeře na další kolo…");
    body.innerHTML =
      '<div class="qz-screen qz-setup zk-wrap">' +
      backBar("Zpět do turnaje", function () { renderTournament(id); }) +
      "<h2>Další kolo</h2>" +
      '<div class="qz-setcard" style="text-align:center">' +
        '<div class="zk-radar"><span></span><span></span><span></span></div>' +
        '<div class="qz-q" id="zk-qstat">Hledám soupeře…</div>' +
        // Tlačítko pro netrpělivé: přeskočí hledání a nastoupí na kolo hned.
        '<button class="qz-back" id="zk-tbot" style="width:100%;justify-content:center;margin-top:.7rem">Nechce se ti čekat? Hrát hned ' + handArrowSvg(false) + '</button>' +
      "</div></div>";

    var stat = body.querySelector("#zk-qstat");
    var vzato = false;
    function vezmiSoupere() {
      if (vzato) return;
      vzato = true;
      stopAll();
      stat.textContent = "Soupeř nalezen!";
      req("/tournament/" + id + "/bot", { method: "POST" }).then(function (b) {
        if (b.status !== 200) return renderTournament(id, (b.body && b.body.error) || "Nepovedlo se.");
        beginGame(b.body.game_id, "turnaj",
          { nick: souperJmeno((b.body.bot && b.body.bot.nick) || "", true, b.body.game_id) }, id);
      });
    }
    body.querySelector("#zk-tbot").addEventListener("click", vezmiSoupere);

    req("/tournament/" + id + "/play", { method: "POST" }).then(function (r) {
      if (r.status !== 200) return renderTournament(id, (r.body && r.body.error) || "Nepovedlo se.");
      if (r.body.matched) return beginGame(r.body.game_id, "turnaj", r.body.opponent, id);
      var waited = 0;
      poll = setInterval(function () {
        waited += 2;
        req("/tournament/" + id + "/play").then(function (p) {
          if (!p.body) return;
          if (p.body.matched) { stopAll(); return beginGame(p.body.game_id, "turnaj", p.body.opponent, id); }
          if (p.body.offer_bot) return vezmiSoupere();
          stat.textContent = "Hledám soupeře… " + waited + " s";
        });
      }, 2000);
    });
  }

  // ---------------------------------------------------------------- žebříček
  function renderBoard() {
    stopAll();
    say("Kdo je na tom nejlíp.");
    req("/leaderboard?band=" + S.me.band).then(function (r) {
      // Výpadek (status 0/5xx) nemá body.closed ani rows — ukáže se chyba, ne prázdný žebříček.
      if (r.status !== 200) {
        body.innerHTML =
          '<div class="qz-screen qz-end zk-wrap">' +
          backBar("Zpět", renderLobby) +
          "<h2>Žebříček</h2>" +
          errBox((r.body && r.body.error) || "Žebříček se nepodařilo načíst, zkus to prosím znovu.") +
          "</div>";
        return;
      }
      var rows = (r.body && r.body.rows) || [];
      // Dětské pásmo veřejný žebříček nemá (viz functions/api/leaderboard.js).
      // Prázdný seznam by vypadal jako porucha, tak se řekne rovnou proč — a hráč
      // dostane místo slepé uličky odkaz na to, co mu zůstává.
      if (r.body && r.body.closed) {
        body.innerHTML =
          '<div class="qz-screen qz-end zk-wrap">' +
          backBar("Zpět", renderLobby) +
          "<h2>Žebříček</h2>" +
          '<div class="qz-setnote">V dětském pásmu žebříček nevedeme. Kdo si vybere ' +
            "dětské otázky, nikdo neověřuje, takže by pořadí stejně nic neříkalo. " +
            "Hraj turnaje nebo souboje s kamarády — tam jde o hru, ne o tabulku.</div>" +
          '<button class="qz-go" id="zk-toturn">Turnaje ' + handArrowSvg(false) + '</button>' +
          "</div>";
        body.querySelector("#zk-toturn").addEventListener("click", renderTournaments);
        return;
      }
      body.innerHTML =
        '<div class="qz-screen qz-end zk-wrap">' +
        backBar("Zpět", renderLobby) +
        "<h2>Žebříček</h2>" +
        // Jak se sem dostat — hráč 2026-10-14: „nikde není řečeno, jak se tam člověk dostane“.
        // Stojí NAD seznamem (pod třiceti řádky by ho nikdo nenašel) a jen dokud hráč
        // v žebříčku není; rovnou nabídne cestu do hry.
        (rows.some(function (x) { return x.nick === S.me.nick; }) ? "" :
          '<div class="zk-boardhow">' +
          "<p><b>Jak se sem dostaneš:</b> Hraj online souboje. Výhra ti rating zvedne, " +
          "prohra sníží. Po páté hře, jakmile se rating usadí (většinou do deseti her), " +
          "se tu objevíš na místě, které ti patří.</p>" +
          '<button class="qz-go" id="zk-boardplay">Vyzvi soupeře online ' + handArrowSvg(false) + "</button></div>") +
        // Vlastní řádek se zvýrazní — bez toho se hráč v žebříčku nenajde a seznam
        // mu neříká vůbec nic o něm samotném.
        (rows.length
          ? '<div class="zk-rowlist">' + rows.map(function (x) {
              var ja = x.nick === S.me.nick;
              return '<div class="qz-standrow' + (ja ? " zk-me" : "") + '"><span class="qz-rank">' + x.rank + ".</span>" +
                '<span class="qz-standname">' + esc(x.nick) + (ja ? " <b>· to jsi ty</b>" : "") + "</span>" +
                '<span class="qz-standscore">' + x.rating + "</span></div>";
            }).join("") + "</div>"
          : "") +
        "</div>";
      var hrat = body.querySelector("#zk-boardplay");
      if (hrat) hrat.addEventListener("click", function () { startQueue(); });
    });
  }

  // ---------------------------------------------------------------- výzvy
  // VÝZVY NAHRADILY PŘÁTELE S KÓDEM (2026-09-26, přání hráče). Přidat přítele nedávalo
  // nic navíc: jediné tlačítko u něj založilo souboj na odkaz, který se stejně musel
  // poslat ručně — tedy přesně to, co umí dlaždice „Souboj na odkaz". Teď se vyzývá
  // přímo podle přezdívky jako na chess.com a vyzvanému se výzva ukáže v lobby.
  //
  // Hra NEVZNIKÁ výzvou, ale teprve přijetím (server: challenge/[id]/accept.js). Proto
  // tu po odeslání výzvy nikam nejdeme — hrát se dá, až druhý přijme.

  // Přijetí výzvy. Tlačítko se zablokuje hned: dvojklik by poslal dva požadavky
  // a server by sice druhou hru nezaložil (DELETE-zámek), ale hráč by viděl chybu.
  function prijmoutVyzvu(tlacitko, id, nick) {
    tlacitko.disabled = true;
    req("/challenge/" + id + "/accept", { method: "POST" }).then(function (r) {
      if (r.status !== 201) return renderLobby((r.body && r.body.error) || "Výzvu se nepodařilo přijmout.");
      beginGame(r.body.game_id, "odkaz", { nick: nick });
    });
  }

  // Odmítnutí i zrušení je na serveru tatáž operace — výzva zmizí.
  function smazatVyzvu(tlacitko, id, pak) {
    tlacitko.disabled = true;
    req("/challenge/" + id, { method: "DELETE" }).then(function (r) {
      pak(r.status === 200 ? "" : (r.body && r.body.error) || "Nepovedlo se.");
    });
  }

  // Řádek s příchozí výzvou — sdílí ho lobby i obrazovka výzev, ať vypadají stejně.
  function radekPrichozi(c) {
    return '<div class="qz-standrow"><span class="qz-standname"><b>' + esc(c.nick) + "</b> tě vyzývá</span>" +
      '<button class="zk-challenge zk-vprijmout" data-id="' + esc(c.id) + '" data-nick="' + esc(c.nick) + '">Přijmout ' +
        handArrowSvg(false) + "</button>" +
      '<button class="zk-vsmazat" data-id="' + esc(c.id) + '" title="Odmítnout" aria-label="Odmítnout výzvu od ' +
        esc(c.nick) + '">✕</button></div>';
  }

  // Hra, ve které je hráč na tahu. Bez tohohle by se vyzyvatel o přijaté výzvě nikdy
  // nedozvěděl — lobby do 2026-09-26 neukazovalo hry čekající na hráče VŮBEC, takže
  // svou půlku souboje neodehrál. Týkalo se to i obyčejného souboje na odkaz.
  function radekNaTahu(g) {
    // Bot se maskuje lidským jménem stejně jako ve hře a ve výsledku (klíčem je id hry,
    // takže jméno sedí s tím, co hráč viděl při hraní). Syrová přezdívka by ho prozradila.
    var jmeno = souperJmeno(g.souper, !!g.souper_bot, g.id);
    return '<div class="qz-standrow"><span class="qz-standname">Hra s <b>' + esc(jmeno) + "</b></span>" +
      '<button class="zk-challenge zk-vhrat" data-id="' + esc(g.id) + '" data-nick="' + esc(jmeno) + '">Hrát ' +
        handArrowSvg(false) + "</button></div>";
  }

  function napojVyzvy(kde, obnov) {
    kde.querySelectorAll(".zk-vprijmout").forEach(function (b) {
      b.addEventListener("click", function () {
        prijmoutVyzvu(b, b.getAttribute("data-id"), b.getAttribute("data-nick"));
      });
    });
    kde.querySelectorAll(".zk-vsmazat").forEach(function (b) {
      b.addEventListener("click", function () { smazatVyzvu(b, b.getAttribute("data-id"), obnov); });
    });
    kde.querySelectorAll(".zk-vhrat").forEach(function (b) {
      b.addEventListener("click", function () {
        beginGame(b.getAttribute("data-id"), "odkaz", { nick: b.getAttribute("data-nick") });
      });
    });
  }

  function vyzvaOdeslana(nick) {
    return "Výzva odeslaná" + (nick ? " hráči " + nick : "") + ". Hra začne, až ji přijme.";
  }
  // `napsano` = přezdívka, kterou hráč napsal a server ji odmítl. Obrazovka se po odeslání
  // kreslí celá znovu, takže bez tohohle by překlep v přezdívce smazal i ji — a psala by
  // se znovu celá, ačkoli stačí opravit jedno písmeno.
  // `hotovo` = potvrzení po odeslané výzvě (zelený rámeček, ne chybová hláška). Bez něj
  // výzva jen tiše přibyla do seznamu „Čekají na odpověď" a hráč netušil, jestli prošla.
  function renderVyzvy(msg, napsano, hotovo) {
    stopAll();
    say("Napiš přezdívku a pošli výzvu. Hrát se začne, až ji druhý přijme.");
    req("/challenge").then(function (r) {
      if (r.status !== 200) msg = (r.body && r.body.error) || "Výzvy se nepodařilo načíst, zkus to prosím znovu.";
      var d = r.body || {};
      var prichozi = d.prichozi || [], odchozi = d.odchozi || [], nedavni = d.nedavni || [];
      body.innerHTML =
        '<div class="qz-screen qz-setup zk-wrap">' +
        backBar("Zpět", renderLobby) +
        "<h2>Výzvy</h2>" +
        errBox(typeof msg === "string" ? msg : "") +
        (typeof hotovo === "string" && hotovo ? '<div class="zk-okbox">' + esc(hotovo) + "</div>" : "") +
        (prichozi.length
          ? '<h3 class="zk-vnadpis">Vyzvali tě</h3><div class="zk-rowlist">' +
              prichozi.map(radekPrichozi).join("") + "</div>"
          : "") +
        '<div class="qz-setcard zk-form">' +
          '<label class="qz-fieldlabel" for="zk-vnick">Koho vyzveš</label>' +
          '<input class="qz-pname-in" id="zk-vnick" maxlength="20" autocomplete="off" placeholder="Přezdívka hráče" value="' +
            esc(napsano || "") + '">' +
          '<button class="qz-go" id="zk-vposlat">Vyzvat ' + handArrowSvg(false) + "</button>" +
        "</div>" +
        // Poslední soupeři z odehraných her — rychlá cesta ke hře s tím, s kým hraješ.
        // Server z nich vyřazuje boty: v UI mají lidské jméno, ale výzvu nikdy nepřijmou.
        (nedavni.length
          ? '<h3 class="zk-vnadpis">Poslední soupeři</h3><div class="zk-rowlist">' +
              nedavni.map(function (n) {
                return '<div class="qz-standrow"><span class="qz-standname">' + esc(n.nick) + "</span>" +
                  '<button class="zk-challenge zk-vznovu" data-nick="' + esc(n.nick) + '">Vyzvat ' +
                    handArrowSvg(false) + "</button></div>";
              }).join("") + "</div>"
          : "") +
        (odchozi.length
          ? '<h3 class="zk-vnadpis">Čekají na odpověď</h3><div class="zk-rowlist">' +
              odchozi.map(function (c) {
                return '<div class="qz-standrow"><span class="qz-standname">' + esc(c.nick) + "</span>" +
                  '<button class="zk-vsmazat" data-id="' + esc(c.id) + '" title="Zrušit výzvu" aria-label="Zrušit výzvu pro ' +
                    esc(c.nick) + '">✕</button></div>';
              }).join("") + "</div>"
          : "") +
        (!prichozi.length && !odchozi.length && !nedavni.length
          ? '<div class="qz-setnote">Zatím nic. Až si s někým zahraješ, objeví se tu, ať ho můžeš vyzvat znovu.</div>'
          : "") +
        "</div>";

      function poslat(nick, zPole) {
        nick = (nick || "").trim();
        if (!nick) return renderVyzvy("Napiš přezdívku hráče.");
        req("/challenge", { method: "POST", body: { nick: nick } }).then(function (rr) {
          if (rr.status === 201) return renderVyzvy("", "", vyzvaOdeslana(rr.body && rr.body.vyzvan));
          renderVyzvy((rr.body && rr.body.error) || "Výzvu se nepodařilo poslat.", zPole ? nick : "");
        });
      }
      var pole = body.querySelector("#zk-vnick");
      if (napsano) { pole.focus(); pole.select(); }
      body.querySelector("#zk-vposlat").addEventListener("click", function () { poslat(pole.value, true); });
      pole.addEventListener("keydown", function (e) { if (e.key === "Enter") poslat(pole.value, true); });
      body.querySelectorAll(".zk-vznovu").forEach(function (b) {
        b.addEventListener("click", function () { b.disabled = true; poslat(b.getAttribute("data-nick")); });
      });
      napojVyzvy(body, renderVyzvy);
    });
  }

  // stopAll ven, aby ho mohlo zavolat „×" v quiz.js — jinak online časovače přežijí
  // odchod z rozehrané hry a přepíšou obrazovku, na kterou hráč mezitím odešel.
  // Zavření záložky, obnovení stránky, přepnutí na plochu na telefonu. `pagehide` je
  // spolehlivější než `beforeunload` (ten na mobilech často neproběhne vůbec).
  window.addEventListener("pagehide", function () { opustFrontu(true); });

  return { open: open, stopAll: stopAll, leaveQueue: opustFrontu, zalozNeboPrihlas: zalozNeboPrihlas, kdoJsem: kdoJsem };
})();
