/* Vědomostní hra — samostatná appka (hra.html).
   Nesahá na glóbus/mapy; sdílí s ním jen data přes localStorage (progres → rozsvícení zemí).
   Čte data/questions/ru.json, data/cards/ru.json, data/fondy.json. */
(function(){
  const root = document.getElementById("quiz-root");
  const body = document.getElementById("qz-body");
  const closeBtn = document.getElementById("qz-close");
  const hostBubble = document.getElementById("qz-host-bubble");
  const hostAv = document.getElementById("qz-host-av");
  let FLAG = "🇷🇺", COUNTRY = "Rusko";   // aktuálně vybraná země (mění se výběrem)
  // landing.html byl dřív úvodní rozcestník — teď je hra.html sama domovská stránka,
  // takže „Domů" (× i tlačítka po skončení hry) vede zpět na výběr režimu v ní samé,
  // ne na jinou stránku. landing.html zůstává v repu nesmazaný, jen bez odkazu na něj.

  // ilustrace režimů (malovaný styl, sladěné s paletou appky)
  const ICO_SOLO = `<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg" fill="none">
    <circle cx="32" cy="32" r="27" fill="#fdf7ea" stroke="#d9a441" stroke-width="4"/>
    <circle cx="32" cy="32" r="20" stroke="#e7d4ab" stroke-width="1.5"/>
    <path d="M32 12 L37 32 L27 32 Z" fill="#e2725b"/>
    <path d="M32 52 L37 32 L27 32 Z" fill="#2a7f7f"/>
    <circle cx="32" cy="32" r="3.4" fill="#fffaf0" stroke="#d9a441" stroke-width="1.5"/>
    <circle cx="32" cy="9" r="2" fill="#e2725b"/></svg>`;
  const ICO_PARTY = `<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg">
    <rect x="9" y="11" width="5" height="5" rx="1.4" fill="#7ba05b" transform="rotate(18 11.5 13.5)"/>
    <circle cx="53" cy="13" r="2.4" fill="#8a6fae"/>
    <rect x="50" y="44" width="4.6" height="4.6" rx="1.3" fill="#d9a441" transform="rotate(-15 52 46)"/>
    <circle cx="19" cy="27" r="7.5" fill="#2a7f7f"/>
    <path d="M7 51 C7 40 15 37 19 37 C23 37 31 40 31 51 Z" fill="#2a7f7f"/>
    <circle cx="45" cy="27" r="7.5" fill="#d9a441"/>
    <path d="M33 51 C33 40 41 37 45 37 C49 37 57 40 57 51 Z" fill="#d9a441"/>
    <circle cx="32" cy="29" r="9.5" fill="#e2725b"/>
    <path d="M16 54 C16 41 24 38 32 38 C40 38 48 41 48 54 Z" fill="#e2725b"/>
    <circle cx="28.5" cy="28" r="1.6" fill="#fffaf0"/><circle cx="35.5" cy="28" r="1.6" fill="#fffaf0"/>
    <path d="M28 33 Q32 36 36 33" stroke="#fffaf0" stroke-width="1.7" fill="none" stroke-linecap="round"/></svg>`;
  const ICO_SCHOOL = `<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg">
    <line x1="17" y1="45" x2="12" y2="57" stroke="#b98b3e" stroke-width="2.4" stroke-linecap="round"/>
    <line x1="47" y1="45" x2="52" y2="57" stroke="#b98b3e" stroke-width="2.4" stroke-linecap="round"/>
    <rect x="9" y="11" width="46" height="35" rx="3.5" fill="#2f6d5f" stroke="#d9a441" stroke-width="3"/>
    <circle cx="27" cy="28" r="9" fill="none" stroke="#fdf7ea" stroke-width="1.7"/>
    <path d="M18 28 H36" stroke="#fdf7ea" stroke-width="1.3" stroke-linecap="round"/>
    <path d="M27 19 C21 23 21 33 27 37 C33 33 33 23 27 19 Z" fill="none" stroke="#fdf7ea" stroke-width="1.3"/>
    <line x1="39" y1="39" x2="49" y2="21" stroke="#efe1c3" stroke-width="2.4" stroke-linecap="round"/>
    <rect x="8" y="45" width="48" height="3.4" rx="1.7" fill="#d9a441"/></svg>`;

  // --- malé ikonky HUD (jednotné s paletou; velikost 1em, inline; žádné emoji) ---
  const _sw = 'style="width:1em;height:1em;vertical-align:-0.14em;flex:none;display:inline-block"';
  // Hvězda u skóre je MALOVANÁ (assets/ico-star.png), ne SVG — appka je celá malovaná
  // a plochý vektor mezi tím působil jako cizí těleso. Stejný vzor jako ico-resume.png.
  // Zdroj je 96 px na zobrazovaných ~17, takže i na retině je z čeho brát.
  // Vyrobeno v Gemini (prompt v data/ui-irony-prompts.json), bílé pozadí odstraněno
  // ZÁPLAVOU OD OKRAJŮ, ne prahem na bílou — ta by udělala díry ve světlých místech
  // uvnitř hvězdy. Předchozí SVG mělo navíc rozbitou cestu (9 bodů místo 10, jeden bod
  // mimo viewBox), takže mu chyběl levý dolní hrot; historie viz CLAUDE.md 2026-09-03.
  const ICO_STAR  = `<img src="assets/ico-star.png" alt="" ${_sw}>`;
  // hvězdička pro obtížnost — o něco „malovanější" než ICO_STAR (kulatější hroty, lesklý fasetový highlight)
  const ICO_STAR_DIFF = `<svg ${_sw} viewBox="0 0 24 24"><path fill="#e6b84f" stroke="#a8752a" stroke-width="1.2" stroke-linejoin="round" d="M12 2.4l2.9 5.9 6.5.9-4.7 4.6 1.1 6.6L12 17.3l-5.8 3.1 1.1-6.6-4.7-4.6 6.5-.9z"/><path fill="#fdf0c8" opacity=".6" d="M12 4.6l1.5 3-1.5 1.9-1.5-1.9z"/></svg>`;
  const DIFF_LABEL = { 1:"Lehká", 2:"Střední", 3:"Těžká" };   // obtížnost otázky (q.difficulty 1–3), slovně vedle hvězdiček
  const ICO_CLOCK = `<svg ${_sw} viewBox="0 0 24 24" fill="none"><circle cx="12" cy="13" r="8" fill="#fdf7ea" stroke="#e2725b" stroke-width="2"/><path d="M12 9v4l3 2" stroke="#e2725b" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M9 3h6" stroke="#e2725b" stroke-width="2" stroke-linecap="round"/></svg>`;
  const ICO_BOLT  = `<svg ${_sw} viewBox="0 0 24 24"><path fill="#8a6fae" d="M13 2L4 14h6l-1 8 9-12h-6z"/></svg>`;
  const ICO_SND   = `<svg ${_sw} viewBox="0 0 24 24" fill="none"><path d="M4 9v6h4l5 4V5L8 9H4z" fill="#3d3229"/><path d="M16 9c1.6 1.5 1.6 4.5 0 6M18.7 6.5c3 3 3 8 0 11" stroke="#3d3229" stroke-width="2" stroke-linecap="round"/></svg>`;
  const ICO_SNDX  = `<svg ${_sw} viewBox="0 0 24 24" fill="none"><path d="M4 9v6h4l5 4V5L8 9H4z" fill="#3d3229"/><path d="M17 10l5 4M22 10l-5 4" stroke="#3d3229" stroke-width="2" stroke-linecap="round"/></svg>`;
  const ICO_SPARK = `<svg ${_sw} viewBox="0 0 24 24"><path fill="#d9a441" d="M12 2l1.6 6.4L20 10l-6.4 1.6L12 18l-1.6-6.4L4 10l6.4-1.6z"/></svg>`;
  const ICO_TROPHY= `<svg ${_sw} viewBox="0 0 24 24" fill="none"><path d="M7 4h10v4a5 5 0 01-10 0V4z" fill="#d9a441" stroke="#b98b3e" stroke-width="1.4"/><path d="M7 6H4v1a3 3 0 003 3M17 6h3v1a3 3 0 01-3 3" stroke="#b98b3e" stroke-width="1.5"/><path d="M12 13v3M9.5 20h5M10.5 20l.4-4h2.2l.4 4" stroke="#b98b3e" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  const ICO_LINK  = `<svg ${_sw} viewBox="0 0 24 24" fill="none"><path d="M9 15l6-6M8 12l-2 2a3.5 3.5 0 005 5l2-2M16 12l2-2a3.5 3.5 0 00-5-5l-2 2" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  const _MEDALCOL = ["#d9a441","#b9b3a6","#c08457"];
  function medalSvg(i){ const c=_MEDALCOL[i]; if(!c) return (i+1)+"."; return `<svg ${_sw} viewBox="0 0 24 24" fill="none"><path d="M8 3l3 6M16 3l-3 6" stroke="#e2725b" stroke-width="1.8" stroke-linecap="round"/><circle cx="12" cy="15" r="6.2" fill="${c}" stroke="#00000022" stroke-width="1"/><circle cx="12" cy="15" r="3" fill="#ffffff40"/></svg>`; }
  function handArrowSvg(flip){ return `<svg style="width:1.5em;height:.95em;vertical-align:-.15em;display:inline-block${flip?";transform:scaleX(-1)":""}" viewBox="0 0 40 24" fill="none"><path d="M2.5 13c9-3.4 21-2.6 29-2" stroke="currentColor" stroke-width="3.2" stroke-linecap="round"/><path d="M23.5 4.5c3.5 2.4 6.7 4.4 10 6.4-3.4 2.2-7 4-10.8 6.4" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/></svg>`; }
  function checkSvg(){ return `<svg viewBox="0 0 40 32" fill="none"><path d="M4 17c3 3.5 6 7.5 9.5 9.5C19.5 20 25 13.5 35 5" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg>`; }
  // Prázdné cc (Celý svět / víc zemí, kdy selectCountries nastaví cc=null) vrací prázdno,
  // ne <img src="assets/country-null.jpg"> — to dělalo zbytečné 404 na školní i párty
  // obrazovce. Guard je tady, ať se nemusí hlídat na sedmi volajících místech. Escape cc
  // je jen pojistka: dnes je to vždy dvoupísmenný kód z řízené sady.
  // Ilustrace dlaždic se kreslí přes NÁHLED 320 px z assets/male/ (2026-10-03): originály
  // mají 512 px, kreslí se ale nejvýš na 160 px, a výběr zemí tak stahoval 3,5 MB vlajek.
  // Náhledy vyrábí `npm run nahledy`, zastaralé hlásí validate. Mimo vyjmenované rodiny
  // (a u čehokoli, co není cesta do assets/) vrací cestu beze změny.
  function male(p){ return /^assets[/](country|cont|section|mode|band|jump)-[a-z0-9-]+[.]jpg$/.test(p||"") ? "assets/male/" + p.slice(7) : p; }
  function flagStamp(cc, cls){ if(!cc) return ""; return `<img class="${cls||"qz-stamp"}" src="${male("assets/country-"+esc(cc)+".jpg")}" alt="" onerror="this.style.display='none'">`; }
  // U otázky visí v rámu VELKÁ VLAJKA země s názvem a okruhem místo glóbu (hráč 2026-12-13:
  // „ty vlajky jsou daleko vystižnější a vtipnější než ten globus“). Plné rozlišení (512 px),
  // náhled 320 by byl na hustém displeji měkký. Nenačtená se schová, text zůstane.
  // Otázka, která se ptá na vlajku, ji až do odpovědi NEUKÁŽE — obrázek by ji prozradil.
  const PTA_SE_NA_VLAJKU = /vlaj[ck]|flag|bander/i;
  // Výjimky (hráč 2026-12-17: „proč tu nevidím vlajku?“ u pověsti o rakouské vlajce). Slovo „vlajka“
  // je v zadání, ale ptá se na pověst, historii nebo význam, ne na to, jak vlajka vypadá, takže ji
  // obrázek neprozradí. Prošlo se všech 61 otázek se slovem vlajka; nová otázka je tajná, dokud
  // ji sem někdo vědomě nepřidá (radši bez vlajky než s prozrazenou odpovědí).
  const VLAJKA_NEVADI = new Set(["ar-t-modre-hrozny-z-mendozy", "at-t-vlajka-povest", "au-a-eureka-vlajka-jizni-kriz",
    "cz-k-vlajka-sport", "cz-k-vlajka-proc-klin-polsko", "cz-k-vlajka-barvy-slovane", "dk-t-dannebrog", "fi-t-vlajka",
    "gb-t-union-jack-wales", "gb-k-velsska-vlajka-drak", "kp-s-vlajka-sjednoceni", "th-x-slon-na-zerdi", "ua-k-vlajka",
    "us-k-vlajka-hvezdy"]);
  function vlajkaHtml(q, country, section){
    const tajna = !q.cc || (PTA_SE_NA_VLAJKU.test(q.question||"") && !VLAJKA_NEVADI.has(q.id));
    return `<div class="qz-vlajka${tajna?" bez":""}">${tajna ? "" : `<img src="assets/country-${esc(q.cc)}.jpg" alt="" onerror="this.style.display='none'">`}<span class="qz-vlajkatext"><b>${country}</b><span>${section}</span></span></div>`;
  }

  // OBRÁZKOVÁ OTÁZKA (pilot 2026-12-15): ptá se na to, co je na obrázku, takže `img/{id}.jpg`
  // je vidět UŽ U OTÁZKY místo vlajky a vlajka se zemí přijde až po odpovědi (obráceně než
  // jinde). Pozná se podle id `<cc>-o-<slug>`: databáze otázek na to sloupec nemá a kvůli
  // pilotu se nemigruje. Stejné pravidlo má server (functions/_lib/denni.js) a validate.
  const jeObrazkova = q => /^[a-z]{2}-o-/.test((q && q.id) || "");

  let data = null, csVoice = null;
  // Odkaz „zdroj" je schválně vypnutý všude (karta s odpovědí i překryv „Víc o tom").
  // Data zůstávají (`source_url` u otázek i karet), stačí přepnout na true.
  const SHOW_SOURCE_LINK = false;
  const COLORS = ["#e2725b","#2a7f7f","#d9a441","#8a6fae","#7ba05b","#4e9e6f"];
  // Otáčení obrazovky u stolu: S.rot (0/90/180/270) mění VÝHRADNĚ tlačítko „Otoč obrazovku"
  // (jen párty a jen na tabletu, viz .qz-rotbtn v quiz.css). Automatika podle strany hráče
  // i přepínač v nastavení byly 2026-09-15 zrušené — hráč chtěl otáčet sám.
  const S = { mode:"solo", order:[], idx:0, band:"dospeli", bandTouched:false, answered:false,
              players:[], turn:0, round:1, totalRounds:8, qServed:0, log:[],
              voice:false, steal:false, rot:0,
              school:false, timer:0, saveId:null,
              qLimit:null, qLimitTouched:false, schoolLevel:3 };

  const esc = s => String(s==null?"":s).replace(/[&<>"]/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
  const shuffle = a => { a=a.slice(); for(let i=a.length-1;i>0;i--){ const j=Math.floor(Math.random()*(i+1)); [a[i],a[j]]=[a[j],a[i]]; } return a; };
  const pick = a => Array.isArray(a) ? a[Math.floor(Math.random()*a.length)] : a;
  function resolveQuip(quip, band){ if(quip==null) return null; if(typeof quip==="string") return quip; return quip[band] ?? quip.default ?? Object.values(quip)[0]; }
  function say(t){ hostBubble.textContent = t||""; hostBubble.style.display = t ? "" : "none"; }
  // Vícejazyčnost (2026-12-09, docs/vicejazycnost.md): T/N/ZKJazyk dává i18n.js, který je
  // v hra.html načtený před quiz.js. Obalené jsou jen texty, které vidí hráč v režimu živého
  // kvízu (rychlá hra a její výsledek); česky T() vrací vstup beze změny.
  const jazyk = () => (window.ZKJazyk ? ZKJazyk.jazyk() : "cs");
  // Název země u otázky v jazyce hráče; bez otázkové země (rychlá hra) vybraný COUNTRY.
  const zemeOtazky = q => q.country ? (window.ZKJazyk ? ZKJazyk.zeme(q.cc, q.country) : q.country) : COUNTRY;
  const sekceOtazky = q => q.section ? T(window.ZKSekce ? ZKSekce(q.section) : q.section) : "";
  // Soubor dat v jazyce hráče (data/x.{lang}.json); chybí-li, česká verze (data/x.json).
  function nactiJazykove(zaklad, prazdno){
    const cesky = () => fetch("data/" + zaklad + ".json").then(r=>r.ok?r.json():prazdno).catch(()=>prazdno);
    const l = jazyk();
    if(l === "cs") return cesky();
    return fetch("data/" + zaklad + "." + l + ".json").then(r=>r.ok?r.json():Promise.reject()).catch(cesky);
  }
  // Hlášky hostitele (fondy.json) — při změně jazyka se načtou znovu.
  async function zajistiFondy(){
    if(!data || data.fondyLang === jazyk()) return;
    const l = jazyk();
    const f = await nactiJazykove("fondy", null);
    if(f){ data.fondy = f; data.fondyLang = l; }
  }

  // aktivní hráč / pásmo (v sólu jediný „hráč")
  function cur(){ return S.players[S.turn] || {name:"Ty", band:S.band, color:COLORS[0], score:0}; }
  function bandOf(){ return S.mode==="party" ? cur().band : S.band; }
  function qCurrent(){ return S.mode==="party" ? S.order[S.qServed % S.order.length] : S.order[S.idx]; }

  // ---- zapamatovaná jména hráčů (jen párty — sólo/škola mají pevné jméno) ----
  const NAMES_KEY = "hricka_quiz_names";
  const NAMES_MAX = 12;
  // Jméno v párty je nepovinné: prázdné pole dostane při startu „Hráč N" podle pořadí řádku.
  // Výchozí jména se neukládají mezi poslední jména a v kolečku mají číslo místo „H" —
  // jinak by všichni nepojmenovaní měli stejné písmeno a lišili se jen barvou.
  const VYCHOZI_JMENO = /^Hráč (\d+)$/;
  function vychoziJmeno(i){ return "Hráč " + (i + 1); }
  function inicial(name, i){
    const m = VYCHOZI_JMENO.exec((name || "").trim());
    if (m) return m[1];
    if ((name || "").trim()) return name.trim()[0];
    return i == null ? "?" : String(i + 1);
  }
  function loadRecentNames(){ try { return JSON.parse(localStorage.getItem(NAMES_KEY)||"[]"); } catch(e){ return []; } }
  function rememberNames(names){
    try {
      const prev = loadRecentNames();
      const merged = [...names, ...prev].filter(n=>n && n.trim() && !VYCHOZI_JMENO.test(n.trim()));
      // odstraň duplicity bez ohledu na velikost písmen, ponech první (nejnovější) výskyt
      const seen = new Set(), out = [];
      for (const n of merged) { const k=n.trim().toLowerCase(); if(!seen.has(k)){ seen.add(k); out.push(n.trim()); } }
      localStorage.setItem(NAMES_KEY, JSON.stringify(out.slice(0, NAMES_MAX)));
    } catch(e){}
  }

  // Všech 49 zemí z Globusu — appka je nabízí i bez otázek (prázdný fond, zobrazí se
  // jako "0 otázek" u sekcí), obsah se doplňuje postupně zemi po zemi.
  const COUNTRY_BY_CC = { ar:"Argentina", at:"Rakousko", au:"Austrálie", be:"Belgie", bg:"Bulharsko", br:"Brazílie", ca:"Kanada", ch:"Švýcarsko", cl:"Chile", cn:"Čína", cz:"Česko", de:"Německo", dk:"Dánsko", ec:"Ekvádor", eg:"Egypt", es:"Španělsko", fi:"Finsko", fj:"Fidži", fr:"Francie", ga:"Gabon", gb:"Spojené království", gr:"Řecko", hu:"Maďarsko", id:"Indonésie", ie:"Irsko", il:"Izrael", in:"Indie", it:"Itálie", jp:"Japonsko", ke:"Keňa", kp:"Severní Korea", kr:"Jižní Korea", mn:"Mongolsko", mx:"Mexiko", my:"Malajsie", nl:"Nizozemsko", no:"Norsko", nz:"Nový Zéland", pe:"Peru", ph:"Filipíny", pk:"Pákistán", pl:"Polsko", pt:"Portugalsko", ro:"Rumunsko", ru:"Rusko", sa:"Saúdská Arábie", se:"Švédsko", sk:"Slovensko", th:"Thajsko", tr:"Turecko", tw:"Tchaj-wan", ua:"Ukrajina", us:"USA", vn:"Vietnam", za:"Jihoafrická republika" };
  const COUNTRY_FLAG  = { ar:"🇦🇷", at:"🇦🇹", au:"🇦🇺", be:"🇧🇪", bg:"🇧🇬", br:"🇧🇷", ca:"🇨🇦", ch:"🇨🇭", cl:"🇨🇱", cn:"🇨🇳", cz:"🇨🇿", de:"🇩🇪", dk:"🇩🇰", ec:"🇪🇨", eg:"🇪🇬", es:"🇪🇸", fi:"🇫🇮", fj:"🇫🇯", fr:"🇫🇷", ga:"🇬🇦", gb:"🇬🇧", gr:"🇬🇷", hu:"🇭🇺", id:"🇮🇩", ie:"🇮🇪", il:"🇮🇱", in:"🇮🇳", it:"🇮🇹", jp:"🇯🇵", ke:"🇰🇪", kp:"🇰🇵", kr:"🇰🇷", mn:"🇲🇳", mx:"🇲🇽", my:"🇲🇾", nl:"🇳🇱", no:"🇳🇴", nz:"🇳🇿", pe:"🇵🇪", ph:"🇵🇭", pk:"🇵🇰", pl:"🇵🇱", pt:"🇵🇹", ro:"🇷🇴", ru:"🇷🇺", sa:"🇸🇦", se:"🇸🇪", sk:"🇸🇰", th:"🇹🇭", tr:"🇹🇷", tw:"🇹🇼", ua:"🇺🇦", us:"🇺🇸", vn:"🇻🇳", za:"🇿🇦" };
  const COUNTRY_CONT  = { ar:"samerica", at:"europe", au:"oceania", be:"europe", bg:"europe", br:"samerica", ca:"namerica", ch:"europe", cl:"samerica", cn:"asia", cz:"europe", de:"europe", dk:"europe", ec:"samerica", eg:"africa", es:"europe", fi:"europe", fj:"oceania", fr:"europe", ga:"africa", gb:"europe", gr:"europe", hu:"europe", id:"asia", ie:"europe", il:"asia", in:"asia", it:"europe", jp:"asia", ke:"africa", kp:"asia", kr:"asia", mn:"asia", mx:"namerica", my:"asia", nl:"europe", no:"europe", nz:"oceania", pe:"samerica", ph:"asia", pk:"asia", pl:"europe", pt:"europe", ro:"europe", ru:"asia", sa:"asia", se:"europe", sk:"europe", th:"asia", tr:"asia", tw:"asia", ua:"europe", us:"namerica", vn:"asia", za:"africa" };   // kontinent země
  // kontinenty jako u glóbu (i ty bez otázek — zobrazí se jako „Brzy")
  const CONTINENTS = [
    { id:"europe",     name:"Evropa",          emoji:"🏰" },
    { id:"asia",       name:"Asie",            emoji:"🐫" },
    { id:"africa",     name:"Afrika",          emoji:"🦁" },
    { id:"namerica",   name:"Severní Amerika", emoji:"🗽" },
    { id:"samerica",   name:"Jižní Amerika",   emoji:"🌴" },
    { id:"oceania",    name:"Austrálie",       emoji:"🐨" },
    // Antarktida tu byla do 2026-09-08 jako dlaždice "Připravujeme" — nemá jedinou zemi
    // v COUNTRY_CONT, takže nikdy nemohla nabídnout otázku. Její místo v mřížce má teď
    // zkratka na Česko (viz renderContinentPick). assets/cont-antarctica.jpg tím osiřel.
  ];
  // sekce („specifikace") — pořadí a ikony jako u karet na glóbu
  // TENHLE SEZNAM MUSÍ POKRÝT VŠECHNY HODNOTY q.section v datech. Co v něm chybí,
  // výběr témat nenabídne a je to dosažitelné jen přes „Vybrat vše" — přesně tak
  // 2026-08-30 vyšlo najevo, že 536 otázek (každá sedmá) nešlo potkat vůbec.
  // Hlídá to `npm run test:offline`.
  // „Symboly" a „Zajímavosti" tu byly od 2026-08-30 do 2026-09-01; pak se rozpustily
  // zpátky mezi zbylých devět (scripts/merge-sections.js), protože to byly nejmenší
  // sekce fondu a „Zajímavosti" byla přiznaně sběrná škatulka.
  const SECTION_ORDER = ["Místa","Příroda","Lidé","Kultura & tradice","Umění","Sport","Jazyk & slova","Jídlo","Historie"];
  const SECTION_EMOJI = { "Místa":"📍","Příroda":"🌿","Lidé":"👥","Kultura & tradice":"🎭","Umění":"🎨","Sport":"🏆","Jazyk & slova":"🔤","Jídlo":"🍽️","Historie":"🏛️" };
  // slugy pro ilustrace (assets/section-{slug}.jpg) — obrázek nahradí emoji, jakmile existuje
  const SECTION_SLUG = { "Místa":"mista","Příroda":"priroda","Lidé":"lide","Kultura & tradice":"kultura","Umění":"umeni","Sport":"sport","Jazyk & slova":"jazyk","Jídlo":"jidlo","Historie":"historie" };
  // zobrazovaný název dlaždice/drobečku — jen kosmetika. Klíč "Místa" zůstává beze změny,
  // protože je to zároveň hodnota q.section u 1279 otázek napříč všemi zeměmi; přejmenovat
  // by se smělo jen tohle popisné jméno, ne samotný klíč, jinak dlaždice ztratí napojení na data.
  const SECTION_LABEL = { "Místa":"Památky a města" };
  // Totéž jméno potřebuje kvíz (kviz.js) a online (online.js) u otázky, proto okno ven.
  window.ZKSekce = s => SECTION_LABEL[s] || s;
  // Jména pásem pro člověka. Dlaždice v renderStart je mají zapsaná zvlášť (jsou tam
  // i s popiskem a ilustrací), tohle je pro místa, kde se pásmo jen zmiňuje v textu.
  const BAND_NAMES = { deti:"děti", starsi:"puberťáci", dospeli:"dospělí" };

  // ---- autosave / rozehrané výpravy / wake lock / časomíra (Život u stolu) ----
  const SAVES_KEY = "hricka_quiz_saves";
  let wakeLock = null, timerHandle = null;
  function loadSaves(){ try { return JSON.parse(localStorage.getItem(SAVES_KEY)||"{}"); } catch(e){ return {}; } }
  // Dohrané hry maže clearSave(), opuštěné by se ale hromadily donekonečna (úvodní obrazovka
  // jich stejně ukazuje jen pár) — proto se při každém zápisu nechá jen SAVES_MAX nejnovějších.
  const SAVES_MAX = 10;
  function writeSaves(o){
    try {
      const stare = Object.keys(o).sort((a,b)=>(o[b].ts||0)-(o[a].ts||0)).slice(SAVES_MAX);
      for(const id of stare) delete o[id];
      localStorage.setItem(SAVES_KEY, JSON.stringify(o));
    } catch(e){}
  }
  function serializeState(){
    // `ccs` je seznam VŠECH vybraných zemí; `cc` je jen ta jediná, když je jediná.
    // Do 2026-09-01 se ukládalo pouze `cc` s fallbackem "ru" — jenže selectCountries()
    // nastavuje cc=null pokaždé, když je zemí víc, takže každá hra přes „Celý svět"
    // nebo „Všechny země" se uložila jako RUSKÁ. Při obnovení se fond postavil jen
    // z Ruska, žádné z uložených id se nenašlo (jsou prefixovaná zemí) a hra spadla
    // na `shuffle(data.questions)` — z desetiotázkové výpravy byla 154otázková ruská.
    return { mode:S.mode, school:!!S.school, band:S.band,
      cc:(S.sel&&S.sel.cc)||null, ccs:(S.sel&&S.sel.ccs)||null, section:(S.sel&&S.sel.section)||null,
      qLimit:S.qLimit, schoolLevel:S.schoolLevel,
      orderIds:S.order.map(q=>q.id), idx:S.idx, qServed:S.qServed,
      turn:S.turn, round:S.round, totalRounds:S.totalRounds, voice:S.voice, steal:S.steal, timer:S.timer||0,
      log:S.log||[], vyzva:S.vyzva||null,
      players:S.players.map(p=>({ name:p.name, band:p.band, color:p.color, score:p.score })) };
  }
  function autosave(){
    if(!S.saveId) return;
    const saves=loadSaves(), st=serializeState();
    // `meta` je zobrazovací projekce pro seznam rozehraných her — `state` má všechno,
    // ale sahat při vykreslování seznamu do celého stavu by znamenalo tahat i pole otázek.
    // `band` a `ccs` přibyly 2026-09-02 kvůli řádku „téma · pásmo · čas"; starší uložené
    // hry je v meta nemají, proto si je saveInfo() umí dobrat ze `state` (viz tam).
    saves[S.saveId] = { ts:Date.now(), meta:{ mode:st.mode, school:st.school, band:st.band, level:st.schoolLevel, cc:st.cc, ccs:st.ccs,
      section:st.section, players:st.players.map(p=>({name:p.name,color:p.color,band:p.band})),
      round:st.round, totalRounds:st.totalRounds, idx:st.idx, served:st.qServed, count:st.orderIds.length }, state:st };
    writeSaves(saves);
  }
  function clearSave(){ if(S.saveId){ const s=loadSaves(); delete s[S.saveId]; writeSaves(s); } S.saveId=null; }
  function newSave(){ S.saveId = "g"+Date.now()+"_"+Math.floor(Math.random()*1e4); }

  // Relativní čas je u rozehrané hry čitelnější než datum — u hry z dnešního odpoledne
  // nikoho nezajímá, kolikátého bylo. Nad týden se přepne na datum, protože „před 23 dny"
  // si už nikdo nepřevede. Skloňování jde přes plur() stejně jako jinde v appce.
  function relCas(ts){
    if(!ts) return "";
    const min = Math.floor((Date.now() - ts) / 60000);
    if(min < 1) return "právě teď";
    if(min < 60) return "před " + min + " " + plur(min, "minutou", "minutami", "minutami");
    const h = Math.floor(min / 60);
    if(h < 24) return "před " + h + " " + plur(h, "hodinou", "hodinami", "hodinami");
    const dny = Math.floor(h / 24);
    if(dny === 1) return "včera";
    if(dny < 7) return "před " + dny + " dny";
    return new Date(ts).toLocaleDateString("cs-CZ");
  }
  // Popisky úrovní školního režimu. Slovo je schválně TOTOŽNÉ s tlačítky v renderSchoolStart
  // („★ Lehká" / „★★ Střední" / „★★★ Vše") — učitel má v seznamu najít přesně to, co klikl.
  const SCHOOL_LEVELS = { 1:"★ Lehká", 2:"★★ Střední", 3:"★★★ Vše" };
  // Výčet do věty: „děti a dospělí", ne „děti, dospělí". Poslední spojka je „a".
  function vyctem(pole){
    if(pole.length < 2) return pole[0] || "";
    return pole.slice(0, -1).join(", ") + " a " + pole[pole.length - 1];
  }
  // ŽÁDNÝ TEXT V APPCE NEZAČÍNÁ MALÝM PÍSMENEM (pravidlo z 2026-09-01, znovu vymáháno
  // 2026-09-02). Platí i pro hodnotu za dvojtečkou — „Úroveň obtížnosti: děti" je taky
  // začátek textu, ne pokračování věty. Konstanty jako BAND_NAMES se ale kvůli tomu
  // NEPŘEPISUJÍ: uvnitř věty (partyOpakovaniNote: „Pásmo „děti" má…") tam malé patří.
  // Velké písmeno se proto nasazuje až při zobrazení, tady.
  function velke(t){ t = String(t || ""); return t ? t[0].toLocaleUpperCase("cs") + t.slice(1) : t; }
  // Popisky jedné položky v seznamu rozehraných her. Čte se primárně `meta`, ale `band`,
  // `ccs`, `level` a pásma hráčů tam přibyly až 2026-09-02 — u starších uložených her se
  // doberou ze `state`, jinak by měly řádek ochuzený, dokud by je hráč znovu neuložil.
  function saveInfo(rec){
    const m = rec.meta || {}, st = rec.state || {};
    const band = m.band || st.band || null;
    const ccs  = m.ccs  || st.ccs  || null;
    const cc   = m.cc   || st.cc   || null;
    const party = m.mode === "party";
    // Kde se hraje: jedna země má jméno i vlajku, víc zemí jen počet. Razítko se u víc
    // zemí sestavit NEDÁ — `assets/country-at,cz.jpg` je přesně ta chyba, co se
    // 2026-09-01 opravovala na obrazovce výběru témat.
    let kde, obr;
    if(cc){ kde = COUNTRY_BY_CC[cc] || cc; obr = "assets/country-" + cc + ".jpg"; }
    else if(ccs && ccs.length > 1){ kde = ccs.length + " " + plur(ccs.length, "země", "země", "zemí"); obr = "assets/cont-world.jpg"; }
    else { kde = "Celý svět"; obr = "assets/cont-world.jpg"; }
    // Řádek „Úroveň obtížnosti" se u KAŽDÉHO REŽIMU bere odjinud, protože každý se řídí
    // něčím jiným: párty má pásmo u každého hráče zvlášť (S.band je jen sólová volba,
    // jedno jméno by lhalo), a škola pásmo nepoužívá vůbec — filtruje podle `schoolLevel`
    // (startSchool), takže by tam zděděná hodnota z posledního sóla přímo lhala.
    // Rozhoduje PŘÍTOMNOST PÁSMA, ne počet hráčů: starší uložené párty mají v `meta.players`
    // jen jméno a barvu (`band` tam přibyl 2026-09-02), takže test na délku by je propustil
    // a párty z té doby by hlásila „různá podle hráče", i když se pásma dají zjistit ze `state`.
    const hraciMeta = m.players || [], hraciSt = st.players || [];
    const hraci = (hraciMeta.some(p => p.band) || !hraciSt.length) ? hraciMeta : hraciSt;
    // Seřazeno podle VĚKU (pořadí klíčů v BAND_NAMES), ne podle pořadí u stolu — jinak
    // by tentýž stůl vypsal pásma pokaždé jinak podle toho, kdo se zapsal první.
    const poradi = Object.keys(BAND_NAMES);
    const klic = b => (poradi.indexOf(b) < 0 ? poradi.length : poradi.indexOf(b));
    const pasma = [...new Set(hraci.map(p => p.band).filter(Boolean))]
      .sort((a, b) => klic(a) - klic(b)).map(b => BAND_NAMES[b] || b);
    const uroven = m.level || st.schoolLevel || 3;
    const rezim = party ? ("Párty (" + hraci.length + " " + plur(hraci.length, "hráč", "hráči", "hráčů") + ")")
                        : (m.school ? "Škola" : "Sólo");
    return {
      obr, party,
      // Hodnoty jdou přes velke(): za dvojtečkou začíná text, ne pokračuje věta.
      // „Co jsi hrál" musí odpovědět celou větou: v jakém režimu, kde a na jaké téma.
      coHral: velke([rezim, kde, sectionLabel(m.section, "Všechna témata")].join(" · ")),
      uroven: velke(party    ? (vyctem(pasma) || "různá podle hráče")
                  : m.school ? (SCHOOL_LEVELS[uroven] || SCHOOL_LEVELS[3])
                  : ((band && (BAND_NAMES[band] || band)) || "neuvedena")),
      postup: party ? ("Kolo " + (m.round || 1) + "/" + (m.totalRounds || 5))
                    : ("Otázka " + ((m.idx || 0) + 1) + "/" + (m.count || 0)),
      kdy: velke(relCas(rec.ts) || "neznámo kdy"),
    };
  }
  async function resumeSave(id){
    const rec=loadSaves()[id]; if(!rec || !data) return;
    showHomeBtn(true);   // odsud vede „Domů" zpátky na výběr režimu, takže dává smysl
    const st=rec.state;
    // Starší uložené hry `ccs` nemají — u nich se bere `cc` a fallback zůstává "ru"
    // jako dřív, ať se aspoň otevřou. Nové hry `ccs` mají vždycky.
    const ccs = (st.ccs && st.ccs.length) ? st.ccs : [st.cc || "ru"];
    // selectCountries() umí obě větve (jedna země × víc zemí) včetně názvu, vlajky
    // a sloučení karet — ruční kopie té logiky sem byla přesně to, co se rozešlo.
    await selectCountries(ccs);
    S.sel.cont = S.sel.cc ? (COUNTRY_CONT[S.sel.cc] || "asia") : null;
    S.sel.section = st.section || null;
    applyPool();
    S.mode=st.mode; S.school=!!st.school; S.band=st.band||"dospeli";
    S.qLimit=st.qLimit||null; S.schoolLevel=st.schoolLevel||3;
    S.order=(st.orderIds||[]).map(qid=>data.questions.find(q=>q.id===qid)).filter(Boolean);
    if(!S.order.length) S.order=shuffle(data.questions);
    // Index MUSÍ do nové délky. Když z dat zmizí id (přejmenování, přeřazení sekcí),
    // filter(Boolean) pole zkrátí — a nezaříznutý S.idx pak v sólu ukáže na undefined
    // a renderQuestion() spadne na prázdnou obrazovku bez cesty ven. (2026-09-01)
    S.idx=Math.min(st.idx||0, Math.max(0, S.order.length-1));
    S.qServed=st.qServed||0; S.turn=st.turn||0; S.round=st.round||1; S.totalRounds=st.totalRounds||5;
    // Záznam pro rozbor — hry uložené před 2026-09-26 ho nemají, rozbor pak ukáže jen to,
    // co se odehrálo po obnovení (a když nic, vůbec se nevykreslí).
    S.log=Array.isArray(st.log) ? st.log : [];
    S.vyzva=st.vyzva||null;
    // hlas i steal jsou dočasně schované z UI (viz renderSetup) — starší uložená hra s
    // voice:true/steal:true by jinak dál mluvila / nabízela krádež bodů, aniž by šel přepínač vypnout
    S.voice=false; S.steal=false; S.timer=st.timer||0; S.rot=0;
    S.players=(st.players||[]).map(p=>({...p})); if(!S.players.length) S.players=[{name:"Ty",band:S.band,color:COLORS[0],score:0}];
    S.saveId=id;
    const shell=document.getElementById("qz-shell"); shell.classList.toggle("qz-school", S.school); shell.style.transform="";
    requestWake(); if(S.mode==="party") applyRotation();
    renderQuestion();
  }
  // Screen Wake Lock — ať tablet neusíná uprostřed otázky
  async function requestWake(){ try { if("wakeLock" in navigator && !wakeLock){ wakeLock=await navigator.wakeLock.request("screen"); if(wakeLock && wakeLock.addEventListener) wakeLock.addEventListener("release", ()=>{ wakeLock=null; }); } } catch(e){} }
  function releaseWake(){ try { if(wakeLock){ wakeLock.release(); wakeLock=null; } } catch(e){} }
  document.addEventListener("visibilitychange", () => { if(document.visibilityState==="visible" && !root.classList.contains("qz-hidden")) requestWake(); });
  // časomíra (volitelná)
  function clearTimer(){ if(timerHandle){ clearInterval(timerHandle); timerHandle=null; } const bar=document.getElementById("qz-timerbar"); if(bar) bar.style.display="none"; }
  function startTimer(q){
    clearTimer();
    if(!S.timer) return;
    const bar=document.getElementById("qz-timerbar"); if(!bar) return;
    const fill=bar.firstElementChild; bar.style.display="block"; fill.style.width="100%";
    const total=S.timer*1000, t0=Date.now();
    timerHandle=setInterval(()=>{
      const left=Math.max(0, total-(Date.now()-t0));
      fill.style.width=(left/total*100)+"%";
      if(left<=0){ clearTimer(); if(!S.answered) timeoutReveal(q); }
    }, 100);
  }
  // Záznam pro rozbor na konci hry (2026-09-26). Klíčem je POŘADÍ otázky ve hře, ne push:
  // obnovená hra otevře znovu tutéž otázku (uloží se až při vykreslení další) a zápis by se
  // pak zdvojil. Ukládá se jen id a tip — text otázky se při vykreslení dohledá v S.order,
  // ať uložená hra v localStorage nebobtná o celé otázky.
  function zapisDoRozboru(q, pick, ok, gold){
    if(!q) return;
    if(!Array.isArray(S.log)) S.log=[];
    const pos = S.mode==="party" ? S.qServed : S.idx;
    S.log[pos] = { id:q.id, pick:(pick==null ? null : String(pick)), ok:!!ok, gold:!!gold,
                   turn:(S.mode==="party" ? S.turn : 0) };
  }
  function timeoutReveal(q){
    if(S.answered) return; S.answered=true;
    zapisDoRozboru(q, null, false, false);
    const quipText=pick((data.fondy&&data.fondy.timeout)||[T("Čas vypršel!")]);
    say(quipText); if(S.voice) speakTTS(T("Čas vypršel!")+" "+quipText);
    revealPic();
    const box=body.querySelector("#qz-box");
    // Stejně jako answer(): možnosti zůstanou, jen se zvýrazní správná (čas vypršel, nikdo
    // nic nevybral). Dřív se čtyři odpovědi nahradily kompaktním boxem.
    const correctIdx = (S.answers||[]).indexOf(q.answer);
    box.querySelectorAll(".qz-a").forEach(btn => {
      const i = +btn.dataset.i; btn.disabled = true;
      btn.classList.add("locked");
      if(i===correctIdx){ btn.classList.add("ok"); oznac(btn, T("Správně")); }
      else oznac(btn, "");
    });
    const allowSteal = S.mode==="party" && S.steal && S.players.length>1;
    box.insertAdjacentHTML("beforeend", `
      <div class="qz-quipbox"><div class="qz-hl">${T("čas")}</div><div class="qz-ht">${T("„{text}“", {text: esc(quipText)})}</div></div>
      ${allowSteal ? stealHtml(q, "__timeout__") : frowHtml(q)}`);
    if(allowSteal) wireSteal(q, "__timeout__"); else wireFrow(q);
    presunPodObrazek(box);
    autosave();
  }

  // ---- hlas (Web Speech API) ----
  function initVoices(){
    if(!("speechSynthesis" in window)) return;
    const p = () => { const vs = speechSynthesis.getVoices();
      csVoice = vs.find(v=>/^cs/i.test(v.lang)) || vs.find(v=>/czech|česk|cesk/i.test(v.name)) || null; };
    p(); speechSynthesis.onvoiceschanged = p;
  }
  // Hlas mluví jazykem hráče (ZKJazyk.locale()); česky beze změny (csVoice).
  function hlasPro(loc){
    if(/^cs/i.test(loc)) return csVoice;
    const l2 = loc.slice(0,2).toLowerCase();
    return speechSynthesis.getVoices().find(v=>String(v.lang).toLowerCase().startsWith(l2)) || null;
  }
  function speakTTS(t){ if(!S.voice || !t || !("speechSynthesis" in window)) return;
    try { speechSynthesis.cancel(); const u=new SpeechSynthesisUtterance(String(t)); const loc=(window.ZKJazyk && ZKJazyk.locale()) || "cs-CZ"; u.lang=loc; const hlas=hlasPro(loc); if(hlas) u.voice=hlas; u.rate=1; speechSynthesis.speak(u); } catch(e){} }
  function stopTTS(){ try { if("speechSynthesis" in window) speechSynthesis.cancel(); } catch(e){} }
  function speakCurrent(q){ if(!S.voice) return; const parts=[]; if(S.mode==="party") parts.push(cur().name+" je na tahu.");
    parts.push(q.question); const qq=resolveQuip(q.quip_question, bandOf()); if(qq) parts.push(qq); speakTTS(parts.join(" ")); }

  // ---- otáčení obrazovky k hráči (kulatý stůl) ----
  function applyRotation(){
    const shell=document.getElementById("qz-shell");
    if(S.mode!=="party"){ shell.style.transform=""; return; }
    const deg = S.rot||0;
    const rot=(deg%180)!==0, vw=window.innerWidth, vh=window.innerHeight;
    const w=shell.offsetWidth||960, h=shell.offsetHeight||600;
    let scale = rot ? Math.min(vw/h, vh/w, 1) : Math.min(vw/w, vh/h, 1);
    scale = Math.max(scale, 0.4);
    shell.style.transformOrigin="center center";
    shell.style.transform = `rotate(${deg}deg) scale(${scale.toFixed(3)})`;
  }
  // Jeden stisk = čtvrt otáčky po směru hodinek (dole → vlevo → nahoře → vpravo → dole).
  function otocObrazovku(){ S.rot = ((S.rot||0) + 90) % 360; applyRotation(); }
  // Otočení tabletu nebo změna okna mění poměr stran, a tím i zmenšení otočené hry.
  // Jen když je shell právě otočený — jinak by resize přepsal transform i jiným obrazovkám.
  window.addEventListener("resize", () => { if(S.mode==="party" && document.getElementById("qz-shell").style.transform) applyRotation(); });

  // ---- malovaný 3D glóbus za nadpisem rozcestníku (a online lobby) ----
  // Malovaná akvarelová mapa světa, equirektangulární 1456×728. U otázky glóbus od 2026-12-13
  // není (nahradila ho vlajka), takže se už nenatáčí na zemi, jen se v klidu točí.
  const EARTH_TEX = "assets/earth.jpg";
  // CSS animace řeší @media (prefers-reduced-motion), rotace glóbu je ale v JS — vypnout ji musíme tady
  const REDUCED_MOTION = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let g3 = null;
  function initGlobe3d(){
    if(g3 || typeof THREE === "undefined") return;
    try {
      const cv=document.createElement("canvas"); cv.width=cv.height=460; cv.style.width="100%"; cv.style.height="100%"; cv.style.display="block";
      const renderer=new THREE.WebGLRenderer({ canvas:cv, antialias:true, alpha:true });
      renderer.setPixelRatio(1); renderer.setSize(460,460,false);   // přepočítá resizeGlobe() při vložení
      if(THREE.sRGBEncoding!==undefined) renderer.outputEncoding=THREE.sRGBEncoding;
      const scene=new THREE.Scene();
      // Kamera tak daleko, aby byla vidět CELÁ koule a její okraj sedl na kruh rámečku:
      // poloviční zorný úhel je 20°, takže okraj padne na hranu při 1/sin(20°) = 2,92.
      // Do 2026-12-14 tu bylo 2,15 z dob, kdy glóbus u otázky přibližoval zemi — za nadpisem
      // pak byl vidět jen výřez ±27° (většinou samý oceán) a nikdo nepoznal, že je to Země.
      const camera=new THREE.PerspectiveCamera(40, 1, 0.1, 100); camera.position.set(0,0,2.95);
      // malovaná textura → matně a rovnoměrně nasvícené (žádný lesk ani ostrý den/noc terminátor),
      // ať glóbus vypadá jako namalovaný papírový míč, ne naleštěná planeta. Ambient 1,0 = přesně
      // barvy malby; dřívějších 0,7 je ztlumilo do šedi.
      scene.add(new THREE.AmbientLight(0xffffff,1.0));
      const key=new THREE.DirectionalLight(0xffffff,0.0); key.position.set(-1,0.5,1.1); camera.add(key); scene.add(camera);
      const tex=new THREE.TextureLoader().load(EARTH_TEX); if(THREE.sRGBEncoding!==undefined) tex.encoding=THREE.sRGBEncoding;
      // Anizotropní filtrování: u koule je textura na okrajích viděná hodně šikmo a bez
      // tohohle se tam slévá do kaše. Karta hodnotu stejně ořízne na to, co umí.
      try { tex.anisotropy = renderer.capabilities.getMaxAnisotropy(); } catch(e){ /* starší three */ }
      const earth=new THREE.Mesh(new THREE.SphereGeometry(1,48,32), new THREE.MeshPhongMaterial({ map:tex, shininess:0 }));
      scene.add(earth);
      // Start natočený na Evropu a Afriku (při 0 by koukal na Ameriky a za chvíli na samý
      // Pacifik). Točí se k západu, takže první minutu jde Evropa → Atlantik → Ameriky.
      g3={ renderer, scene, camera, earth, canvas:cv, curY:-1.83 };
      (function loop(){ requestAnimationFrame(loop); if(!g3) return;
        if(!REDUCED_MOTION) g3.curY += 0.0015;               // klidová rotace (~70 s/otáčka)
        g3.earth.rotation.y=g3.curY; g3.earth.rotation.x=0.32;
        if(!g3.canvas.isConnected) return;                   // nerenderuj, když glóbus není vidět (výkon)
        g3.renderer.render(g3.scene,g3.camera);
      })();
    } catch(e){ g3=null; }
  }
  // Kreslicí plocha musí mít tolik pixelů, kolik jich displej skutečně zobrazí. Do
  // 2026-09-01 tu bylo natvrdo 460×460 s `setPixelRatio(1)`, takže na hustém displeji
  // (nebo při přiblížení prohlížeče, které v Chrome zvedá `devicePixelRatio`) prohlížeč
  // canvas nafukoval a glóbus byl měkký, aniž by za to mohla textura.
  //
  // POZOR NA PAST, na kterou jsem naletěl: první verze počítala jen `css × dpr`, což
  // při dpr 1 vyšlo 290 px — tedy MÍŇ než dosavadních 460. Naměřeno a vráceno. Těch
  // 460 nebylo omylem: canvas se kreslil ve větším rozlišení, než se zobrazoval, takže
  // se okraj koule a hrany pevnin převzorkovaly. Násobek 1,6 to zachovává a na hustém
  // displeji navíc přidá. Podlaha 460 zajistí, že to nikdy nespadne pod původní stav.
  // Strop 1024 px je z výkonu, ne z textury: vidět je celá polokoule, tedy 180° délky,
  // což je při textuře 1456 px na 360° zhruba 728 texturových pixelů — nad 1024 už se
  // jen zvětšuje. Textura 1456×728 není mocnina dvojky; ověřeno, že prohlížeč umí WebGL2,
  // kde to nevadí (ve WebGL1 by three vypnulo mipmapy a vynutilo clamp).
  function resizeGlobe(){
    if(!g3 || !g3.canvas) return;
    const host=g3.canvas.parentElement; if(!host) return;
    const css=host.clientWidth || 290;
    const px=Math.min(Math.max(Math.round(css * (window.devicePixelRatio||1) * 1.6), 460), 1024);
    if(px<=0 || g3.px===px) return;
    g3.px=px; g3.renderer.setSize(px, px, false);
  }
  window.addEventListener("resize", resizeGlobe);
  // úvodní obrazovka: velký glóbus v klidové rotaci za kartami režimů
  function mountGlobeBg(){
    const bg=document.getElementById("qz-globebg"); if(!bg) return;
    initGlobe3d();
    if(g3 && g3.canvas){ bg.innerHTML=""; bg.appendChild(g3.canvas); resizeGlobe(); }
  }

  // PŘI STARTU SE STAHUJE INDEX, NE CELÝ FOND (2026-09-06). Do téhle změny se tu
  // čekalo na 56 souborů a 4,72 MB a appka do té doby ukazovala BÍLOU STRÁNKU —
  // naměřeno 2 923 ms na localhostu, kde není žádná síť; na mobilních datech řádově
  // víc. Přitom výběrové obrazovky potřebují jen POČTY otázek na zemi, což je
  // `data/questions-index.json` o 666 bajtech. Samotné otázky se dotahují až ve
  // chvíli, kdy je vybraná země (`ensureQuestionsFor`), a jsou tedy jen ty, se
  // kterými se opravdu hraje.
  async function ensureData(){
    if(data) return;
    const [fondy, index] = await Promise.all([
      nactiJazykove("fondy", {}),
      fetch("data/questions-index.json").then(r=>r.ok?r.json():{}).catch(()=>({})),
    ]);
    // data.questions = aktuálně vybraný fond; cardsById = karty vybrané země
    data = { qByCc:{}, index, cardsByCc:{}, cardsById:{}, questions:[], fondy, fondyLang: jazyk() };
    // Záchranná síť: bez indexu by dlaždice hlásily u všech zemí „Brzy otázky" a do hry
    // by se nedalo dostat vůbec. Radši pomalý start než mrtvá appka — a `validate`
    // hlídá, aby index existoval a seděl, takže sem se to za normálního běhu nedostane.
    if(!Object.keys(index).length){
      const ccs = Object.keys(COUNTRY_BY_CC);
      await ensureQuestionsFor(ccs);
      ccs.forEach(cc => { data.index[cc] = (data.qByCc[cc]||[]).length; });
    }
    initVoices();
    // hostitel: logo
    const im = new Image(); im.onload = () => { hostAv.innerHTML=""; const el=document.createElement("img"); el.src="assets/logo.jpg"; el.alt=T("Hostitel — sova"); hostAv.appendChild(el); }; im.src="assets/logo.jpg";
  }
  // Země přidané 2026-08-15 bez importu z Hricka — pro ně `data/cards/{cc}.json`
  // nikdy neexistoval a neexistovat nemusí (appka na to bere ohled, jsou to jen
  // doplňkové karty k „Více o…"). Bez tohohle seznamu appka pro každou z nich
  // pokaždé vystřelí zbytečný request, co skončí 404 — prohlížeč to zaloguje jako
  // chybu do konzole i přes `.catch()` v kódu (to hlídá jen JS výjimku, ne síťovou
  // vrstvu). `npm run validate` hlídá, že se tenhle seznam neodchýlí od reality
  // (`data/cards/` adresáře) ani na jednu stranu.
  const BEZ_KARET = new Set(["be","dk","fi","ie","no","pt"]);
  // načte karty země (pro „Víc o tom") do cache a nastaví je jako aktivní
  async function loadCardsFor(cc){
    if(!data.cardsByCc[cc]){
      const cards = BEZ_KARET.has(cc) ? [] :
        await fetch(`data/cards/${cc}.json`).then(r=>r.ok?r.json():[]).catch(()=>[]);
      const byId={}; for(const c of cards) byId[c.id]=c; data.cardsByCc[cc]=byId;
    }
    data.cardsById = data.cardsByCc[cc];
  }
  // Dotáhne otázky vybraných zemí. Volá se z `selectCountries`, takže se do `applyPool`
  // nikdy nedostane nenačtená země — a naopak se nikdy nestahuje víc, než se hraje.
  async function ensureQuestionsFor(ccs){
    const chybi = ccs.filter(cc => !data.qByCc[cc]);
    if(!chybi.length && data.konflikty) return;
    // S první zemí přijde i mapa otázek, které si navzájem prozrazují odpověď (viz
    // bezKonfliktu). Při startu ne — rychlý start stojí na dvou souborech. Když se
    // nestáhne, hraje se jako dřív, jen bez téhle ohleduplnosti.
    // Se stejnou první zemí přijde i seznam otázek BEZ ILUSTRACE (2026-10-13): ty se
    // nehrají nikde, dokud obrázek nedostanou. Na webu je build-public.js z dat vyhazuje
    // sám, lokálně se ale servíruje kořen repa, kde v datech jsou.
    const [konflikty, bezIlustrace, ...nactene] = await Promise.all([
      data.konflikty || fetch("data/konflikty.json").then(r=>r.ok?r.json():{}).catch(()=>({})),
      data.bezIlustrace || fetch("data/bez-ilustrace.json").then(r=>r.ok?r.json():[]).then(a=>new Set(a)).catch(()=>new Set()),
      ...chybi.map(cc => fetch(`data/questions/${cc}.json`).then(r=>r.ok?r.json():[]).catch(()=>[]))]);
    data.konflikty = konflikty;
    data.bezIlustrace = bezIlustrace;
    // `online_only` se odfiltruje i tady, i když je build-public.js z veřejných dat
    // vyhazuje: v lokálním vývoji se servíruje kořen repa, kde JSOU, a offline hra
    // by je jinak nabízela — tedy jinak než nasazená appka. Druhá pojistka stojí nic.
    chybi.forEach((cc,i) => {
      data.qByCc[cc] = (nactene[i] || []).filter(q => q.online_only !== true && !bezIlustrace.has(q.id));
    });
  }
  // dostupnost otázek
  function qsForCc(cc){
    if(!data.qByCc) return [];
    if(Array.isArray(cc)) return cc.flatMap(c => data.qByCc[c] || []);
    return data.qByCc[cc] || [];
  }
  // POČET otázek země bez jejich stažení — z indexu. Výběrové dlaždice ukazují počty
  // u všech 55 zemí naráz, takže kdyby se počítalo z `qsForCc`, stáhl by se tím zpátky
  // celý fond a rychlý start by byl k ničemu.
  function pocetProCc(cc){
    if(Array.isArray(cc)) return cc.reduce((s,c) => s + pocetProCc(c), 0);
    if(data.qByCc[cc]) return data.qByCc[cc].length;     // co je stažené, je pravdivější
    return (data.index && data.index[cc]) || 0;
  }
  function countriesInCont(cont){ return Object.keys(COUNTRY_BY_CC).filter(cc => COUNTRY_CONT[cc]===cont); }
  function contHasQuestions(cont){ return countriesInCont(cont).some(cc => pocetProCc(cc)>0); }
  // nastaví vybrané země + načte karty; pool otázek pak dořeší applyPool()
  async function selectCountries(ccs){
    S.sel = S.sel || {}; S.sel.ccs = ccs; S.sel.cc = ccs.length === 1 ? ccs[0] : null;
    // Otázky se stahují AŽ TADY, ne při startu appky. Musí to být před `applyPool`,
    // který z nich staví fond — a obě jeho volání (výběr témat i obnova rozehrané hry)
    // jsou až za `selectCountries`, takže stačí jedno místo.
    await ensureQuestionsFor(ccs);
    if(ccs.length === 1){
      const cc = ccs[0]; COUNTRY = COUNTRY_BY_CC[cc] || cc.toUpperCase(); FLAG = COUNTRY_FLAG[cc] || "🏳️";
      await loadCardsFor(cc);
    } else {
      COUNTRY = ccs.length + " " + plur(ccs.length, "země", "země", "zemí"); FLAG = "";
      await Promise.all(ccs.map(cc => loadCardsFor(cc)));
      data.cardsById = Object.assign({}, ...ccs.map(cc => data.cardsByCc[cc] || {}));
    }
  }
  // sestaví fond otázek podle vybrané země a sekce (null/„__all__" = vše)
  function applyPool(){
    const cc = S.sel && (S.sel.ccs || S.sel.cc);
    const all = qsForCc(cc);
    const sec = S.sel && S.sel.section;
    let pool;
    if (!sec || sec === "__all__") { pool = all; }
    else if (Array.isArray(sec)) { pool = all.filter(q => sec.includes(q.section||"")); }
    else { pool = all.filter(q => (q.section||"") === sec); }
    data.questions = pool.length ? pool : all;
  }

  // Odkazy zvenčí (?duel=… pozvánka na souboj, ?obnova=… reset PINu z e-mailu) míří na
  // tuhle stránku. Kdo po nich přijde, musí skončit rovnou tam, kam mířil — ne na
  // rozcestníku, kde by o výzvě ani o obnově nevěděl.
  function open(){ ensureData().then(()=>{
    document.body.style.overflow="hidden"; root.classList.remove("qz-hidden");
    // Texty natvrdo v hra.html (česky) se přeloží tady — HTML samo T() neumí.
    if(closeBtn){ closeBtn.title = T("Domů"); closeBtn.setAttribute("aria-label", T("Domů")); }
    if(hostBubble.textContent.trim() === "Vítej, cestovateli! Chystám ti mapu…") say(T("Vítej, cestovateli! Chystám ti mapu…"));
    const _p = new URLSearchParams(location.search);
    // ŽIVÝ KVÍZ (2026-11-05): když je zapnutý (kviz.js, AKTIVNI), appka JE kvíz a ostatní
    // vstupy (výzva, souboj, turnaj pro partu) se schovají. Projde jen obnova PINu z e-mailu.
    if(window.ZKKviz && ZKKviz.aktivni && !_p.get("obnova")){ renderModePick(); return; }
    // Výzva od kamaráda (?vyzva=…) jede celá v prohlížeči, bez serveru a bez profilu.
    if(_p.get("vyzva")){ showHomeBtn(true); otevriVyzvu(_p.get("vyzva")); return; }
    if((_p.get("duel") || _p.get("obnova") || _p.get("parta")) && window.ZKOnline){
      showHomeBtn(true); window.ZKOnline.open(renderModePick); return;
    }
    renderModePick();
  }); }
  // ZKOnline.stopAll() je tu nutnost, ne úklid navíc: online režim si drží vlastní časovač
  // otázky a dotazování na soupeře. Bez tohohle volání běžely dál nad odpojeným DOMem a po
  // vypršení limitu odeslaly odpověď a překreslily rozcestník, který hráč mezitím otevřel.
  // `qz-school` se MUSI sundat i tady. Pridava ji startSchool() a odebiraji jen
  // startGame()/startParty()/resumeSave() — po sekvenci skola -> "x" -> Svetova liga
  // tedy zustavala na shellu a online otazka se kreslila v promitacim pismu, protoze
  // online recykluje presne ty tridy, ktere .qz-school zvetsuje (.qz-q, .qz-a, .qz-meta,
  // .qz-picframe). Offline se to neprojevilo, protoze solo i party ji pri startu sundaji.
  // `leaveQueue()` k tomu patří stejně nutně: kdo odešel z čekárny křížkem, zůstával
  // do 2026-09-04 ve frontě na živý duel a mohl být spárován do HODNOCENÉ hry, o které
  // se nikdy nedozvěděl. `stopAll()` zastaví jen časovače, řádek ve frontě neruší.
  function close(){ stopTTS(); clearTimer(); releaseWake();
    if(window.ZKOnline){ if(ZKOnline.stopAll) ZKOnline.stopAll(); if(ZKOnline.leaveQueue) ZKOnline.leaveQueue(); }
    if(window.ZKKviz && ZKKviz.stop) ZKKviz.stop();
    document.getElementById("qz-shell").classList.remove("qz-school", "dn-rychlahra");
    renderModePick(); }

  // Odpovídání z klávesnice: 1–4 nebo A–D, Enter/mezera posune dál. Bez toho šlo hrát
  // jen myší nebo protabováním čtyř tlačítek u každé otázky. Ve školním režimu, kde se
  // hra promítá a ovládá se od katedry, je to rozdíl mezi použitelným a nepoužitelným.
  document.addEventListener("keydown", e => {
    if(e.ctrlKey || e.altKey || e.metaKey) return;
    const cil = e.target;
    if(cil && (cil.tagName === "INPUT" || cil.tagName === "TEXTAREA" || cil.tagName === "SELECT" || cil.isContentEditable)) return;
    const box = body.querySelector("#qz-box"); if(!box) return;

    // S otevřenou kartou „Více o…" nesmí klávesnice hýbat hrou pod ní: karta visí
    // v #qz-shell jako SOUROZENEC #qz-body, takže ji překreslení otázky neodstraní —
    // Enter by posunul na další otázku a karta by zůstala viset nad ní (v párty by se
    // navíc posunul tah). Escape ji zavře, což do teď neuměl nikdo.
    const karta = document.querySelector(".qz-cardov");
    if(karta){
      if(e.key === "Escape" || e.key === "Enter" || e.key === " "){ e.preventDefault(); karta.remove(); }
      return;
    }

    if(e.key === "Enter" || e.key === " "){
      // Dál se posouvá jen tehdy, když už je odpovězeno — jinak by mezera omylem přeskočila
      // otázku. `#zk-next` je tatáž akce v online hře; ta má vlastní id a vlastní funkci
      // kreslení otázky, takže bez něj tu klávesnice fungovala jen do poloviny (odpovědět
      // šlo, pokračovat ne). Že je online tlačítko na obrazovce, samo o sobě znamená,
      // že je odpovězeno — S.answered patří offline stavu a online ho nenastavuje.
      const dal = body.querySelector("#qz-next");
      const dalOnline = body.querySelector("#zk-next");
      if(dal && S.answered){ e.preventDefault(); dal.click(); }
      else if(dalOnline){ e.preventDefault(); dalOnline.click(); }
      return;
    }
    let i = -1;
    if(/^[1-4]$/.test(e.key)) i = +e.key - 1;
    else { const p = "abcd".indexOf(e.key.toLowerCase()); if(p >= 0) i = p; }
    if(i < 0) return;
    const btn = box.querySelectorAll(".qz-a")[i];
    if(btn && !btn.disabled){ e.preventDefault(); btn.click(); }
  });
  // „×" je Domů a vrací na výběr režimu — na něm samotném by tedy jen překreslil tutéž obrazovku.
  // Ven z appky vést nemůže: landing.html je zrušená a hra.html je sama domovská stránka
  // (viz komentář na začátku souboru a CLAUDE.md 2026-08-13). Proto se právě tam schovává.
  // Kdyby appka někdy rozcestník zase dostala, stačí tohle volání zrušit.
  function showHomeBtn(on){ if(closeBtn) closeBtn.style.display = on ? "" : "none"; }

  // ---- výběr režimu ----
  function renderModePick(){
    // Živý kvíz místo rozcestníku (2026-11-05). Návrat k původní verzi: AKTIVNI = false v kviz.js.
    if(window.ZKKviz && ZKKviz.aktivni){ showHomeBtn(false); document.getElementById("qz-shell").style.transform=""; ZKKviz.open(); return; }
    say("Vítejte, cestovatelé! Pasy orazítkované, glóbus netrpělivý — co si dnes zahrajeme?");
    showHomeBtn(false);
    document.getElementById("qz-shell").style.transform="";
    // Bez stropu: writeSaves() drží nejvýš SAVES_MAX her a pop-up má vlastní scroll,
    // takže seznam ukáže všechny. Dřív jich brala jen první čtyři — zbylých šest se
    // sice ukládalo, ale hráč se k nim nedostal a vypadalo to, že se hra ztratila.
    const saves=loadSaves(); const ids=Object.keys(saves).sort((a,b)=>saves[b].ts-saves[a].ts);
    const hasSaves = ids.length > 0;
    // Každý řádek má vlastní popisek s dvojtečkou. Úsporná verze („Česko · Sólo" nad
    // „Všechna témata · děti · včera") vypadala líp, ale u deseti podobných her z ní
    // nešlo poznat, co která je — a co znamená který údaj, se dalo jen hádat.
    const resumeItems = ids.map(id=>{ const s=saveInfo(saves[id]);
        const radek = (popis, hodnota) => `<span class="qz-resume-row"><i>${popis}:</i> ${esc(hodnota)}</span>`;
        // Avatary dávají smysl jen u párty. V sólu je hráč vždycky jeden („Ty"), takže
        // by to bylo pořád stejné kolečko s „T" u každé položky.
        const faces = s.party ? `<span class="qz-resume-faces">${(saves[id].meta.players||[]).map(p=>
            `<span class="qz-face" style="background:${p.color}">${esc(inicial(p.name))}</span>`).join("")}</span>` : "";
        return `<div class="qz-resume-item" role="button" tabindex="0" aria-label="Pokračovat ve hře: ${esc(s.coHral)}" data-resume="${id}">
          <img class="qz-resume-img" src="${male(s.obr)}" alt="" onerror="this.style.visibility='hidden'">
          <span class="qz-resume-text">
            ${radek("Co se hrálo", s.coHral)}
            ${radek("Úroveň obtížnosti", s.uroven)}
            ${radek("Kdy", s.kdy)}
          </span>
          ${faces}
          <span class="qz-resume-prog">${esc(s.postup)}</span>
          <button class="qz-resume-del" data-del="${id}" title="Smazat hru">✕</button></div>`; }).join("");
    // Rozehrané hry se neukazují přímo — jen tlačítko, které otevře pop-up (modal) se seznamem.
    const resumeBtn = hasSaves ? `<button class="qz-resume-open" id="qz-resume-open"><img class="qz-ico-resume" src="assets/ico-resume.png" alt=""> Rozehrané hry</button>` : "";
    const resumeModal = hasSaves ? `<div class="qz-modal" id="qz-resume-modal" hidden>
      <div class="qz-modal-backdrop" data-close="1"></div>
      <div class="qz-modal-panel" role="dialog" aria-modal="true" aria-label="Rozehrané hry">
        <div class="qz-modal-head"><span><img class="qz-ico-resume" src="assets/ico-resume.png" alt=""> Rozehrané hry</span><button class="qz-modal-close" data-close="1" title="zavřít">✕</button></div>
        <div class="qz-modal-body">${resumeItems}</div>
      </div></div>` : "";
    body.innerHTML = `<div class="qz-screen qz-modepick">
      <!-- Glóbus je SOUROZENEC NADPISU uvnitř .qz-titlewrap, ne volně v obrazovce.
           Volně musel mít posun vázaný na výšku obsahu, a ta se mezi desktopem
           a telefonem liší dvojnásobně (dlaždice 2x2 vs. pod sebou), takže se glóbus
           na mobilu sesunul za první kartu. Uvnitř obalu se centruje na nadpis sám
           a žádné číslo se ladit nemusí. POZOR: tenhle komentář je uvnitř template
           literalu, takže v něm NESMÍ být zpětné apostrofy — ukončily by řetězec. -->
      <!-- Horní menu (2026-10-14, hráč: Žebříček · Výzvy · Profil „by mělo být v nějakém horním menu“).
           Plní se asynchronně podle přihlášení; nepřihlášenému nabídne „Profil“ (vede na přihlášení / nový profil). -->
      ${window.ZKOnline ? `<nav class="qz-topmenu" id="qz-onlinerow" aria-label="Online"></nav>` : ""}
      <div class="qz-titlewrap">
        <div class="qz-globebg" id="qz-globebg"></div>
        <h2>Cestokvíz</h2>
      </div>
      <!-- Podtitulek (2026-10-03): rozcestník je zároveň titulní stránka webu, a bez něj
           nikde na obrazovce nestálo, o čem kvíz je — jen jméno a obrázky. Slovo „zeměpisný“
           hráč 3. 10. vyřadil: z devíti témat jsou zeměpisná jen dvě.
           Je MIMO .qz-titlewrap, jinak by se glóbus centroval na nadpis i s ním. -->
      <p class="qz-modesub">Tisíce otázek o&nbsp;55 zemích světa. Od Bajkalu po Shakespeara. Každý týden přidáváme nové.</p>
      <!-- Nahoře Rychlá hra a Online souboj (hráč 2026-10-13: „dej rychlou hru úplně nahoru,
           vedle ní bude on line souboj“) — dvě nejrychlejší cesty do hry. Pod nimi řádek
           Žebříček · Výzvy · Profil a mřížka 2×2 se zbytkem režimů. Online je od 2026-10-13
           přímo tady a lobby je schované (hráč: „ja tu obrazovku vlastně nechápu“). Bot se
           v popisku NEZMIŇUJE (2026-08-31). -->
      <div class="qz-modes qz-modes-top">
        <!-- Rychlá hra (2026-10-07, přání hráče: „abych nemusel vše proklikávat“): jedno
             klepnutí = 10 otázek z náhodných zemí a všech témat. Od 2026-10-13 je to karta
             jako ostatní režimy (ilustrace letícího kufru). Je to div s role=button, ne
             button: uvnitř je „Změnit“ a volba pásma, a tlačítko v tlačítku HTML nedovolí.
             Pásmo si pamatuje z poslední sólo hry (rychlaPasmo). -->
        <div class="qz-mode qz-mode-quick" id="qz-quick" role="button" tabindex="0"><div class="ic"><img class="ic-img" src="assets/male/mode-quick.jpg" alt="" onerror="this.style.display='none';this.nextElementSibling.style.display='flex'"><span class="ic-fb" style="display:none">${ICO_SOLO}</span></div><div class="t">Hraj hned</div><div class="d">Deset otázek z&nbsp;deseti koutů světa. Kufr je sbalený, stačí nastoupit.</div>
          <p class="qz-quicknote">Úroveň: <b id="qz-quickband">${esc(velke(BAND_NAMES[rychlaPasmo()]))}</b> · <button type="button" class="qz-quickchange" id="qz-quickchange">Změnit</button></p>
          <div class="qz-quickbands" id="qz-quickbands" hidden>
            ${["deti","starsi","dospeli"].map(b => `<button type="button" class="qz-chip${b===rychlaPasmo()?" on":""}" data-qband="${b}">${esc(velke(BAND_NAMES[b]))}</button>`).join("")}
          </div>
        </div>
        ${window.ZKOnline ? `<button class="qz-mode" id="qz-mode-online"><div class="ic"><img class="ic-img" src="assets/male/mode-online.jpg" alt="" onerror="this.style.display='none';this.nextElementSibling.style.display='flex'"><span class="ic-fb" style="display:none">${ICO_SOLO}</span></div><div class="t">Vyzvi soupeře online</div><div class="d">Utkej se s celým světem. Nebo aspoň s Pepou z Kolína.</div></button>` : ""}
      </div>
      <div class="qz-modes qz-modes-offline">
        ${window.ZKOnline ? `<button class="qz-mode" id="qz-mode-parta"><div class="ic"><img class="ic-img" src="assets/zk-parta.jpg" alt="" onerror="this.style.display='none';this.nextElementSibling.style.display='flex'"><span class="ic-fb" style="display:none">${ICO_PARTY}</span></div><div class="t">Pozvi partu</div><div class="d">Pošli kamarádům odkaz. Každý hraje stejné otázky, kdy se mu hodí.</div></button>` : ""}
        <button class="qz-mode" id="qz-mode-solo"><div class="ic"><img class="ic-img" src="assets/male/mode-solo.jpg" alt="" onerror="this.style.display='none';this.nextElementSibling.style.display='flex'"><span class="ic-fb" style="display:none">${ICO_SOLO}</span></div><div class="t">Vyber si země</div><div class="d">Země, témata i obtížnost podle tebe.</div></button>
        <button class="qz-mode" id="qz-mode-party"><div class="ic"><img class="ic-img" src="assets/male/mode-party.jpg" alt="" onerror="this.style.display='none';this.nextElementSibling.style.display='flex'"><span class="ic-fb" style="display:none">${ICO_PARTY}</span></div><div class="t">Hrajte u stolu</div><div class="d">Tablet doprostřed stolu, 2 až 6 hráčů. Kdo prohraje, myje nádobí.</div></button>
        <button class="qz-mode" id="qz-mode-school"><div class="ic"><img class="ic-img" src="assets/male/mode-school.jpg" alt="" onerror="this.style.display='none';this.nextElementSibling.style.display='flex'"><span class="ic-fb" style="display:none">${ICO_SCHOOL}</span></div><div class="t">Hrajte ve třídě</div><div class="d">Promítni na tabuli a nech třídu hádat. Zeměpis, při kterém nikdo nespí.</div></button>
      </div>
      ${resumeBtn}${resumeModal}
      <!-- Právní odkazy (2026-09-10) i pro hráče bez profilu: offline hra taky ukládá
           do prohlížeče rozehrané hry a jména. Ve stejné kartě — z rozcestníku se nic
           neztratí a stránky mají vlastní Zpět do hry. -->
      <div class="qz-legalfoot"><a href="podminky">Podmínky použití</a> · <a href="soukromi">Ochrana údajů</a> · <a href="smazani-uctu">Smazání profilu</a></div>
    </div>`;
    // Klik do volby pásma kartu nespouští — jen samotná karta.
    const quick = body.querySelector("#qz-quick");
    quick.addEventListener("click", e => { if(!e.target.closest(".qz-quicknote, .qz-quickbands")) rychlaHra(quick); });
    quick.addEventListener("keydown", e => {
      if(e.target === quick && (e.key === "Enter" || e.key === " ")){ e.preventDefault(); rychlaHra(quick); }
    });
    body.querySelector("#qz-quickchange").addEventListener("click", () => {
      const box = body.querySelector("#qz-quickbands"); box.hidden = !box.hidden;
    });
    body.querySelectorAll("[data-qband]").forEach(b => b.addEventListener("click", () => {
      ulozRychlePasmo(b.dataset.qband);
      body.querySelectorAll("[data-qband]").forEach(x => x.classList.toggle("on", x === b));
      body.querySelector("#qz-quickband").textContent = velke(BAND_NAMES[b.dataset.qband]);
      body.querySelector("#qz-quickbands").hidden = true;
    }));
    body.querySelector("#qz-mode-solo").addEventListener("click", () => beginPick("solo"));
    body.querySelector("#qz-mode-party").addEventListener("click", () => beginPick("party"));
    body.querySelector("#qz-mode-school").addEventListener("click", () => beginPick("school"));
    // Online si přebírá #qz-body sám a vrátí ho zpátky přes callback (viz online.js).
    const doOnline = kam => { showHomeBtn(true); window.ZKOnline.open(renderModePick, kam); };
    const onlineBtn = body.querySelector("#qz-mode-online");
    if(onlineBtn) onlineBtn.addEventListener("click", () => doOnline("hrat"));
    const partaBtn = body.querySelector("#qz-mode-parta");
    if(partaBtn) partaBtn.addEventListener("click", () => doOnline("parta"));
    // Žebříček, výzvy a profil jen pro přihlášené — profil musí zůstat dostupný kvůli
    // smazání účtu. Dotahuje se asynchronně; guard na odpojený řádek je nutný.
    const onlineRow = body.querySelector("#qz-onlinerow");
    if(onlineRow && window.ZKOnline.kdoJsem) window.ZKOnline.kdoJsem().then(nick => {
      if(!onlineRow.isConnected) return;
      onlineRow.innerHTML = nick
        ? `<button type="button" data-kam="zebricek">Žebříček</button><button type="button" data-kam="vyzvy">Výzvy</button><button type="button" class="qz-topme" data-kam="profil">${esc(nick)}</button>`
        : `<button type="button" class="qz-topme" data-kam="">Profil</button>`;
      onlineRow.querySelectorAll("[data-kam]").forEach(x => x.addEventListener("click", () => doOnline(x.dataset.kam || undefined)));
    });
    const openBtn = body.querySelector("#qz-resume-open");
    const modal = body.querySelector("#qz-resume-modal");
    if(openBtn && modal){
      // Pop-up se hlásí jako `aria-modal`, takže musí umět i to, co k tomu patří: přesunout
      // fokus dovnitř (jinak odečítač i klávesnice zůstanou v pozadí) a zavřít se Escapem.
      // Do 2026-09-04 uměl jen klik na křížek nebo pozadí.
      const zavri = () => { modal.hidden = true; openBtn.focus({ preventScroll:true }); };
      openBtn.addEventListener("click", () => {
        modal.hidden = false;
        // Dva dotazy, ne jeden se seznamem: `querySelector` vrací první shodu v pořadí DOMU,
        // takže `.qz-resume-item, .qz-modal-close` padne na křížek (je v hlavičce, tedy výš).
        // Hráč sem ale přišel pokračovat ve hře, ne zavírat.
        const prvni = modal.querySelector(".qz-resume-item") || modal.querySelector(".qz-modal-close");
        if(prvni) prvni.focus({ preventScroll:true });
      });
      modal.querySelectorAll("[data-close]").forEach(el => el.addEventListener("click", zavri));
      modal.addEventListener("keydown", e => { if(e.key === "Escape"){ e.preventDefault(); zavri(); } });
    }
    body.querySelectorAll(".qz-resume-item").forEach(it => {
      it.addEventListener("click", e => {
        if(e.target.closest(".qz-resume-del")) return;
        resumeSave(it.dataset.resume);
      });
      // Klávesnice: Enter/mezera pokračuje ve hře. Položka je <div> (nese vnořený křížek,
      // takže nejde <button>), proto role="button" + tabindex + tenhle handler.
      it.addEventListener("keydown", e => {
        if((e.key === "Enter" || e.key === " ") && !e.target.closest(".qz-resume-del")){
          e.preventDefault();
          resumeSave(it.dataset.resume);
        }
      });
    });
    body.querySelectorAll(".qz-resume-del").forEach(d => d.addEventListener("click", e => {
      e.stopPropagation();
      const s=loadSaves(); delete s[d.dataset.del]; writeSaves(s);
      const row=d.closest(".qz-resume-item"); if(row) row.remove();
      // poslední smazána → zavřít pop-up a schovat tlačítko (žádné rozehrané hry nezbyly)
      if(modal && !modal.querySelector(".qz-resume-item")){ modal.hidden = true; if(openBtn) openBtn.remove(); }
    }));
    mountGlobeBg();
  }

  // ---- výběr tématu: kontinent → země → sekce (jako u glóbu) ----
  function plur(n, one, few, many){ n=Math.abs(n); if(n===1) return one; if(n>=2&&n<=4) return few; return many; }
  // Zisk bodů je ODMĚNA, takže velké číslo — do 2026-09-07 to byla věta o 12,5 px
  // v barvě štítků a mezi obrázkem a vysvětlením zanikla („text získáváš 100 bodů
  // je málo výrazné"). PLUS je nutné, ne ozdobné: samotné „100 bodů" se dá číst jako
  // celkové skóre, a u první otázky je to dokonce totéž číslo, co svítí v praporku.
  // HVĚZDA SEM NEPATŘÍ (hráč ji tu 2026-09-07 výslovně nechtěl) — je od praporku
  // nahoře, který drží celkové skóre; tady jde o přírůstek, ne o skóre.
  function pointsLabel(n){
    return N(n, "<b>+{n}</b> bod", "<b>+{n}</b> body", "<b>+{n}</b> bodů");
  }
  // pásmový fond otázek (kids -> q.kids, puberťáci -> !kids && difficulty<=2, dospělí -> !kids)
  // POZOR: `data.questions` je fond UŽ ZÚŽENÝ výběrem země a tématu (applyPool), ne celý
  // repertoár. Do 2026-09-04 měla každá větev `if(f.length) pool=f`, tedy tichý fallback
  // na nefiltrovaný fond, když v tom výběru pásmo nemělo ani jednu otázku. To není vzácný
  // případ: 203 z 495 kombinací země × sekce nemá jedinou dětskou otázku, takže dítě, které
  // si vybralo třeba Rakousko → Sport, dostalo otázky psané pro dospělé — přesně to, co se
  // opravovalo 2026-08-24, jen jinými dveřmi. Fond teď říká PRAVDU (klidně prázdno)
  // a volající to musí ošetřit; hráči se to řekne na startovní obrazovce.
  function bandPool(band){
    let pool = data.questions;
    if(band==="deti"){ pool = pool.filter(q=>q.kids); }
    else if(band==="starsi"){ pool = pool.filter(q=>!q.kids && (q.difficulty||1)<=2); }
    // Dospělí dřív brali „vše" — to dávalo smysl, dokud byly dětské otázky pilotní dávka
    // o dvanácti kusech. Po dorovnání dětské kategorie jich je 837 z 2806, takže by dospělému
    // vycházela skoro každá třetí otázka psaná pro osmileté. Catch-all větev (ne `band==="dospeli"`)
    // schválně: i při neznámé hodnotě pásma je správnější dětské otázky vynechat než přidat.
    else { pool = pool.filter(q=>!q.kids); }
    return pool;
  }
  // Vylosuje `limit` otázek tak, aby žádná neprozradila odpověď jiné z téže hry (zadání
  // „…kterou Karel IV. založil roku 1348" vedle otázky „Kdo založil univerzitu?"). Mapu
  // staví scripts/build-konflikty.js. Když se hra jinak nenaplní, odložené se doberou —
  // radši otázka s nápovědou než kratší hra.
  function bezKonfliktu(pool, limit){
    const K = (data && data.konflikty) || {};
    const out = [], odlozene = [], zakaz = new Set();
    for(const q of shuffle(pool)){
      if(out.length >= limit) break;
      if(zakaz.has(q.id)){ odlozene.push(q); continue; }
      out.push(q); (K[q.id]||[]).forEach(id => zakaz.add(id));
    }
    for(const q of odlozene){ if(out.length >= limit) break; out.push(q); }
    return out;
  }
  // Body za správnou odpověď. V párty hraje každý ve svém pásmu (viz buildPartyOrder), takže
  // absolutní obtížnost otázek není mezi hráči srovnatelná — dětská otázka má vždy difficulty 1
  // a dospělácká 3, takže by dítě mělo strop 100 bodů proti 300 u dospělého a nemohlo by vyhrát.
  // Proto má v párty každá správná odpověď stejnou cenu a soutěží se v počtu trefených otázek;
  // odstupňování obtížnosti zůstává sólu a škole, kde se hraje z jednoho fondu a nikdo se neporovnává.
  const PARTY_POINTS = 100;
  function qPoints(q){ return S.mode==="party" ? PARTY_POINTS : (q.difficulty||1)*100; }
  // Hvězdičky měří obtížnost uvnitř obecného fondu psaného pro dospělé. Na dětské otázky ta škála
  // neplatí — všech 837 jich má difficulty 1, takže hvězdička u nich byla vždycky jedna a stejná:
  // nenesla žádnou informaci a přitom budila dojem známky na společné škále („★ lehká" u otázky,
  // která není lehká otázka pro dospělé, ale otázka z jiného fondu). Proto štítek místo hvězdiček.
  // Odznak A–D u odpovězené dlaždice se mění na štítek („Správně" / „Tvůj tip"). U možností,
  // které hráč nevybral, se odznak sundá úplně — písmeno po odpovědi nenese žádnou informaci
  // a jen by dělalo šum. Text je statický, žádný vstup hráče, takže textContent stačí.
  function oznac(btn, text){
    const s = btn.querySelector("small");
    if(!s) return;
    if(text) s.textContent = text; else s.remove();
  }
  function diffHtml(q){
    if(q.kids) return `<span class="qz-diff qz-diff-kids" title="${T("Otázka z dětského fondu")}"><i>${T("Pro děti")}</i></span>`;
    const d = q.difficulty||1, lbl = T(DIFF_LABEL[d]||"Těžká");
    return `<span class="qz-diff" title="${T("Obtížnost: {lbl}", {lbl})}">${ICO_STAR_DIFF.repeat(d)}<i>${lbl}</i></span>`;
  }
  // nabídka „kolik otázek" — pevné kotvy 10/15/20, jen pokud se do fondu vejdou;
  // je-li fond menší než nejmenší kotva, nabídne se aspoň celý fond
  // Párty: každý hráč dostane `totalRounds` otázek ze SVÉHO pásma (buildPartyOrder drží
  // frontu na pásmo). Když je fond pásma menší než počet kol, fronta se domíchá znovu
  // a otázky se hráči zopakují. Sólo tenhle problém nemá — qLimitOptions nabídne jen počty,
  // které se do fondu vejdou. Párty má kola pevná (3/5/8), takže se to musí aspoň přiznat.
  // Pásma hráčů u stolu, která v tomhle výběru nemají ANI JEDNU otázku. Dřív to
  // `bandPool` zamaskoval fondem jiného pásma; bez toho by fronta obsahovala undefined
  // a hra by spadla na první otázce, tak se start rovnou zablokuje.
  function prazdnaPasmaParty(){
    return [...new Set(S.players.map(p => p.band || "dospeli"))].filter(b => !bandPool(b).length);
  }
  function partyPrazdnoNote(){
    const p = prazdnaPasmaParty();
    if(!p.length) return "";
    const jmena = p.map(b => `„${esc(BAND_NAMES[b]||b)}“`).join(" a ");
    return `<div class="qz-setnote">Pro ${p.length===1?"pásmo":"pásma"} ${jmena} tu u téhle volby ` +
           `${p.length===1?"není":"nejsou"} žádné otázky. Přidej téma nebo zemi, nebo hráči přepni pásmo.</div>`;
  }
  // Vybraná země a téma nemusí mít v hráčově pásmu ani jednu otázku (203 z 495 kombinací
  // nemá dětskou). Dřív to appka schovala tím, že podstrčila fond jiného pásma; teď to
  // řekne a nabídne cestu ven — start je do té doby zablokovaný (viz bandPool).
  function prazdnoNote(total){
    if(total || !S.bandTouched) return "";
    return `<p class="qz-setnote">Pro pásmo „${esc(BAND_NAMES[S.band]||S.band)}“ tu nemáme ani jednu otázku. ` +
           `Zkus jiné pásmo, přidej téma nebo zemi — drobečky nahoře tě vezmou zpátky.</p>`;
  }
  function partyOpakovaniNote(){
    if(!data || !data.questions) return "";
    const pasma = [...new Set(S.players.map(p => p.band || "dospeli"))];
    const tesna = pasma.map(b => ({ b, n: bandPool(b).length })).filter(x => x.n < S.totalRounds);
    if(!tesna.length) return "";
    const t = tesna.sort((a,b)=>a.n-b.n)[0];
    return `<div class="qz-setnote">Pásmo „${esc(BAND_NAMES[t.b]||t.b)}“ má u téhle volby jen ${t.n} ${plur(t.n,"otázku","otázky","otázek")} — ` +
           `v ${S.totalRounds} kolech se některé zopakují. Kratší hra nebo víc zemí to spraví.</div>`;
  }
  function qLimitOptions(total){
    const opts = [10,15,20].filter(n => n <= total).map(n => ({label:n+" otázek", n}));
    if(!opts.length) opts.push({label:total+" "+plur(total,"otázka","otázky","otázek"), n: total});
    return opts;
  }
  const MODE_LABEL = { solo:"Sólo", party:"Párty", school:"Škola" };
  function beginPick(mode){ S.pickMode=mode; S.sel={}; showHomeBtn(true); renderContinentPick(); }
  // `section` má tři podoby: null nebo „__all__" (vše), pole vybraných, nebo jeden název.
  // `vse` je popisek pro první případ — drobečková lišta chce úsporné „Vše", seznam
  // rozehraných her potřebuje větu, ze které je poznat, že jde o téma.
  function sectionLabel(s, vse){
    if(!s || s==="__all__") return vse || "Vše";
    if(Array.isArray(s)) return s.length===1 ? (SECTION_LABEL[s[0]]||s[0]) : s.length+" "+plur(s.length,"téma","témata","témat");
    return SECTION_LABEL[s]||s;
  }
  function selSectionLabel(){ return sectionLabel(S.sel&&S.sel.section); }
  function contsLabel(){
    const contsArr = (S.sel && S.sel.conts) || [];
    const contNames = contsArr.map(id => { const c = CONTINENTS.find(x=>x.id===id); return c ? c.name : id; });
    return contsArr.length === 1 ? contNames[0] : contsArr.length + " " + plur(contsArr.length, "kontinent", "kontinenty", "kontinentů");
  }
  function pickHeadHtml(steps){
    const modeTag = MODE_LABEL[S.pickMode] ? `<span class="qz-mode-tag">${MODE_LABEL[S.pickMode]}</span>` : "";
    const crumbs = steps.map((s,i) => s.fn
      ? `<button type="button" class="qz-crumb" data-ci="${i}">${esc(s.label)}</button>`
      : `<b>${esc(s.label)}</b>`
    ).join(' <span class="qz-crumb-sep">›</span> ');
    return `<div class="qz-pickhead"><button class="qz-back" id="qz-back">${handArrowSvg(true)} Zpět</button>
      ${modeTag}
      <div class="qz-crumbs" id="qz-crumbs">${crumbs}</div></div>`;
  }
  function bindPickHead(steps){
    document.querySelectorAll("#qz-crumbs [data-ci]").forEach(btn => {
      const s = steps[+btn.dataset.ci];
      if(s && s.fn) btn.addEventListener("click", s.fn);
    });
    positionPickHead();
  }
  // Host (avatar+bublina) je ukotvený k celé šířce shellu (position:absolute), zatímco
  // obsah obrazovky žije ve vystředěném sloupci #qz-body — na širokém plátně (nad 980px)
  // se tak jejich levé okraje rozjedou. Lišta „zpět / TAG / drobečky" je proto taky
  // ukotvená k shellu (viz CSS) a sem se jí podle SKUTEČNÉHO rozměru bubliny (mění se
  // text od textu) dopočítá left/top, aby seděla přesně pod ní, ne pod avatarem.
  function positionPickHead(){
    const head = document.querySelector(".qz-pickhead");
    const bubble = document.getElementById("qz-host-bubble");
    const hostEl = document.getElementById("qz-host");
    const shellEl = document.getElementById("qz-shell");
    if(!head || !bubble || !hostEl || !shellEl) return;
    // pod 768px se bublina schovává (viz CSS) a má nulový rozměr — pak se ukotví
    // pod celého hostitele (avatar), ne pod bublinu, která tam fakticky není
    const bubbleVisible = getComputedStyle(bubble).display !== "none";
    const ref = bubbleVisible ? bubble.getBoundingClientRect() : hostEl.getBoundingClientRect();
    const shellRect = shellEl.getBoundingClientRect();
    head.style.left = Math.round(ref.left - shellRect.left) + "px";
    head.style.top = Math.round(ref.bottom - shellRect.top + 24) + "px";
  }
  window.addEventListener("resize", positionPickHead);
  // ZABLOKOVANÁ HLAVNÍ AKCE MUSÍ ŘÍCT, CO JÍ CHYBÍ (2026-09-07, po hlášce hráče
  // „proč nefunguje tlačítko Pokračuj?"). Tlačítko bylo `disabled`, protože nebyla
  // vybraná země — jenže to appka nikde neřekla: hráč klikne, nic se nestane a nikde
  // není proč. Ztlumení na 38 % opacity to nezachrání, protože pořád vypadá jako
  // tlačítko. Týkalo se to VŠECH čtyř výběrových obrazovek stejně.
  // `aria-live` je tu schválně: odečítač jinak o důvodu neřekne vůbec nic.
  function hintAkce(btn, text){
    if(!btn || !btn.parentNode) return;
    let h = btn.parentNode.querySelector(".qz-actionhint");
    if(text){
      if(!h){
        h = document.createElement("p");
        h.className = "qz-actionhint";
        h.setAttribute("aria-live", "polite");
        btn.parentNode.insertBefore(h, btn);
      }
      if(h.textContent !== text) h.textContent = text;
    } else if(h) h.remove();
  }

  function tileHtml(o){ // {ic,img,t,sub,soon,attr,selectable,sel}
    const soon = o.soon ? " soon" : "";
    const sel = o.sel ? " sel" : "";
    const icInner = o.img
      ? `<img class="ic-img" src="${male(o.img)}" alt="" onerror="this.style.display='none';this.nextElementSibling.style.display='flex'"><span class="ic-fb" style="display:none">${o.ic}</span>`
      : o.ic;
    const check = o.selectable ? `<span class="qz-tile-check">${checkSvg()}</span>` : "";
    return `<button class="qz-tile${soon}${sel}" ${o.attr||""} ${o.soon?"disabled":""}>
      ${o.soon?`<span class="qz-tbadge">Brzy</span>`:""}
      <span class="qz-tile-ic">${icInner}${check}</span>
      <span class="qz-tile-t">${esc(o.t)}</span>
      ${o.sub?`<span class="qz-tile-sub">${esc(o.sub)}</span>`:""}</button>`;
  }

  function renderContinentPick(){
    // Obrazovka nabízí i Česko a Celý svět, takže nadpis je otázka „Kam se vydáme?",
    // ne pokyn „Vyber kontinent" (ten na dvě z osmi dlaždic nesedí). Bublina ho neopakuje.
    say("Zavři oči a dloubni do mapy… nebo si vyber poctivě.");
    document.getElementById("qz-shell").style.transform="";
    const availConts = CONTINENTS.filter(c => contHasQuestions(c.id));
    const tiles = CONTINENTS.map(c => {
      const has = contHasQuestions(c.id);
      const n = countriesInCont(c.id).filter(cc=>pocetProCc(cc)>0).length;
      return tileHtml({ ic:c.emoji, img:`assets/cont-${c.id}.jpg`, t:c.name, sub: has ? (n+" "+plur(n,"země","země","zemí")) : "Připravujeme",
        soon:!has, selectable:true, attr:`data-cont="${c.id}"` });
    }).join("");
    const worldN = availConts.reduce((sum,c)=> sum + countriesInCont(c.id).filter(cc=>pocetProCc(cc)>0).length, 0);
    const worldTile = tileHtml({ ic:"🌍", img:"assets/cont-world.jpg", t:"Celý svět", selectable:true,
      sub: worldN+" "+plur(worldN,"země","země","zemí"), attr:`data-cont="__all__"` });
    // Zkratka na domácí zemi. Česko má 964 otázek z 3 742, tedy zdaleka největší fond —
    // je to nejčastější volba a proklikávat se k ní přes Evropu je cesta navíc.
    // Dlaždice není kontinent, proto `data-jump` a vlastní obsluha: mezi `data-cont`
    // by ji vzala logika vícenásobného výběru, kam nepatří (jde o hotové rozhodnutí).
    const czN = pocetProCc("cz");
    // VLASTNÍ ilustrace, ne `country-cz.jpg`. To je vlajka a mezi malovanými scénami
    // sousedních dlaždic vyčnívala jako cizí těleso; vlajka zůstává tam, kam patří —
    // do výběru zemí a do razítka u nadpisu (flagStamp).
    const czTile = czN ? tileHtml({ ic:COUNTRY_FLAG["cz"]||"🏳️", img:"assets/jump-cz.jpg", t:"Česko",
      selectable:true, sub: czN+" "+plur(czN,"otázka","otázky","otázek"), attr:`data-jump="cz"` }) : "";
    const steps = [{label:"Vyber destinaci"}];
    body.innerHTML = `<div class="qz-screen qz-pick">
      ${pickHeadHtml(steps)}
      <h2>Kam se vydáme?</h2>
      <!-- Návod k obrazovce stojí POD nadpisem, ne nad tlačítkem dole (přání hráče
           2026-09-08). Je proto natrvalo vykreslený a nemizí po výběru: kdyby blikal,
           skočila by při prvním kliknutí celá mřížka dlaždic o dva řádky nahoru. Tím
           přestal být hláškou u zablokované akce, takže všechny tři výběrové obrazovky
           (kontinent, země, téma) mají .qz-pickhint a hintAkce() volá už jen sólo start,
           kde tlačítko čeká na dvě různé volby — hlídají to kontroly v test:offline.
           POZOR: tenhle komentář je uvnitř template literalu, takže v něm nesmí být
           zpětný apostrof. Jeden tu byl a utnul řetězec — appka se nevykreslila vůbec. -->
      <p class="qz-pickhint">Vyber jeden nebo víc kontinentů — nebo rovnou Česko či celý svět.</p>
      <div class="qz-tiles">${worldTile}${czTile}${tiles}</div>
      <div class="qz-sec-confirm"><button class="qz-btn-start" id="qz-cont-start" disabled>Pokračuj ${handArrowSvg(false)}</button></div>
    </div>`;
    body.querySelector("#qz-back").addEventListener("click", renderModePick);
    bindPickHead(steps);
    const selected = new Set();
    const startBtn = body.querySelector("#qz-cont-start");
    // Stejně jako "Celý svět": klik je kompletní rozhodnutí, takže se nečeká na Pokračuj.
    // Přeskakuje se JEN výběr země, ne témat. `S.sel.conts` musí zůstat naplněné, jinak by
    // drobečky i Zpět na obrazovce témat neměly kam vést (contsLabel() a backToCountry
    // v renderSectionPick z něj čtou).
    body.querySelector(".qz-tile[data-jump='cz']")?.addEventListener("click", async (e) => {
      const b = e.currentTarget;
      selected.clear();
      body.querySelectorAll(".qz-tile.sel").forEach(t=>t.classList.remove("sel"));
      b.classList.add("sel");
      S.sel = S.sel || {}; S.sel.conts = ["europe"];
      await selectCountries(["cz"]);
      renderSectionPick();
    });
    const goNext = () => {
      if(!selected.size) return;
      const conts = selected.has("__all__") ? availConts.map(c=>c.id) : [...selected];
      renderCountryPick(conts);
    };
    body.querySelectorAll(".qz-tile[data-cont]:not(.soon)").forEach(b => {
      b.addEventListener("click", () => {
        const cont = b.dataset.cont;
        if(cont === "__all__"){
          if(selected.has("__all__")){ selected.clear(); b.classList.remove("sel"); startBtn.disabled = true; return; }
          // "Celý svět" nejde kombinovat s ničím jiným — klik je kompletní rozhodnutí,
          // takže rovnou pokračuje dál, bez čekání na tlačítko Pokračuj
          selected.clear(); body.querySelectorAll(".qz-tile.sel").forEach(t=>t.classList.remove("sel")); selected.add("__all__"); b.classList.add("sel");
          goNext();
          return;
        } else {
          if(selected.has("__all__")){ selected.delete("__all__"); body.querySelector(".qz-tile[data-cont='__all__']")?.classList.remove("sel"); }
          if(selected.has(cont)){ selected.delete(cont); b.classList.remove("sel"); }
          else { selected.add(cont); b.classList.add("sel"); }
        }
        startBtn.disabled = selected.size === 0;
      });
    });
    startBtn.addEventListener("click", goNext);
  }

  function renderCountryPick(conts){
    const contsArr = Array.isArray(conts) ? conts : [conts];
    S.sel = S.sel || {}; S.sel.conts = contsArr;
    const contLabel = contsLabel();
    say("Kontinent padl. Kterou zemí to prošlápneme?");
    document.getElementById("qz-shell").style.transform="";
    const ccList = contsArr.flatMap(cont => countriesInCont(cont));
    const hasSome = ccList.some(cc => pocetProCc(cc) > 0);
    const ccWithQ = ccList.filter(cc => pocetProCc(cc) > 0);
    const allTotal = ccWithQ.reduce((sum,cc) => sum + pocetProCc(cc), 0);
    const allCcTile = hasSomeTile => hasSomeTile ? tileHtml({ ic:"🌍", img:"assets/country-all.jpg", t:"Všechny země", selectable:true,
      sub: allTotal+" "+plur(allTotal,"otázka","otázky","otázek"), attr:`data-cc="__all__"` }) : "";
    const tiles = ccList.length ? ccList.map(cc => {
      const n = pocetProCc(cc);
      return tileHtml({ ic:COUNTRY_FLAG[cc]||"🏳️", img:`assets/country-${cc}.jpg`, t:COUNTRY_BY_CC[cc]||cc,
        sub: n ? (n+" "+plur(n,"otázka","otázky","otázek")) : "Brzy otázky",
        soon:!n, selectable:true, attr:`data-cc="${cc}"` });
    }).join("") : `<div class="qz-pick-empty">Tady zatím žádné země nejsou — brzy.</div>`;
    const steps = [{label:contLabel, fn:renderContinentPick}, {label:"Země"}];
    body.innerHTML = `<div class="qz-screen qz-pick">
      ${pickHeadHtml(steps)}
      <h2>${esc(contLabel)} | Vyber země</h2>
      <!-- Návod pod nadpisem, ne nad tlačítkem dole — stejně jako u výběru kontinentu.
           Vykresluje se jen když je z čeho vybírat; u prázdného kontinentu by radil
           klepnout na zemi, která tam žádná není. -->
      ${hasSome ? `<p class="qz-pickhint">Klepni na zemi, kterou chceš hrát — můžeš jich vybrat víc.</p>` : ""}
      <!-- qz-tiles-cc: jediná mřížka v appce, která má desítky dlaždic (56 zemí).
           Na širokém monitoru se kvůli tomu rozšiřuje víc než ostatní obrazovky. -->
      <div class="qz-tiles qz-tiles-cc">${allCcTile(hasSome)}${tiles}</div>
      ${hasSome ? `<div class="qz-sec-confirm"><button class="qz-btn-start" id="qz-cc-start" disabled>Pokračuj ${handArrowSvg(false)}</button></div>` : ""}
    </div>`;
    body.querySelector("#qz-back").addEventListener("click", renderContinentPick);
    bindPickHead(steps);
    const selected = new Set();
    const startBtn = body.querySelector("#qz-cc-start");
    const goNext = async () => {
      if(!selected.size) return;
      const ccs = selected.has("__all__") ? ccWithQ : [...selected];
      await selectCountries(ccs);
      renderSectionPick();
    };
    body.querySelectorAll(".qz-tile[data-cc]:not(.soon)").forEach(b => {
      b.addEventListener("click", () => {
        const cc = b.dataset.cc;
        if(cc === "__all__"){
          if(selected.has("__all__")){ selected.clear(); b.classList.remove("sel"); if(startBtn) startBtn.disabled = true; return; }
          // "Všechny země" nejde kombinovat s ničím jiným — klik je kompletní rozhodnutí,
          // takže rovnou pokračuje dál, bez čekání na tlačítko Pokračuj
          selected.clear(); body.querySelectorAll(".qz-tile.sel").forEach(t=>t.classList.remove("sel")); selected.add("__all__"); b.classList.add("sel");
          goNext();
          return;
        } else {
          if(selected.has("__all__")){ selected.delete("__all__"); body.querySelector(".qz-tile[data-cc='__all__']")?.classList.remove("sel"); }
          if(selected.has(cc)){ selected.delete(cc); b.classList.remove("sel"); }
          else { selected.add(cc); b.classList.add("sel"); }
        }
        if(startBtn) startBtn.disabled = selected.size === 0;
      });
    });
    if(startBtn) startBtn.addEventListener("click", goNext);
  }

  function renderSectionPick(){
    const cc = S.sel.ccs || S.sel.cc;
    say(`${COUNTRY}, výborná volba! Na co máš dnes chuť?`);
    document.getElementById("qz-shell").style.transform="";
    const all = qsForCc(cc);
    const bySec = {}; for(const q of all){ const s=q.section||"—"; (bySec[s]=bySec[s]||[]).push(q); }
    const secTiles = SECTION_ORDER.map(s => {
      const n = (bySec[s]||[]).length;
      return tileHtml({ ic:SECTION_EMOJI[s]||"•", img:`assets/section-${SECTION_SLUG[s]||"x"}.jpg`, t:SECTION_LABEL[s]||s,
        sub: n ? (n+" "+plur(n,"otázka","otázky","otázek")) : "—",
        soon:!n, selectable:true, attr:`data-sec="${esc(s)}"` });
    }).join("");
    const allTile = tileHtml({ ic:"🎲", img:"assets/section-vse.jpg", t:"Vybrat vše", selectable:true,
      sub: all.length+" "+plur(all.length,"otázka","otázky","otázek"), attr:`data-sec="__all__"` });
    const backToCountry = () => renderCountryPick(S.sel.conts || [S.sel.cont]);
    const steps = [{label:contsLabel(), fn:renderContinentPick}, {label:COUNTRY, fn:backToCountry}, {label:"Téma"}];
    body.innerHTML = `<div class="qz-screen qz-pick">
      ${pickHeadHtml(steps)}
      <h2>${(S.sel&&S.sel.cc) ? flagStamp(S.sel.cc)+" " : ""}${esc(COUNTRY)} | Vyber témata</h2>
      <p class="qz-pickhint">Vyber téma — nebo Vybrat vše, ať se do toho zamíchá všechno.</p>
      <div class="qz-tiles qz-tiles-sec">${allTile}${secTiles}</div>
      <div class="qz-sec-confirm"><button class="qz-btn-start" id="qz-sec-start" disabled>Hrát ${handArrowSvg(false)}</button></div>
    </div>`;
    body.querySelector("#qz-back").addEventListener("click", backToCountry);
    bindPickHead(steps);
    const selected = new Set();
    const startBtn = body.querySelector("#qz-sec-start");
    function syncStart(){
      startBtn.disabled = selected.size === 0;
    }
    syncStart();
    const goNext = () => {
      if(!selected.size) return;
      S.sel.section = selected.has("__all__") ? "__all__" : [...selected];
      applyPool(); afterPick();
    };
    body.querySelectorAll(".qz-tile[data-sec]:not(.soon)").forEach(b => {
      b.addEventListener("click", () => {
        const sec = b.dataset.sec;
        if(sec === "__all__"){
          if(selected.has("__all__")){ selected.clear(); b.classList.remove("sel"); syncStart(); return; }
          // "Vybrat vše" nejde kombinovat s ničím jiným — klik je kompletní rozhodnutí,
          // takže rovnou pokračuje dál, bez čekání na tlačítko Hrát
          selected.clear(); body.querySelectorAll(".qz-tile.sel").forEach(t=>t.classList.remove("sel")); selected.add("__all__"); b.classList.add("sel");
          goNext();
          return;
        } else {
          if(selected.has("__all__")){ selected.delete("__all__"); body.querySelector(".qz-tile[data-sec='__all__']")?.classList.remove("sel"); }
          if(selected.has(sec)){ selected.delete(sec); b.classList.remove("sel"); }
          else { selected.add(sec); b.classList.add("sel"); }
        }
        syncStart();
      });
    });
    startBtn.addEventListener("click", goNext);
  }
  function afterPick(){
    S.bandTouched = false;   // nová volba tématu -> karty nemají ukazovat starou volbu jako už vybranou
    S.qLimitTouched = false; // nový fond otázek -> „kolik otázek" se přepočítá podle nové velikosti
    if(S.pickMode==="party") renderSetup();
    else if(S.pickMode==="school") renderSchoolStart();
    else renderStart();
  }

  // ---- škola / projektor ----
  function renderSchoolStart(){
    say("Nastav obtížnost a spusť to na plátno — třída už netrpělivě čeká!");
    document.getElementById("qz-shell").style.transform="";
    const _cLabel2=esc(COUNTRY);
    const backToCountry2 = () => renderCountryPick(S.sel.conts || [S.sel.cont]);
    const steps = [{label:contsLabel(), fn:renderContinentPick}, {label:_cLabel2, fn:backToCountry2}, {label:selSectionLabel(), fn:renderSectionPick}];
    const lvlPool = data.questions.filter(q => (q.difficulty||1) <= S.schoolLevel);
    const total = lvlPool.length ? lvlPool.length : data.questions.length;
    const qOpts = qLimitOptions(total);
    if(!S.qLimitTouched || !qOpts.some(o=>o.n===S.qLimit)) S.qLimit = qOpts[qOpts.length-1].n;
    body.innerHTML = `<div class="qz-screen qz-start">
      ${pickHeadHtml(steps)}
      <h2>Škola / projektor — ${flagStamp(S.sel&&S.sel.cc)} ${COUNTRY}</h2>
      <p>Velké otázky na plátno, celá třída hádá naráz — trocha vědění, hromada smíchu. Zvol obtížnost:</p>
      <div class="qz-bands">
        <button class="qz-chip${S.schoolLevel===1?" on":""}" data-lvl="1">★ Lehká</button>
        <button class="qz-chip${S.schoolLevel===2?" on":""}" data-lvl="2">★★ Střední</button>
        <button class="qz-chip${S.schoolLevel===3?" on":""}" data-lvl="3">★★★ Vše</button>
      </div>
      <div style="width:min(100%,460px);margin-top:18px">
        <div class="qz-fieldlabel">Kolik otázek?</div>
        <div class="qz-bands">
          ${qOpts.map(o=>`<button class="qz-chip${S.qLimit===o.n?" on":""}" data-qlimit="${o.n}">${esc(o.label)}</button>`).join("")}
        </div>
      </div>
      <button class="qz-go" id="qz-school-go" style="margin-top:20px">Promítnout ${handArrowSvg(false)}</button>
    </div>`;
    body.querySelector("#qz-back").addEventListener("click", renderSectionPick);
    bindPickHead(steps);
    body.querySelectorAll("[data-lvl]").forEach(b => b.addEventListener("click", () => { S.schoolLevel=+b.dataset.lvl; S.qLimitTouched=false; renderSchoolStart(); }));
    body.querySelectorAll("[data-qlimit]").forEach(b => b.addEventListener("click", () => { S.qLimit=+b.dataset.qlimit; S.qLimitTouched=true; renderSchoolStart(); }));
    body.querySelector("#qz-school-go").addEventListener("click", () => startSchool(S.schoolLevel));
  }
  function startSchool(level){
    S.mode="solo"; S.school=true;
    S.timer=0;   // viz startGame — časomíra z párty se sem nesmí přenést
    S.schoolLevel=level;   // ať „Hrát znovu" po škole spustí zase školu, ne sólo
    S.players=[{ name:"Třída", band:"deti", color:COLORS[1], score:0 }];
    S.turn=0;
    const filtered = data.questions.filter(q => (q.difficulty||1) <= level);
    const pool = filtered.length ? filtered : data.questions;
    const limit = Math.min(S.qLimit || pool.length, pool.length);
    S.order = bezKonfliktu(pool, limit);
    S.idx=0; S.log=[]; newSave();
    const shell=document.getElementById("qz-shell"); shell.classList.add("qz-school"); shell.style.transform="";
    renderQuestion();
  }
  if(closeBtn) closeBtn.addEventListener("click", close);

  function renderStart(){
    say("Kdo dnes sedá za volant výpravy? Řekni a hned vyrážíme!");
    const _cLabel=esc(COUNTRY);
    const backToCountry3 = () => renderCountryPick(S.sel.conts || [S.sel.cont]);
    const steps = [{label:contsLabel(), fn:renderContinentPick}, {label:_cLabel, fn:backToCountry3}, {label:selSectionLabel(), fn:renderSectionPick}];
    const total = bandPool(S.band).length;
    const qOpts = qLimitOptions(total);
    if(!S.qLimitTouched || !qOpts.some(o=>o.n===S.qLimit)) S.qLimit = qOpts[qOpts.length-1].n;
    body.innerHTML = `<div class="qz-screen qz-start">
      ${pickHeadHtml(steps)}
      <!-- Zemi i téma říkají drobečky o řádek výš, takže je nadpis neopakuje — dřív tu stálo
           „{země} | Sólo výprava", kde nová byla jen ta jedna informace o sólu. „Sólo jízda"
           navíc sedí s názvem dlaždice režimu (dřív „Sólo výprava", tedy dvě jména pro totéž).
           Pointu si schválně nechává až shrnutí dole — dva vtipy nad sebou se shodí.
           Razítko jen u jedné vybrané země: u „všech zemí" je S.sel.cc null (viz selectCountries),
           takže flagStamp skládal country-null.jpg a tahal zbytečné 404. -->
      <h2>${(S.sel&&S.sel.cc) ? flagStamp(S.sel.cc)+" " : ""}Oukej, vypravíme se na sólo jízdu. Jen ty a mapa.</h2>
      <!-- 560 px, ne 460: při 460 vyšly tři dlaždice po 141 px a do nich se obrázek
           s předepsanými 128 px nevešel — max-width 100 % ho srazil na 109 px, takže
           přestal být čtvercový a object-fit cover ho ořízl po stranách. Vypadalo to
           jako zmenšené a jinak ořezané dlaždice než ve zbytku appky. Při 560 px má
           dlaždice ~177 px a čtvercových 128 px se do ní vejde i s odsazením.
           POZOR: v tomhle komentáři nesmí být zpětné apostrofy — je uvnitř template
           literalu a ukončily by ho (CLAUDE.md 2026-09-03; právě jsem na to naletěl). -->
      <div style="width:min(100%,640px)">
        <div class="qz-fieldlabel">Kdo dnes hraje?</div>
        <div class="qz-tiles" style="grid-template-columns:repeat(3,minmax(0,1fr));max-width:100%">
          ${tileHtml({ic:"🧒", img:"assets/band-deti.jpg", t:"Děti", selectable:true, sel:S.bandTouched && S.band==="deti", attr:`data-band="deti"`})}
          ${tileHtml({ic:"🧑‍🎓", img:"assets/band-starsi.jpg", t:"Puberťáci", selectable:true, sel:S.bandTouched && S.band==="starsi", attr:`data-band="starsi"`})}
          ${tileHtml({ic:"🧑", img:"assets/band-dospeli.jpg", t:"Dospělí", selectable:true, sel:S.bandTouched && S.band==="dospeli", attr:`data-band="dospeli"`})}
        </div>
      </div>
      <div style="width:min(100%,460px);margin-top:18px">
        <div class="qz-fieldlabel">Na kolik otázek si troufáš?</div>
        <!-- Stejně jako u dlaždic pásma (S.bandTouched): S.qLimit má skrytou výchozí hodnotu
             (poslední/největší kotva), takže dokud hráč nesáhne na chip, nemá svítit jako vybraný. -->
        <div class="qz-bands" id="qz-qlimits">
          ${qOpts.map(o=>`<button class="qz-chip${(S.qLimitTouched && S.qLimit===o.n)?" on":""}" data-qlimit="${o.n}">${esc(o.label)}</button>`).join("")}
        </div>
      </div>
      <!-- Shrnutí obou voleb, ne nadpis: proto stojí až pod nimi a naskočí, teprve když hráč
           vybral pásmo i počet. Dřív viselo nad dlaždicemi a hlásilo počet i velikost fondu
           dřív, než si hráč cokoli zvolil — fond navíc podle skryté výchozí hodnoty S.band. -->
      ${prazdnoNote(total)}
      ${(S.bandTouched && S.qLimitTouched && total) ? `<p class="qz-start-sum">Losujeme ${S.qLimit} ${plur(S.qLimit,"otázku","otázky","otázek")} z ${total}. Po nich budeš buď chytřejší, nebo aspoň skromnější.</p>` : ""}
      <!-- Dokud hráč nesáhne na pásmo/počet, drží S.band a S.qLimit skryté výchozí hodnoty
           ("dospeli", poslední kotva) — bez disabled by klik rovnou na start tiše rozjel hru
           s výchozí volbou, aniž by hráč cokoli vybral. -->
      <button class="qz-go" id="qz-start-go" style="margin-top:20px"${(S.bandTouched && S.qLimitTouched && total)?"":" disabled"}>Jdeme na to ${handArrowSvg(false)}</button>
    </div>`;
    body.querySelector("#qz-back").addEventListener("click", renderSectionPick);
    bindPickHead(steps);
    // Klik na pásmo/počet dřív volal renderStart(), tedy body.innerHTML = … — tím se zahodily
    // a znovu vytvořily i <img> dlaždic, takže obrázky pásem viditelně problikly (dev server je
    // navíc posílá s `no-store`, takže se pokaždé stahovaly znovu, ~186 kB na klik). Nic z toho
    // se přitom nemění, takže se překresluje jen to, co na volbě opravdu závisí.
    function refreshStart(){
      const total = bandPool(S.band).length;
      const qOpts = qLimitOptions(total);
      if(!S.qLimitTouched || !qOpts.some(o=>o.n===S.qLimit)) S.qLimit = qOpts[qOpts.length-1].n;
      // dlaždice pásem — fajfku řídí CSS přes .sel, takže stačí přepnout třídu
      body.querySelectorAll(".qz-tile[data-band]").forEach(t =>
        t.classList.toggle("sel", S.bandTouched && t.dataset.band===S.band));
      // nabídka počtů se přestaví jen když se opravdu změnila, jinak se jen přehodí zvýraznění
      const wrap = body.querySelector("#qz-qlimits");
      const nows = [...wrap.querySelectorAll("[data-qlimit]")].map(b=>+b.dataset.qlimit);
      if(nows.length!==qOpts.length || nows.some((n,i)=>n!==qOpts[i].n)){
        wrap.innerHTML = qOpts.map(o=>`<button class="qz-chip${(S.qLimitTouched && S.qLimit===o.n)?" on":""}" data-qlimit="${o.n}">${esc(o.label)}</button>`).join("");
        bindQLimits();
      } else {
        wrap.querySelectorAll("[data-qlimit]").forEach(b => b.classList.toggle("on", S.qLimitTouched && +b.dataset.qlimit===S.qLimit));
      }
      // shrnutí voleb
      const go = body.querySelector("#qz-start-go");
      let sum = body.querySelector(".qz-start-sum");
      if(S.bandTouched && S.qLimitTouched && total){
        if(!sum){ sum=document.createElement("p"); sum.className="qz-start-sum"; go.parentNode.insertBefore(sum, go); }
        sum.textContent = `Losujeme ${S.qLimit} ${plur(S.qLimit,"otázku","otázky","otázek")} z ${total}. Po nich budeš buď chytřejší, nebo aspoň skromnější.`;
      } else if(sum){ sum.remove(); }
      // Prázdný fond pásma — hláška musí naskakovat i tady, ne jen při prvním vykreslení:
      // pásmo se přepíná právě přes refreshStart(), takže jinak by se ukázala jen náhodou.
      let prazd = body.querySelector(".qz-setnote");
      if(!total && S.bandTouched){
        if(!prazd){ prazd=document.createElement("p"); prazd.className="qz-setnote"; go.parentNode.insertBefore(prazd, go); }
        prazd.textContent = `Pro pásmo „${BAND_NAMES[S.band]||S.band}“ tu nemáme ani jednu otázku. ` +
                            `Zkus jiné pásmo, přidej téma nebo zemi — drobečky nahoře tě vezmou zpátky.`;
      } else if(prazd){ prazd.remove(); }
      go.disabled = !(S.bandTouched && S.qLimitTouched && total);
      // Sólo start má DVĚ podmínky, takže hláška musí říct, která z nich chybí —
      // „něco ještě vyber" by hráče nechalo hádat. Prázdný fond má vlastní vysvětlení
      // o pár řádků výš, tam se hint neplete.
      hintAkce(go, !total ? "" :
        !S.bandTouched ? "Vyber, kdo hraje — podle toho se losují otázky." :
        !S.qLimitTouched ? "Vyber, na kolik otázek si troufáš." : "");
    }
    function bindQLimits(){
      body.querySelectorAll("[data-qlimit]").forEach(b => b.addEventListener("click", () => {
        S.qLimit=+b.dataset.qlimit; S.qLimitTouched=true; refreshStart();
      }));
    }
    body.querySelectorAll(".qz-tile[data-band]").forEach(ch => ch.addEventListener("click", () => {
      S.band=ch.dataset.band; S.bandTouched=true;
      // Volba počtu se zahazuje jen tehdy, když se do fondu nového pásma nevejde. Dřív ji přepnutí
      // pásma rušilo vždycky, což bylo neškodné, dokud se podle S.qLimitTouched nic nezobrazovalo —
      // teď by to hráči po každé změně pásma schovalo shrnutí, které si už jednou vyklikal.
      if(!qLimitOptions(bandPool(S.band).length).some(o=>o.n===S.qLimit)) S.qLimitTouched=false;
      refreshStart();
    }));
    bindQLimits();
    // Jednou hned po vykreslení, ať hláška „vyber, kdo hraje" svítí od začátku.
    // Bez toho se ukázala až po prvním kliknutí — tedy nikdy tomu, kdo neví, kam kliknout.
    refreshStart();
    body.querySelector("#qz-start-go").addEventListener("click", startGame);
  }

  // ---- rychlá hra (2026-10-07) ----
  // Pásmo rychlé hry = poslední pásmo sóla. Klíč je zvlášť (ne celý stav), ať ho nepřepíše
  // párty ani škola — ty mají pásmo u hráče, resp. vlastní úroveň.
  const RYCHLA_KEY = "zk_rychla_pasmo";
  const RYCHLA_ZEMI = 10, RYCHLA_OTAZEK = 10;
  function rychlaPasmo(){
    try { const b = localStorage.getItem(RYCHLA_KEY); if(BAND_NAMES[b]) return b; } catch(e){}
    return "dospeli";
  }
  function ulozRychlePasmo(b){ try { localStorage.setItem(RYCHLA_KEY, b); } catch(e){} }
  // Stahuje se jen RYCHLA_ZEMI náhodných zemí, ne celý fond (55 souborů, ~5 MB) — jinak by
  // „rychlá“ hra na mobilních datech čekala déle než ruční výběr jedné země. Každá země
  // má v každém pásmu aspoň 12 otázek (podlaha fondu), takže deset zemí stačí vždycky.
  async function rychlaHra(btn){
    // U karty se přepíše jen nadpis (.t), jinak by zmizel obrázek i volba pásma.
    // Karta je div, `disabled` ji nezablokuje — dvojklik by hru rozjel dvakrát.
    if(btn && btn.dataset.busy) return;
    if(btn){ btn.dataset.busy = "1"; btn.disabled = true; (btn.querySelector(".t") || btn).textContent = T("Chystám otázky…"); }
    if(window.ZKKviz && ZKKviz.aktivni) return rychlaHraKviz();
    const ccs = shuffle(Object.keys(COUNTRY_BY_CC).filter(cc => pocetProCc(cc) > 0)).slice(0, RYCHLA_ZEMI);
    S.pickMode = "solo";
    S.sel = { conts: [...new Set(ccs.map(cc => COUNTRY_CONT[cc]))], section: "__all__" };
    await selectCountries(ccs);
    S.sel.section = "__all__";
    applyPool();
    S.band = rychlaPasmo(); S.bandTouched = true;
    S.qLimit = RYCHLA_OTAZEK; S.qLimitTouched = true;
    showHomeBtn(true);
    S.rychlaStart = true;
    startGame();
  }

  // RYCHLÁ HRA V REŽIMU ŽIVÉHO KVÍZU (2026-11-09). Hráč: kdo přijde v úterý, nemá si co
  // zahrát. Otázky NEJSOU z data/questions (ta na webu v režimu kvízu nejsou), ale ze
  // zmrazeného výběru ~500 otázek data/rychla-hra.json, který server z kvízu vynechává
  // (scripts/build-rychla-hra.js). Bez dětských otázek, takže pásmo „dospělí“ bere všechny.
  // Hráč, který hraje víckrát, dostává nejdřív otázky, které ještě neviděl.
  const RYCHLA_VIDENE = "zk_rychla_videne";
  async function rychlaHraKviz(){
    // Jiný jazyk než čeština: otázky z data/rychla-hra.{lang}.json (stejný formát), a když
    // soubor chybí, česká verze. Výběr se drží podle jazyka, ať přepnutí natáhne nový.
    if(!data.rychla || data.rychlaLang !== jazyk()){
      const l = jazyk();
      const cesky = () => fetch("data/rychla-hra.json").then(r=>r.ok?r.json():[]).catch(()=>[]);
      data.rychla = l === "cs" ? await cesky()
        : await fetch("data/rychla-hra." + l + ".json").then(r=>r.ok?r.json():Promise.reject()).catch(cesky);
      data.rychlaLang = l;
    }
    await zajistiFondy();
    if(!data.konflikty) data.konflikty = await fetch("data/konflikty.json").then(r=>r.ok?r.json():{}).catch(()=>({}));
    let videne = [];
    try { videne = JSON.parse(localStorage.getItem(RYCHLA_VIDENE) || "[]"); } catch(e){}
    const v = new Set(videne);
    let pool = data.rychla.filter(q => !v.has(q.id));
    if(pool.length < RYCHLA_OTAZEK){ pool = data.rychla; videne = []; }   // vše viděno → nové kolo
    if(!pool.length) return close();
    data.questions = pool; data.cardsById = {};
    COUNTRY = T("Celý svět"); FLAG = "";
    S.pickMode = "solo"; S.sel = { section: "__all__" };
    S.band = "dospeli"; S.bandTouched = true;
    S.qLimit = RYCHLA_OTAZEK; S.qLimitTouched = true;
    // V denní desítce (2026-12-17) vypadá rychlá hra jako desítka: bez hostitele a křížku nahoře,
    // domů vede domeček v liště (hráč: „proč je tam pořád ta horní lišta… to už jsme přece řešili“).
    const denni = window.ZKKviz && ZKKviz.denni && ZKKviz.denni();
    document.getElementById("qz-shell").classList.toggle("dn-rychlahra", !!denni);
    showHomeBtn(!denni);
    S.rychlaStart = true;
    startGame();
    try { localStorage.setItem(RYCHLA_VIDENE, JSON.stringify(videne.concat(S.order.map(q => q.id)))); } catch(e){}
  }

  // ---- výzva kamarádovi (2026-10-13) ----
  // Hráč: „na této stránce by měla být možnost poslat někomu, abychom se poměřili“.
  // Celé to jede BEZ SERVERU: odkaz nese seznam otázek, počet správných odpovědí
  // vyzyvatele, jeho (nepovinné) jméno a pásmo. Kamarád dostane přesně tytéž otázky ve
  // stejném pořadí a na konci uvidí srovnání. Opačným směrem výsledek nedojde — na to
  // je online Turnaj pro partu; tady odpověď kamarád pošle zpátky jako novou výzvu.
  function b64url(s){ return btoa(unescape(encodeURIComponent(s))).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,""); }
  function zB64url(s){ s = s.replace(/-/g,"+").replace(/_/g,"/"); while(s.length % 4) s += "="; return decodeURIComponent(escape(atob(s))); }
  function kodVyzvy(ids, spravne, jmeno, band){
    return b64url(JSON.stringify({ v:1, q:ids, s:spravne, n:jmeno||"", b:band }));
  }
  // Odkaz může kdokoli přepsat, takže se nic z něj nebere naslepo: id jen v povoleném tvaru,
  // skóre ořezané do počtu otázek, jméno zkrácené (a při vykreslení escapované).
  function dekodujVyzvu(kod){
    try {
      const v = JSON.parse(zB64url(String(kod)));
      if(!v || !Array.isArray(v.q)) return null;
      const q = v.q.filter(id => typeof id === "string" && /^[a-z0-9-]+$/.test(id)).slice(0, 50);
      if(!q.length) return null;
      return { q, s:Math.max(0, Math.min(q.length, Math.floor(Number(v.s)) || 0)),
               n:String(v.n || "").trim().slice(0, 20), b:BAND_NAMES[v.b] ? v.b : "dospeli" };
    } catch(e){ return null; }
  }
  function kdoVyzval(v){ return v && v.n ? velke(v.n) : "Kamarád"; }

  async function otevriVyzvu(kod){
    // Parametr z adresy pryč hned: „Domů“ a obnovení stránky nesmí výzvu spouštět znovu.
    try { history.replaceState(null, "", location.pathname); } catch(e){}
    const v = dekodujVyzvu(kod);
    if(!v){ renderModePick(); say("Tenhle odkaz na výzvu je poškozený. Zahraj si aspoň rychlou hru!"); return; }
    const ccs = [...new Set(v.q.map(id => id.split("-")[0]).filter(cc => COUNTRY_BY_CC[cc]))];
    S.pickMode = "solo";
    S.sel = { conts:[...new Set(ccs.map(cc => COUNTRY_CONT[cc]))], section:"__all__" };
    await selectCountries(ccs);
    S.sel.section = "__all__";
    applyPool();
    // Otázka, která mezitím z fondu zmizela (nebo ještě nemá ilustraci), se prostě vynechá.
    const podleId = {};
    ccs.forEach(cc => (data.qByCc[cc] || []).forEach(q => { podleId[q.id] = q; }));
    const order = v.q.map(id => podleId[id]).filter(Boolean);
    if(!order.length){ renderModePick(); say("Otázky z téhle výzvy už ve hře nejsou. Zkus rychlou hru!"); return; }
    const kdo = kdoVyzval(v);
    say(kdo + " tě vyzývá na souboj. Tak ukaž, co umíš!");
    body.innerHTML = `<div class="qz-screen qz-end qz-vyzvaintro">
      <img class="qz-endimg" src="assets/end-solo.jpg" alt="" onerror="this.style.display='none'">
      <h2>${esc(kdo)} tě vyzývá!</h2>
      <p class="qz-vyzvatext">Dostaneš ${order.length} ${plur(order.length,"stejnou otázku","stejné otázky","stejných otázek")} ve stejném pořadí.
        Laťka je <b>${v.s}&nbsp;z&nbsp;${v.q.length}</b> správně.</p>
      <div class="qz-vyzvaform" id="qz-vyzvaprof"></div>
      <div class="qz-endrow">
        <button class="qz-go" id="qz-vyzvago">Přijmout výzvu ${handArrowSvg(false)}</button>
        <button class="qz-chip" id="qz-home">Domů ${handArrowSvg(false)}</button>
      </div>
    </div>`;
    const zahraj = () => {
      S.band = v.b; S.bandTouched = true; S.qLimit = order.length;
      S.vyzvaStart = { n:v.n, s:v.s, total:v.q.length };
      S.pevnePoradi = order;
      startGame();
    };
    // Výzva se přijímá jen s profilem (hráč 2026-10-13: „chci, aby ho to nutilo si jej
    // založit“). Profil se zakládá přímo tady, nikam se neodchází.
    profilVeVyzve(body.querySelector("#qz-vyzvaprof"), body.querySelector("#qz-vyzvago"), () => zahraj());
    body.querySelector("#qz-home").addEventListener("click", close);
  }

  // Profil pro výzvu PŘÍMO NA MÍSTĚ (hráč 2026-10-13: „nechci nikam odcházet“). Přihlášený
  // vidí jen „Pod přezdívkou X“; ostatní vyplní přezdívku a PIN — nová přezdívka založí
  // profil, existující přihlásí (ZKOnline.zalozNeboPrihlas). `btn` je hlavní akce obrazovky:
  // dokud formulář není vyplněný, je zablokovaná. `hotovo(nick, gesto)` — `gesto` říká, že
  // se volá přímo z kliknutí (navigator.share po čekání na síť prohlížeč odmítne).
  function profilVeVyzve(el, btn, hotovo){
    const O = window.ZKOnline;
    if(!O || !O.kdoJsem || !O.zalozNeboPrihlas){ btn.addEventListener("click", () => hotovo("", true)); return; }
    let nick = null;
    btn.disabled = true;
    const prihlasen = n => {
      nick = n; btn.disabled = false;
      el.innerHTML = `<p class="qz-vyzvatiche">Pod přezdívkou <b>${esc(n)}</b></p>`;
    };
    btn.addEventListener("click", () => {
      if(nick) return hotovo(nick, true);
      const n = el.querySelector("#qz-vpnick").value.trim(), p = el.querySelector("#qz-vppin").value.trim();
      const chyba = el.querySelector(".qz-vyzvachyba");
      btn.disabled = true; chyba.textContent = "";
      O.zalozNeboPrihlas(n, p).then(r => {
        if(!el.isConnected) return;
        if(r.error){ chyba.textContent = velke(r.error); btn.disabled = false; return; }
        prihlasen(r.nick); hotovo(r.nick, false);
      });
    });
    O.kdoJsem().then(n => {
      if(!el.isConnected) return;
      if(n) return prihlasen(n);
      el.innerHTML = `<div class="qz-vyzvapole">
          <input class="qz-pname-in" id="qz-vpnick" maxlength="20" autocomplete="username" aria-label="Přezdívka" placeholder="Přezdívka">
          <input class="qz-pname-in" id="qz-vppin" type="password" inputmode="numeric" maxlength="8" autocomplete="current-password" aria-label="PIN" placeholder="PIN (4 až 8 číslic)">
        </div>
        <label class="qz-vyzvasouhlas"><input type="checkbox" id="qz-vpok"> Je mi aspoň 13 let a souhlasím s <a href="/podminky" target="_blank" rel="noopener">Podmínkami použití</a>.</label>
        <p class="qz-vyzvatiche">Nová přezdívka založí profil, známá tě přihlásí.</p>
        <p class="qz-vyzvachyba" role="alert"></p>`;
      const stav = () => {
        btn.disabled = !(el.querySelector("#qz-vpnick").value.trim() && /^[0-9]{4,8}$/.test(el.querySelector("#qz-vppin").value.trim()) && el.querySelector("#qz-vpok").checked);
      };
      el.querySelectorAll("input").forEach(i => i.addEventListener("input", stav));
      el.querySelector("#qz-vpok").addEventListener("change", stav);
    });
  }

  // Sdílení stejně jako u Turnaje pro partu: na telefonu systémový dialog (WhatsApp, SMS…),
  // na počítači tlačítka. Nic se neposílá z našeho serveru.
  // `bezGesta`: volá se po přihlášení, tedy ne přímo z kliknutí — navigator.share by prohlížeč
  // odmítl, takže se na telefonu nabídne tlačítko, které sdílí až na další klepnutí.
  function posliVyzvu(kde, jmeno, spravne, bezGesta){
    const url = location.origin + "/hra?vyzva=" + kodVyzvy(S.order.map(q => q.id), spravne, jmeno, S.band);
    const n = S.order.length;
    const text = (jmeno ? velke(jmeno) + ": " : "") + `Mám ${spravne} z ${n} v Cestokvízu. Dáš víc? Stejné otázky na tebe čekají tady:`;
    const dotyk = window.matchMedia && window.matchMedia("(pointer: coarse)").matches;
    if(dotyk && navigator.share){
      if(!bezGesta){ navigator.share({ title:"Cestokvíz", text, url }).catch(() => {}); return; }
      kde.innerHTML = `<div class="zk-psharebox"><button type="button" class="qz-chip" id="qz-vyzvasdil">Sdílet výzvu</button></div>`;
      kde.querySelector("#qz-vyzvasdil").addEventListener("click", () => navigator.share({ title:"Cestokvíz", text, url }).catch(() => {}));
      return;
    }
    const zprava = text + "\n\n" + url;
    kde.innerHTML = `<div class="zk-psharebox">
        <a class="qz-chip" href="mailto:?subject=${encodeURIComponent("Výzva v Cestokvízu")}&amp;body=${encodeURIComponent(zprava)}">E-mailem</a>
        <a class="qz-chip" href="https://wa.me/?text=${encodeURIComponent(zprava)}" target="_blank" rel="noopener">WhatsApp</a>
        <button type="button" class="qz-chip" id="qz-vyzvacopy">Zkopírovat odkaz</button>
      </div>`;
    const kopie = kde.querySelector("#qz-vyzvacopy");
    kopie.addEventListener("click", () => {
      if(navigator.clipboard) navigator.clipboard.writeText(url).then(() => { kopie.textContent = "Zkopírováno"; }, () => {});
    });
  }

  function startGame(){
    S.mode="solo";
    // Rychlá hra se pozná podle příznaku z rychlaHra(); ruční start ho shodí. „Hrát znovu“
    // pak u rychlé hry losuje nové země, u ruční výpravy zopakuje tutéž volbu.
    S.rychla = !!S.rychlaStart; S.rychlaStart = false;
    // Výzva od kamaráda přináší hotové pořadí otázek (otevriVyzvu); ruční start ho shodí.
    S.vyzva = S.vyzvaStart || null; S.vyzvaStart = null;
    const pevne = S.pevnePoradi; S.pevnePoradi = null;
    ulozRychlePasmo(S.band);
    // Časomíru nabízí JEN párty setup, ale S.timer je globální stav — bez tohohle
    // resetu si hráč odnesl „svižný · 15 s" z párty do sóla i do školy a neměl ho
    // kde vypnout, protože ani jedna z těch obrazovek přepínač nemá. Ve škole navíc
    // timeoutReveal() po patnácti vteřinách sám odhalil odpověď třídě. (2026-09-01)
    S.timer=0;
    S.players=[{ name:"Ty", band:S.band, color:COLORS[0], score:0 }];
    S.turn=0;
    // tři pásma: „děti" jen vlastní fond (q.kids), „puberťáci" lehčí obecné trivia (difficulty ≤2), „dospělí" celé obecné trivia — všechna bez dětských otázek
    const pool = bandPool(S.band);
    // Pojistka: tlačítko je při prázdném fondu disabled, ale sem se dá dojít i klávesnicí
    // nebo obnovou stavu. Prázdný fond by znamenal hru bez jediné otázky.
    if(!pool.length && !pevne) return renderStart();
    const limit = Math.min(S.qLimit || pool.length, pool.length);
    S.order=pevne || bezKonfliktu(pool, limit); S.idx=0; S.log=[]; S.school=false; newSave();
    const shg=document.getElementById("qz-shell"); shg.classList.remove("qz-school"); shg.style.transform="";
    renderQuestion();
  }

  // ---- setup párty ----
  function ensureSetup(){
    if(S.players.length>=2) return;
    S.players = [
      { name:"", band:"deti",    color:COLORS[0], score:0 },
      { name:"", band:"dospeli", color:COLORS[1], score:0 }
    ];
  }
  function renderSetup(){
    ensureSetup();
    say("Naber posádku na palubu — jména a věk, ať víme, s kým plujeme!");
    document.getElementById("qz-shell").style.transform="";
    const recentNames = loadRecentNames();
    const prow = (p,i) => `<div class="qz-prow" data-i="${i}">
      <span class="qz-pav" style="background:${p.color}">${esc(inicial(p.name, i))}</span>
      <input class="qz-pname-in" aria-label="Jméno hráče ${i+1}" placeholder="${vychoziJmeno(i)}" value="${esc(p.name)}" data-f="name" list="qz-names-list" autocomplete="off" maxlength="20">
      <span class="qz-bandtoggle">
        <button class="qz-bandbtn deti${p.band==="deti"?" on":""}" data-band="deti">Děti</button>
        <button class="qz-bandbtn starsi${p.band==="starsi"?" on":""}" data-band="starsi">Puberťák</button>
        <button class="qz-bandbtn dospeli${p.band==="dospeli"?" on":""}" data-band="dospeli">Dospělí</button>
      </span>
      ${S.players.length>2?`<button class="qz-prem" data-rem="${i}" title="odebrat">✕</button>`:""}
    </div>`;
    const _cLabel3=esc(COUNTRY);
    const backToCountry4 = () => renderCountryPick(S.sel.conts || [S.sel.cont]);
    const steps = [{label:contsLabel(), fn:renderContinentPick}, {label:_cLabel3, fn:backToCountry4}, {label:selSectionLabel(), fn:renderSectionPick}];
    body.innerHTML = `<div class="qz-screen qz-setup qz-partysetup">
      ${pickHeadHtml(steps)}
      <h2>${ICO_SPARK} Nová výprava — ${flagStamp(S.sel&&S.sel.cc)} ${COUNTRY}</h2>
      <div class="qz-setcard">
        <h3><span class="n">1</span>Kdo hraje? <span style="font-size:11px;color:var(--muted);font-weight:400">Jména jsou nepovinná · Podle věku přitvrdíme, nebo přimhouříme oko</span></h3>
        <div id="qz-players">${S.players.map(prow).join("")}</div>
        <datalist id="qz-names-list">${recentNames.map(n=>`<option value="${esc(n)}">`).join("")}</datalist>
        ${S.players.length<6?`<button class="qz-addp" id="qz-addp">+ Přidat hráče</button>`:""}
      </div>
      <div class="qz-setrow">
        <div class="qz-setcard">
          <h3><span class="n">2</span>Délka</h3>
          <div class="qz-bands">
            ${[["Rychlá",5],["Klasik",8],["Maraton",12]].map(([l,r])=>`<button class="qz-chip${S.totalRounds===r?" on":""}" data-rounds="${r}">${l} · ${r} kol</button>`).join("")}
          </div>
          ${partyPrazdnoNote()}${partyOpakovaniNote()}
        </div>
        <div class="qz-setcard">
          <h3><span class="n">3</span>Nastavení</h3>
          <!-- Hlasová část appky (TTS) je dočasně schovaná z UI — vrátíme se k ní později.
               Přepínač i tlačítko reproduktoru (viz topHtml) jsou pryč, ale speakTTS/speakCurrent
               a S.voice zůstávají funkční pod kapotou; S.voice teď jen nikdy nejde nastavit na
               true, takže se nikdy nezavolají (viz i tvrdý reset v resumeSave). -->
          <!-- Steal (sebrání otázky) je dočasně schovaný z UI stejně jako hlas výš — přepínač je
               pryč, ale stealHtml/wireSteal/finishSteal zůstávají funkční pod kapotou. allowSteal
               na obou místech (answer, timeoutReveal) čte S.steal, a to už nejde v UI nastavit na
               true, takže se ty větve nikdy nespustí (viz i tvrdý reset v resumeSave). -->
          <!-- Přepínač automatického otáčení k hráči zrušen 2026-09-15: otáčí se jen tlačítkem
               „Otoč obrazovku" během hry, a to jen na tabletu (viz otocObrazovku). -->
          <div class="qz-fieldlabel">Časový limit na odpověď</div>
          <div class="qz-bands" style="margin-top:4px">
            <button class="qz-chip${S.timer===0?" on":""}" data-timer="0">Vyp</button>
            <button class="qz-chip${S.timer===30?" on":""}" data-timer="30">Mírný · 30 s</button>
            <button class="qz-chip${S.timer===15?" on":""}" data-timer="15">Svižný · 15 s</button>
          </div>
        </div>
      </div>
      <div class="qz-setnote">Fond: ${data.questions.length} otázek · ${flagStamp(S.sel&&S.sel.cc)} ${esc(COUNTRY)}${(S.sel&&S.sel.section&&S.sel.section!=="__all__")?" · "+esc(SECTION_LABEL[S.sel.section]||S.sel.section):""} · ${S.players.length} ${plur(S.players.length,"hráč","hráči","hráčů")}</div>
      <button class="qz-go" id="qz-setup-go" style="align-self:center">Jdeme na to ${handArrowSvg(false)}</button>
    </div>`;
    // wiring
    body.querySelector("#qz-back").addEventListener("click", renderSectionPick);
    bindPickHead(steps);
    body.querySelectorAll(".qz-prow").forEach(row => {
      const i = +row.dataset.i;
      row.querySelector('[data-f="name"]').addEventListener("input", e => { S.players[i].name=e.target.value; row.querySelector(".qz-pav").textContent=inicial(e.target.value, i); e.target.classList.remove("err"); });
      row.querySelectorAll(".qz-bandbtn").forEach(b => b.addEventListener("click", () => { S.players[i].band=b.dataset.band; renderSetup(); }));
      const rem=row.querySelector(".qz-prem"); if(rem) rem.addEventListener("click", () => { S.players.splice(+rem.dataset.rem,1); renderSetup(); });
    });
    const add=body.querySelector("#qz-addp"); if(add) add.addEventListener("click", () => { const i=S.players.length; S.players.push({ name:"", band:"dospeli", color:COLORS[i%COLORS.length], score:0 }); renderSetup(); });
    body.querySelectorAll("[data-rounds]").forEach(b => b.addEventListener("click", () => { S.totalRounds=+b.dataset.rounds; renderSetup(); }));
    body.querySelectorAll("[data-timer]").forEach(b => b.addEventListener("click", () => { S.timer=+b.dataset.timer; renderSetup(); }));
    body.querySelectorAll(".qz-opt").forEach(o => {
      const prepni = () => {
      const k=o.dataset.opt;
      if(k==="voice") S.voice=!S.voice;
      else if(k==="steal") S.steal=!S.steal;
      renderSetup();
      };
      o.addEventListener("click", prepni);
      // Klávesnice na přepínači: Enter/mezera přepne (role="switch").
      o.addEventListener("keydown", e => { if(e.key === "Enter" || e.key === " "){ e.preventDefault(); prepni(); } });
    });
    body.querySelector("#qz-setup-go").addEventListener("click", () => {
      // Do 2026-09-15 chtěl start aspoň dvě vyplněná jména a nepojmenované řádky tiše
      // vyřadil. Teď hraje každý řádek; kdo hrát nemá, odebere se křížkem.
      S.players = S.players.map((p,i)=>({ ...p, name:(p.name||"").trim() || vychoziJmeno(i), color:COLORS[i%COLORS.length], score:0 }));
      rememberNames(S.players.map(p=>p.name));
      startParty();
    });
  }

  // Předskládá pořadí otázek tak, že na pozici i stojí otázka z pásma hráče, který na ní bude
  // na tahu. Dřív se párty losovala z jednoho společného balíku celého fondu, takže dítě u stolu
  // dostávalo ~41 % otázek pro dospělé, na které nemohlo odpovědět.
  // Proč předskládat a nefiltrovat až při podání: qCurrent() i ukládání rozehrané hry (orderIds
  // + qServed) pak zůstávají beze změny. Délka je násobek počtu hráčů — díky tomu zarovnání
  // pásem přežije i přetečení přes `% S.order.length` v qCurrent().
  function buildPartyOrder(){
    const P = S.players.length;
    const need = Math.max(1, S.totalRounds) * P;
    const K = (data && data.konflikty) || {};
    const queues = {};   // pásmo -> zamíchaný fond, ze kterého se odebírá
    const out = [], zakaz = new Set();
    for(let i=0; i<need; i++){
      const band = S.players[i % P].band || "dospeli";
      // došel fond pásma (málo otázek, hodně kol) -> zamíchat znovu a jet od začátku
      if(!queues[band] || !queues[band].length) queues[band] = shuffle(bandPool(band));
      const qu = queues[band];
      // U stolu je jedna obrazovka, takže otázku souseda čtou všichni a nápověda z ní
      // platí napříč pásmy. Bere se první otázka, kterou nic položeného neprozrazuje
      // a která ještě nepadla („starsi" je podmnožina „dospeli"); když taková není,
      // tak prostě první.
      const k = Math.max(0, qu.findIndex(q => !zakaz.has(q.id)));
      const q = qu.splice(k, 1)[0];
      out.push(q);
      zakaz.add(q.id); (K[q.id]||[]).forEach(id => zakaz.add(id));
    }
    return out;
  }
  function startParty(){
    // Pojistka proti frontě plné `undefined` — viz prazdnaPasmaParty(). Sem se dá dojít
    // i z „Hrát znovu" na výsledkové obrazovce, kde žádná kontrola není.
    if(prazdnaPasmaParty().length) return renderSetup();
    S.mode="party"; S.order=buildPartyOrder(); S.qServed=0; S.turn=0; S.round=1; S.rot=0; S.log=[]; S.school=false; newSave();
    document.getElementById("qz-shell").classList.remove("qz-school");
    S.players.forEach(p=>{ p.score=0; });
    applyRotation();
    renderQuestion();
  }

  // Vrací OBAL, ne jen rám: uvnitř je rám a pod ním prázdný blok, do kterého se po
  // odpovědi stěhuje vysvětlení a tlačítka (`presunPodObrazek`). Obal je součástí
  // téhle funkce schválně — bere si ho i online část přes `ZKPicframe.html`, takže
  // obě půlky appky mají tutéž stavbu pravého sloupce a nemůžou se rozejít.
  // `odlozit` = ilustraci stáhnout až při odhalení (revealPic), ne s otázkou. Používá to
  // ONLINE hra (2026-09-26): ilustrace kreslí ODPOVĚĎ, a kdyby se načetla hned, dala by
  // se otevřít ze síťového provozu dřív, než hráč odpoví. U serverových otázek (online_only)
  // je to jediná cesta k odpovědi předem, protože jejich text na webu není. Offline si
  // obrázek dál přednačítá — tam odpovědi v datech leží tak jako tak a odhalení je plynulejší.
  function picframeHtml(q, odlozit){
    return `<div class="qz-picwrap">${ramHtml(q, odlozit)}<div class="qz-extra" id="qz-extra"></div></div>`;
  }
  function ramHtml(q, odlozit){
    const country = esc(zemeOtazky(q)), section = esc(sekceOtazky(q));
    // Obrázková otázka: obrázek stojí v toku a zůstává i po odpovědi, vlajka v rámu není
    // (hráč 2026-12-15). Stahuje se hned i online (`odlozit` tu neplatí), je to zadání,
    // ne odpověď. Nenačtený se schová a zůstane jen text otázky.
    if (jeObrazkova(q)) return `<div class="qz-picframe obr" id="qz-pic">
      <img class="qz-obr" src="img/${esc(q.id)}.jpg" alt="" onerror="this.style.display='none'">
    </div>`;
    const zdroj =`${odlozit ? "data-src" : "src"}="img/${esc(q.id)}.jpg"`;
    return `<div class="qz-picframe" id="qz-pic">
      <img class="qz-picbg" id="qz-pic-bg" ${zdroj} alt="" aria-hidden="true">
      <img class="qz-pic" id="qz-pic-img" ${zdroj} alt="">
      <div class="qz-pic-fallback" id="qz-pic-fb">${flagStamp(q.cc,"qz-flagbig")}<span class="qz-pic-fb-text"><span class="country">${country}</span><span class="sec">${section}</span></span></div>
      ${vlajkaHtml(q, country, section)}
    </div>`;
  }
  // Okno z quiz.js ven. Online režim si otázku kreslí vlastní funkcí
  // (`nextQuestion()` v online.js) a do téhle closure nevidí, takže mu rám s glóbem
  // i ilustrací chyběl úplně — a mřížka `.qz-play` mu přitom sloupec rezervovala.
  // Vystavují se SCHVÁLNĚ jen čtyři funkce kolem `.qz-picframe`, ne vnitřek hry:
  // stav (`S`, `data`) zůstává zavřený, jinak by se online mohl začít vázat na offline.
  // Obě části sdílí `#qz-body`, takže `body.querySelector` uvnitř funguje i odsud.
  // Klidově se točící glóbus za nadpisem — rozcestník a od 2026-10-05 i online lobby.
  window.ZKGlobe = { bg: () => mountGlobeBg() };
  window.ZKPicframe = {
    html: (q, odlozit) => picframeHtml(q, odlozit),  // řetězec do innerHTML (obal + rám + prázdný blok)
    wire: () => wirePic(),             // navěsí onload/onerror u ilustrace
    reveal: () => revealPic(),         // po odpovědi odhalí ilustraci
    podObrazek: box => presunPodObrazek(box),  // přestěhuje vysvětlení a tlačítka pod rám
  };

  // Druhé okno, SCHVÁLNĚ oddělené od ZKPicframe — se rámem u otázky nemá nic společného
  // a schovat štítek pod jméno „Picframe" by příští session mátlo. Důvod, proč vůbec
  // je: `diffHtml` potřebuje `ICO_STAR_DIFF` (SVG hvězdy) a `DIFF_LABEL`, takže kopie
  // v online.js by znamenala třetí opis SVG v repu — a ten se dřív nebo později rozejde.
  // Online bere `{difficulty, kids}` ze serveru, offline z JSONu; tvar je stejný.
  window.ZKDiff = { html: q => diffHtml(q) };

  // Třetí okno ven: dopočítávání čísla. Online část si praporek se skóre kreslí sama
  // (`#zk-score` v online.js), takže by jinak číslo naskakovalo skokem, zatímco offline
  // by se přetáčelo — a rozdíl mezi půlkami appky je přesně to, co se dnes dvakrát
  // opravovalo (ilustrace, plochá šipka). Kopie funkce do online.js by se dřív nebo
  // později rozešla, takže se sdílí ta jediná.
  window.ZKAnim = { cislo: (el, od, na, ms, predpona) => animujCislo(el, od, na, ms, predpona) };
  // Rychlá hra z úvodu živého kvízu (kviz.js). Jen tohle jedno okno — stav hry zůstává tady.
  window.ZKHra = { rychla: btn => rychlaHra(btn) };

  // odhalení fotky u odpovědi — fotka je odměna, ať ji není nutné hledat scrollem
  function revealPic(){
    const pic=body.querySelector("#qz-pic"); if(!pic) return;
    // Odložená ilustrace (online, viz picframeHtml) se začne stahovat teprve teď.
    // onload/onerror navěsil wirePic předem, takže po načtení naskočí sama.
    pic.querySelectorAll("img[data-src]").forEach(im=>{ im.src=im.getAttribute("data-src"); im.removeAttribute("data-src"); });
    pic.classList.add("revealed");
    setTimeout(()=>pic.scrollIntoView({ behavior:"smooth", block:"nearest" }), 480);
  }
  function wirePic(){
    const img=body.querySelector("#qz-pic-img"), fb=body.querySelector("#qz-pic-fb"), pic=body.querySelector("#qz-pic");
    if(!img) return;
    // Rozmazaný podklad je jen kopie téhož souboru — musí mizet a naskakovat s obrázkem,
    // jinak by u chybějící ilustrace zůstal pod razítkem země šedý čtverec s ikonou.
    const bg=body.querySelector("#qz-pic-bg");
    const show=()=>{ img.style.display="block"; if(bg) bg.style.display="block"; fb.style.display="none"; pic.classList.remove("qz-pic-broken","qz-pic-loading"); };
    const showFallback=()=>{ img.style.display="none"; if(bg) bg.style.display="none"; fb.style.display="flex"; pic.classList.remove("qz-pic-loading"); pic.classList.add("qz-pic-broken"); };
    // Dokud se obrázek stahuje, NENÍ to chyba: razítko „bez ilustrace“ s vlajkou se dřív
    // ukazovalo i během stahování a hráč ho viděl jako pětivteřinový mezikrok (2026-12-14).
    // Rám drží místo a jemně dýchá (.qz-pic-loading), razítko přijde jen při onerror.
    img.style.display="none"; if(bg) bg.style.display="none"; fb.style.display="none";
    pic.classList.remove("qz-pic-broken"); pic.classList.add("qz-pic-loading");
    img.onload=show;
    img.onerror=showFallback;
    if(img.complete && img.naturalWidth>0) show();
  }

  // obsah bodového praporku v sólu — sdíleno mezi prvním vykreslením (topHtml) a
  // dopočtem po odpovědi (answer), aby se čísla v obou nikdy nerozjela
  function scorePillHtml(){ return `<span class="qz-pilltext">Body:</span> <b>${cur().score}</b>`; }
  function topHtml(n, total){
    if(S.mode==="party"){
      // Praporek hráče není tlačítko: poklep na něj dřív natáčel obrazovku k hráči,
      // otáčí se ale jen tlačítkem .qz-rotbtn (2026-09-15).
      const pills=S.players.map((p,i)=>`<div class="qz-pl${i===S.turn?" active":""}">
        <span class="qz-pav" style="background:${p.color}">${esc(inicial(p.name))}</span>
        <span class="qz-plmeta"><span class="qz-plname">${esc(p.name)}</span>${i===S.turn?'<span class="qz-plturn">Na tahu</span>':""}</span>
        <span class="qz-plscore" data-score="${i}">${p.score}</span></div>`).join("");
      // Počet sloupců určuje JS, ne flex-wrap (2026-10-03): `flex: 1` se zalamováním
      // roztáhl každý řádek zvlášť, takže u pěti hráčů byly tři praporky malé a dva
      // velké. Mřížka drží všechny stejně široké; 5 a 6 hráčů jde po třech (3+2, 3+3).
      const sloupce = S.players.length <= 4 ? S.players.length : 3;
      return `<div class="qz-scoreboard" style="--cols:${sloupce}">${pills}</div>
        <div class="qz-subtop"><span class="qz-progress">Kolo ${S.round}/${S.totalRounds} · otázka ${n}</span>
          <button class="qz-rotbtn" id="qz-rot" type="button">Otoč obrazovku</button></div>`;
    }
    if(document.getElementById("qz-shell").classList.contains("dn-rychlahra")){
      return `<div class="qz-top"><span class="kz-uvodobal"><button class="kz-uvod" id="qz-uvod" type="button" aria-label="${esc(T("Na úvod"))}" title="${esc(T("Na úvod"))}"><img src="assets/ico-domu.png" alt=""><span class="kz-uvodpopis" aria-hidden="true">${esc(T("Domů"))}</span></button></span>
        <span class="qz-progress">${T("Otázka {n}/{total}", {n, total})}</span>
        <span class="kz-skoreobal"><span class="qz-scorepill" id="qz-scorepill">${scorePillHtml()}</span></span></div>`;
    }
    return `<div class="qz-top">
      <span class="qz-progress">${T("Otázka {n}/{total}", {n, total})}</span>
      <span style="margin-left:auto;display:flex;gap:8px;align-items:center">
        ${S.school?"":`<span class="qz-scorepill" id="qz-scorepill">${scorePillHtml()}</span>`}
      </span></div>`;
  }
  function wireTop(q){
    const domu=body.querySelector("#qz-uvod");
    if(domu) domu.addEventListener("click", close);
    const mb=body.querySelector("#qz-mute");
    if(mb) mb.addEventListener("click", () => {
      S.voice=!S.voice;
      mb.innerHTML=S.voice?ICO_SND:ICO_SNDX;
      mb.setAttribute("aria-label", S.voice?"Vypnout hlas":"Zapnout hlas");
      mb.setAttribute("aria-pressed", String(S.voice));
      if(!S.voice) stopTTS(); else speakCurrent(q);
    });
    const rb=body.querySelector("#qz-rot");
    if(rb) rb.addEventListener("click", otocObrazovku);
  }

  function renderQuestion(){
    S.answered=false;
    const q=qCurrent(), b=bandOf();
    const total = S.mode==="party" ? S.totalRounds*S.players.length : S.order.length;
    const n = S.mode==="party" ? (S.qServed+1) : (S.idx+1);
    say(q.quip_question ? T("„{text}“", {text: resolveQuip(q.quip_question,b)}) : T("Tak schválně…"));
    const answers = shuffle([q.answer, ...(q.distractors||[])]);
    // Zamíchané pořadí si držíme, aby `answer()`/`timeoutReveal()` uměly zvýraznit správnou
    // a vybranou možnost PŘÍMO v seznamu (jako online), místo aby čtyři odpovědi nahradily
    // kompaktním boxem — hráč jinak dvě nevybrané možnosti po odpovědi vůbec neuvidí.
    S.answers = answers;
    const ansHtml = `<div class="qz-ans${answers.length<=2?" two":""}">${answers.map((a,i)=>`<button class="qz-a" data-i="${i}">${esc(a)}<small>${"ABCD"[i]||""}</small></button>`).join("")}</div>`;
    body.innerHTML = `<div class="qz-screen qz-play">
      ${topHtml(n,total)}
      <div class="qz-box" id="qz-box">
        <div class="qz-timerbar" id="qz-timerbar" style="display:none"><div></div></div>
        <div class="qz-meta"><span class="qz-misto">${esc(zemeOtazky(q))} · ${esc(sekceOtazky(q))} ·</span> ${diffHtml(q)}${S.mode==="party"?` · <b style="color:${cur().color}">${esc(cur().name)}</b> na tahu`:""}</div>
        <div class="qz-q">${esc(q.question)}</div>
        ${ansHtml}
      </div>
      ${picframeHtml(q)}
    </div>`;
    wirePic(); wireTop(q);
    body.querySelectorAll("#qz-box .qz-a").forEach(btn => btn.addEventListener("click", () => answer(q, answers[+btn.dataset.i])));
    // Fokus na první odpověď. Obrazovka se překresluje přes innerHTML, takže bez tohohle
    // spadne fokus na začátek stránky a kdo hraje klávesnicí, protabovává se u KAŽDÉ otázky
    // znovu odshora. Bije to nejvíc ve školním režimu.
    const prvni = body.querySelector("#qz-box .qz-a");
    if(prvni && !S.school) prvni.focus({ preventScroll:true });
    speakCurrent(q);
    requestWake(); autosave(); startTimer(q);
  }

  // Bublina hostitele po odpovědi. Do 2026-09-01 to byly TŘI pevné věty, takže „Tentokrát
  // vedle." četl hráč u každé chybné odpovědi znovu a znovu. Fondy jsou v data/fondy.json
  // (verdict_correct / verdict_wrong / verdict_gold); zůstávají KRÁTKÉ schválně — vtip nese
  // hláška v kartě (quip_correct/quip_wrong) a dva vtipy nad sebou se navzájem shodí.
  // Pevné věty tu zůstávají jako záloha: `loadData` při chybějícím fondy.json vrací {}.
  const VERDIKT_ZALOHA = { correct: "Správně!", wrong: "Tentokrát vedle.", gold: "Zlatá odpověď!" };
  function verdikt(druh){
    const fond = data && data.fondy && data.fondy["verdict_" + druh];
    return (Array.isArray(fond) && fond.length) ? pick(fond) : T(VERDIKT_ZALOHA[druh]);
  }

  // popisek tlačítka „Více o…" — 6. pád je v datech (pole `about`), česky se odvodit nedá
  function moreLabel(q){ return q.about ? T("Více o {about}", {about: q.about}) : T("Více o tom"); }
  // „Konec" jen na SKUTEČNĚ poslední otázce. V párty se postup neřídí S.idx (ten se
  // po sólu neresetuje a nese cizí hodnotu), ale počtem odehraných otázek qServed
  // proti totalRounds×hráči — jinak párty ukazovala „Konec" pod každou odpovědí.
  // POZOR: tenhle komentář MUSÍ zůstat MIMO template literal níž — uvnitř backticků se
  // `//` nebere jako komentář a vykreslí se hráči do patičky karty (stalo se, commit 0195a4a).
  function frowHtml(q){
    return `<div class="qz-frow">
      <div class="qz-expl">${esc(q.explanation||"")} ${(SHOW_SOURCE_LINK && q.source_url)?`<a href="${esc(q.source_url)}" target="_blank" rel="noopener">${ICO_LINK} ${T("zdroj")}</a>`:""}</div>
      <div class="qz-fbtns">
        ${(q.source_card||q.more_fact)?`<button class="qz-more" id="qz-more">${esc(moreLabel(q))} <span class="qz-more-ico">💡</span></button>`:""}
        <button class="qz-next" id="qz-next">${(S.mode==="party" ? S.qServed+1<S.totalRounds*S.players.length : S.idx+1<S.order.length)?T("Další otázka"):T("Konec")} ${handArrowSvg(false)}</button>
      </div>
    </div>`;
  }
  function wireFrow(q){
    body.querySelector("#qz-next").addEventListener("click", next);
    const m=body.querySelector("#qz-more"); if(m) m.addEventListener("click", () => openMore(q));
  }

  // Zisk bodů, vysvětlení a obě tlačítka se po odpovědi stěhují z karty POD ILUSTRACI
  // (nápad hráče 2026-09-06). Kolem obrázku bylo přes 200 px rozmazaného prázdna, protože
  // rám lícuje s kartou (`align-self: stretch`) a karta u dlouhé otázky vyroste — ale
  // obrázek je limitovaný ŠÍŘKOU rámu, takže se to prázdno neměnilo v obraz. Přesun kartu
  // zkrátí, a rám se za ní stáhne sám; nic se přitom neořezává a karta si drží šířku.
  // STEAL SE NESTĚHUJE — je to akce pro dalšího hráče u stolu, patří k odpovědím.
  // Přesouvá se AŽ PO vykreslení, ne že by se rovnou renderovalo jinam: `answer()`
  // i `finishSteal()` skládají obsah do karty a `frowHtml` je sdílený s párty i timeoutem.
  function presunPodObrazek(box){
    const extra=body.querySelector("#qz-extra"); if(!extra||!box) return;
    const pts=box.querySelector(".qz-hl.points"); if(pts) extra.appendChild(pts);
    const frow=box.querySelector(".qz-frow"); if(frow) extra.appendChild(frow);
  }

  /**
   * Skóre se do praporku nezapíše skokem, ale DOPOČÍTÁ SE (přání hráče 2026-09-07):
   * číslice se přetáčejí z původní hodnoty na novou. Je to jediná chvíle v celé hře,
   * kdy se odměna dá ukázat pohybem — a praporek je zároveň jediné místo, kde je
   * vidět celkové skóre, takže rolování říká „přibylo ti", ne jen „je to 300".
   *
   * DVĚ POJISTKY, bez kterých by to bylo horší než skok:
   *  - `prefers-reduced-motion` — kdo si animace vypnul, dostane rovnou výsledek;
   *  - skrytá karta prohlížeče, kde `requestAnimationFrame` NEBĚŽÍ (past zapsaná
   *    2026-09-03 u glóbu). Bez téhle větve by v odložené kartě zůstalo staré číslo.
   * ANIMACE JE OZDOBA, HODNOTA NE — proto je tu ještě `setTimeout` jako pojistka.
   * Naměřeno: když `requestAnimationFrame` neběží (odložená karta, úsporný režim,
   * přepnutí okna uprostřed), zůstal v praporku STARÝ počet bodů, zatímco vedle svítil
   * zisk. Časovač se na rozdíl od rAF spustí i na pozadí, takže cílové číslo dosedne
   * vždycky. Když animace doběhne normálně, zapíše se tatáž hodnota podruhé a nikdo
   * to nepozná.
   */
  function animujCislo(el, od, na, ms = 650, predpona = ""){
    if(!el) return;
    const start = Math.round(Number(od) || 0), cil = Math.round(Number(na) || 0);
    const napis = v => { el.textContent = predpona + v; };
    const bezPohybu = (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches)
      || document.visibilityState !== "visible" || start === cil;
    if(bezPohybu){ napis(cil); return; }
    const t0 = performance.now();
    let hotovo = false;
    const dokonci = () => { if(!hotovo){ hotovo = true; napis(cil); } };
    const krok = t => {
      if(hotovo) return;
      const p = Math.min(1, (t - t0) / ms);
      // pomalejší dosednutí na konci — číslo se „doplazí", místo aby seklo
      const e = 1 - Math.pow(1 - p, 3);
      napis(Math.round(start + (cil - start) * e));
      if(p < 1) requestAnimationFrame(krok); else dokonci();
    };
    requestAnimationFrame(krok);
    setTimeout(dokonci, ms + 250);
  }

  function updateScorePill(i, od){
    const el=body.querySelector(`.qz-plscore[data-score="${i}"]`);
    if(el) animujCislo(el, od == null ? S.players[i].score : od, S.players[i].score);
  }

  function answer(q, choice){
    if(S.answered) return; S.answered=true; clearTimer();
    const b=bandOf(), base=qPoints(q), P=cur();
    const correct = String(choice)===String(q.answer);
    let gained=0, gold=false, quipText;
    if(correct){ gained=base; quipText=resolveQuip(q.quip_correct,b); }
    else if(q.golden_wrong!=null && String(choice)===String(q.golden_wrong)){ gold=true; gained=Math.round(base/2); quipText=q.golden_quip; }
    else { const dq=q.distractor_quips&&q.distractor_quips[choice]; quipText = dq?resolveQuip(dq,b):resolveQuip(q.quip_wrong,b); }
    zapisDoRozboru(q, choice, correct, gold);
    const skorePred = P.score;
    P.score+=gained; updateScorePill(S.turn, skorePred);
    // párty má vlastní praporek na hráče (updateScorePill výš); sólo/škola má jeden sdílený
    // v topHtml — ten se jinak přepisoval jen při vykreslení další otázky, takže nové body
    // byly vidět až po kliku na „Další otázka", ne hned po odpovědi.
    // Číslo se přetočí ze starého na nové; `innerHTML` se přepisuje jen tehdy, když
    // uvnitř praporku není co animovat (jiná struktura, starší uložená hra).
    const pill=body.querySelector("#qz-scorepill");
    if(pill){
      const cislo = pill.querySelector("b");
      if(cislo) animujCislo(cislo, skorePred, P.score);
      else pill.innerHTML = scorePillHtml();
    }
    // bublina hostitele = krátký verdikt; vtipná hláška žije v panelu HLÁŠKA (ať se netočí dvakrát)
    say(verdikt(gold ? "gold" : correct ? "correct" : "wrong")); if(S.voice) speakTTS(quipText);
    revealPic();
    if(gold){ const gf=document.createElement("div"); gf.className="qz-goldflash"; document.getElementById("qz-shell").appendChild(gf); setTimeout(()=>gf.remove(),950); }
    const box=body.querySelector("#qz-box");
    // Zvýrazni odpovědi PŘÍMO v seznamu (jako online): správná zeleně, tvůj špatný tip
    // červeně, ostatní zůstanou vidět. Dřív se čtyři možnosti nahradily kompaktním boxem
    // „Správná / Tvoje", takže dvě nevybrané mizely a hráč neviděl všechny možnosti.
    const correctIdx = (S.answers||[]).indexOf(q.answer);
    const pickIdx = (S.answers||[]).indexOf(choice);
    box.querySelectorAll(".qz-a").forEach(btn => {
      const i = +btn.dataset.i; btn.disabled = true;
      // `locked` má v CSS připravený celý vzhled odpovězené dlaždice (štítek místo
      // kolečka, žádné nadzvedávání při najetí), ale nikdo ji nenastavoval — takže
      // odznak zůstal tealovým kolečkem a zelený/červený text v něm měl kontrast
      // 1,45:1, tedy fakticky neviditelný. Správnost pak nesla JEN barva rámečku.
      btn.classList.add("locked");
      if(i===correctIdx){ btn.classList.add("ok"); oznac(btn, T("Správně")); }
      else if(i===pickIdx){ btn.classList.add("bad"); oznac(btn, T("Tvůj tip")); }
      else oznac(btn, "");
    });
    const allowSteal = S.mode==="party" && S.steal && !correct && !gold && S.players.length>1;
    box.insertAdjacentHTML("beforeend", `
      <div class="qz-quipbox">
        <div class="qz-ht">${T("„{text}“", {text: esc(quipText||"")})}</div>
        ${(gold||gained)?`<div class="qz-hl points">${gold?`${ICO_STAR} ${T("zlatá odpověď")}${gained?` · ${pointsLabel(gained)}`:""}`:pointsLabel(gained)}</div>`:""}
      </div>
      ${allowSteal ? stealHtml(q, choice) : frowHtml(q)}`);
    if(allowSteal) wireSteal(q, choice); else wireFrow(q);
    presunPodObrazek(box);
    // POČÍTADLO JE JEN V PRAPORKU NAHOŘE (upřesnění hráče 2026-09-07). Zkusil jsem
    // dopočítávat i zisk pod obrázkem, ale dvě běžící čísla naráz jsou přebytek —
    // a hlavně: přírůstek je pevný údaj, není co odpočítávat. Praporek naproti tomu
    // ukazuje, jak skóre ROSTE, a tam ten pohyb něco říká.
  }

  function stealHtml(q, wrongChoice){
    const stealer=S.players[(S.turn+1)%S.players.length];
    const remaining=shuffle([q.answer, ...(q.distractors||[])].filter(a=>String(a)!==String(wrongChoice)));
    return `<div class="qz-steal" id="qz-steal">
      <div class="qz-hl" style="color:#8a6fae">${ICO_BOLT} Steal — ${esc(stealer.name)} může sebrat body</div>
      <div class="qz-ans">${remaining.map((a,i)=>`<button class="qz-a" data-si="${i}">${esc(a)}</button>`).join("")}</div>
      <button class="qz-chip" id="qz-steal-skip">Přeskočit</button>
    </div>`;
  }
  function wireSteal(q, wrongChoice){
    const stealer=S.players[(S.turn+1)%S.players.length], si=(S.turn+1)%S.players.length;
    const box=body.querySelector("#qz-box");
    if(S.voice) speakTTS(stealer.name+", chceš to sebrat?");
    box.querySelectorAll("#qz-steal .qz-a").forEach(btn => btn.addEventListener("click", () => {
      const correct=String(btn.childNodes[0].textContent)===String(q.answer), g=qPoints(q);
      if(correct){ const pred=S.players[si].score; S.players[si].score+=g; updateScorePill(si, pred); say(stealer.name+" to sebral! +"+g); if(S.voice) speakTTS(stealer.name+" sebral body!"); }
      else { say(stealer.name+" taky mimo."); if(S.voice) speakTTS(stealer.name+" taky mimo."); }
      finishSteal(q);
    }));
    box.querySelector("#qz-steal-skip").addEventListener("click", () => { say(stealer.name+" to nechává být."); finishSteal(q); });
  }
  function finishSteal(q){ const st=body.querySelector("#qz-steal"); if(st){ const tmp=document.createElement("div"); tmp.innerHTML=frowHtml(q); st.replaceWith(tmp.firstElementChild); } wireFrow(q); presunPodObrazek(body.querySelector("#qz-box")); }

  // „Více o…" se zobrazuje jen u otázek napojených na kartu z Glóbu (q.source_card) —
  // bez karty appka neměla nic k zobrazení (žádná fotka, žádný text navíc), tlačítko
  // proto vůbec nerenderuje frowHtml(). Karty samy jsou bez fotek — jen fakt + hláska.
  // Otázka bez karty z Glóbu (přes polovina fondu — viz CLAUDE.md) dostává náhradní kartu
  // poskládanou přímo z otázky: q.more_fact je nový fakt, ne parafráze explanation/hlášek,
  // stejný standard jako u karet z Glóbu. Nadpis = odpověď, žádná fotka (appka ji na tuhle
  // otázku nemá — .qz-cardbody bez img funguje i bez ní, viz cardOverlay).
  function openMore(q){
    if(q.source_card) openCard(q.source_card);
    else if(q.more_fact) cardOverlay({ headline:q.answer, fact:q.more_fact });
  }
  // Karta má vždycky základní fakt + dvě hlubší úrovně (cestovatel, kartograf) — ty appka
  // dřív vůbec nečetla. Otázka svoje "explanation" často odvozuje právě ze základního faktu
  // karty, takže "Více o..." by ho jen zopakovalo. Nejhlubší dostupná úroveň je typicky úplně
  // jiný úhel pohledu (ne přeformulovaná stejná věta), takže se s vysvětlením prakticky nekryje.
  function openCard(id){
    const c=data.cardsById[id]; if(!c) return;
    const deep = c.levels && (c.levels.kartograf || c.levels.cestovatel);
    const shown = deep ? { ...c, headline:deep.headline||c.headline, fact:deep.fact, voice:deep.voice } : c;
    cardOverlay(shown);
  }
  function cardOverlay(c){
    const ov=document.createElement("div"); ov.className="qz-cardov";
    ov.innerHTML = `<div class="qz-cardbox">
      <div class="qz-cardbody">
        <h3>${esc(c.headline||c.country||"")}</h3>
        ${c.fact?`<p>${esc(c.fact)} ${(SHOW_SOURCE_LINK && c.source_url)?`<a href="${esc(c.source_url)}" target="_blank" rel="noopener" style="color:var(--teal);font-weight:600;text-decoration:none">${ICO_LINK} ${T("zdroj")}</a>`:""}</p>`:""}
        ${c.voice?`<p class="qz-cardvoice">${esc(c.voice)}</p>`:""}
        <button class="qz-cardclose">${T("Zpět ke hře")}</button>
      </div>
    </div>`;
    document.getElementById("qz-shell").appendChild(ov);
    say(T("Tady je zdroj té šílenosti z otázky."));
    ov.addEventListener("click", e=>{ if(e.target===ov) ov.remove(); });
    ov.querySelector(".qz-cardclose").addEventListener("click", ()=>ov.remove());
  }

  function next(){
    if(S.mode==="solo"){ if(S.idx+1<S.order.length){ S.idx++; renderQuestion(); } else endGame(); return; }
    // párty: další hráč, po celém kole ++kolo
    S.qServed++; S.turn++;
    if(S.turn>=S.players.length){ S.turn=0; S.round++; }
    if(S.round>S.totalRounds){ endCeremony(); return; }
    renderQuestion();
    applyRotation();   // otočení zůstává; jen se přepočte zmenšení na výšku nové otázky
  }

  // Rozbor po hře — stejné karty jako po online hře (online.js, showResult), aby oba světy
  // vypadaly jako jedna appka: ilustrace, otázka, krátké štítky a vysvětlení pod „Proč?".
  // V párty nese karta i jméno hráče, který na otázku odpovídal (barevná tečka jako
  // u jeho praporku). Štítky nemají minulý čas s rodem — appka pohlaví hráčů nezná.
  // Stojí POD tlačítky: po hře je hlavní akce „znovu" nebo „domů", rozbor je pro zvědavé
  // a u dlouhé párty (12 kol × 6 hráčů) by jinak tlačítka odsunul o desítky obrazovek.
  function rozborHtml(denni){
    const zaznamy = (S.log||[]).filter(Boolean);
    if(!zaznamy.length) return "";
    if(denni) return rozborDenniHtml(zaznamy);
    const najdi = id => S.order.find(x=>x && x.id===id) || (data && data.questions.find(x=>x.id===id));
    const party = S.mode==="party";
    const tipLabel = party ? T("Tip") : (S.school ? T("Tip třídy") : T("Tvůj tip"));
    let trefy=0;
    const karty = zaznamy.map((e,i)=>{
      const q = najdi(e.id); if(!q) return "";
      if(e.ok) trefy++;
      const stav = e.ok ? "ok" : (e.gold ? "gold" : "miss");
      const hrac = party ? S.players[e.turn] : null;
      const stitky =
        (hrac ? `<span class="zk-tag soft"><i class="zk-tagdot" style="background:${esc(hrac.color)}"></i>${esc(hrac.name)}</span>` : "") +
        `<span class="zk-tag ok">✓ ${esc(q.answer)}</span>` +
        (e.pick==null ? `<span class="zk-tag miss">${T("Čas vypršel")}</span>`
          : !e.ok ? `<span class="zk-tag ${e.gold?"gold":"miss"}">${T("{stitek}: {tip}", {stitek: e.gold?T("Zlatá odpověď"):tipLabel, tip: esc(e.pick)})}</span>` : "");
      return `<article class="zk-rev ${stav}">
        <div class="zk-revpic"><img src="img/${esc(q.id)}.jpg" alt="" loading="lazy" onerror="this.remove()">
          <span class="zk-revno" aria-label="${e.ok?T("Správně"):T("Špatně")}">${e.ok?"✓":"✕"}</span></div>
        <div class="zk-revtxt">
          <p class="zk-revq"><span class="zk-revn">${i+1}.</span> ${esc(q.question)}</p>
          <div class="zk-revtags">${stitky}</div>
          ${q.explanation?`<details class="zk-revwhy"><summary>${T("Proč?")}</summary><p>${esc(q.explanation)}</p></details>`:""}
        </div></article>`;
    }).join("");
    // Souhrn v párty neříká „x z y správně" — mísí se v něm tahy všech hráčů a pořadí
    // podle bodů je hned nad tím. Stačí, kolik otázek u stolu padlo.
    const souhrn = party ? `${zaznamy.length} ${plur(zaznamy.length,"otázka","otázky","otázek")}`
                         : T("{trefy} z {n} správně", {trefy, n: zaznamy.length});
    return `<section class="zk-revlist"><h3>${T("Rozbor")} <span class="zk-revsum">${souhrn}</span></h3>${karty}</section>`;
  }

  // Rychlá hra po denní desítce (2026-12-17): přehled otázek vypadá jako u desítky (hráč: „i ten
  // rozbor… musí to být stejný vizuál“). Velký obrázek nad textem, vysvětlení rovnou vidět,
  // kostičky s čísly otázek pod nadpisem. Stejné třídy jako rozborHtml() v kviz.js.
  function rozborDenniHtml(zaznamy){
    const najdi = id => S.order.find(x=>x && x.id===id) || (data && data.questions.find(x=>x.id===id));
    const tecky = `<div class="dn-tecky" role="group" aria-label="${T("Tvoje odpovědi popořadě")}">` + zaznamy.map((e,i) =>
      `<button type="button" class="${e.ok?"ok":"bad"}" data-n="${i+1}" aria-label="${T("Otázka {n}", {n: i+1})}: ${e.ok?T("Správně"):T("Špatně")}">${i+1}</button>`).join("") + "</div>";
    const karty = zaznamy.map((e,i)=>{
      const q = najdi(e.id); if(!q) return "";
      const stitky = `<span class="zk-tag ok">✓ ${esc(q.answer)}</span>` +
        (e.pick==null ? `<span class="zk-tag miss">${T("Bez tipu")}</span>`
          : !e.ok ? `<span class="zk-tag miss">${T("Tvůj tip: {tip}", {tip: esc(e.pick)})}</span>` : "");
      return `<article class="zk-rev ${e.ok?"ok":"miss"}" id="dn-q-${i+1}">
        <div class="zk-revpic"><img src="img/${esc(q.id)}.jpg" alt="" loading="lazy" onerror="this.remove()">
          <span class="zk-revno" aria-label="${e.ok?T("Správně"):T("Špatně")}">${e.ok?"✓":"✕"}</span></div>
        <div class="zk-revtxt">
          <p class="zk-revq"><span class="zk-revn">${i+1}.</span> ${esc(q.question)}</p>
          <div class="zk-revtags">${stitky}</div>
          ${q.explanation?`<p class="kz-revexpl">${esc(q.explanation)}</p>`:""}
        </div></article>`;
    }).join("");
    return `<section class="zk-revlist kz-rozbor dn-rozbor"><h3>${T("Otázky a odpovědi")}</h3>${tecky}${karty}</section>`;
  }

  // Konec rychlé hry po denní desítce vypadá jako výsledek dne: domeček vlevo nahoře, počet
  // správných, karta s obrázkem a body, pod čarou co bude zítra, a přehled otázek.
  function endRychlaDenni(spravne, n, score){
    say("");
    body.innerHTML = `<div class="qz-screen qz-end kz-wrap dn-vysledek">
      <span class="kz-uvodobal"><button class="kz-uvod" id="qz-uvod" type="button" aria-label="${esc(T("Na úvod"))}" title="${esc(T("Na úvod"))}"><img src="assets/ico-domu.png" alt=""><span class="kz-uvodpopis" aria-hidden="true">${esc(T("Domů"))}</span></button></span>
      <h2>${T("{t} z {n} správně", {t: spravne, n})}</h2>
      <section class="kz-karta dn-ulozit dn-mojemisto"><img class="dn-ulozobr" src="assets/kviz-rychla-siroky.jpg" alt="" onerror="this.remove()">
        <div class="kz-obsah">
          <p class="kz-stitek">${T("Rychlá hra")}</p>
          <p class="dn-ulozbody">${ICO_STAR} ${N(score, "<b>{n}</b> bod", "<b>{n}</b> body", "<b>{n}</b> bodů")}</p>
          <p class="dn-uloztext">${T("Do pořadí se nepočítá, je jen pro radost.")}</p>
          <button class="qz-go dn-hlavni" id="qz-again">${T("Dalších 10 otázek")}\u00a0${handArrowSvg(false)}</button>
          <div class="dn-kartaspod"><p class="dn-srovnani">${T("Zítra nová desítka")}</p>
            <p class="kz-tichy">${T("O půlnoci přijde deset nových otázek a nový souboj o vítěze dne.")}</p></div>
        </div></section>
      ${rozborHtml(true)}
    </div>`;
    body.querySelector("#qz-uvod").addEventListener("click", close);
    body.querySelector("#qz-again").addEventListener("click", function(){ rychlaHra(this); });
    body.querySelectorAll(".dn-tecky button").forEach(b => b.addEventListener("click", () => {
      const cil = body.querySelector("#dn-q-" + b.dataset.n);
      if(!cil) return;
      cil.scrollIntoView({ behavior: "smooth", block: "center" });
      cil.classList.add("dn-zvyrazni");
      setTimeout(() => cil.classList.remove("dn-zvyrazni"), 1600);
    }));
    const root = document.getElementById("quiz-root"); if(root) root.scrollTop = 0;
  }

  function endCeremony(){
    stopTTS(); clearTimer(); clearSave(); releaseWake();
    S.rot=0; document.getElementById("qz-shell").style.transform="";
    const sorted=[...S.players].sort((a,b)=>b.score-a.score);
    const winner=sorted[0];
    // Remíza: do 2026-09-15 vyhrál při shodném skóre ten, kdo seděl v pořadí první —
    // i při 0:0 dostal korunu a hlášku „Zeměkoule se točí jen pro tebe".
    const spolecni=sorted.filter(p=>p.score===winner.score);
    const remiza=spolecni.length>1;
    // Hláška se řídí nejmladším pásmem mezi remizujícími, ať tón sedí i dítěti u stolu.
    const PORADI=["deti","starsi","dospeli"];
    const bandRemizy=spolecni.map(p=>p.band).sort((a,b)=>PORADI.indexOf(a)-PORADI.indexOf(b))[0];
    const fond = data.fondy && (remiza ? data.fondy.tie : data.fondy.victory);
    const vic = fond ? pick(resolveQuip(fond, remiza ? bandRemizy : winner.band)) : (remiza ? "Remíza!" : "Máme vítěze!");
    say(vic); if(S.voice) speakTTS((remiza ? "Remíza! " : winner.name+" vyhrává! ")+vic);
    // Pořadí = počet hráčů s VYŠŠÍM skóre, takže stejné body dostanou stejnou medaili.
    const rows=sorted.map(p=>{ const r=sorted.filter(q=>q.score>p.score).length; return `<div class="qz-standrow${r===0?" win":""}">
      <span class="qz-rank">${medalSvg(r)}</span>
      <span class="qz-pav" style="background:${p.color}">${esc(inicial(p.name))}</span>
      <span class="qz-standname">${esc(p.name)}</span>
      <span class="qz-standscore">${ICO_STAR} <b>${p.score}</b></span></div>`; }).join("");
    body.innerHTML=`<div class="qz-screen qz-end">
      <img class="qz-endimg" src="assets/end-party.jpg" alt="" onerror="this.style.display='none'">
      <h2>${ICO_TROPHY} ${remiza ? "Remíza!" : esc(winner.name)+" vítězí!"}</h2>
      <div class="qz-hlaska" style="max-width:520px"><div class="qz-hl">vyhlášení</div><div class="qz-ht">„${esc(vic)}“</div></div>
      <div class="qz-standings">${rows}</div>
      <div class="qz-endrow"><button class="qz-go" id="qz-again">Odveta ${handArrowSvg(false)}</button><button class="qz-chip" id="qz-home">Domů ${handArrowSvg(false)}</button></div>
      ${rozborHtml()}
    </div>`;
    body.querySelector("#qz-again").addEventListener("click", startParty);
    body.querySelector("#qz-home").addEventListener("click", close);
  }

  // Bez minulého času s rodem — appka pohlaví hráče nezná.
  function hlaskaVysledku(spravne, n){
    const p = n ? spravne / n : 0;
    if (p >= 0.9) return T(pick(["Skoro všechno! Tohle je výkon na zarámování.", "Glóbus smeká. Tady už není co dodat."]));
    if (p >= 0.7) return T(pick(["Pěkná výprava. Pár zastávek ještě čeká na objevení.", "Silný výkon. Mapa světa má z tebe radost."]));
    if (p >= 0.4) return T(pick(["Půl na půl. Svět je velký a otázky zlomyslné.", "Slušný základ. Příště to bude ještě lepší."]));
    return T(pick(["Svět je plný překvapení. Tak co, ještě jednou?", "Tohle byla zahřívací výprava. Další kolo?"]));
  }

  function endGame(){
    stopTTS(); clearTimer(); clearSave(); releaseWake();
    const max=S.order.reduce((s,q)=>s+(q.difficulty||1)*100,0);
    const score=cur().score;
    // Hlavní číslo je POČET SPRÁVNÝCH, ne body (hráč 2026-10-13: „1600 bodů z xy mi vlastně
    // nic neříká“). Body zůstávají jako tichý řádek pod tím.
    const n = S.order.length;
    const spravne = (S.log || []).filter(e => e && e.ok).length;
    // Hostitel reaguje na výsledek. Dřív bral fond `victory` (ten patří vítězi párty),
    // takže gratuloval ke koruně i při 1 z 10 — vedle velkého „1 z 10“ to byl nesmysl.
    if(document.getElementById("qz-shell").classList.contains("dn-rychlahra")) return endRychlaDenni(spravne, n, score);
    const vic = hlaskaVysledku(spravne, n);
    say(vic); if(S.voice) speakTTS(vic);
    // Srovnání s kamarádem, který výzvu poslal. Minulý čas s rodem tu být nesmí — appka
    // pohlaví vyzyvatele nezná.
    let srovnani = "";
    if(S.vyzva && !S.school){
      const kdo = kdoVyzval(S.vyzva), d = spravne - S.vyzva.s;
      const o = Math.abs(d) + " " + plur(Math.abs(d), "otázku", "otázky", "otázek");
      const verdikt = d > 0 ? `Výhra! Máš o ${o} víc než ${esc(kdo)}.`
        : d < 0 ? `${esc(kdo)} vede o ${o}. Chce to odvetu.`
        : "Remíza! Stejný počet správných odpovědí.";
      srovnani = `<div class="qz-vyzvasrov">
          <div class="qz-vyzvaja${d >= 0 ? " lepsi" : ""}"><span>Ty</span><b>${spravne} z ${n}</b></div>
          <div class="qz-vyzvaon${d <= 0 ? " lepsi" : ""}"><span>${esc(kdo)}</span><b>${S.vyzva.s} z ${S.vyzva.total}</b></div>
        </div>
        <p class="qz-vyzvaverdikt">${verdikt}</p>`;
    }
    // V režimu živého kvízu se výzva nenabízí (odkaz by kamarádovi otevřel úvod kvízu, ne tytéž
    // otázky). Místo ní pozvánka na nejbližší večer — rychlá hra má na kvíz přivádět.
    const kviz = window.ZKKviz && ZKKviz.aktivni;
    const pristi = kviz && ZKKviz.pristi ? ZKKviz.pristi() : null;
    // Denní desítka (2026-12-17): rychlá hra je přídavek po dohrání, žádný večer se nekoná.
    const denni = kviz && ZKKviz.denni && ZKKviz.denni();
    const kvizBox = !kviz ? "" : denni ? `<div class="qz-vyzvabox">
        <div class="qz-vyzvah">${T("Zítra nová desítka")}</div>
        <p class="qz-vyzvap">${T("O půlnoci přijde deset nových otázek a nový souboj o vítěze dne.")}</p>
      </div>` : `<div class="qz-vyzvabox">
        <div class="qz-vyzvah">${pristi ? T("Příští kvíz: {kdy}", {kdy: esc(pristi.kdy)}) : T("Naostro se hraje každý týden")}</div>
        <p class="qz-vyzvap">${pristi && pristi.prihlasen
          ? T("Na večer máš místo. Čtyři kola, živé pořadí a na konci vítěz.")
          : T("Čtyři kola po deseti otázkách, živé pořadí a na konci vítěz. Přihláška zabere pár vteřin.")}</p>
        ${pristi && pristi.prihlasen ? "" : `<button class="qz-next qz-vyzvapos" id="qz-nakviz">${T("Přihlásit se na večer")} ${handArrowSvg(false)}</button>`}
      </div>`;
    // Ve škole se výzva nenabízí — hraje celá třída u tabule, ne jeden člověk.
    const vyzvaBox = kviz ? kvizBox : S.school ? "" : `<div class="qz-vyzvabox">
        <div class="qz-vyzvah">${S.vyzva ? "Pošli odvetu" : "Vyzvi kamaráda"}</div>
        <p class="qz-vyzvap">Pošli dál stejných ${n} ${plur(n,"otázku","otázky","otázek")} a uvidíte, kdo z vás ví víc.</p>
        <div class="qz-vyzvaform" id="qz-vyzvaprof"></div>
        <button class="qz-next qz-vyzvapos" id="qz-vyzvapos">Poslat výzvu ${handArrowSvg(false)}</button>
        <div id="qz-vyzvakde"></div>
      </div>`;
    body.innerHTML = `<div class="qz-screen qz-end">
      <img class="qz-endimg" src="assets/end-solo.jpg" alt="" onerror="this.style.display='none'">
      <h2>${T("Výprava dokončena!")}</h2>
      <div class="qz-endscore">${S.school?"Třída: ":""}${T("<b>{spravne} z {n}</b> správně", {spravne, n})}</div>
      <p class="qz-endbody">${ICO_STAR} ${N(score, "{n} bod z {max} možných", "{n} body z {max} možných", "{n} bodů z {max} možných", {max})}</p>
      ${srovnani}
      ${vyzvaBox}
      <div class="qz-endrow">
        <button class="qz-go" id="qz-again">${T("Hrát znovu")} ${handArrowSvg(false)}</button>
        <button class="qz-chip" id="qz-home">${T("Domů")} ${handArrowSvg(false)}</button>
      </div>
      ${rozborHtml()}
    </div>`;
    // endGame() je společný pro sólo i školu, takže „Hrát znovu" musí vědět, odkud
    // se sem přišlo. Do 2026-09-01 volalo vždycky startGame(), což ze školní hry
    // udělalo sólo pro dospělé: zahodila se úroveň, „Třída" se přejmenovala na „Ty"
    // a zmizela třída qz-school, takže se uprostřed promítání zmenšil text.
    body.querySelector("#qz-again").addEventListener("click", function () {
      // Po výzvě by „znovu“ jen přehrálo tytéž otázky se známými odpověďmi — losuje se rychlá hra.
      if (S.school) startSchool(S.schoolLevel); else if (S.rychla || S.vyzva) rychlaHra(this); else startGame();
    });
    // Výzvu posílá jen hráč s profilem (hráč 2026-10-13) a nese jeho přezdívku.
    const posli = body.querySelector("#qz-vyzvapos");
    if (posli) profilVeVyzve(body.querySelector("#qz-vyzvaprof"), posli,
      (nick, gesto) => posliVyzvu(body.querySelector("#qz-vyzvakde"), nick, spravne, !gesto));
    const naKviz = body.querySelector("#qz-nakviz");
    if (naKviz) naKviz.addEventListener("click", close);
    body.querySelector("#qz-home").addEventListener("click", close);
  }

  open();   // samostatná stránka — spustí se rovnou
})();
