# CLAUDE.md — standard projektu (čti na začátku každé session)

> **Tento soubor Claude Code načítá automaticky při startu KAŽDÉ session.**
> Ber ho jako **zdroj pravdy** pro konvence a systémová rozhodnutí tohoto projektu.
>
> **Meta-pravidlo:** Kdykoli padne **velké rozhodnutí platné pro celý systém**
> (workflow, styl, architektura, formát dat, nástroje…), MUSÍŠ ho zaznamenat níže
> do **„Systémová rozhodnutí (log)"** — stručně, s datem a důvodem. Jinak se znalost ztratí
> a příští session to bude luštit znovu. Zapisuj hned, jak rozhodnutí padne.

Vědomostní kvíz (zeměpis). Statická webová hra, běží **offline**.
Struktura viz [README.md](README.md).

**Komunikace s uživatelem: vždy česky.** Bez ohledu na to, v jakém jazyce je psaný kód,
komentáře nebo tenhle soubor — odpovědi uživateli (chat, shrnutí, hlášky) jsou vždy v češtině.

**ŽÁDNÝ TEXT V APPCE NEZAČÍNÁ MALÝM PÍSMENEM. Platí to VŠUDE, bez výjimky.**
Nadpisy, tlačítka, placeholdery, štítky, prázdné stavy, chybové hlášky, popisky dlaždic
— a **taky každá HODNOTA za dvojtečkou** („Úroveň obtížnosti: **D**ěti", „Kdy: **P**řed
22 hodinami"). Hodnota za dvojtečkou je začátek textu, ne pokračování věty; přesně na tom
jsem 2026-09-02 pohořel, ačkoli pravidlo platí od 2026-09-01.
- **Konstanty se kvůli tomu NEPŘEPISUJÍ na velké.** `BAND_NAMES` a spol. jsou malé
  schválně, protože uvnitř věty se tak hodí („Pásmo „děti" má jen 4 otázky…"). Velké
  písmeno nasazuje až **zobrazení** — v `quiz.js` je na to `velke()`.
- **Grep na tohle nestačí** a je to zaplacená zkušenost (2026-09-01): mine texty skládané
  za běhu i ty uprostřed řádku za oddělovačem. Kontroluje se **skenem textových uzlů
  v prohlížeči** přes všechny obrazovky (`TreeWalker` nad `#qz-body`, hledá `/^[a-záč…]/`).
- Jediná výjimka je e-mailový placeholder „Např. adresa@priklad.cz" — sama adresa velkým
  začínat nemůže, aniž by vypadala jako chyba, proto je před ní „Např.".

**ŠIPKY V UI JSOU VÝHRADNĚ MALOVANÉ (`handArrowSvg`). Nikdy plochý glyf „→"/„←".**
Appka je celá malovaná, takže plochý typografický glyf v ní působí jako cizí těleso —
stejný důvod, proč skóre přešlo z SVG hvězdy na malovanou `ico-star.png`. Opakovaná
výtka hráče (2026-09-03: *„všude měla být tahle"*, s obrázkem malované šipky).
- **`handArrowSvg(flip)` je ta jediná šipka.** Je v `quiz.js` i (kopie) v `online.js`;
  `flip` ji otočí doleva pro „Zpět". Offline část ji používá odjakživa; online část
  na to doplatila — kreslila plochý `→` na 20+ tlačítkách i na dlaždici „Hrát teď".
- **Hlídá to `test:offline`** (po odstranění komentářů nesmí v `quiz.js` ani `online.js`
  zůstat jediný glyf `←`/`→` — každý v kódu/řetězci je UI šipka). Ověřeno mutací.
- Na `.textContent` SVG nejde — takové tlačítko musí použít `.innerHTML` (text je statický,
  bez vstupu hráče, takže to je bezpečné).

**VZDUŠNOST: mezery musí dělat SKUPINY, ne jen odsazovat. A všechno nemusí být v rámečku.**
Opakovaná výtka hráče (2026-09-03: *„to, co děláš pořád je, že všechno lepíš strašně na
sebe… nemá to žádnou vzdušnost a odlehčenost"*). Je to má výchozí chyba, ne jednorázová —
při psaní nového CSS s tím počítej.
- **Jedna hodnota `gap` na celý sloupec je ta chyba.** Když má stejnou mezeru nadpis
  s odstavcem jako dvě sousední dlaždice, oko nepozná, co k čemu patří, a obrazovka
  splyne v jeden hustý blok. Odstupňuj to: **uvnitř skupiny míň, mezi skupinami víc.**
  Ověřený rytmus lobby (`.zk-lobby`): nadpis → text **55**, text → hlavní akce **34**,
  hlavní akce → dlaždice hraní **18**, hraní → utility **30**. Základ je 18 px a hranice
  vrstev si přidávají vlastní `margin`.
- **Próza NEPATŘÍ do rámečku.** Uvítání v lobby mělo podklad i obrys a soupeřilo s kartami
  pod sebou — čtyři rámečky nad sebou. Po sundání boxu se plocha otevřela a hlavní akce
  zůstala jediná silná věc. Rámeček si zaslouží to, na co se klikne, ne to, co se čte.
- **Text potřebuje víc než `line-height: 1.4`.** U delších odstavců **1.6** a mezi
  odstavci aspoň 9 px, jinak to je zeď.
- **Měř, nehádej.** Rozdíl mezi „prkenné" a „vzdušné" jsou desítky pixelů, které se okem
  na screenshotu neodhadnou. `getBoundingClientRect()` na sousední bloky dá čísla, ze
  kterých je hierarchie vidět rovnou (a odhalí, že 24 vs 18 px žádnou skupinu netvoří).

---

## ⇢ ZAČNI TADY, KDYŽ POKRAČUJEŠ PO PŘESTÁVCE

1. **[docs/predavaci-protokol.md](docs/predavaci-protokol.md)** — **nejdřív blok „Stav k 16. 12. 2026“**: co převzít, co ověřit
   (s očekávanými čísly, ať se pozná rozdíl mezi „jiné prostředí" a „regrese"), tvrdá
   pravidla a fronta práce. **Proveď převzetí podle bodu 2, než začneš cokoli měnit.**
2. **[docs/pokracovani.md](docs/pokracovani.md)** — popisný stav: co je hotové, jak
   appku rozběhnout načisto (`.dev.vars` se negituje!) a které migrace čekají na produkci.
3. **[docs/obsahovy-dluh.md](docs/obsahovy-dluh.md)** — co našel audit obsahu 2026-09-10 a čeká
   na ruční opravu (duplicity, prozrazené odpovědi, rod v hláškách, dlouhé odpovědi).

Práce žije na větvi **`claude/pokracujeme-e79708`**. `master` se posouvá těsně před nasazením
(viz [docs/nasazeni.md](docs/nasazeni.md)), takže bývá napřed i pozadu — sloučení i nasazení
jsou rozhodnutí hráče. **Po nasazení se hned vrať na pracovní větev**, jinak commity padají na master.

---

## Systémová rozhodnutí (log)

Nejnovější nahoře. Formát: **datum — název** + jednou větou co a proč.

- **2026-12-19 — Kartu s obrázkem na výsledku dne má KAŽDÝ přihlášený, i kdo není v pořadí.** Hráč: „proč tam zmizela ilustrace?“
  Účet provozovatele je od 18. 12. mimo soutěž, takže nemá místo, a karta visela na místě. Teď má kartu bez místa, s body (`mojeKarta` v `kviz.js`).
  Tlačítko po desáté otázce je „Mrkni, jak to dopadlo“ (bylo „Můj výsledek“).

- **2026-12-19 — NAŠE ZÁPISY DO D1 KONČÍ NA 70 000 DENNĚ, zbytek limitu patří hráčům.** Hráč: „kdyby to dosáhlo 70 000, ať to stopneme a nedotkne se to hráčů“.
  Na web se SQL nahrává JEN přes `npm run db:nahraj -- <databáze> <soubor>` (brzda po dávkách), nikdy `wrangler d1 execute --remote --file`.
  Stav `npm run limit`. E-mail při 70 000 posílá GitHub (`limit-d1.yml`, z `master`, secret `CF_ANALYTIKA`). Hlídá `test:limit`. Běžné dny mají 14 až 43 tisíc.

- **2026-12-18 noc — NASAZUJE SE VE DVOU KROCÍCH: nejdřív zamčený zkušební web, na ostrý až po schválení hráčem.** Hráč: „nejde udělat nějaká verze
  na webu jenom pro mě, a když si ověřím, že je to ok, tak to dáme na skutečně ostrou?“ **Platí pro každou session i pro ilustrace:**
  `npm run zkouska` → odkaz hráči → jeho „nasaď“ → `npm run deploy`. Nikdy `wrangler pages deploy` ručně na projekt `zemekviz`.
  Ven jde přesně vyzkoušený balíček (`scripts/nasad.js`, otisk v `verze.json`) a po nasazení se třemi tipy ověří, že databáze ukládá.
  Zámek `functions/_lib/zkouska.js` platí jen na `cestokviz-test.pages.dev`, heslo je v `.dev.vars`. Podrobnosti docs/nasazeni.md, hlídá `test:zkouska`.

- **2026-12-18 večer — VYČERPANÝ DENNÍ LIMIT ZÁPISŮ D1: nejpozději od 20:30 se neuložil jediný tip.** Hráč: „to je to nejhorší, co se může stát“.
  Bezplatný D1 má 100 000 zápisů denně ZA CELÝ ÚČET (reset 1:00 našeho času), naměřeno 176 402. Vyčerpalo je opakované nahrávání otázek:
  `db:sync` přepisoval pokaždé celý fond i s indexy. **Opraveno:** `ON CONFLICT … DO UPDATE … WHERE sloupec IS NOT excluded.sloupec`
  (beze změn 0 řádků místo 4 931), totéž u překladů, hlídá `test:offline`. Nebyla to síť ani nasazení, jak tvrdí zápis níž.
  **Klamavý příznak:** blokování je nárazové, něco projde (ve 21:48 otevření otázky, ve 22:00 mazání), ve 22:01 už hlásilo 500 i otevření otázky. Jeden úspěšný zápis tedy není důkaz, že to jede. „Spojení vázne“ ve hře tedy může být i chyba serveru:
  příčinu ukáže `wrangler pages deployment tail`, spotřebu `wrangler d1 info zemekviz`. Doporučený Workers Paid (5 USD měsíčně) rozhodne hráč.

- **2026-12-18 večer — Okno po přihlášení: fokus dostává OKNO, ne tlačítko. NASAZENO.** Hráč: „proč má to tlačítko jiný vizuál než všechny
  ostatní?“ Svítil na něm rámeček pro klávesnici: `okno()` v `kviz.js` dávalo fokus tlačítku a po návratu z Facebooku (nové načtení, bez kliknutí)
  ho prohlížeč bere jako ovládání klávesnicí. Enter okno potvrdí dál, Tab rámeček ukáže. Obecné `:focus-visible` v `quiz.css` už nemá `border-radius`,
  jinak tlačítkům měnilo zaoblení (16 → 6 px). **Nové okno nebo obrazovka: fokus na obal s `tabIndex = -1`, ne na hlavní tlačítko.**

- **2026-12-18 — PO PŘIHLÁŠENÍ SE UKÁŽE OKNO „Přihlášení se povedlo!“. Přihlášení přes Facebook hráč ověřil cizím účtem, funguje.** Hráč:
  „mělo tam naskočit nějaké popup okno… nikde jsem to z toho nepoznal“. `vitejOkno()` v `kviz.js`: přezdívka, kde je profil, „Hrát dnešní
  desítku“ (rozehráno „Pokračovat ve hře“), u nového profilu „Profil je na světě!“. Platí pro Facebook, Google, e-mail i PIN, jednou po
  přihlášení (`cerstve`), ne po obnovení stránky. Okna kreslí společné `okno()`, i „Proč se přihlásit?“. Nové texty nemají překlad.
  **Bez ilustrace a bez odkazu „Teď ne…“** (hráč obojí hned zamítl), zavírá křížek, Escape nebo klepnutí vedle.

- **2026-12-18 — Obrazovka „Ještě přezdívka“ má ilustraci. NASAZENO.** Hráč: „chybí tu ilustrace“. Karta jako profil a výsledek dne,
  obrázek `assets/kviz-prezdivka-siroky.jpg` (Gemini od hráče: cestovatel se čtyřmi klobouky a falešným knírem, kufr převleků), formulář
  v tmavší patičce, hostitel s bublinou tu není. Na nízkém okně notebooku je karta menší, ať je Hotovo vidět.

- **2026-12-18 večer — VÝPADEK SPOJENÍ UŽ HRU NEZASEKNE. NASAZENO.** Hráči zůstalo na telefonu „Tip se nepodařilo odeslat.“ a zamčené odpovědi bez další cesty
  (minutu po nasazení, příčina nejistá: nasazení, nebo síť). `odpovez()` v `kviz.js` teď tip posílá znovu, dokud běží čas otázky, i při 5xx a 429, pokus se po 6 s
  bez odpovědi vzdá. Když se to nepovede, po vypršení času přijde odhalení a „Další otázka“. Hlídá `test:offline` (skutečná funkce s falešným časem).

- **2026-12-18 večer — KARTA S OTÁZKOU DÝCHÁ (jen počítač, od 900 px). NASAZENO.** Hráč: „pořád je to moc nahuštěné na sebe“. Velké okno: otázka → odpovědi 28 px,
  odpovědi → hláška 34, obrázek → karta 24, okraj karty 28/32; dlaždice odpovědí stejně vysoké. Notebook menší mezery, telefon a výběr z více možností beze změny.
  **Před nasazením porovnat data/bez-ilustrace.json z webu s gitem:** session s ilustracemi nasazuje obrázky, které v gitu ještě nejsou, a čistá kopie by je smazala.

- **2026-12-18 — ÚČET PROVOZOVATELE HRAJE DENNÍ DESÍTKU MIMO SOUTĚŽ. NASAZENO (`master` `d005b22`, nasazení `2b54b0da`).** Hráč nad
  „Vítěz včerejška: Evzen“: „moje jméno tam nedávej!!“. `MIMO_SOUTEZ` v `functions/_lib/denni.js` (id účtu): není vítěz dne
  ani týdne (ani v příspěvku na sítě) a přezdívka není v pořadí; on sám po dohrání nevidí své místo. Když den nedohraje nikdo jiný
  s přezdívkou, blok Vítěz včerejška na úvodu prostě není. **Jméno provozovatele na web nikdy nedávat, ani v ukázkách.**

- **2026-12-18 — Karta s otázkou má na počítači víc vzduchu. NENASAZENO.** Hráč: „pořád je to moc nahuštěné na sebe. nedýchá to“.
  Vysoké okno: okraj karty 28/32 px, štítek → otázka 12, otázka → odpovědi 28 (bylo 8), odpovědi → hláška 34, obrázek → karta 24,
  dlaždice odpovědí stejně vysoké. Notebook mírněji (20/26), na 1366×650 se vše vejde. Výběr z více možností a telefon beze změny.

- **2026-12-18 — Hláška už neopakuje verdikt ani s předponou a pomlčkou. NASAZENO 18. 12. i s databází.** Na webu zůstalo „Tentokrát vedle. Tentokrát
  vedle – …“: `bezOpakovani()` znala jen „Vedle“ s tečkou nebo čárkou. Teď stříhá i „Tentokrát vedle –“, „Odvážný tip, bohužel vedle –“,
  „Bez zaváhání správně.“ a spol., ne obraty jako „Vedle mísy“. `test:offline` projde všechny hlášky ve fondu.
  `pe-q-futbol`: Peru se vrátilo po 36 letech, ne „více než 36“ (1982 → 2018); vysvětlení už neopakuje odpověď. **Při nasazení `db:sync --remote`.**

- **2026-12-18 — V POŘADÍ DNE JE VŽDY ASPOŇ 27 HRÁČŮ a úvod říká „Nejlepší z N hráčů“.** Hráč: „není tam z kolika… vždy musí být min. 27 lidí, i když budou fejkový“.
  Mění komparz z 16. 12.: CIL 27, prvních 27 je vidět hned od půlnoci (noční sovy zrušené), dalších 3–9 přibývá přes den. Od 27 skutečných hráčů
  předchozí den komparz jen doplňuje do 27. Úvod bere počet i „moje místo“ přes vceraSKomparzem(), takže sedí s výsledkem dne; vítěze dál určuje databáze.

- **2026-12-18 odpoledne — NASAZENO VŠECHNO Z 17.–18. 12.** Zápisy z těchto dvou dnů níž s „NENASAZENO“ jsou tím na webu.
  `db:sync --remote` proběhl (8 hlášek „[object Object]“ → 0, Mandela opravený), účty a odpovědi beze změny (5 lidí, 47 účtů).
  94 ilustrací, které byly jen na webu, je teď v gitu i v `master`, takže se dá nasazovat rovnou z pracovní složky.
  `sw.js` VERZE v7 kvůli vyměněnému `kviz-hero-siroky.jpg`. **Po výměně obrázku pod stejným názvem zvednout VERZI**, jinak vracející se hráč vidí starý.

- **2026-12-18 — Druhá várka podle person (hráč vybral body). NENASAZENO.**
  - **Výsledek dne:** pořadí hned pod kartou s místem, rychlá hra až pod pořadím (Ondra: „jde mi hlavně o pořadí“).
  - **Úvod:** podtitulek zkrácen na „Každý den deset otázek o světě. Vízum nechceme, kufr nevážíme.“ (Tadeáš: moc textu).
  - **Předokno hádanky:** jedna věta „Najdi v obrázku schované známé kousky. Máš 90 vteřin, čas běží až po tlačítku.“
  - **Domeček** má pod sebou popisek „Domů“ (babička nevěděla, kam ikona vede), `.kz-uvodpopis`, mimo tok.
  - **Řádek nad otázkou** (země · téma · obtížnost) 13 px tučně a tmavší, vysvětlení v barvě textu, ne šedé.
  - **Pravidla bodů** s příkladem: „Odpověď v polovině času dá 150, okamžitá skoro 200.“
  - Výzva „Zlatá medaile zatím čeká na celnici…“ (nikdo ji nechápal) → „Jsi první, jenže zatím bez jména na
    startovní listině. S profilem se zapíšeš a ostatní uvidí, koho mají porazit.“
  - **`za-q-rugby1995` (Mandela):** dva ze čtyř tipů byly o předání trofeje, takže se odpověď dala odhadnout. Všechny
    tři distraktory teď mluví o trofeji a mají podobnou délku. **Při nasazení `db:sync --remote`.**

- **2026-12-18 — NOVÁ ILUSTRACE NA ÚVOD DENNÍ DESÍTKY** (`assets/kviz-hero-siroky.jpg`, 1100×619). Hráč: „ta ilustrace je
  vlastně nejpodstatnější“, má „evokovat chuť k cestování a objevování“ a „nést barvu červeného tlačítka“. Je to
  PŘEMALOVANÝ dosavadní turista (hráč ho chtěl zachovat, „dá se to udělat líp“), vygeneroval ho hráč sám v Gemini
  ve třech krocích Upravit: pop-up krajina z mapy + korálový batoh, šátek, balon a máky → mapa jako skutečná stará
  mapa s ohyby a korálovou čárkovanou cestou ke křížku s jiskrou (pohádkové obrázky v mapě „nepůsobí věrohodně“).
  **Zamítnuté směry:** parta u stolu na glóbu („moc AI“), trojice s mapou na glóbu, glóbus jako vajíčko u snídaně
  („není to ono“), poutník vykračující z mapy do krajiny zezadu („není vidět do radostného obličeje“).
  Ořez `object-position: 50% 10%`: celé vlasy i křížek na pruhu notebooku (838×271), telefon 325×181 skoro celý.

- **2026-12-18 — Opravy po pěti personách (babička, táta, studentka, kvízař, puberťák). NENASAZENO.**
  - **„[object Object]“ v hlášce:** 8 starších otázek má `quip_*` jako objekt po pásmech a `seed-d1.js` i `sync-d1-questions.js`
    ho zapisovaly přes `String()`. Nově helper `hlaska(q, v)` bere text pro pásmo otázky. **Je to i v produkční D1, při
    nasazení nutný `db:sync --remote`.** Klient má navíc pojistku `textHlasky()` v `kviz.js`.
  - **Zdvojený verdikt** („Správně! Správně.“, „Tentokrát vedle. Vedle.“): `bezOpakovani()` v `kviz.js` utne začátek hlášky,
    když opakuje verdikt („Správně“ / „Vedle“ s tečkou, vykřičníkem nebo čárkou), a zbytek začne velkým písmenem.
  - **Přepínač pořadí** je jedna lišta se dvěma záložkami, vybraná plná (`.dn-prepinac`).
  - **Hádanka s výběrem:** nad dlaždicemi „Označ 3 možnosti a potvrď Hotovo.“, počítadlo při nule „Zatím nic neoznačeno“,
    vypnuté Hotovo je čárkovaný obrys místo vybledlé plochy.
  - Větší podněty (přeskládat výsledek dne, sdílení výsledku, série dní v profilu, změna přezdívky) čekají na hráče.

- **2026-12-18 — Skóre ve hře je „Body: 0“ bez ikony (hráč zkusil i „Tvoje body“ a vrátil; hvězdičku pak odstranil: „vůbec se nehodí“), ne holá hvězdička.** Hráč: „ta hvězdička nikomu vlastně nic neříká“.
  Text `.qz-pilltext` (stejně velký jako číslo, hráč: „stejnou velikostí jako ta čísla“) v praporku skóre ve všech režimech: `scorePillHtml` v `quiz.js`, obě místa v `kviz.js`,
  `pillScore` v `online.js` (tabulky a výsledky dál bez slova). „Otázka N/10“, „Body:“ i číslo jedním písmem 19 px / 800 (do 420 px šířky 17 px; hráč: „každý je jiná velikost“), praporek se nezalomí; na 375 px se lišta vejde.
  Taky 18. 12.: obrázek na kartě úvodu ukotven shora (`50% 0%`, hráč: „neuřež mu tu hlavu“).

- **2026-12-17 — VYSOKÉ OKNO POČÍTAČE: obrázek přes celou šířku, pod ním otázka a odpovědi 2 × 2. NENASAZENO.**
  Hráč po náhledu: „u velkého monitoru je to ok“ → „jen vysoká okna“. Blok na konci `quiz.css`, `@media (min-width: 900px)
  and (min-height: 850px)`: karta 840 px, rám s vlajkou 300 px, po odpovědi ilustrace 16:9 přes celou šířku, hláška
  a „Další otázka“ (`.qz-extra`) pod otázkou. **Práh 850 px výšky okna:** monitor 1920×1080 má okno ~910 (hráčův),
  notebook 1366×768 ~650 a tam by vysvětlení po odpovědi spadlo pod okraj, takže zůstává rozložení vedle sebe
  (ověřeno na 1366×700). Hádanka s výběrem se vynechává (`:not(:has(.kz-vyber))`), má vlastní rozložení. **Obrázková otázka** (obrázek je zadání, `.obr`) má rám
  16:9 celý už u otázky (hráč: „tenhle obrázek může být klidně i vyšší“), strop `100vh − 430px`, aby se vešly odpovědi
  (naměřeno 1920×911: rám 852×482, odpovědi končí na 869). Ruší pro
  vysoká okna „sloupce vedle sebe od 900 px“ z 2026-07-31.

- **2026-12-17 — Pod pravidly na úvodu je ohlášení „Připravujeme / Párty hra“. NENASAZENO.** Hráč: „tuhle ilustraci
  dej pod pravidla a napiš tam, že připravujeme Párty hru“. Karta `.dn-pripravujeme` ve stylu pravidel, nic se na
  ni nekliká; text „Jeden telefon nebo tablet, celá parta u stolu a otázky z celého světa. Kdo prohraje, myje nádobí.“
  Obrázek `assets/kviz-party-siroky.jpg` (pikník na glóbu) je složený lokálně z čtverce `auth-hero.jpg` (512 px,
  okraje rozmazané, mírně měkký); Gemini měl 17. 12. vyčerpaný limit. **Až bude limit, nechat rozšířit v Gemini**
  jako `kviz-rychla-siroky.jpg`.

- **2026-12-17 — MŮJ PROFIL VYPADÁ JAKO VÝSLEDEK DNE. NENASAZENO.** Hráč: „zase je tam nahoře bublina s panáčkem…
  to jsme všude zrušili… je to oproti ostatnímu dost nudné, bez ilustrací“. `kresliProfil()` v `kviz.js`: bez hostitele,
  domeček vlevo nahoře místo „Zpět na kvíz“, karta s obrázkem; **zatím velbloud z pravidel** (`kviz-pravidla-siroky.jpg`). Ruku s pasem
  i devět ilustrací k otázkám hráč zamítl („vůbec se nehodí“, „ani jedna“). **Až bude limit Gemini, vyrobit obrázek
  na míru:** cestovatel u hraniční budky, úředník mu dává razítko do pasu, bez nápisů, „Cestuješ jako“ + přezdívka, Odhlášení a Smazání jako sekce karty pod čarami, 840 px jako úvod.
  Texty bez živých večerů („Profil i výsledky zůstávají“, „V pořadí odehraných dní…“).

- **2026-12-17 — ILUSTRACE KE ZBÝVAJÍCÍM OTÁZKÁM SE GENERUJÍ PRŮBĚŽNĚ VE WEBOVÉM GEMINI, POSTUP A PRAVIDLA. NASAZENO PO DÁVKÁCH.**
  Hráč: „vytvářej průběžně nové ilustrace… generuj primárně pro otázky pro dospělé… ověř, že se hodí k otázce, a nasaď na ostrý web“.
  Stav po první dávce: 34 hotových, na webu; bez ilustrace zbývá ~1 984 (z toho ~1 461 dospěláckých).
  - **Pořadí fronty** (`fronta.js` ve scratchpadu): nejdřív nedětské, pak země s nejmenším počtem hratelných otázek (fj, ke, tw, mn, ph…).
  - **Postup:** web Gemini s přiloženým `assets/country-ch.jpg`; skript vloží `irony_prompt` do `.ql-editor`, počká na obrázek a stáhne ho jako `zk__{id}.png` (1344×756); `prevezmi.js` zkontroluje rozměr a duplicitu (otisk 16×9, práh 9) a uloží `img/{id}.jpg` 1344×768 q84. Tři záložky souběžně, v každé 6 otázek. **Skripty a fronta jsou jen ve scratchpadu.**
  - **Past:** stažený obrázek se jednou přiřadil ke špatnému id (housle místo papriček), duplicitní otisk to nezachytil při prahu 4 → práh 9. Každou dávku projít očima (archy.js) a porovnat s otázkou.
  - **Limit Plus:** ~35 obrázků na okno, reset ve 0:22 (gemini.google.com/usage). Hráč: minutu po resetu vždy rozjet další dávku, ve weekly limitu nechat 10 % volných pro jeho generování (stop při 90 %). Weekly bylo 42 %.
  - **Nasazení bez cizích rozdělaných změn:** `git worktree` z `origin/master` + zkopírované nové `img/`, `build-index`, `db:sync` (+34 otázek v D1, 4 817 → 4 851), `wrangler pages deploy dist --branch master` z worktree. V pracovní větvi leží neposlané změny (předokno, rychlá hra), ty se tím nenasadily.

- **2026-12-17 — RYCHLÁ HRA SE VRACÍ, ALE JEN PO DOHRÁNÍ DENNÍ DESÍTKY. NENASAZENO.** Hráč: „když hráč dohraje,
  tak má vlastně šlus, kdyby se chtěl ještě něco zahrát“; ze tří cest (rychlá hra, archiv dní, hra podle
  země) zvolil rychlou hru. Karta „Ještě nemáš dost? / Zahraj si rychlou hru / 10 otázek navíc z celého
  světa. Do pořadí se nepočítají.“ (`rychlaDenniHtml()` v `kviz.js`) je na výsledku dne pod odpočtem
  a na úvodu pod hlavní kartou, **obojí jen při `dohrano`**. Na úvodu je po dohrání hlavní tlačítko „Chci si ještě zahrát“ (bez šipky), které sjede ke kartě
  rychlé hry, a „Můj výsledek“ je pod ním vedlejší (hráč: „svůj výsledek už znám, když jsem to dohrál“) — před dohráním by desítce konkurovala
  (důvod, proč ji 13. 12. z úvodu sundal). Hru vede beze změny `rychlaHraKviz()` v `quiz.js` (500 veřejných
  otázek z `data/rychla-hra.json`, denní desítka je nebere přes `BEZ_RYCHLE`). Na jejím konci je místo
  pozvánky „na večer“ box „Zítra nová desítka“ (`ZKKviz.denni()`), „Domů“ vrací na úvod denní desítky.
  **Karta vypadá jako karta pravidel** (hráč: „ať je to ve stejném stylu jako nad tím a pod tím“): široký
  obrázek `assets/kviz-rychla-siroky.jpg` (1100×535) nahoře, pod ním na středu „Ještě nemáš dost?“, věta, akce
  „Zahrát rychlou hru“ jako tlačítko se šipkou (`.dn-rychlatlac`), korálové a stejně velké
  jako hlavní tlačítko denní desítky (třídy `qz-go dn-hlavni`; hráč: „taky červené a stejně velké“); **„Ukázat/Schovat pravidla“ je stejné tealové tlačítko, ale bez šipky** (hráč: „tlačítko.
  bez šipky“); malovaná šipka dolů z karty pravidel zmizela; na úvodu široká jako ostatní karty (840 px). Obrázek: Gemini přes Chrome,
  přiložený čtverec `mode-quick.jpg` a zadání „keep this attached illustration… only extend the scene to the left
  and right… wide 16:9“ (překreslil ho, ale ve stejném duchu), ořez 1344×653 → 1100×535.
  **Pravidla na úvodu to nově zmiňují** (hráč: „je tu zmíněna rychlá hra, poznávání osob z obrázků atd.?“):
  desátá hádanka s výběrem a jejích 90 s (z `limit_vyber_s`), poměrné body za ni a rychlá
  hra po dohrání (řádek o obrázkových otázkách hráč vyřadil: „tohle tam není potřeba“). Věta „na každou otázku je 30 vteřin“ zůstala, hned pod ní je výjimka pro desátou.
  **Lišta rychlé hry je jako u desítky** (hráč: „proč je tam pořád ta horní lišta… to už jsme přece řešili“):
  bez hostitele a křížku, domeček vlevo, „Otázka N/10“, skóre vpravo. Třída `dn-rychlahra` na `#qz-shell`
  (nasazuje `rychlaHraKviz()` jen v denní desítce, sundává `close()`).
  **Šířky jsou na úvodu i na výsledku stejné, 840 px od 768 px** (hráč: „ty šířky jsou jiné na úvodu a pak
  u konce… je to pak matoucí“): karta s místem, karta rychlé hry, pořadí i přehled otázek (dřív 560/760).
  **Konec rychlé hry vypadá jako výsledek dne** (hráč: „vypadá úplně jinak než u klasické desítky… i ten rozbor…
  musí to být stejný vizuál“): `endRychlaDenni()` v `quiz.js` kreslí domeček, „N z 10 správně“, kartu s obrázkem
  kufru, „Rychlá hra“, body, Hrát znovu a pod čarou „Zítra nová desítka“; `rozborDenniHtml()` dělá přehled
  „Otázky a odpovědi“ s kostičkami a velkými obrázky stejnými třídami jako `rozborHtml()` v `kviz.js`.
  Archiv minulých dnů zůstává kandidátem na později. Hlídá `test:offline`.

- **2026-12-17 — Výsledek dne bez profilu začíná KARTOU S MÍSTEM. NENASAZENO.** Hráč nad screenshotem
  z telefonu: „ideální by bylo, aby to začínalo rovnou tímto, max tam nad to dát to 6 z 10“. Pořadí
  v `kresliVysledekDne`: „6 z 10 správně“ → karta s vítězem a místem (`kartaHtml`) → datum, kostičky,
  srovnání, body a zbytek. **Přihlášený v pořadí má od 17. 12. tutéž kartu bez výzvy** (hráč: „po
  přihlášení zmizela ta část s obrázkem?“ → „přidej kartu“): štítek „V dnešním pořadí“ (po půlnoci „Konečné
  pořadí dne“), velké „N. místo z M“ a před půlnocí „Do půlnoci se to ještě může hnout.“ (`mojeKarta`);
  první znění „Z 28 cestovatelů v dnešním pořadí.“ hráč vrátil jako „češtinsky dost divné“;
  pod místem jsou i body s hvězdou („body tam dej taky“), **i na kartě hosta** s přihlášením (hráč: „to jsem
  chtěl přidat k obrázku“; po půlnoci host karta bez místa, body zůstanou dole); **datum a srovnání („Lepší výsledek než X %“)
  jsou na kartě pod dělicí čarou** (`.dn-kartaspod`; hráč: „to dej taky k obrázku… třeba pod nějakou dělící čáru“),
  u hosta nad patičkou s přihlášením; pod nimi i odpočet „Nová desítka: za …“ („tohle patří taky k obrázku“). Bez karty (přihlášený bez přezdívky) zůstávají volně jako dřív a v řádku pod srovnáním pak zůstanou jen dny v řadě;
  řádek „Dnešní místo: N. z M“ pod body pak zmizí, ať se místo neukazuje dvakrát. Bez přezdívky beze změny.
  Naměřeno 375×812: nadpis 46–87, karta od 109 (mezera 22), datum pod kartou o 40 px.

- **2026-12-17 — HÁDANKA S VÝBĚREM: PŘEDOKNO, 90 s a na telefonu obrázek rovnou zvětšený. ZKUŠEBNĚ, NENASAZENO.**
  Hráč nad pyramidami: „když si to nezvětším, tak nemám šanci to poznat“ → „zkus variantu 1, když to bude
  blbé, tak to vrátíme“. V rámu 340×190 px má postava schovaná v davu ~20 px.
  - **`LIMIT_VYBER_S` 60 → 90** (`functions/_lib/denni.js`). `GET /api/denni` nově posílá `vyber` (indexy
    otázek s výběrem) a `limit_vyber_s`; nic to neprozrazuje, výběr je vždy desátý.
  - **Předokno** (`predokno()` v `kviz.js`): „Finále pro bystré oči“, kolik je času a že se spustí až
    tlačítkem „Pustit se do toho“. **Text nemluví jen o postavách** (hráč: „jsou to vždy jen postavy?“):
    hádanky hledají i filmy, pohádky, knihy, stavby, sochy, zvyky, vynálezy, jídla nebo země.
    Ilustrace `assets/dn-predokno.jpg` (1100×472): cestovatel s obří lupou, v ní zvětšený kolemjdoucí,
    za ním náměstí s davem. Vygenerováno v Gemini přes Chrome s `kviz-pravidla-siroky.jpg` jako předlohou
    stylu; zadání „SCENE: cheerful tourist in a safari hat… enormous brass magnifying glass…“, MOOD
    cheerful. Do `ui-irony-prompts.json` nepatří (ten generuje čtverce).
    **Otázka se stáhne AŽ po tlačítku**, protože stopky běží od jejího vydání serverem. Potvrzení se pamatuje v `localStorage dn_predokno:<den>:<n>`, takže po obnovení
    stránky uprostřed otázky předokno nepřijde znovu (čas mezitím běží).
  - **Telefon (do 767 px): lupa se otevře sama** hned po načtení obrázku, s časem a tlačítkem „Vybrat
    odpovědi“ místo „Zavřít“ (`otevriLupu(img, true)`).
  - **Počítač (od 900 px): obrázek NAHOŘE přes celou šířku, karta s dlaždicemi POD NÍM** (hráč: „na pc
    ten obrázek může být normálně velký“, pak „na velkém monitoru… větší obrázek a pod ním ten text“,
    po ukázce „nechat takhle“). Jen u výběru se `#qz-body` rozšíří na 1280 px; šířka obrázku je
    `min(100%, (100vh − 150px) · 16/9)`, takže je vždy vidět celý i s lištou. Dlaždice v 5 sloupcích.
    **Výjimka z „hrací plocha drží 980 px“ (2026-09-01) platí jen pro tento typ.** Naměřeno 1920×855:
    obrázek 1238×696 (vedle karty bylo 920×518). **Vědomá daň:** dlaždice a Hotovo jsou pod okrajem,
    hráč sjede dolů, a odpočet v kartě při prohlížení obrázku nevidí. Na nízkém notebooku (~650 px
    výšky) je obrázek menší než dřívější rozložení vedle sebe; neověřeno.
  - **„Na úvod“ je kulaté tlačítko s domečkem** (`tlacitkoDomu()` v `kviz.js`, `assets/ico-domu.png`),
    u všech otázek denní desítky, v předokně a od 17. 12. i na výsledku dne (vlevo nahoře na výšce nadpisu,
    místo tlačítka „Na úvod“ pod odpočtem; hráč: „na úvod se tam nehodí… dej ho někde nahoru“). Na počítači
    lícuje s levou hranou karty pod ním („ten domek je tu ustřelený“). Hráč: textový odkaz v liště „tam nesedí“. Text zůstává
    v `aria-label` a `title`. **Ikona = jednoduchý tealový doodle na pár tahů štětcem** (Gemini, zadání
    „simple HOME ICON… hand-drawn doodle, single colour deep teal #2a7f7f… roof, square body, arched door,
    nothing more“). Dvě bohatší verze hráč zamítl: hladká klipartová chaloupka („nezapadá do konceptu“)
    a malovaná chaloupka s kufrem („přeplácané“). **Ikona v liště má být znak, ne ilustrace.**
    Pozadí se odstraňuje zaplavením od okrajů (scratchpad skript, potřebuje `NODE_PATH` na `node_modules`).
  - **Vrácení:** v `zapojVyber` smazat volání `hned`, z `otazka()` řádek s `potrebujePredokno`, limit zpět na 60.
  - `test-denni.js` nepočítal s výběrem (od 15. 12.) ani s komparzem v pořadí (od 16. 12.) a na čerstvé
    databázi padal; opraveno, 47/47. Nové texty nemají překlad (jazyky jsou vypnuté).

- **2026-12-17 — Tři opravy ze screenshotů z telefonu. NENASAZENO.**
  - **Zisk bodů se rozpadal do tří řádků** (★ / +161 / bodů): zisk nese třídu `kz-body` a tutéž dostal
    16. 12. seznam odrážek ve vysvětlení, takže na něj padl jejich `flex-direction: column`. Odrážky se
    nově jmenují **`kz-odrazky`**. **Než dáš nové třídě jméno, grepni, jestli už neexistuje.**
  - **Hádanka s výběrem bez označení hlásila „Tahle ti utekla.“** (jednotné číslo nad čtyřmi štítky
    „Uteklo ti“). Výběr má teď vždy „Nalezeno 0 ze 4.“, bez ohledu na to, jestli hráč něco označil.
  - **`eg-o-u-pyramid` měla v zadání „knižní cestovatelé“, ale v možnostech míchala postavy a názvy knih.**
    Sjednoceno na knihy („Hrdinové kterých čtyř slavných knih…“, „Dobrodružství Toma Sawyera“).
    **Při nasazení nutný `db:sync --remote`.** Obě kódové opravy hlídá `test:offline` (1375, ověřeno mutací).

- **2026-12-16 odpoledne — HÁDANKY S VÝBĚREM: STŘEDNÍ STYL, žádné „situace“, smí mít 3 správné. NASAZENO 16. 12. večer: `master` = `5ad2a92`, nasazení `949a68d1`.**
  Šlo s tím i všechno ostatní nenasazené z 16. 12. (komparz denní desítky, výsledek bez Pochlub se, vítěz dne
  na FB/IG). Migrace `2026-12-16-fb-vitez.sql` proběhla, `d1-sync.sql` 193 INSERTů. Před i po: 5 lidí, 47 účtů,
  4 dny; otázek 4 772 → 4 817. **7 vyřazených hádanek už v produkci bylo, nesmazaly se**, ale jsou zapsané
  v `kviz_pouzite` jako `vyrazeno-2026-12-16`, takže je denní desítka nevylosuje. `push-worker` (FB budík)
  NENASAZEN, chybí stránka a token.
  Hráč prošel všech 91 hádanek (přehled `.ilustrace/vsechny-hadanky/prehled.html`). Skryté z noci byly „brutálně
  těžké“, jeho původní a cestovatelské „moc jednoduché“ nebo „hloupé“. Výsledek: **v datech 67 hádanek** (38 skrytých
  + 29 dřívějších), 24 vyřazeno (obrázky zůstaly ve `vsechny-hadanky/`, seznam ve scratchpadu `opravy.js`).
  - **VEČER PŘEKONÁNO: styl „SCHOVAT MEZI PODOBNÉ“** (hráč: „ano, předělej tak i ostatní“, pak „nech je tak“).
    Střední styl vyšel u 14 hádanek pořád „moc lehký“: pohádková postava je i ve středním plánu nejnápadnější
    věc obrazu. Nově **každá stopa stojí mezi mnoha podobnými věcmi nebo lidmi** (Koloboček mezi bochníky,
    Mrazík mezi vousáči, babička se zlatou rybkou mezi pacienty se sklenicemi), nic nelétá, nic není přehnané.
    Zadání: scratchpad `prompty8.js` (šablona B1+B2+B3). Předěláno 14 obrázků (zálohy `.ilustrace/podobne/`,
    přehled `vsechny-hadanky/podobne.html`), i hráčova mokrá ulice. Zatoulané stavby stojí nově na méně
    okatých stavbách (Atomium, Braniborská brána…), slavné jsou mezi špatnými. **Gemini neumí zkroucenou
    lžičku** (2× selhalo), proto hospoda má 3 správné a Pelíšky jsou mezi špatnými. Přístav, hřiště a mokrá
    ulice jsou pořád spíš snazší, hráč je nechal.
  - **Střední styl = vzor `it-o-namesti-se-sochami`** (hráč: „líp“): ~25 lidí, hledané postavy STEJNĚ VELKÉ ve
    středním plánu mezi ostatními, ne vystavené v popředí ani drobné u kraje, každá s JEDNOU jasnou rekvizitou
    nebo akcí, jemný vtip. Zadání pro Gemini: scratchpad `prompty7.js` (předloha stylu dál `us-o-mokra-ulice.jpg`).
    Tak bylo přegenerováno 13 obrázků (původní v `.ilustrace/puvodni-snadne/`) a do dvou přidán pátý turista
    (Indie na japonském nádraží, Egypt na letišti). **Hráčova mokrá ulice zůstala** — Gemini ji jen okopíroval.
  - **Typ „situace místo postav“ (turistické trapasy, kulinářské hříchy, letištní utrpení…) se už NEDĚLÁ** —
    odpověď nemá znalostní kotvu, hádá se jen, co bylo v zadání. Hádanka musí stát na tom, co hráč ZNÁ (postava,
    film, pohádka, stavba, socha). Totéž platí pro dvě hádanky na stejné téma (Ezop, vědci) — jedna stačí.
  - **Hádanka smí mít 3 správné** (hráč: „tak tam budou tři… to je taky ok“). Appka i `validate` to unesou;
    nepoznatelná postava se vyřazuje, ne nechává. Postava neznámá u nás (sob Rudolf, Nils Holgersson, Čchang-e,
    Za zvukem hudby) do hádanky nepatří ani jako odpověď.
  - **Text v otázce nesmí napovídat** („Pozor, v jedné je vlk“, „Čtyři pohádky a jeden kovboj“).
  - Nápad na později: jemně chvějící se sklenice v CSS jako nápověda (Jurský park), hráč: „asi ano“.
  - Kontroly: `validate` bez chyb, `test:offline` 1373, `test:pool` 16, `db:sync` lokálně.

- **2026-12-16 — OD TEĎ SE PRACUJE JEN NA DRUHÉM POČÍTAČI.** Hráč: „chci teď pracovat jen na druhém PC“.
  Na prvním počítači (`C:\Users\Evzen\Desktop\kviz`) je všechno commitnuté a pushnuté (poslední `fc5e489`),
  nic necommitnutého ani ve stashi nezůstalo a jeho sezení ke kvízu jsou archivovaná. **Zdroj pravdy je
  GitHub, větev `claude/pokracujeme-e79708`.** Do gitu nejde `.dev.vars` (klíče): na tomto počítači musí
  existovat vlastní, vzor je `.dev.vars.example`. Kdyby se někdy pracovalo zase na prvním počítači, nejdřív
  `git pull`, jeho kopie je od 16. 12. pozadu.

- **2026-12-16 — Vysvětlení hádanek s výběrem je PO BODECH: jedna věc na obrázku = jeden řádek = jedna odrážka.**
  Hráč nad odstavcem u deštivé ulice: „ideálně v bodech“. Všech 52 hádanek přepsáno: `explanation` má řádky
  oddělené `\n`, každý je celá věta o jedné věci (bez „Film: …“, aby za dvojtečkou nebylo malé písmeno),
  „Navíc tu…“ je poslední řádek. `vysvetleni()` v `kviz.js` kreslí víc řádků jako `<ul class="kz-body">`
  (tečky v barvě appky), jeden řádek dál jako odstavec; platí u odpovědi i v přehledu dne.
  **Nové hádanky psát rovnou takhle.** Ověřeno v přehledu dne; odhalení hned po odpovědi v prohlížeči ne.

- **2026-12-16 — KOMPARZ DENNÍ DESÍTKY: v pořadí dne a týdne je aspoň 20 falešných hráčů. NENASAZENO.**
  Hráč nad „Zatím tu není nikdo s přezdívkou.“: „to tam být nesmí… aspoň dvacet fejkových, než se to rozjede“.
  Stejné rozhodnutí jako komparz živých večerů (2026-11-09), ale `functions/_lib/denni-komparz.js` nemá účty
  ani odpovědi: falešní se jen PŘIMÍCHAJÍ do toho, co hráč vidí v `api/denni/[den]/vysledek.js` (pořadí dne,
  pořadí týdne, „N. místo“, „lepší než X %“). V databázi nic není.
  - **Vítěz dne i týdne je VŽDYCKY ČLOVĚK:** každý falešný má vlastní strop 55–93 % nejlepšího skutečného hráče
    s přezdívkou. `vitezDne`, minulý týden na úvodu a příspěvek na sítě čtou databázi a komparz nevidí (hlídá test).
  - **Počet:** 20–26 na den MÍNUS lidé s přezdívkou z PŘEDCHOZÍHO dne (ať během dne nikdo nemizí). Jak lidí
    přibude, komparz sám odejde; s 26+ lidmi denně je nula.
  - **Během dne přibývají:** tři noční sovy dohrají 0:02–1:30, ostatní 6:30–23:30. Kdo je dnes v komparzu,
    se vybere napřed a čas rozhoduje jen o tom, kdy je vidět (jinak falešný hráč během dne zmizel, chyceno testem).
  - Přezdívky: 24 z komparzu večerů + 25 z fiktivního žebříčku (bez „Kapitána Kompase“, ten je v příkladu u e-mailu).
    Shoda se skutečnou přezdívkou se vynechá. Deterministické podle data.
  - Prázdné pořadí (už jen výjimečně) říká „Den teprve začal, pořadí se plní během dne.“, ne že tu nikdo není.
  - `npm run test:komparz-denni` 307 kontrol (v `predeploy`), mutace 4 ze 4.
  - **Vypnutí:** v `vysledek.js` vrátit `poradiDne`/`tyden` bez `smichej`/`tydenSKomparzem` a `ostatni` bez komparzu.

- **2026-12-16 — SEKCE „POCHLUB SE“ Z VÝSLEDKU DNE PRYČ; vítěze dne zveřejňujeme sami i na INSTAGRAMU. NENASAZENO.**
  Hráč nad kartou ke sdílení: „tohle vůbec nechápu“, „k čemu bych si stahoval obrázek… kam bych si to zkopírované
  dával?“ a pak „lidi se myslím moc nechtějí chlubit… uděláme to za ně na fb i insta“.
  - Z `kresliVysledekDne` zmizela sekce s kartou, „Sdílet výsledek“, „Zkopírovat výsledek jako text“ a „Uložit
    obrázek“; `kartaDne` a `textKeSdileni` smazané. **Karta ke sdílení v živém kvízu zůstává** (vypnutý režim).
  - `fb-vitez.js` má kanály `fb` a `ig`, každý se zapne sám (`FB_PAGE_ID` / `IG_USER_ID` + společný `FB_PAGE_TOKEN`).
    Instagram jde ve dvou krocích (`/{ig}/media` → `/media_publish`), text má navíc „odkaz je v profilu“ a štítky.
    Zámek je po (den, kanál), výpadek jedné sítě druhou neblokuje. Migrace se kvůli tomu změnila (ještě nebyla na produkci).
  - **Obrázek `assets/vitez-dne.jpg` (1344×704, 1,909 : 1)**, výřez z `img/ar-q-fangio.jpg`: Instagram bere nejvýš
    1,91 : 1, široký pruh z úvodu (2,6 : 1) by odmítl. Hlídá `test:fb` (39 kontrol, 5 mutací z 5).
  - **Past (znovu):** zpětné apostrofy v `node -e "…"` v Bashi se vykonají jako příkaz a z textu zmizí. Zápisy
    s kódem v `…` dělat nástrojem Edit/Write.
  - Zásady, podmínky a věta u volby přezdívky zmiňují i Instagram. Instagram musí být profesionální a propojený se
    stránkou, postup v docs/facebook-vitez.md.

- **2026-12-16 — VÍTĚZ DNE SE KAŽDÉ RÁNO SÁM ZVEŘEJNÍ NA FACEBOOKOVÉ STRÁNCE. Kód hotový, NENASAZENO, čeká na stránku a token.**
  Hráč: „nejde udělat, že bysme na fb každý zveřejnili vítěze dne?“ → „chci automaticky“ (ruční varianta s obrázkem
  pro pořadatele zamítnuta). Postup pro hráče: [docs/facebook-vitez.md](docs/facebook-vitez.md).
  - `functions/_lib/fb-vitez.js`, volá ho budík `push-worker/` (každou minutu, vedle push oznámení; chyba jedné
    části neshodí druhou). Od 8:00 v Praze pošle `POST graph.facebook.com/{FB_PAGE_ID}/photos` s obrázkem
    `assets/kviz-vitez-siroky.jpg` a textem; 5 textů se střídá po dnech, **žádný neříká počet hráčů**.
  - **Zapne se samo** s `FB_PAGE_ID` (vars ve `push-worker/wrangler.toml`) a `FB_PAGE_TOKEN` (secret Workeru).
  - Zámek `fb_prispevky` (migrace `2026-12-16-fb-vitez.sql`, jen CREATE) se zapisuje PŘED odesláním. Chyba se
    uloží a zkusí znovu nejdřív za 15 min, nejvýš 3×.
  - `npm run test:fb` 24 kontrol (v `predeploy`), běží proti **skutečné SQLite** (`node:sqlite`) s tabulkou
    z migrace: falešná databáze napodobující SQL první mutaci zámku propustila. 4 mutace ze 4 chyceny.
  - Zásady a podmínky doplněné (vítěz dne s výsledkem i na facebookové stránce, kdo nechce, napíše).
  - **Hráč se to dozví v appce při volbě přezdívky** (hráč: „měli bysme mu dát info, že to zveřejňujeme na fb,
    ale pod nickem“, pak „to není vtipné“): „Tahle přezdívka půjde do světa: do pořadí, a když vyhraješ den, i na náš
    Facebook. Skutečné jméno zůstane doma.“ (vybral asistent na hráčovo „vyber“) Bublina profilu nově jen „Ostatní z něj vidí jen přezdívku.“
  - **Při nasazení:** migrace `--remote`, `npm run deploy` (zásady), `cd push-worker && npx wrangler deploy`.
    NEOVĚŘENO: skutečný příspěvek a jestli ho při aplikaci ve vývojovém režimu uvidí veřejnost.

- **2026-12-16 — Výsledek dne NIKDY neprozradí, že hrálo málo lidí. NENASAZENO.** Hráč nad větou „První dnešní
  výsledek je tvůj. Zatím není koho porazit.“: „tohle se tam nesmí nikdy objevit, aby člověk neměl pocit, že hraje
  sám“. Pryč je i „Lepší výsledek než 2 z 3 dalších hráčů“, které počet prozrazovalo stejně. `srovnani()` v `kviz.js`:
  pod `MALO_HRACU = 10` dohraných (a když není procento) jen věta podle počtu správných, bez rodu, nad tím
  „Lepší výsledek než X % hráčů“. Platí i pro kartu ke sdílení. Hlídá `test:offline` (ověřeno mutací).
  **Při psaní nových textů o počtu hráčů platí totéž:** malé číslo se neukazuje nikde.
  **Pořadí má přednost před počtem správných** (hráč: „když jsem první, tak proč“ nad „procházkou v mlze“
  vedle karty „1. místo“): 1. místo „Zatím vedeš…“, 2.–3. „Zatím na stupních vítězů…“, po půlnoci bez „zatím“;
  **Hostitel (sova s bublinou) na výsledku dne NENÍ** (hráč: „Ano, sundej“): výkon by hodnotil podruhé
  po větě pod kostičkami. `.qz-shell:has(.dn-vysledek) > .qz-host`, obsah začíná na 46 px místo 96/118.
  V denní desítce tak sova zbyla jen na chybě načítání, u přihlášení odkazem a v profilu.
  **Výzva k registraci pod „1. místo“ nemluví o přezdívce** (hráč: „ta přezdívka je blbý“), ale o tom, že místo
  zatím neplatí. Vybral hráč ze čtyř návrhů: „Zatím cestuješ inkognito. S profilem se objevíš v pořadí
  a ostatní uvidí, koho mají dohánět.“ Od 2. místa níž končí „… a uvidíš, koho máš dohánět.“
  Pak hráč: „těch hlášek by mělo být i víc“ → **šest vět pro 1. místo a šest pro ostatní** (`VYZVY_PRVNI`,
  `VYZVY_DALSI`, `vyzvaKProfilu` v `kviz.js`), **střídají se po dnech** podle pořadového čísla dne, ne při
  načtení: obnovení stránky větu nezmění. Hash data se nehodil, rozdělení vycházelo nerovnoměrně.
  **Přehled „Dnešní otázky a odpovědi“: obrázek přes celou šířku karty a text pod ním** na každé šířce
  (hráč: „obrázek dej na celou šířku a pod něj text“). Ruší 300 px vlevo z 15. 12. Naměřeno: počítač
  obrázek 730×410, telefon 301×169, text 16/12 px pod obrázkem.
  Nad polem pro e-mail vybral hráč místo „Přezdívku si zvolíš hned potom“: „Stačí e-mail. Pod jakým jménem
  budeš cestovat, si vybereš hned potom. Klidně Kapitán Kompas.“ **17. 12. přepsáno** (hráč: „mělo by to
  začínat nějakým pokynem… nějak vtipně“), vybral ze čtyř: „Založ si profil a ukaž ostatním, kdo tu má
  nejlepší mapu v hlavě. Stačí e-mail, přezdívku vybereš hned potom. Klidně Kapitán Kompas.“
  **Týž den zkráceno** na „Založ si profil, stačí e-mail. Přezdívku vybereš hned potom, klidně Kapitán Kompas.“
  (hráč: „to se opakuje trochu to samé“ — věta nad patičkou už říká, proč se ukázat ostatním; patička říká jen jak).
  **Tlačítko u e-mailu je „Přihlásit se“, ne „Poslat odkaz“** (hráč: „nějak jednoznačně!“, „Poslat odkaz“
  se četlo jako posílání někomu). Pod polem řádek „Pošleme ti e-mail s odkazem. Klepneš na něj a je hotovo,
  žádné heslo.“, po odeslání zmizí (`#kz-emailjak`). Platí pro všechna místa, kde se kreslí `prihlasovani()`.
  **Přezdívka se NEzadává vedle e-mailu** (hráč se ptal, pak „nechat jak je“): platí jen pro nové hráče,
  Google/Facebook ji stejně chtějí až potom, obsazená by se ukázala až po odkazu a s ní by se stěhovalo
  i zaškrtnutí 13+. Volí se až po kliknutí na odkaz, jako dosud.
  ~~Tři štítky pod výzvou „Pořadí“, „Vítěz dne“, „Dny v řadě“~~ — **17. 12. ODSTRANĚNY** (hráč: „to je tam
  zbytečné… evokuje to, že je to klikací“). Pilulky v appce znamenají tlačítko; nevracet je ani jinak
  nastylované. Hlídá `test:offline`.
  **Přihlášení na kartě výsledku je patička v tmavším papíru** (`#f4ead8`, linka nahoře, přes celou šířku
  karty; hráč: „hodně textu… chce to pro oči rozdělit“): nahoře PROČ (místo, věta, důvody), dole JAK.
  Vysvětlení pod polem a souhlas jsou menší a tiché.
  **Výzva k profilu zůstává JEN po desáté otázce** (hráč 16. 12. potvrdil rozhodnutí z 13. 12.): na úvod se
  nepřidává ani řádek pod Hrát, ani připomínka „včera by to bylo N. místo“.
  **17. 12. jen přejmenován odkaz pod Hrát** na „Přihlásit se a hrát o vítěze dne“ (hráč: „není tam uveden
  důvod, proč bych se měl přihlásit“). Řádek navíc pořád ne; důvod nese text odkazu.
  Za odkazem je kulaté **„i“** (hráč: „dej za to i s vysvětlivkou… v popup“), otevře okno „Proč se přihlásit?“
  se čtyřmi důvody (`procPrihlasit()` v `kviz.js`): pořadí dne i týdne, vítěz dne („Druhý den ho tu uvidí všichni.“,
  blok Vítěz včerejška na úvodu od 0:30), jen e-mail bez hesla. Řádek o sérii dní v řadě a výsledcích na
  každém zařízení hráč vyřadil („tomu nerozumím, k čemu to je“); dny v řadě jsou osobní, nikde se nesoutěží,
  a celkové pořadí hráč zvažoval a nechal být, nováček by vedoucího nikdy nedohnal. Facebook tam schválně NENÍ, dokud
  příspěvky s vítězem neběží. Zavírá „Rozumím“, Escape i klepnutí vedle.
  Čtyři nové věty nemají překlad, tři zastaralé zmizely z `i18n/ui-*.js`.

- **2026-12-15 — SKLADBA DENNÍ DESÍTKY: 6 klasických (vlajka) + 3 hádání z obrázku + 1 výběr z více možností NA KONCI. NENASAZENO.**
  Hráč: „6 otázek s klasickou podobou, tři hádám z obrázku, 1 (poslední) s hádáním témat… těch šest a tři se
  budou náhodně střídat, ideálně aby nešly za sebou“. Ruší „každý den právě jedna obrázková“ z pilotu.
  - `vyber()` v `functions/_lib/denni.js` tahá tři skupiny kandidátů (`typ`: `vyber` / `obr` / `klas`; výběr se
    v SQL pozná podle `json_array_length(distractors) > 3`), `sestav` hlídá strop `NEJVYS = { vyber: 1, obr: 3 }`.
    Když obrázkové dojdou, místa zaplní klasické a den se sestaví dál.
  - **Pořadí (`seradDen`):** klasické od lehčích k těžším, obrázkové na vylosovaných místech tak, že mezi dvěma
    je vždy aspoň jedna klasická, výběr desátý. Obrázková může být i první (asi 43 % dní).
  - Pravidla „každá z jiné země“ a „4 lehčí + 6 těžších“ platí dál přes všech deset; obrázkové jsou dospělácké,
    takže z klasických bývají 4 lehčí a 2 těžší.
  - **Zásoba:** obrázkových se čtyřmi odpověďmi je 53 (asi 17 dní), hádanek s výběrem 29 (29 dní). Pak den
    potichu přejde na víc klasických, hlídat předem.
  - **Dalších 40 obrázkových otázek téhož dne:** 10 s novým obrázkem z Gemini (hůlky, bohové, šafrán, javor…)
    a 30 těžších nad hotovými ilustracemi (obrázek je kopie `img/{zdroj}.jpg`, dvojice se zdrojem v `RUCNI`).
    Fakta ověřena hledáním, 6 tvrzení zpřesněno.
  - `test:pool` 16 (+3: skladba na 300 losech, losování míst, den bez obrázkových; dvě mutace chyceny),
    `test:offline` 1 295. Ověřeno na vlastní kopii D1: K O K O K K K O K V.
  - **NASAZENO 16. 12. těsně po půlnoci** (`master` = `adf3c8a`, nasazení `d9264992`), spolu s výběrem z více
    možností a +96 otázkami z jiné session (sloučeno z `origin/master`, konflikty jen v datech, sloučeno po id).
    **Pořadí bylo obrácené než obvykle: kód, PAK `db:sync`**, protože starý server by hádanku s deseti
    možnostmi neuměl podat. Migrace žádná. Před i po: 5 lidí, 47 účtů, 4 hráči desítky; otázek 4 690 → 4 772,
    obrázkových 82. První den s novým kódem (16. 12.) vyšel K O K K O K K K O V; `kviz.js`, `quiz.js`
    a `quiz.css` na `cestokviz.cz` bajtově shodné s `dist`.

- **2026-12-15 — VÝBĚR Z VÍCE MOŽNOSTÍ: obrázková hádanka s deseti dlaždicemi, hráč jich označí několik. NENASAZENO.**
  Hráč nad obrázky „co se schovalo v hospodě“: „líbilo by se mi, kdyby tam bylo třeba 10 možností a já vybíral“.
  Zadání říká počet („V hospodě se schovalo pět českých filmů. Které?“), hráč označí nejvýš tolik dlaždic
  a potvrdí „Hotovo“. Jen denní desítka; ostatní obrázkové otázky se čtyřmi odpověďmi běží dál.
  - **Databáze se NEMĚNILA, všechno stojí na třech dohodách** (`functions/_lib/denni.js`, blok „výběr z více
    možností“): otázka se pozná podle dat (víc než tři `distractors`, správné v `answer` oddělené „ · “),
    pořadí v `denni.orders` je objekt `{ k, p }` místo pole čtyř čísel a odpověď v `denni_odpovedi.pick`
    je bitová maska označených. V datech má otázka `type: "vyber"` a musí být obrázková (`<cc>-o-…`).
  - **Pravidla (odsouhlasil hráč):** body jsou podíl z plného zisku (3 z 5 = tři pětiny), špatně označená
    nic neodečítá (strop počtu označených trestá hádání sám), limit 60 s místo 30, kostička a „X z 10“
    jen za úplnou odpověď. Když čas vyprší, odešle se, co hráč stihl označit.
  - **`lhuta`, `hotove` a `dokonci` berou sadu** (`s`), protože limit už není stejný pro všechny otázky.
  - **Ostatní losování ji vynechávají** (`jenCtyri()` v `pool.js`, použité i v živém kvízu, partě a denní
    pětce): kreslí jen A–D. Offline hra taky (`hratelnaOffline`), do D1 ji pouští `maMoznosti`.
  - **Telefon:** dlaždice ve dvou sloupcích, obrázek je při posouvání přichycený nahoře a nižší (34 % výšky
    okna). **Otázka se otevře posunutá o záhlaví** (`zapojVyber`, až po načtení obrázku; o přesnou
    vzdálenost rámu, protože `scrollIntoView` na přichyceném prvku přejede a schová čas) a **počítadlo
    s Hotovo drží u spodní hrany** (`.kz-vyberakce` sticky). **Po odpovědi se stránka posune tak, aby
    vyhodnocené dlaždice stály hned pod obrázkem**, ne k „Další otázka“ jako u běžné otázky (to by je
    schovalo za obrázek). Naměřeno 375×812: obrázek 6–288, čas 328, dlaždice 454–732, Hotovo 750–798;
    po odpovědi dlaždice 298–613, hláška do 726. Hráč to chtěl po dvou vzorcích (hospoda, ulice v dešti).
  - **SPRÁVNÝCH JE VŽDY ČTYŘI AŽ PĚT, možností deset** (hráč: „sedm je moc… stačí vždy čtyři až pět“).
    Když je na obrázku scén víc (hospoda a vlak jich mají sedm, koupaliště šest), nabídne se jen pět
    z nich a **zbylé se mezi možnostmi NESMÍ objevit**, jinak by byly správně a nešly označit. Zadání
    proto zní „Kterých pět… se schovalo…?“ a přebývající scény zmíní až vysvětlení („Navíc tu…“).
    Nové obrázky zadávat rovnou s pěti scénami.
  - **Dalších 23 hádanek vygeneroval asistent sám v Gemini** (Chrome hráče, přihlášený účet; hráč:
    „udělej maximum obrázků sám“). Celkem jich je 29, id `<cc>-o-…` napříč 12 zeměmi. Postup: nový chat,
    zadání se 5 scénami, a obrázek stáhnout přes JS (`<a download>` na `blob:` obrázek v okně Gemini má
    rovnou 1344×756 webp; `fetch` blobu blokuje rozšíření Acrobatu). Gemini zvládne 3 chaty souběžně;
    občas odmítne nebo spadne, stačí poslat znovu. **Každý obrázek projít očima proti seznamu scén:**
    dívka s perlou, Forrest Gump a Midas nevyšli, Malý princ prosákl jako skleněný zvon a skřítek v ořechu
    nesedí na žádný večerníček. Co na obrázku není, nepatří mezi správné; co tam je navíc, nepatří
    ani mezi špatné. Proto mají kavárna, pláž a zimní trh jen čtyři správné. Na bazaru je modrý džin
    podobný disneyovskému, zvážit přegenerování.
  - **16. 12. dalších 20 CESTOVATELSKÝCH hádanek, vždy přesně 4 správné** (hráč: „mezinárodní, ať je to
    i o cestování, dej jen 4 a klidně víc vtipu a sarkasmu“). Celkem 49. Témata: suvenýry na letišti,
    turistické trapasy v Pise, hotel jako z katalogu, japonské zvyky, italské kulinářské hříchy apod.
    Texty i zadání ve scratchpadu `hadanky3.js` (zapisovač hlídá 4 správné + 10 možností). Trajekt šel
    dvakrát: první záběr z dálky měl postavy tak drobné, že se scény nedaly najít; pomohl záběr zblízka
    („seen from close by so that people are large“). **Past v Chromu: psaní do pole Gemini občas
    skončí v jiné kartě**, proto před Enterem ověřit text pole (`.ql-editor`) přes JS.
  - **STYL HÁDANEK = `img/us-o-mokra-ulice.jpg` (ulice v dešti s Titanikem, obrázek hráče).** Hráč: „nejlepší
    ilustrace je ta moje s titanikem, v tomto stylu chci i další“. Rozdíl proti mým obrázkům z Gemini:
    **pohled z výšky očí nebo mírně shora, ne z ptačí perspektivy; málo postav (~15), velkých, ve středním
    plánu; jedna ulice nebo místnost s hloubkou jako filmový záběr; tlumený sépiový a šedozelený akvarel
    s volnou tuší, atmosféra (déšť, světlo), dobové kostýmy.** Hledané scény jsou hlavní postavy obrazu,
    ne drobné figurky v davu („busy search-and-find book page“ v zadání už NEPOUŽÍVAT). Do Gemini přikládat
    tenhle obrázek jako předlohu stylu.
    > **Upřesněno týž den: hledané postavy NESMÍ být zřejmé** (hráč: „ty ilustrace jsou moc zřejmé… vždy je
    > podstatné, abych si lámal hlavu s tím, co je správná odpověď“). Styl malby zůstává, ale kompozice ne:
    > **~30 obyčejných lidí a mezi nimi schované postavy stejně velké, ne uprostřed, nepózují, v barvách davu;
    > každou prozradí jen NARÁŽKA na příběh (housle v okně, zapomenutý střevíček na schodu, kladivo na stole),
    > nikdy typický kostým.** Zadání: `scratchpad/prompty5.js` (věta „must NOT stand out… subtle allusion“).
    > **Špatné možnosti musí být ze stejného světa** (k Thórovi Freya, Heimdall, Týr, ne Zeus), jinak se
    > hádanka vyřeší vyloučením. **Postavy mají být „docela složité najít“** (~40 lidí v davu, hledané u kraje
    > a vzadu, napůl schované) a **témata i zpěváci, herci a sportovci** (hráč). Skutečné osoby jen přes
    > narážku (gesto, rekvizita, účes), nikdy podobou ani jménem v zadání: Gemini by je odmítl a podoba
    > skutečného člověka do appky nepatří. Obrázky ve „zřejmém“ stylu (velké pózující postavy) se nepoužívají.
    > Postup do Gemini zrychlil vklad textu přes JS `document.execCommand('insertText', …)` do `.ql-editor`
    > (žádné psaní do cizí karty). **Limit Plus došel po ~25 obrázcích za okno** (stav: gemini.google.com/usage).
    > **Ráno 16. 12. (okno od 8:22) dalších 15, celkem 42 skrytých v datech** (texty `scratchpad/hadanky6.js`):
    > jazz, ruské pohádky, Vánoce, česká literatura, prales, Transylvánie, sídliště, Perrault, Krakov, Moskva,
    > pláž s filmy, německé pohádky, Klondike, rockové zákulisí, viktoriánský Londýn. Pomohlo do zkC přidat „every listed character must really
    > appear“ a u slabých obrázků **poslat stejné zadání znovu s přesnějším popisem chybějící postavy**
    > (Perrault, německé pohádky i Klondike napodruhé 4–5 z 5). **Pozor: kartu, kde se obrázek ještě
    > generuje, nepřepínat na nový chat**, obrázek se pak ztratí (pláž šla dvakrát).
    > **Noc 16. 12.: 27 skrytých hádanek v datech** (zapisovač `scratchpad/hadanky4.js` + texty `hadanky5.js`,
    > obrázky `.ilustrace/skryte/`, galerie `.ilustrace/hadanky-skryte.html`). Témata: bozi, knihy, muzikály,
    > legendy, skladatelé, vědci, cestovatelé, Shakespeare, bajky, hračky, filmy, panovníci, malíři, pověsti…
    > Okno ~33 obrázků (3 karty souběžně, 3 obrázky za ~1,5 min). **Na každém obrázku vyjde jen 3–5 z 5
    > zadaných narážek** (Gemini část vynechá), takže správné odpovědi se píšou AŽ podle výřezů, ne podle
    > zadání. Kde vyšly jen 3, obrázek šel do `.ilustrace/slabe/` (koncert, stadion, fotbal, zimní, Londýn,
    > nádraží, saloon, princezny). Text zadání vkládat přes `localStorage` šablonu (zkA/zkB/zkC) na doméně
    > gemini.google.com, ušetří to opakování dlouhého úvodu v každém volání.
  - **V datech je šest hádanek:** `cz-o-plna-hospoda`, `cz-o-plny-vlak`, `cz-o-plna-cekarna` (4 pohádky
    + Limonádový Joe), `cz-o-sberny-dvur`, `us-o-mokra-ulice` (řešení od hráče, `RESENI.md` u jeho
    obrázků) a `gr-o-plne-koupaliste` (řecké báje; Midas na obrázku chybí, je mezi špatnými).
    **Id nesmí nést slovo z odpovědi:** „ulice-v-desti“ kontrola odmítla kvůli Zpívání v dešti.
  - **Všech pět obrázků je na šířku 16:9** (hráč je v Gemini rozšířil z původních čtverců promptem „keep
    this image exactly, only extend left and right“; uloženo 1344×756). Na telefonu má obrázek 337×190
    a vejde se pod něj i 12 dlaždic s Hotovo; se čtvercem zůstávala šestá řada za lištou. Postavy vzadu
    jsou ale vysoké ~40 px, proto jde obrázek zvětšit, viz níž. **Krteček na sběrném dvoře je nahrazený
    krtinou s kalhotkami**; Pat a Mat, Bob a Bobek a Fík jsou nakreslení obecně. Prošlo kontrolou očima
    (nástěnka v čekárně má jen linky, SPZ jsou prázdné).
  - **17. 12. jde hádanka s výběrem zvětšit i v přehledu „Dnešní otázky a odpovědi“** (hráč: „i v rozboru bych
    měl mít možnost si to zvětšit“): štítek „Zvětšit“ v rohu obrázku, klepnutí i Enter otevře `otevriLupu`. Ostatní
    obrázky v přehledu zvětšit nejde. Hlídá `test:offline`.
  - **Obrázek hádanky jde zvětšit klepnutím, JEN u výběru** (hráč: „jen tady u tohoto typu“). Štítek
    „Zvětšit“ v rohu rámu, celý rám je tlačítko (`zapojVyber` → `otevriLupu` v `kviz.js`, `.kz-lupa`).
    Na telefonu má obrázek plnou VÝŠKU a posouvá se do stran (16:9 vyjde 1316×740; na šířku displeje
    by byl stejně velký jako v rámu), na počítači se vejde celý. Zavře klepnutí kamkoli, „Zavřít“,
    Escape a konec otázky (`zastav`). Čas otázky běží dál a pod lupou není vidět. Jde i po odpovědi.
  - Ověřeno v prohlížeči na vlastní kopii D1 (port 8792, `kviz-ukazka` v `launch.json`): částečná odpověď
    107 bodů a „Nalezeno 3 z 5.“, vypršení času, přehled „Dnešní otázky a odpovědi“. `test:offline` 1 154
    (+26, sedm mutací chyceno), `test:denni` 47, `test:pool` 13, `validate` 0 chyb.
  - **Šest nových textů nemá překlad** (`npm run i18n:klice`); jazyky jsou vypnuté. **Při nasazení:**
    `db:sync --remote`, pak kód. Migrace žádná.

- **2026-12-15 — Výsledek denní desítky přestavěn podle hráče. NENASAZENO.**
  Čtyři výtky ze zkoušky pilotu: bublina hostitele ležela přes datum, „Rozbor“ je blbé slovo a obrázky
  v něm moc malé, „co mi ty kostičky ukazují?“ a „musí to být atraktivní, abych měl chuť se registrovat“.
  - **Kostičky jsou očíslovaná tlačítka** (`.dn-tecky button`), pod nimi věta, co znamenají; klepnutí sjede
    na otázku v přehledu (`#dn-q-N`) a krátce ji orámuje. **17. 12. přesunuty z horní části výsledku
    pod nadpis „Dnešní otázky a odpovědi“** (hráč: „úplně odělej všude, nebo to dej až k tomuhle“);
    věta pod nimi i „2 z 10 správně“ u nadpisu přehledu zmizely (počet nese nadpis výsledku).
    Mezery: nadpis → kostičky 16, kostičky → první otázka 22. Nadpis i kostičky jsou na středu (hráč: „na střed“).
  - **Přehled se jmenuje „Dnešní otázky a odpovědi“** a obrázek má 300 px (bylo 132), na telefonu je přes
    celou šířku nad textem. Jen denní desítka (`.dn-rozbor`); živý kvíz a offline hra mají „Rozbor“ dál.
  - **Výzva k přihlášení je karta s vítězem v autě** (`kviz-vitez-siroky.jpg`), velkým „1. místo“, jednou
    větou a třemi důvody. `.kz-karta` je od 720 px řádek, proto `.kz-karta.dn-ulozit` vynucuje sloupec
    (bez toho se karta natáhla na 1 164 px). Po půlnoci místo pořadí nadpis „Zítra o vítěze dne“.
  - `.qz-end.dn-vysledek` má nahoře 96 px (telefon 118), obsah začíná shora. Odkaz na podmínky je teal.
  - **12 nových textů nemá překlad** do pěti jazyků (`npm run i18n:klice`). Jazyky jsou vypnuté, takže to
    hráč nevidí; před zapnutím `KVIZ_JAZYKY` doplnit. `test:offline` 1 116.

- **2026-12-15 — PILOT: OBRÁZKOVÉ OTÁZKY. Obrázek je zadání, stojí místo vlajky a ZŮSTÁVÁ i po odpovědi. NENASAZENO.**
  Hráč: „šlo by udělat i to, že by se otázka vztahovala k obrázku, který by byl místo vlajky?“
  Původně obrázek po odpovědi střídala vlajka; hráč při zkoušce: „ty obrázky neměň za vlajku, nech to tam“.
  Vlajka v rámu obrázkové otázky není vůbec, zemi po odpovědi řekne řádek v kartě.
  - **Pozná se podle id `<cc>-o-<slug>`** (`jeObrazkova` v `quiz.js`, `OBRAZKOVA` ve `functions/_lib/denni.js`,
    kontrola ve `validate`). Sloupec v D1 na to není, kvůli pilotu se nemigrovalo. Id nesmí obsahovat
    slovo z odpovědi, protože adresa obrázku je vidět už u otázky.
  - **Obrázek `img/{id}.jpg` je KOPIE hotové ilustrace jiné otázky** (10 kusů: Stonehenge, trulli, Buzludža,
    moai, Vasil Blažený, opera v Sydney, Matterhorn, Parthenón, kondor, Neuschwanstein). Nic se negenerovalo.
    Vtipné ilustrace, kde gag přebíjí věc samotnou (mlýn, ze kterého teče řeka), se jako zadání nehodí.
  - **U otázky se neukazuje země nikde** (rám ani karta, ani na 768–899 px): u „Ve které zemi…?“ je to odpověď.
    Rám drží výšku obrázku v obou stavech (412×238 na počítači, 343×199 na telefonu), po odpovědi se nic nepohne.
  - **Tři těžší mají VLASTNÍ obrázek z Gemini** (hráč je vygeneroval podle promptů, obtížnost 3): snídaně
    („Ve které zemi se takhle snídá?“), čtyři klobouky (panamák z Ekvádoru) a čtyři zvířata u vody (kivi
    nepatří do Austrálie). Obrázek je tu hádanka: odpověď se z něj vyčte, ne jen pozná. Prompt musí chtít
    PŘESNÝ počet věcí a popsat je tvarem; odpovědi popisují věc vzhledem, ne pořadím zleva.
  - **Na 768–899 px je rám jinak pod kartou**, takže zadání leželo až pod odpověďmi. Obrázková otázka ho tam
    má nahoře a zmenšený celý (max 40 % výšky okna), ne oříznutý: odpověď může být v rohu.
  - **Denní desítka bere každý den právě jednu**, dokud nějaká nepoužitá je (`vyber`), takže pilot vydrží 13 dní.
    Bez přednosti by se deset otázek v losu ze tří tisíc skoro neukázalo.
  - Dvojice s otázkou, ze které je obrázek, jsou v `RUCNI` (`build-konflikty.js`): odpověď bývá země nebo
    jiný pád a pravidlo ji nechytí.
  - **Ověřeno na vlastní kopii D1** (`wrangler … --persist-to <scratchpad>`, schema + seed), protože v hlavní
    složce běžel server jiného chatu a `d1 execute --local` mu umí shodit zámek. `test:offline` 1 110.
  - **Při nasazení:** `db:sync --remote` (otázky jsou v D1), pak kód. Zvednout `VERZE` v `sw.js` není potřeba,
    obrázky jsou nové soubory.

- **2026-12-15 — +96 OTÁZEK PRO DENNÍ DESÍTKU A ILUSTRACE Z WEBOVÉHO GEMINI (bez API).** Úkol z jiné session:
  dopsat otázky tam, kde je denní desítka nejtenčí (us, mx, za, fi, in, nz, ie, jp), 12 na zemi, jen puberťáci
  a dospělí, „hlavně ať to má vtip“. Fond 6 212 → 6 308. Bez ilustrace zůstává 1 618 (všech 96 nových obrázek má).
  **NASAZENO 15. 12.: `master` = `147533c`, nasazení `7faa3f37`, D1 4 594 → 4 690 otázek (lidé a účty beze změny).**
  Před nasazením sloučeno s prací jiné session (velbloud, SW v5, 400 těžších otázek bez ilustrací); dvě její
  otázky byly duplicitou mých a vypadly (Hamiltonův most, Tolkien).
  - **Obrázky generoval asistent sám ve webovém Gemini (tarif Plus, Nano Banana) v Chromu hráče**, ne přes API:
    rozhovor s přiloženou referencí `assets/country-ch.jpg`, prompt „Generate exactly ONE new image… SCENE: …
    STYLE: …“, stažení tlačítkem „Download full size“ (2688×1512) → 1344×768 JPG q84. V Chromu musí mít
    `gemini.google.com` povolené opakované stahování, jinak projde jen první soubor.
  - **Každý soubor se před uložením porovná otiskem 16×9 s obrázkem na stránce a s ostatními v `img/`.** I tak
    jedna záměna prošla (Gemini hlásil chybu, ale obrázek vyrobil a spároval se s další otázkou) — chytila ji až
    kontrola očima. **Arch očima a strojové porovnání celé sady po dávce jsou povinné.**
  - **Limit Plus ~50–60 obrázků za okno**, pak „limit resets“ (stav: gemini.google.com/usage). Dvě záložky
    souběžně limit nezvýší, jen zrychlí.
  - **Gemini odmítá scény blízké cizím postavám** („interests of third-party content providers“): Coco,
    Kniha džunglí (Mauglí na Balúovi), Ghibli, Godzilla, Jedi. Přepsat na obecnou scénu, která nese fakt.
    Jednou odmítl i čelenku s vycházejícím sluncem.
  - **Při kliknutí podle souřadnic hrozí jiné tlačítko**: omylem vznikl veřejný odkaz na obrázek (hned smazán
    v gemini.google.com/sharing). Klikat jen po ověření prvku pod bodem (`elementFromPoint`).

- **2026-12-14 — PROVOZOVATEL JE DATALAB spol. s r.o. (na webu) a FACEBOOK U METY ČEKÁ NA OVĚŘENÍ FIRMY.**
  V `soukromi.html` a `podminky.html` je provozovatel s IČO a sídlem (souhlasil hráč, je jednatel). Nasazeno
  (`master` = `a079cd4`, nasazení `43559359`). Právní stránky se od `dist` liší jen adresou e-mailu,
  kterou Cloudflare na webu maskuje proti spamu; není to chyba nasazení.
  - **Meta: aplikace „Cestokvíz“ (ID 1804794373969998) je založená a nastavená**, stav Unpublished: domény,
    adresy zásad, ikona (glóbus), návratová adresa, jen `public_profile`. Připojené firemní portfolio „Cestokvíz“
    (ID 1693618625776816), ne ZoneFor.
  - **Pro `public_profile` chce Meta Business Verification a dotazník o údajích**, App Review ne (výpis
    Requirements). Bez ověření se přihlásí jen lidé s rolí v aplikaci.
  - **Past:** Meta nedovolila založit portfolio („omezený přístup k reklamám“). Nebyl to trest, jen chybělo
    dvoufázové ověření osobního účtu; po zapnutí omezení hned zmizelo, i pro reklamu.
  - **Ověření firmy odesláno 15. 12., Meta slibuje asi 2 pracovní dny** (stav: business.facebook.com → Nastavení →
    Centrum zabezpečení). Pošta na `ahoj@cestokviz.cz` se přeposílá hráči (nastavení: muj.cesky-hosting.cz → E-maily).
  - **17. 12.: firma OVĚŘENÁ** (Centrum zabezpečení „Ověřeno“; e-mail o tom nepřišel, ověřuj stav tam, ne poštou)
    **a aplikace ZVEŘEJNĚNÁ** (Published / live mode, jen `public_profile`, 0 požadovaných akcí).
  - **17. 12.: PŘIHLÁŠENÍ PŘES FACEBOOK JE ZAPNUTÉ.** Hráč dal `FACEBOOK_APP_ID` i `FACEBOOK_APP_SECRET` do Cloudflaru,
    obě jako **Secret** (běžné proměnné dashboard nepustí, spravuje je `wrangler.toml`; appka čte obojí stejně).
    Nasazení `f229a25f` = tentýž kód jako `803d1ef`, jen kvůli načtení klíčů. `/api/kviz` vrací `facebook: true`
    a `/api/auth/facebook` přesměruje na dialog Mety se `scope=public_profile`.
    **Past: „Retry deployment“ v Cloudflaru u tohoto projektu NENÍ** (nahrává se ručně, ne z GitHubu). Znovunasazení
    beze změny kódu = `git worktree` z `origin/master` → `node scripts/build-public.js` → `wrangler pages deploy dist
    --branch master` spuštěný Z TÉ KOPIE (functions/ se berou z aktuální složky).
  - **ALE PŘIHLÁŠENÍ ZATÍM NEJDE:** hráč ho zkusil a Facebook ukázal „Funkce není dostupná… aktualizujeme
    dodatečné podrobnosti“. Příčina: u `public_profile` čeká **neodeslaná žádost o App Review** (Review → Kontrola
    aplikace; sekce Verification, App settings, Allowed usage, Data handling, Reviewer instructions). „Dotazník
    o údajích“ ze 14. 12. je její součástí. **Mylné bylo „App Review ne“** — bez odeslané a schválené kontroly
    se přihlásí jen lidé s rolí. **Proto je tlačítko SCHOVANÉ:** secret `FACEBOOK_APP_ID` smazán z Cloudflaru
    (`wrangler pages secret delete`), nasazení `bc252643` (kód beze změny), `/api/kviz` vrací `facebook: false`.
    `FACEBOOK_APP_SECRET` v Cloudflaru ZŮSTAL.
    **Kvůli kontrolorovi Mety (hráč: „jen s ?fb=1“):** `FACEBOOK_APP_ID` je zase v Cloudflaru, ale klient tlačítko
    ukáže jen tomu, kdo přišel přes `cestokviz.cz/?fb=1` (`FB_JEN_S_PARAMETREM` + `fbPovolen()` v `kviz.js`, pamatuje
    se v sessionStorage `kz_fb`). Ostatní hráči ho nevidí, Google se ve facebookové appce dál ukazuje.
    **Po schválení App Review:** `FB_JEN_S_PARAMETREM = false` a nasadit.
  - **17. 12. ŽÁDOST O APP REVIEW ODESLÁNA** (stav „Review in progress“, Meta: „většinou do 20 dnů“; výsledek
    v Alert Inboxu aplikace). Vyplněno: zpracovatel Cloudflare, Inc. (IT/cloud, USA + Česko), správce DATALAB
    spol. s r.o. (CZ), žádosti úřadů „No“, postupy: prověření zákonnosti + minimalizace dat; návod pro kontrolora
    míří na `cestokviz.cz/?fb=1`. Hráč výslovně schválil i potvrzení Meta Platform Terms. Žádost už nejde upravit.
  - **18. 12. META APP REVIEW SCHVÁLILA (odesláno 17. 12., výsledek za necelý den) a TLAČÍTKO FACEBOOKU VIDÍ VŠICHNI:**
    `FB_JEN_S_PARAMETREM = false`, `master` = `da45c60`, nasazení `b7091be1`. Přihlášení cizím účtem zatím NEOVĚŘENO.
    **Past: na webu bylo 94 ilustrací, které v `master` nejsou** (dávky se nasazují z worktree bez commitu). Čistá kopie
    `master` by je smazala; před nasazením porovnat `data/bez-ilustrace.json` z webu s `master` a chybějící obrázky přidat.

- **2026-12-14 — Šipka na tlačítku se už neodtrhne od textu.** Hráč: „oprav tu zalomenou šipku na
  telefonu“ („Pokračovat od otázky 6“ a pod tím samotná šipka). Dvě úpravy:
  - **V `kviz.js` je mezi textem a `handArrowSvg` nezlomitelná mezera** (`" "`) u všech
    13 tlačítek, i u „Zpět“ a „Na úvod“, kde je šipka vlevo. Když se text nevejde, zalomí se
    i s posledním slovem („…otázky / 10 →“), šipka sama na řádku nezůstane nikdy. **Nové
    tlačítko se šipkou psát stejně**, ne `" " + handArrowSvg(…)`. `quiz.js` a `online.js` jsou beze změny.
  - **Hlavní tlačítko úvodu je na telefonu přes celou šířku karty** (`padding: 14px 12px`, 18 px).
    Dřív z 285 px při odsazení 2× 40 zbylo na text 205 px a text se šipkou chtěl 236. Naměřeno:
    375 i 360 px jeden řádek (výška 53, dřív 80), a to i pro „otázky 10“; 320 px dva řádky,
    šipka u čísla. Počítač beze změny (382×61, 24 px).
  - NASAZENO (`master` = `793d532`, nasazení `94561d47`). Na `cestokviz.cz` ověřeno: `kviz.js`,
    `quiz.css` a `quiz.js` bajtově shodné s `dist`, telefon 285×52 jeden řádek, konzole čistá.

- **2026-12-14 — Turista na kartě úvodu drží mapu VIDITELNĚ: výřez 25 % a vyšší pruh na notebooku.**
  Hráč: „proč se ta ilustrace uřízla… není z toho pochopitelné, že drží v ruce mapu“. Na notebooku
  (1080p se zvětšením 150 %, okno 1280×552) měl pruh 840×190, tedy poměr 4,4 : 1. Obrázek má 1,9 : 1
  a byl ukotvený shora, takže zbyla jen hlava a mapa začínala pod hranou. Turista je kresba na výšku
  (od vlasů po spodek mapy 90 % výšky), takže **obličej s mapou se do pruhu vejdou až od 230 px**.
  Nově `object-position: 50% 25%` (platí pro všechny šířky) a na nízkém okně
  `clamp(230px, calc(100vh - 425px), 270px)`: pruh roste s oknem tak, aby spodek Hrát zůstal vidět.
  Naměřeno: 1366×650 pruh 231, Hrát končí na 644; 1536×730 a 1440×800 pruh 271; 1920×950 324;
  telefon 325×181 (obrázek skoro celý). Na 1280×552 Hrát nebylo vidět ani předtím (604), teď 644.
  Výřezy se dají porovnat simulací `object-fit: cover` přes sharp, rychleji než v prohlížeči.
  **Nové široké obrázky na úvod vybírat s ohledem na pruh ~3 : 1:** postava na výšku se do něj nevejde.
  NASAZENO (`master` = `7c2bb8a`, nasazení `d51a460f`). V pracovní kopii přitom ležely cizí neuložené
  změny glóbu, proto commit vznikl jen z mých úseků (blob přes `git update-index --cacheinfo`) a nasazovalo
  se z `dist` čisté kopie (`git worktree`). **Past: panel Terminal nesmí do scratchpadu**, takže
  `wrangler pages deploy <cesta>\dist` běžel z hlavní složky (`functions/` musí být shodné s commitem).

- **2026-12-14 — Glóbus za nadpisem úvodu je VIDĚT CELÝ a neprůhledný.** Hráč: „vůbec není vidět, co na
  něm je“. Byl to šedý kruh ze dvou příčin: průhlednost 0,28 (z doby, kdy ležel jako podklad za dlaždicemi)
  a kamera na 2,15 z doby, kdy glóbus u otázky přibližoval zemi, takže za nadpisem byl vidět jen výřez
  ±27°, většinou samý oceán. Nově kamera 2,95 (okraj koule sedí na kruh rámečku, 1/sin 20° = 2,92),
  ambient 1,0 (přesně barvy malby, 0,7 je šedilo) a start natočený na Evropu a Afriku. Na úvodu (`.dn-domu`)
  opacity 1 a nadpis má krémový obrys `-webkit-text-stroke: .07em` + `paint-order`, jinak teal písmena
  splývala s oceánem. **Na telefonu glóbus objímá jen nadpis** (obal 160 px, glóbus 160 px na středu
  nadpisu): neprůhledný přesahoval pod podtitulek a text přes mapu nešel číst. Naměřeno 375×812: glóbus
  32–192, podtitulek od 206, tlačítko končí na 698. Obecná `.qz-globebg` (online lobby, starý rozcestník)
  zůstává průhledná. NASAZENO (`master` = `d501e01`, nasazení `fb425fc1`). První `npm run deploy` spadl na
  „fetch failed“ hned u prvního dotazu na API (krátký výpadek); stačilo znovu jen `wrangler pages deploy dist`,
  testy i build už prošly.

- **2026-12-14 — Denní desítka má u otázky tlačítko „← Na úvod“** (hráč: „jak se odsud dostanu
  zpět na homepage?“). Křížek Domů je v režimu kvízu schovaný (`showHomeBtn(false)`), takže
  cesta ven byla jen F5. Tlačítko `.qz-back` vlevo v `.qz-top` (`kresliOtazku` v `kviz.js`, jen
  při `K.denni`), volá `nacti` → úvod s „Pokračovat od otázky N“ (postup drží server). Zůstává
  i po odpovědi. **Živý večerní kvíz ho schválně nemá** — odchod by znamenal zmeškané otázky.
  Čas otevřené otázky běží na serveru dál, i když hráč odejde. Text „Na úvod“ má překlady.
  Na 375 px se tlačítko, „Otázka 4/10“ i skóre vejdou do jednoho řádku. NASAZENO (`master` = `1ed4bb6`, nasazení `b0ca5c0c`).

- **2026-12-14 — Po odpovědi už se během stahování ilustrace NEUKAZUJE pruh s vlajkou.** Hráč:
  „objeví se na 5 vteřin a pak zmizne“. Ilustrace se kvůli prozrazení stahuje až po odpovědi
  (`data-src`), a `wirePic` do té doby kreslil razítko „bez ilustrace“ (`.qz-pic-broken`, 116 px),
  takže rám skočil na pruh a pak na obrázek. Nově stav `.qz-pic-loading`: rám drží 16:9 a jemně
  dýchá, razítko jen při `onerror`. Naměřeno: stahování 412×234 → obrázek 412×237, chyba 121 px.
  K tomu `sw.js`: `cacheFirst` vrací odpověď HNED a ukládání + úklid 300 obrázků běží
  v `e.waitUntil` — dřív se obrázek ukázal až po zápisu do cache. Server sám dává ilustraci
  za ~0,5 s. NASAZENO (`master` = `f38a610`, nasazení `10c39f1f`).

- **2026-12-14 — U OTÁZKY živého kvízu a denní desítky NENÍ hostitel (žárovka s bublinou).** Hráč
  ze screenshotu z telefonu: „asi zbytečná“. Říkal tu jen „Tak schválně…“, po odpovědi mlčí
  (hlášku nese bublina s žárovkou v kartě) a na telefonu zabíral ~100 px nad vlajkou. Jen CSS
  na konci `quiz.css` (`.qz-shell:has(.kz-play) > .qz-host`, `.qz-top` 24/18 px místo 76/96).
  Výsledky, přestávka a vyhlášení hostitele mají dál; sólo, párty a online beze změny.
  Naměřeno na 375×812: poslední odpověď končí na 652 px, tedy všechny čtyři bez posouvání.
  NASAZENO (`master` = `f6a7493`, nasazení `647ed101`). **Past převzetí:** lokální D1 neměla 5 migrací z 9.–15. 12. (`/api/denni` 500
  „no such table: denni“) — po `git pull` z druhého počítače projít `migrations/` lokálně.

- **2026-12-13 — +400 TĚŽŠÍCH OTÁZEK, žádná dětská. Fond 6 212 → 6 612. NEHRAJÍ SE, dokud nemají ilustraci.**
  50 zemí po 8 (bez cz, ru, hu, it, nl, kde je těžkých nejvíc), každá země 6× obtížnost 3 a 2× obtížnost 2,
  id `<cc>-x-<slug>`. Zadání `scripts/obsah/ZADANI-TEZSI.md`, přejímka `prijmi.js --pocet=8 --bez-deti`.
  - Na ilustraci teď čeká **2 018 otázek** (chybí klíč ke Gemini a kredit). `irony_prompt` mají všechny nové.
  - **Po agentech projít duplicity MEZI zeměmi**, sami je nevidí: losos na suši byl v Japonsku i Norsku,
    maraton Šizóa Kanakuriho v Japonsku i Švédsku. Přejímka hlídá jen jednu zemi.
  - Limit WebSearch (200 dotazů) je společný pro všechny agenty jedné session; deset agentů ho vyčerpá.
- **2026-12-13 — ÚVOD MÁ MÁLO TEXTU a přepínač jazyků se NEUKAZUJE. NASAZENO (`e0cf2de`, nasazení `6e30d5e3`).** Hráč: „je tam strašně moc textu“,
  k jazykům „to tam zatím vůbec nedávej“. Na kartě je jen datum, „Dnešních 10 otázek“, Hrát
  a Přihlásit se (i „Asi 5 minut, bez přihlášení“ hráč zrušil jako zbytečné); limit, půlnoc a vítěz patří do pravidel a k výsledku. Nic dalšího tam nepřidávat
  (hlídá `test:offline`). Pod nadpisem je jedna věta na přání hráče (cestování + „každý den deset nových otázek“),
  vidí ji i přihlášený. Hostitel s bublinou na úvodu není, jen při hře. 
  **Pravidla mají od 15. 12. velblouda u odbavení** (`kviz-pravidla-siroky.jpg`, Gemini od hráče, ořez na 1100×535; bobr zmizel). NASAZENO 15. 12. (`master` `241c18e`, nasazení `36d69d68`, spolu se sloučením 13 commitů z druhého počítače). Po výměně obrázku zvednout `VERZE` v `sw.js` (teď v5), obrázky jsou v cache napořád.
  Obrázky jsou NAD textem přes celou šířku rámečku (`assets/kviz-*-siroky.jpg`): výřezy ze širokých ilustrací
  k otázkám (turista, Fangio u vítěze, bobr u pravidel), protože čtvercové malby na pruh nestačí.
  `KVIZ_JAZYKY` je vypnuté na produkci i v lokálním `.dev.vars`.
- **2026-12-13 — VÍTĚZ DNE a pořadí JEN S PŘEZDÍVKOU. NASAZENO (`4189c30`, nasazení `38442077`).** Hráč: „přihlášení musí být vždycky, protože
  následující den sdělujeme vítěze“. Dohodnuto: hrát jde dál bez přihlášení, ale vyhrát a být v pořadí
  jen s profilem; výzva přijde až po desáté otázce („Teď by to bylo 2. místo. Přihlas se do půlnoci“).
  - Při stejných bodech rozhoduje součet časů (`cas_ms`). Model 500 hráčů: shoda na 1. místě 1–2 dny ze 100.
  - Vítěz včerejška je na úvodu **od 00:30** (do té doby se smí dohrávat). Kdo se přihlásí až potom,
    vyhlášené pořadí nezmění (`soutez` = 0), den v řadě se mu ale počítá.
  - „Lepší než X %“ počítá i hosty, místo jen hráče s přezdívkou. Migrace `2026-12-15-vitez-dne.sql`.
  - `podminky.html` přepsané na denní desítku (do té doby popisovaly sólo, party a ligu).
- **2026-12-13 — NOVÝ KONCEPT: DENNÍ DESÍTKA místo živých večerů. NASAZENO 13. 12. večer (`master` `fe13579`, nasazení `d6410735`).** Hráč:
  „otázky by byly každý den, vždy jen 10, člověk by si je mohl hrát, kdy bude chtít“.
  - **Každý den stejných 10 otázek pro všechny**, od půlnoci do půlnoci v Praze, i BEZ PŘIHLÁŠENÍ.
    Přihlášení se nabízí až u výsledku. Pořadí dne, pořadí týdne (pondělí až neděle, jen profily)
    a dny v řadě. Žádný komparz.
  - **Přepínač `var DENNI = true` v `kviz.js`**; false = živé večery, kód i testy zůstaly. Otázku,
    odhalení a rozbor kreslí tytéž funkce (`K.denni`, `cesta()`). Server: `functions/_lib/denni.js`,
    `api/denni/`, migrace `2026-12-14-denni.sql` (jen CREATE).
  - **Host = náhodné číslo v prohlížeči** (`dn_host`, hlavička `x-host`), vzniká až klikem na Hrát.
    Po přihlášení server jeho dny přepíše na profil (první výsledek platí). **Odkaz z e-mailu číslo
    nese**, protože kdo hraje uvnitř Facebooku, otevře e-mail v jiném prohlížeči. Hosté se mažou po 90 dnech.
  - Výběr: 10 různých zemí, 4 lehčí + 6 těžších, bez dětských a bez rychlé hry. Použitá otázka se
    nevrací (`kviz_pouzite`), fond ~2 800 vydrží asi 9 měsíců. Pak vrací 503, hlídat předem.
  - **Karta ke sdílení neukazuje ilustraci otázky** (prozradila by odpověď), jen čtverečky. Úspěšnost
    otázek je počítadlo `denni_stat`, ne součet odpovědí, kvůli dennímu limitu čtení D1.
  - Rychlá hra z úvodu zmizela (konkurovala by). **Placená část se zatím nestaví**: nabídnout archiv,
    výběr země/tématu a hru pro partu, až se ukáže, že se lidé vracejí. Ne 30 otázek denně, fond
    by vydržel 3 měsíce.
  - `npm run test:denni` 42 (čas posouvá hlavička `x-ted`, jen lokálně), `test:offline` 1 082.
  - Migrace na produkci proběhla, počty beze změny (5 lidí, 47 účtů, 4 594 otázek). Nasazeno hned na
    přání hráče: **středeční večer 16. 12. se tím nehraje** (jeden skutečný přihlášený, úvod večery
    nezná). Upozornění na novou desítku není.
- **2026-12-13 — PŘIHLÁŠENÍ PŘES FACEBOOK: kód NASAZEN (`263f570`, nasazení `35ab9e61`), čeká na klíče od Mety.** Zatím příspěvky ve skupinách, ne reklama. Hráč: „reklama
  na cestokviz bude hlavně tam“. Postup pro hráče: [docs/prihlaseni.md](docs/prihlaseni.md), bod 4.
  - Stejný vzor jako Google (přesměrování bez SDK, cookie + podepsaný state, CSP beze změny).
    Jen `public_profile` a z něj **jen číslo účtu**, ani e-mail: bez App Review a s méně údaji.
  - **Tlačítko se ukáže samo, jakmile jsou `FACEBOOK_APP_ID` a `FACEBOOK_APP_SECRET`.**
  - **Google se ve vestavěném prohlížeči Facebooku a Instagramu schová** (`vestavenyProhlizec()`),
    pokud je jiná cesta. Google tam přihlášení blokuje (`disallowed_useragent`), takže člověk
    z reklamy klikal do chyby. Platí hned, i bez klíčů Facebooku: zbude mu e-mail.
  - NEOVĚŘENO: skutečné přihlášení (chybí klíče), chování v prohlížeči Facebooku na telefonu
    a jestli Meta chce ověření firmy. Zásady a stránka o smazání profilu doplněné o Metu.
- **2026-12-13 — U OTÁZKY JE VELKÁ VLAJKA MÍSTO GLÓBU, s názvem země a okruhem. NASAZENO (`4713778`, nasazení `ddff6a36`).** Hráč:
  „ty vlajky jsou daleko vystižnější a vtipnější než ten globus… co kdybysme ho úplně zrušili“.
  Ruší vlajku v rohu i bod na mapě ze stejného dne. Glóbus zůstal jen za nadpisem rozcestníku
  a online lobby (`ZKGlobe.bg`); `COUNTRY_LL`, `spinGlobeTo` a `ZKPicframe.globe` jsou pryč.
  - `vlajkaHtml()` v `quiz.js` sdílí všechny režimy. Vlajka je čtverec 512 px (ne náhled 320),
    natočená o 4°, bez animace. Na telefonu je vlevo a text vedle ní.
  - **Otázka na vlajku ji neukáže** (`PTA_SE_NA_VLAJKU`, asi 45 otázek) — prozradila by odpověď.
    **Zpřesněno 17. 12.** (hráč: „proč tu nevidím vlajku?“ u pověsti o rakouské vlajce): 14 otázek se slovem
    vlajka, které se ptají na pověst, historii nebo význam, a ne na vzhled, má vlajku zpátky (`VLAJKA_NEVADI`
    v `quiz.js`, prošlo se všech 61). Nová otázka se slovem vlajka je tajná, dokud ji tam někdo vědomě nepřidá.
    Kvíz i online proto posílají do rámu i text otázky.
  - Země a okruh v kartě (`.qz-misto`) se během otázky skryjí, po odpovědi se vrátí. ~~Na
    768–899 px zůstávají pořád~~ — **17. 12. výjimka zrušena** (hráč: „proč je nahoře napsáno Jižní Korea,
    když to mám u vlajky?“), skrývají se na všech šířkách.
- **2026-12-13 — Tlačítka pod kartou výsledku: „Sdílet výsledek“, pod ním tichý odkaz „Uložit
  obrázek“, s mezerou 34 px „Na úvod“. NASAZENO (`0a5d46c`).** Chrome na Windows soubory sdílet umí, takže se tam
  ukázala telefonní trojice vedle sebe a „Na úvod“ zajelo pod sdílení: mezera visela na třídě
  `.qz-go`, kterou mu skript mění na `.qz-more`. Velké „Stáhnout obrázek“ zrušeno úplně.
- **2026-12-13 — Vlajka země stojí v PRAVÉM HORNÍM ROHU rámu s glóbem, bez animace. Na mapě je
  jen bod. NASAZENO (čtverec: `master` = `0a5d46c`, nasazení `f0acf14b`).** Hráč: „nelíbí se mi ta vlající vlajka… dej ji do pravého horního rohu,
  nevlající, ale ten bod na mapě nech“. Ruší přilétající a vlající vlajku z 2026-09-24 (kód
  `.qz-flagpin*` i `--flagfly` smazaný). `.qz-globeflag` je ČTVEREC 72 px, pod 768 px 52 px (hodinu byl
  obdélník, ale vlajky jsou namalované jako čtverec, hráč: „tak je nech čtvercové“). Na
  mobilu má název země pod glóbem vlastních 34 px, dřív ležel přes něj; platí pro
  všechny režimy. `test:offline` 1 119.
- **2026-12-13 — NASAZENO: opravy po zkušebním večeru. `master` = `3b68377`, nasazení `66654dfe`.**
  Hráč: „Ano, oprav a nasaď“. Odehrál jsem zkrácený večer na testovacím webu a našel tři věci:
  - **„X z Y správně“ po kole počítalo po obnovení stránky jen zbytek kola** (rozbor v paměti zmizí).
    `GET /kviz` nově vrací i `trefene`, klient z nich počet doplní. Body byly správně vždycky.
  - **Po posledním kole** se mluví o vyhlášení, ne o přestávce a dalším kole (`stav.posledni`).
  - **Tvar možností prozrazoval odpověď:** u 26 otázek měla odpověď jiné uvozovky než distraktory
    a u 31 spojovník místo pomlčky. Sjednoceno. **Při psaní a úpravách distraktorů držet stejnou
    typografii jako odpověď** (kontrola v nástrojích na to zatím není). Bobík je prasátko
    a vysvětlení u vánočky už neodporuje odpovědi.
  - Obsah šel přes `db:sync` (4 594 otázek, 5 lidí, 47 účtů a 18 přihlášených beze změny).
    `test:kviz` 47, `test:komparz` 20.
- **2026-12-11 — NASAZENO: kolo vlastním tempem, upozornění, push (bez klíčů), opravy komparzu
  a person. `master` = `d9a907d`, nasazení `c3fcc25c`.** Hráč: „Ano, nasaď“.
  - Pořadí: migrace `2026-12-09-vlastni-tempo`, `-push`, `-preklady` (jen CREATE) → `d1-sync.sql`
    (184 INSERTů, bez DROP/DELETE, i 43 opravených českých otázek) → `master` fast-forward
    a push → `npm run deploy`. **Před i po: 5 lidí, 47 účtů, 4 594 otázek, nedělní
    `k202612132000` 15→16 přihlášených (jeden se přihlásil mezitím).**
  - Ověřeno na `cestokviz.cz`: `kviz.js`, `quiz.css`, `sw.js`, `i18n.js` bajtově shodné s `dist`,
    `/api/kviz` vrací `jazyky: ["cs"]` (vícejazyčnost na produkci vypnutá, `KVIZ_JAZYKY` nenastaveno)
    a `push_klic: null`, `/api/kviz/dev` i `/api/push/dev` 404, `data/i18n` a `data/questions`
    jen SPA fallback, `/api/leaderboard` 401.
  - **Oznámení se zavřenou appkou zatím NEJEDOU** — chybí klíče VAPID a nasazený `push-worker`
    (docs/oznameni.md, dělá hráč). Appka bez nich nabízí jen upozornění v otevřené stránce.
  - **Neověřeno: registrace service workeru.** Vestavěný prohlížeč ji odmítá s „unknown error
    occurred when fetching the script“ — stejně i na `cestokviz-test`, přitom `sw.js` vrací 200,
    `application/javascript` a prochází `node --check`. Nejspíš omezení panelu; ověřit v Chromu.
  - Neděle 13. 12. je první ostrý večer s koly vlastním tempem.

- **2026-12-10 — ZÁTĚŽOVÝ TEST NA CLOUDFLARU: 100 hráčů bez chyby, ale test VYČERPAL DENNÍ
  LIMIT ČTENÍ D1 ZA CELÝ ÚČET A NA ~40 MIN SHODIL PRODUKCI.** Hráč: „je potřeba to otestovat“
  → „Ano, založ“. Testovací projekt `cestokviz-test.pages.dev` s vlastní D1 `zemekviz-test`
  (id `e9bffca1-9de8-42f4-9500-46a98f826c55`, EEUR), secrets `SESSION_SECRET` a
  `ALLOW_DEV_SECRET`. Nasazuje se z `.ilustrace/test-nasazeni/` (vlastní `wrangler.toml`
  s testovací D1 — NIKDY `npm run deploy`, ten míří na produkci). Skript `scripts/zatez-tempo.js`
  (kolo vlastním tempem, jen proti localhostu nebo `cestokviz-test`).
  - **NEJDŮLEŽITĚJŠÍ: bezplatný D1 má limit 5 milionů přečtených řádků DENNĚ ZA CELÝ ÚČET**, ne
    za databázi. Testovací databáze žere tentýž limit jako produkce. Po ~6 během (do 200 hráčů)
    hlásila D1 „exceeded D1's free tier daily row read limit“ a **`cestokviz.cz/api/kviz` vracel
    500** až do půlnoci UTC (statika a rychlá hra fungovaly, večer žádný neběžel).
    **Zátěžové testy jen s rozmyslem a ideálně těsně po půlnoci UTC; měř `wrangler d1 insights`.**
  - **Viník (`d1 insights`): `SELECT MAX(q_index) … user_id LIKE 'komparz-%'`** v `doplnOdpovedi`
    — každé odhalení/pořadí/karta/GET /kviz četlo všechny odpovědi večera (5,3 milionu řádků
    za testy). **I ostrý večer se 100 lidmi by limit vyčerpal uprostřed hry.** Teď MAX přes
    primární klíč u posledního z komparzu (`ORDER BY user_id`) a paměť `dopocitano` ve workeru.
  - **Druhý nález: přetížení D1** („D1 DB is overloaded. Too many resources consumed within a
    10 second window“) při 50 hráčích — způsobil ho rozbor kola, který po kole stahoval znovu
    odhalení všech 10 otázek (50 × 10 naráz). Úspěšnost teď vrací `/poradi` (`uspesnost`, jen
    právě skončené kolo) a rozbor odhalení nestahuje znovu.
  - **Výsledky:** 50 i 100 hráčů (2 kola × 10) **bez jediné chyby**, p95 odezvy do 0,65 s,
    ~92 požadavků na hráče za 4kolový večer. 200 hráčů (ještě se starým dotazem) chyby 500 —
    hlavně kvůli vyčerpanému limitu, strop po opravě NEZMĚŘEN.
  - **Měřený běh 11. 12. na opravené verzi (100 hráčů, 2 kola × 10, komparz): 0 chyb, p95 do
    0,84 s, titul člověk, za hodinu přečteno 295 512 řádků** (`d1 insights --time-period 1h`;
    pozor, přepínač je `--time-period`, ne `--timePeriod`). Starý dotaz `LIKE 'komparz-%'` už
    mezi dotazy není. Nejvíc čte `/poradi` (okno RANK nad celým večerem, ~600 řádků na volání)
    a výběr odpovědí lidí pro strop komparzu. Obojí roste s počtem odpovědí, takže večer o
    4 kolech odhadem ~0,9 milionu řádků = **~18 % denního limitu na 100 hráčů**; při 200 hráčích
    roste zhruba čtvercově (víc volání × víc řádků), tedy k limitu. Kdyby kvíz rostl, zmenšit
    čtení `/poradi` (např. předpočítané skóre za kolo) dřív než shánět placený plán.
  - **Hodiny tohoto počítače jdou o 132 s napřed** proti Cloudflaru. Appka se řídí serverovým
    časem (`ted()`), zátěžový skript taky — jinak hráči chodili pro otázky před začátkem kola.

- **2026-12-10 — KOMPARZ: „SPRÁVNĚ, ALE POMALEJI“ místo vynulování, když by předběhl člověka.
  NENASAZENO.** Na zkušebním večeru měl člověk po 1. kole 106 bodů a všech 18 falešných hráčů
  nulu: každá jejich správná odpověď (100–200 b) by ho přetáhla, takže se počítala jako špatná.
  Hráč: „Ano, uprav“. Teď `doplnOdpovedi` takovou odpověď nechá správnou, srazí body pod
  nejlepšího člověka (náhodně v pásmu od 100 do „těsně pod“) a dopočítá k nim čas; jen když se
  pod něj nevejde ani základ 100, je dál špatně. Titul pořád vždycky člověk.
  - `test:komparz` 19 (+3): slabý člověk při ostrém tempu 30 s → komparz má aspoň tři nenulové
    a je pod ním. **Ověřeno mutací** (stará logika → samé nuly → test spadne). Past: při tempu
    4 s komparz sbírá málo bodů sám od sebe a test starou chybu NEROZLIŠÍ — proto 30 s.
  - **Past lokálního prostředí: zkušební večery `kdev…` si natrvalo zabírají otázky
    (`kviz_pouzite`)** a s lokálně zapnutými jazyky smí kvíz brát jen 200 přeložených. Po
    desítkách testů vrací `/api/kviz/dev` 503 „není dost nepoužitých otázek“. Uvolní to
    `npx wrangler d1 execute zemekviz --local --command "DELETE FROM kviz_pouzite WHERE kviz_id LIKE 'kdev%'"`.
  - Testy, které nechají zkušební večer běžet do budoucna, rozbíjí `test:kviz`/`test:komparz`
    (vidí cizí „nejbližší“ večer) — každý nový scénář musí večer nechat doběhnout.
  - **Tentýž den ale stejná úprava způsobila SHLUK pod vedoucím** (521, 520, 518, 518, 515, 514,
    513…): všech pět person (babička, táta, studentka, hospodský kvízař, puberťák) to nezávisle
    označilo za nastrčené. **Každý z komparzu má teď VLASTNÍ strop 60–97 % nejlepšího člověka**
    (`horni` v `doplnOdpovedi`); jen když se pod něj nevejde ani základ 100, platí nouzově
    společný. `test:komparz` hlídá, že do 5 % pod vedoucím jsou nejvýš tři z komparzu.
- **2026-12-10 — ŽIVÝ KVÍZ: OPRAVY PODLE PĚTI PERSON. NENASAZENO.** Hráč: „udělej kontrolu více
  hráčů a 5 person, co jim tam ještě vadí nebo je zametené“ → „Ano, oprav je“.
  - **Vteřiny na otázku číslem** vedle proužku (`#kz-sec`, posledních 5 s korálově). Proužek
    sám neříkal, jestli ubíhá čas otázky, nebo kola.
  - **„Odesílám…“** pod odpověďmi, než server odpoví (lidé klikali znovu).
  - **Telefon:** glóbus u otázky jen 120 px vysoký (všechny čtyři odpovědi bez scrollu) a po
    odpovědi se stránka sama posune, aby bylo vidět „Další otázka“ (dřív 80 scrollů za večer).
  - **Rozbor kola ukazuje „Trefilo 12 % hráčů“.** Odhalení stažené během kola úspěšnost nemá,
    proto se po kole stáhne znovu (nejvýš 10 požadavků na hráče za přestávku).
  - **Odhalená odpověď zůstává vlevo** (`.qz-play .qz-ans .qz-a.locked`), dřív jednořádkové
    uskočily na střed. Platí i pro offline a online hru.
  - **Druhé kolo téhož dne (hráč: „udělej to dle svého uvážení“):**
    - **Každý hráč má otázky kola v JINÉM POŘADÍ** (`poradiKola` v `kviz.js`, hash id kvízu +
      přezdívky + kola, mulberry32). Proti „trojka je C“ od kamaráda, který dohrál dřív.
      Pořadí je stálé (po obnovení stránky stejné), server ho nezná. „Otázka 3/10“, „Dokončit
      kolo“ i čísla v rozboru jdou podle hráčova pořadí. Napovídání to ztíží, nezruší.
    - **Vypínač upozornění** pod textem upozornění („Vypnout upozornění“ / „Zapnout upozornění“),
      `localStorage kz_upozorneni_vyp` (doplněno do `soukromi.html`). Vypne zvonek, vibraci,
      oznámení i odběr ze serveru (`DELETE /push/odber` + `unsubscribe`).
    - **Karta úvodu u běžícího večera** říká „Běží 2. kolo“ / „Přestávka, 3. kolo začne za 2:10“
      / „Vyhlašujeme výsledky“ místo „Začínáme“ (`stavVecera`).
    - `test:offline` 1 115 (+8, ověřeno mutací), `test:kviz` 45.
  - Otevřené, vědomě nechané na hráči: nepřiznaný komparz (rozhodnutí z 2026-11-09), váha
    bonusu za rychlost, vysvětlení opakující odpověď (obsahová práce).
  - **Lokální server padá i v Terminal panelu**, když běží simulace s 8 hráči a prohlížeč
    naráz — zátěž celého večera po změně na vlastní tempo NEOVĚŘENA.

- **2026-12-09 — OZNÁMENÍ ZE SERVERU (web push): 15 min před večerem a při startu, i se zavřenou
  appkou. NENASAZENO.** Hráč: *„a jde posílat i notifikaci?“* → *„Ano, postav to“*. Postup
  nasazení a limity: [docs/oznameni.md](docs/oznameni.md).
  - **Bez knihovny, přes WebCrypto** (`functions/_lib/webpush.js`): šifrování RFC 8291
    (aes128gcm) a podpis VAPID. npm `web-push` v Workers nejde (chce Node crypto).
  - **Budík je samostatný Worker `push-worker/`** (cron každou minutu, táž D1), protože Pages
    nic podle času nespustí. Logika je sdílená v `functions/_lib/push-rozesilka.js`.
  - **Jen hráčům přihlášeným do večera**, komparz nikdy. Okna 15–5 min před a 0–5 min po startu,
    po dávkách 30 (bezplatný Worker smí 50 požadavků ven na spuštění). `push_odeslano` se zapisuje
    PŘED odesláním = zámek proti dvojímu poslání; 404/410 od push služby smaže odběr.
  - **Odběr** `POST /api/push/odber` jen přihlášený, endpoint jen https (lokálně i http://localhost
    kvůli testu), nejvýš 5 zařízení na profil, jazyk se ukládá a oznámení jde v 6 jazycích.
    Smazání profilu maže i odběry; zásady (`soukromi.html`) doplněné.
  - **Klíče VAPID se nesmí měnit**, dokud existují odběry (`npm run push:klice`, soukromý jako
    secret v Pages i ve Workeru). Bez klíčů appka nabízí jen upozornění v otevřené stránce.
  - **`npm run test:push` 21 kontrol:** oznámení rozšifruje NEZÁVISLÁ implementace (HKDF ručně přes
    HMAC), podpis VAPID ověřen veřejným klíčem, a proti dev serveru falešná push služba přijme,
    ověří a rozšifruje skutečný požadavek. Část bez serveru je v `predeploy`.
  - **NEOVĚŘENO se skutečnou push službou Googlu/Apple** — lokálně se service worker neregistruje
    a vestavěný prohlížeč má oznámení zakázaná. Ověří se až na `cestokviz.cz` s telefonem.
  - **Past (znovu): heredoc v Bashi** udělal z `\\0` skutečný znak NUL ve zdrojáku testu.
    `test:kviz` padá, když jiný test nechá zkušební večer v budoucnu — test oznámení proto
    zakládá večery, které hned skončí.

- **2026-12-09 — ŽIVÝ KVÍZ: KOLO VLASTNÍM TEMPEM, PŘESTÁVKA PEVNĚ KONCEM KOLA. NENASAZENO.**
  Hráč po prvním ostrém večeru: *„čekám strašně dlouho, když vím správnou odpověď“* a *„projel
  bych otázky svým tempem a pak bych klidně počkal“*; k přestávce *„ať to má jednotný postup“*.
  Ruší „kvíz řídí hodiny otázku po otázce“ (2026-11-05) a nahrazuje zamítnutí z 2026-12-08:
  tehdy se mělo čekat na nejpomalejšího PO KAŽDÉ OTÁZCE, teď se čeká jednou za kolo a s pevným stropem.
  - **Kolo má pevné okno = na_kolo × (limit + odhalení)**, tedy 7 min při 30 s + 12 s. Délka večera
    i sloupce `kvizy` se nemění, už založené kvízy (i dnešní středeční) jedou s novým kódem bez úprav.
    `functions/_lib/kviz.js`: `okno()`, `kolo()`, `koloOtazky()`, `lhuta()`; `casy()` zrušeno.
    Kopie v klientu `casKola()` v `kviz.js` — mění se obě.
  - **Stopky běží od chvíle, kdy si hráč otázku otevřel** — nová tabulka `kviz_otevreno`
    (migrace `2026-12-09-vlastni-tempo.sql`, jen CREATE; **na produkci před nasazením kódu**,
    jinak q/odpověď spadnou). Lhůta = limit, nejdéle do konce kola. Odpověď bez otevření 409.
  - **Odpověď hned vrací odhalení** (`odhaleniOtazky()` sdílí POST odpoved i GET odhaleni).
    Odhalení jinak dostane jen ten, komu u otázky vypršel čas; ostatní (i nepřihlášení) až po konci
    kola. **Statistika „Správně X z Y“ je až po konci kola**, pořadí taky (beze změny).
    Daň: kdo dohrál, může pomalejšímu napovědět — hraje se o slávu, viz 2026-11-05.
  - **Komparz odpovídá až po konci kola** (`koloOtazky().do`); strop „pod nejlepším člověkem“ beze změny.
  - **Klient:** po odpovědi „Další otázka“ / „Dokončit kolo“, v liště „Kolo končí za m:ss“; kdo
    dojede dřív, vidí „N. kolo máš za sebou · X z Y správně · Přestávka s pořadím začne za“.
    Konec kola přeruší cokoli (i otevřenou kartu „Více o…“). Obnovení stránky pokračuje podle
    `GET /kviz → hotove` (zodpovězené + otázky s vypršeným časem). Pravidla a čekárna přepsané.
  - **Testy:** `test:kviz` přepsán na nový průběh (45 kontrol), `test:komparz` 16, `test:offline`
    1 086, `i18n:klice` 0 chybí (10 nových textů přeloženo do 5 jazyků, 7 zastaralých pryč).
    Ověřeno v prohlížeči celým zkušebním večerem s komparzem (2 kola × 3): okamžité odhalení,
    vypršení času, obrazovka „kolo hotovo“, přestávka s pořadím a rozborem, obnovení uprostřed
    kola, vyhlášení; sken malých písmen 0.
  - **Upozornění (body c a d téže zpětné vazby, hráč: „Ano, přidej“):** `upozorni()` v `kviz.js` =
    zvonek (dva tóny přes Web Audio, žádný soubor), vibrace, blikající titulek skryté záložky
    a systémové oznámení, když je stránka na pozadí. Zvoní: minuta před startem, start večera,
    konec přestávky a — pro toho, kdo kolo dohrál dřív — začátek přestávky / vyhlášení. Kdo je
    zrovna v otázce, při konci kola nezvoní (dívá se). Řádek `upozorneniHtml()` v čekárně,
    přestávce, „kolo hotovo“ a u přihlášky nabídne „Upozornit mě, až to začne“ (žádost
    o povolení oznámení + zkušební zvonek); po povolení / při zákazu jen věta.
    - **Oznámení jde přes `registration.showNotification`**, protože Android Chrome `new Notification`
      nepustí; `sw.js` má `notificationclick` (vrátí hráče do appky). **Zvuk prohlížeč pustí až po
      gestu** — kontext se odemyká prvním klikem kamkoli na stránce.
    - **Jen s OTEVŘENOU stránkou.** Zavřenou appku (zamčený telefon) by probudilo jen push ze
      serveru (VAPID + Worker s časovačem, Pages cron neumí) — NEPOSTAVENO. Skrytou záložku smí
      prohlížeč brzdit až na 1× za minutu, takže oznámení může přijít o chvíli později. iPhone
      oznámení ukáže jen u appky přidané na plochu (iOS 16.4+), vibraci nemá vůbec.
    - Ověřeno v prohlížeči (zvonek 2 tóny + vibrace na konci přestávky, záložní věta při zakázaných
      oznámeních). Varianta s tlačítkem a samotné systémové oznámení ověřené NEJSOU — vestavěný
      prohlížeč má oznámení zakázaná. `test:offline` 1 098 (+12, ověřeno mutací).
  - **Při nasazení pozor:** pracovní větev nese i nenasazené jazyky (`KVIZ_JAZYKY` na produkci
    nenastavovat) a opravy 43 českých otázek (`db:sync --remote`).

- **2026-12-09 — KVÍZ VE VÍCE JAZYCÍCH (sk, pl, de, en, es): JEDEN SPOLEČNÝ VEČER PRO VŠECHNY,
  každý hráč vidí tytéž otázky ve svém jazyce. NENASAZENO (hráč: „nenasazuj zatím na ostrý web“).**
  Podrobnosti, stav a pravidla pro překladatele: [docs/vicejazycnost.md](docs/vicejazycnost.md).
  - **Vypínač je proměnná `KVIZ_JAZYKY`** (lokálně v `.dev.vars` `cs,sk,pl,de,en,es`). Bez ní je
    zapnutá jen čeština a appka běží přesně jako dřív — přepínač jazyka se nekreslí, výběr otázek
    se nezužuje. Hlídá `npm run test:jazyky` (v `predeploy`).
  - **Otázky:** překlady v D1 tabulce `question_i18n` (migrace `2026-12-09-preklady.sql`), server
    je přes `?lang=` vrací u otázky, odhalení i karty. **Mezinárodní večer bere jen otázky přeložené
    do VŠECH zapnutých jazyků** (`podminkaPrekladu`), jinak by hráči dostali různé otázky. Index
    odpovědi je společný, takže **distraktory musí v překladu držet pořadí**. Večer založený PŘED
    zapnutím jazyků má otázky jen česky.
  - **Pilot: 300 otázek** (200 živý kvíz = 5 večerů, 100 rychlá hra), bez „Jazyk & slova“, Česka
    jen 4 z 200 (`scripts/i18n/vyber-pilot.js`). Zdroj `data/i18n/{lang}.json` je TAJNÝ (nenahrává
    se na web, hlídá `test:offline`); veřejné jsou jen `data/rychla-hra.{lang}.json` a `data/fondy.{lang}.json`.
    Postup: `_zdroj` → překladatelé do `_casti` → recenze rodilým mluvčím (opravy do `_casti`)
    → `npm run i18n:sluc` → `npm run i18n:rychla` → `npm run db:preklady`.
  - **Recenze (zprávy v `docs/i18n-recenze/`):** jazyk 9/10 ve všech pěti, vtipy 7/10 (de a en
    předtím ~4–5). **Hlavní vada překladu: doslovně převzaté úvodní formule českých hlášek**
    („Punkt für dich, fair erkämpft“, „Right in the middle“) — v jiném jazyce zní jako strojový
    překlad. České hlášky tu šablonu mají taky; při psaní nových pro překlad ji nepoužívat.
  - **Překladatelé našli ~25 chyb v ČESKÉM zdroji** (333 vs. 313 let Filipín, Toleranční patent,
    Tokaj/UNESCO, Cannes 1939, hlášky reagující na neexistující možnosti…), seznam v
    `docs/vicejazycnost.md`. **Opraveno týž den v 43 otázkách** (i nálezy recenzentů: Rakousko-Uhersko „bez moře“,
    Dacia „pojmenovaná Renaultem“, Pompeje 1 700 let, Fridrich nic nezakázal, Codex místo zákona u řízku…);
    lokálně v D1, **na produkci až s `db:sync --remote` při nasazení**. Překlady to měly opravené už dřív.
  - **UI:** `i18n.js` (`T(cs)`, `N(n,a,b,c)`, klíčem je český text), slovníky `i18n/ui-{lang}.js`
    (273 klíčů), `npm run i18n:klice` hlásí chybějící. Čas večera je 20:00 v Praze, cizinec ho vidí
    v místním čase. Jazyk: `?lang=` > `localStorage kz_jazyk` > jazyk prohlížeče.
  - **Past: paralelní agenti sdílející scratchpad si přepisovali pomocné `merge.js`** — každý agent
    musí mít vlastní podsložku. **Past: heredoc v Bashi znovu spolkl `\/` v regexu** (test-offline).

- **2026-12-09 — KOMPARZ OPRAVEN: věrohodná náhoda odpovědí a strop i pro mlčícího člověka.**
  Hráč: *„oprav ty chyby komparzu a nasaď“* (obě nalezené simulací, zápis níž).
  - **Náhoda:** odpovědi komparzu (síla, trefa, čas, špatná volba) jdou přes `kostka()` =
    `promichat(hash(s))` (finalizér murmur3). Dřív holé FNV-1a: síla jen 0,31/0,75, trefy 0 nebo
    40 ze 40. Teď pro dnešní kvíz 9–30 ze 40, síla 0,30–0,75. **`hash()` beze změny** — řídí výběr
    přezdívek a počty přihlášených, takže už založený kvíz (středa `k202612092000`) se nepřeskupil.
    Nepoužitá `nahoda()` smazána.
  - **Strop:** v `doplnOdpovedi` se každý přihlášený člověk (`kviz_hraci` mimo komparz) počítá
    do stropu i s nulou, než poprvé odpoví. Volně hraje komparz jen večer úplně bez lidí.
    Mlčící člověk tak není pod komparzem s body a pozdní příchozí nedohání náskok. Daň: když
    všichni lidé otázku zkazí nebo mlčí, komparz na ni taky „netrefí“ (stejně jako dřív při
    nulovém skóre lidí).
  - **Testy:** `test:offline` 1 074 (rozložení tref a síly tímtéž kódem jako server, strop;
    mutace 2 ze 2), `test:komparz` 16 (+2: člověk mlčí celé 1. kolo a ve 2. dá správně jen
    poslední otázku — **se starým kódem vyhrála „Rodina Kubíčkových“**, s opravou člověk).
    První verze testu (člověk ve 2. kole vše správně) starou chybu NECHYTILA — dohnal náskok.
  - **Tentýž den karta na počítači:** velké „Stáhnout obrázek“ bylo zbytečné (hráč: „pořád
    mi tam přijde zbytečné“) → bez sdílení souborů je pod náhledem jen tichý odkaz „Uložit
    obrázek“ a hlavní tlačítko zůstává „Na úvod“. Na telefonu beze změny („Sdílet výsledek“).
  - **NASAZENO 9. 12. v noci: `master` = `80a6bea`, nasazení `805c6366`.** `kviz.js` na
    `cestokviz.cz` bajtově shodný s repem, středeční kvíz beze změny (19 přihlášených — výběr
    komparzu se nepřeskupil). Odpovědi komparzu na ostrém večeru ověří až dnešní 20:00.

- **2026-12-09 — Karta hráče po večeru je NA VÝŠKU 1080×1350 a ilustrace na ní je CELÁ.**
  Hráč: *„u obrázku není vidět hlava… dej ho klidně větší, aby to bylo celé“*. Ilustrace se
  kreslila do pevného rámu 860×372 s ořezem (`cover`); čtvercová záložní `mode-party.jpg` tak
  přišla o horní třetinu i s hlavou skákající postavy, 16:9 o čtvrtinu výšky.
  - Nově `ilustraceCela()`: rám má přesně poměr obrázku a vejde se do 920×560 (16:9 → 920×518,
    čtverec → 560×560). Aby se to vešlo s textem, karta hráče je **4:5 (1080×1350)** — formát
    příspěvku na Instagramu i Facebooku; náhled `.kz-kartanahled` má poměr 4/5.
  - **Obsah se svisle centruje** mezi datum a patičku: výšku textu jde spočítat předem
    (`odstavec()` láme nejvýš na dva řádky). Bez toho zůstávala dole díra ~200 px.
  - **Karta „Výsledky večera“ zůstává čtverec 1080×1080** (pohár, top 3) — jen sdílí
    `podklad(c, W, H)` a `paticka(c, W, H, dalsi)` s novými parametry.
  - Ověřeno v prohlížeči třemi krátkými lokálními kvízy (čtverec bez trefy, s nejrychlejší
    odpovědí, 16:9 s trefou). `test:offline` 1 062 (+4), ověřeno mutací 4 ze 4 (past: výraz
    `Math.min(maxW / img.width…)` je v kódu dvakrát, kontrola se musí dívat do těla funkce).
  - **Nález cestou (NEOPRAVENO):** komparz hraje „volně“, dokud žádný člověk neodpověděl
    (`strop = Infinity`). Přihlášený člověk, který nic nezodpoví, skončí pod komparzem s body
    (viděno: 9. místo z 22 s 0 body). Horší je, kdyby se VŠICHNI lidé přidali až později večer:
    komparz by si mezitím nahrál náskok a titul by mohl vyhrát falešný hráč.
  - **„Obrázek s výsledky večera“ (top 3) vidí jen POŘADATEL** (hráč: „schovej“). Zařízení se
    jako pořadatelské označí jednou adresou `cestokviz.cz/hra?poradatel=1` → `localStorage`
    `kz_poradatel`; hráčům se odkaz neukazuje a nepřihlášený nehráč nevidí sekci vůbec.
    `test:offline` 1 064 (ověřeno mutací).
  - **NASAZENO 9. 12. v noci: `master` = `0a3b577`, nasazení `56660b67`.** Na `cestokviz.cz`
    `kviz.js` a `quiz.css` bajtově shodné s repem, `/api/kviz/dev` 404 (zkušební endpoint
    v produkci není), středeční kvíz 19 přihlášených beze změny. Chyby komparzu NEOPRAVENY.

- **2026-12-09 — ZKUŠEBNÍ VEČER (simulace) a NALEZENÁ CHYBA KOMPARZU: falešný hráč trefí buď
  skoro všechno, nebo skoro nic.** Hráč: *„představ si, že je středa 20:00 a hra začíná, nasimuluj
  8 lidí a taky naše falešné účty“*. Nový nástroj `npm run simulace:kviz [za_s]`
  (`scripts/simulace-vecera.js`, JEN proti lokálnímu serveru — jinou adresu odmítne): založí
  `/api/kviz/dev` s komparzem, 4 kola × 10 otázek, 8 s na otázku (~9 min), a osm lidí s povahou
  (hospodský kvízař, studentka, táta, babička, puberťák, rodina, kdo po 2. kole odejde, opozdilec
  po 1. kole). Vypisuje průběh, pořadí v přestávkách, výsledky, kontroly a zátěž.
  - **Výsledek (kvíz `kdevkmxfd8js4r8kq`, 30 hráčů):** vyhrál člověk (Hospodský Mirek 5 502 b),
    komparz nikdy nad nejlepším člověkem, 0 chyb serveru, opozdilec i odchod fungují, karta s trefou
    večera taky. **Zátěž ≈ 113 požadavků na hráče za večer → 100 lidí ≈ 11 300**, bezplatný
    Cloudflare má 100 000 denně. Doby odezvy lokálně (medián odhalení 1,8 s) neříkají nic o produkci.
  - **První pokus spadl: lokální wrangler po 2 minutách skončil s chybou** (známá vlastnost
    na Windows, viz 2026-11-05). Druhý běh se serverem v Terminal panelu (`npm run dev *> log`)
    doběhl čistě. Skript teď 200 bez těla počítá jako chybu serveru místo pádu.
  - **CHYBA KOMPARZU (`functions/_lib/kviz-komparz.js`, NEOPRAVENO):** `nahoda()` je holé FNV-1a
    a pro vstupy lišící se jen koncem (`kviz + hráč + ':' + n`) vrací silně korelovaná čísla.
    Síla hráčů je tak skoro jen 0,31 nebo 0,75 (ne rozpětí 30–75 %) a trefy po otázkách jsou
    všechno-nebo-nic: v simulaci dva falešní hráči 40 z 40, další 39 z 40, jiní 0 z 40 (bez bodů).
    Titul to neohrozí (strop nejlepšího člověka platí), ale je to nevěrohodné. V UI to skoro vidět
    není — počet správných vidí hráč jen u sebe; v datech z `/poradi` (top 10) ano.
    **Oprava:** u odpovědí (síla, trefa, čas) míchat výstup (např. finalizér murmur3) — ale
    **`hash()` pro výběr přezdívek a počty přihlášených NEMĚNIT**, jinak se u už založeného kvízu
    přeskupí, kdo z komparzu je přihlášený, a počet poskočí.

- **2026-12-08 — Odpovědi na e-maily z appky jdou na `ahoj@cestokviz.cz` (`reply_to`).**
  Hráč: *„ať se to jmenuje jakkoliv, ať se na to dá poslat mail a já dostanu kopii“*. Přihlašovací
  e-maily chodí od `kviz@cestokviz.cz` a ten u Thinline (MX domény: `mx1d10`/`mx1b20.thinline.cz`)
  **schránku nemá** — odpověď by se vrátila jako nedoručitelná. Ověřeno dotazem na poštovní server
  (EHLO → `MAIL FROM:<>` → `RCPT TO` → QUIT, **bez DATA, nic se neodešle**): `ahoj@` → 250,
  vymyšlená adresa i `kviz@` → 550, takže doména nemá catch-all a `ahoj@` opravdu existuje.
  - `functions/_lib/mail.js`: konstanta `ODPOVEDI_NA` a `reply_to` u obou odeslání (přihlašovací
    odkaz i obnova PINu); do přihlašovacího e-mailu věta „Kdyby něco nešlo, stačí na tenhle e-mail
    odpovědět.“ Zastaralá hlavička souboru („nedoručuje se, chybí doména“) přepsána.
  - **Kopie na osobní mail hráče se NEnastavuje v kódu, ale u Thinline** (přesměrování schránky
    `ahoj@` s ponecháním kopie) — to dělá hráč v administraci Thinline, appka k ní přístup nemá.
    Osobní adresa hráče do repa nepatří.
  - `test:offline` 1 058 (+4: každé odeslání má `reply_to` a adresa sedí s kontaktem na právních
    stránkách), ověřeno mutací 2 ze 2. `test:prihlaseni` 22. **Past: heredoc v Bashi znovu spolkl
    zdvojená zpětná lomítka** (`\\n` → konec řádku) — úpravy s `\n` v řetězcích psát nástrojem Write.
  - **NASAZENO s pravidly na rozklik (zápis níž): `master` = `405f566`, nasazení `6e97a2b0`.**
    Ověřeno na `cestokviz.cz`: `kviz.js`, `quiz.css` i `assets/kviz-pravidla.jpg` bajtově shodné
    s repem; pravidla zavřená, po kliknutí 3 skupiny, šířka 720 px. Přihlášení beze změny
    (`{google:true, email:true}`), středeční kvíz 19 přihlášených. Odpověď na skutečný
    přihlašovací e-mail NEOVĚŘENA (chtělo by to odeslat e-mail). Kopii na osobní mail si hráč
    nastavuje u Thinline sám.

- **2026-12-08 — PRAVIDLA NA ÚVODU KVÍZU JSOU NA ROZKLIK, s ilustrací sovy rozhodčí a vtipem.**
  Hráč: *„pravidla by bylo udělat až na rozklik a nějaký vtipný text a ilustraci k tomu“*. Ruší to
  „pravidla rozbalená“ z 9. 11. — tehdy šlo o to, aby byly vidět ilustrace skupin; teď je zavřená
  pozvánka sama malovaná, takže blok nezanikne.
  - **Nativní `<details>`** (klávesnice i odečítač bez JS). Zavřené = dlaždice stejného vzhledu
    a šířky jako „Zahraj si rychlou hru“ nad ní (720 px od 720 px šířky, 18 px pod ní): sova,
    „Pravidla“, vtip „Kratší než podmínky u letenky. A bez příplatku za zavazadlo.“ a teal
    „Ukázat pravidla“ / „Schovat pravidla“ (přepíná CSS podle `[open]`). Malovaná šipka
    (`handArrowSvg`) otočená dolů, rozbalené nahoru. Rozbalená próza je pod dlaždicí bez rámečku,
    34 px pod ní a užší (640 px).
  - **Ilustrace `assets/kviz-pravidla.jpg`** (sova rozhodčí v pruhovaném dresu a tropické helmě,
    píská, drží prázdnou kartičku, u nohou kufr). **Vygeneroval ji hráč sám v Gemini** — na tomhle
    počítači v `.dev.vars` klíč ke Gemini není (řádek je zakomentovaný). Prompt je v
    `data/ui-irony-prompts.json` pod `kviz-pravidla`; do Gemini se přikládala předloha stylu
    `assets/mode-quick.jpg`. Ve scéně schválně nejsou stopky — měřidla si řeknou o čísla.
    Rohy zkontrolované archem, bez podpisu. Zmenšeno 2048 → 512 px (68 kB).
  - `test:offline` 1 054 (+6), ověřeno mutací 5 z 5. **Past znovu: `sed -i` v Git Bash převedl
    `kviz.js` na LF** — opraveno převodem holých LF zpět na CRLF, ne gitem.

- **2026-12-08 — Dlaždice „Zahraj si rychlou hru“ je od 720 px stejně široká jako karta večera
  (720 px, dřív 520) a řádky v ní nejsou nalepené.** Hráč: *„tohle by chtělo taky na celou šířku,
  ne tak nalepené na sebe“*. Obrázek 84 → 112 px, nadpis 21 px, popisek 15 px, odsazení 18/30 px.
  Mezi štítkem a nadpisem 6 px, mezi nadpisem a popiskem 8 px (dřív obojí 3 px, takže se tři
  řádky slily v jeden blok); na telefonu 4 a 6 px. Pod 720 px měla dlaždice šířku karty už dřív.
  Pravidla pod ní zůstávají užší (640 px) schválně: je to próza a na plné šířce by se četla hůř.
  `test:offline` 1 048 (+2, ověřeno mutací 2 ze 2).
  **NASAZENO týž večer: `master` = `fe7bbad`, nasazení `21e5d459`.** Na `cestokviz.cz` naměřeno
  karta i dlaždice 720 px, mezery 6 a 8 px; `quiz.css` bajtově shodný s repem.

- **2026-12-08 — Úvod kvízu: PŘIHLÁŠENÝ nevidí lákavý podtitulek a text úvodu je TMAVÝ.**
  Hráč: *„je tam tohle potřeba, když už jsem registrován? To písmo dej černé, ať je pořádně
  vidět.“* Oba odstavce podtitulku („Víš, kde leží Fidži…“ a „Každou neděli a středu ve 20:00…“)
  se v `kviz.js` kreslí jen bez `data.ja` — přihlášeného lákat netřeba a termín večera stojí
  hned pod nadpisem na kartě. Karta pak stojí 37 px pod nadpisem (vlastní okraj `h2`), naměřeno
  na 1280 i 375 px, žádné odsazení navíc netřeba.
  - **Šedé `--muted` (#7a6a56) na úvodu nahrazeno `--ink`**: podtitulek, popisky údajů, počet
    přihlášených, tiché věty, „Nebo e-mailem“, souhlas, popisek rychlé hry, text pravidel, vítěz
    minulého kvízu. **Ink, ne čistá černá** — na teplém papíře by #000 trčela. Jen `.kz-domu`;
    čekárna, přestávka, profil a patička zůstávají šedé.
  - `test:offline` 1 046 (+9), ověřeno mutací 3 ze 3. Past při psaní kontroly: komentář nad
    CSS pravidlem obsahuje čárky, takže dělení selektorů podle čárky ho rozsekalo — komentáře
    se před parsováním CSS musí odstranit.
  - **NASAZENO týž večer: `master` = `2bc3dc2`, nasazení `b508c799`** (2 soubory). Ověřeno na
    `cestokviz.cz`: `kviz.js` i `quiz.css` bajtově shodné s repem, podtitulek pro nepřihlášeného
    tmavý (rgb 61,50,41), středeční `k202612092000` beze změny (19 přihlášených). Přihlášený stav
    ověřen jen lokálně.

- **2026-12-08 — SERVICE WORKER v4: SKOŘÁPKA ZE SÍTĚ NEJDŘÍV a nová verze přebírá hned
  (`skipWaiting`). RUŠÍ dvě pravidla z 2025-09-25** („skořápka stale-while-revalidate“
  a „skipWaiting se NEVOLÁ“). Hráč: *„oprav ten service worker, ať se to načte hned“* — po
  nasazení času 8. 12. naskočila nová verze až na TŘETÍ načtení, u kvízu s pevným časem
  nepřijatelné.
  - **`sitNejdriv`:** HTML/JS/CSS/malé JSONy vždy ze sítě s `cache: "no-cache"` (304 přes ETag
    je levné, statické požadavky Pages se do limitu nepočítají); ze cache jen offline nebo když
    síť neodpoví do 4 s. Zápis do cache přes `e.waitUntil` a kopie odpovědi HNED po příchodu
    (později by `clone()` selhal, tělo už čte stránka). Obrázky a data dál cache-first.
  - **`skipWaiting` + `clients.claim`:** obava „vyměnit kód pod rozehranou hrou“ byla planá —
    přepnutí workeru nemění běžící kód stránky, jen kdo obsluhuje další požadavky. Bez něj
    nová verze čekala na zavření VŠECH karet, a na telefonu je karta otevřená dny.
  - **`hra.html` se po převzetí jednou obnoví** (`controllerchange`) — jen když předtím nějaký
    worker byl (ne při první návštěvě), jen do 20 s po otevření (ne uprostřed večera) a jen
    jednou za relaci (`ck_sw_obnova`, proti smyčce). Tím i přechod ze staré v3 naskočí hned.
  - **`VERZE` v4** → staré cache v3 (i obrázky) se smažou a stáhnou znovu; skořápka už VERZI
    nepotřebuje, zvyšuje se jen kvůli obrázkům.
  - **Ověřeno v prohlížeči na `http://test.localhost:8788`** (na `localhost` se worker schválně
    neregistruje; `*.localhost` je bezpečný kontext a worker tam běží): v3 aktivní → nasazení
    v4 se značkou v `kviz.js` → stránka se sama jednou obnovila a měla nový kód; pak změna
    značky → nový kód HNED při prvním načtení; vypnutý server → stránka z cache za 46 ms
    s hláškou „Zkontroluj připojení“. **Past: `sed -i` v Git Bash převedl `kviz.js` z CRLF
    na LF** — soubor se pak vracel bajtovou kopií ze zálohy, ne gitem.
  - `test:offline` 1 037 (kontrola „nevolá skipWaiting“ nahrazena čtyřmi novými), ověřeno
    mutací 5 z 5.
  - **NASAZENO týž večer: `master` = `49e49d7`, nasazení `a837c8ac`.** Ověřeno NA OSTRÉ ADRESE
    prohlížečem, který měl `cestokviz.cz` s workerem v3 a cache v3: po prvním otevření se
    stránka jednou sama obnovila, běží v4 (cache `-v4`, žádný čekající worker) a ukazuje
    aktuální text („Každou neděli a středu ve 20:00…“). Středeční kvíz beze změny (19 přihlášených).

- **2026-12-08 — KVÍZ JE V NEDĚLI I VE STŘEDU VE 20:00** (hráč: *„sjednoť čas… nevím, který je
  lepší“*; doporučeno 20:00). Dřív neděle 19:00. Proč 20:00: středeční večer 9. 12. už je ve 20:00
  založený i s přihlášenými (19:00 by znamenalo přesouvat ho den předem) a 19:00 koliduje s večeří
  a dětmi (riziko zapsané od návrhu kvízu 5. 11.). Mění se jen `TERMINY` ve `functions/_lib/kviz.js`.
  Na úvodu se stejný čas řekne jednou: „Každou neděli a středu ve 20:00 se hraje o titul
  cestovatele večera.“ (`terminyText`, různé časy dál u každého dne). Server zakládá vždy jen
  NEJBLIŽŠÍ kvíz, takže nedělní `k202612132000` vznikne až po středečním — **nasadit nejpozději do
  konce středečního večera**, jinak se neděle založí podle starého kódu v 19:00 a oprava by chtěla
  zásah do produkční D1. `test:offline` 1 033 (+3, ověřeno mutací 2 z 2), `test:kviz` 34.
  **NASAZENO týž večer: `master` = `dfe99d0`, nasazení `a14c5650`.** Ověřeno: `/api/kviz` vrací
  oba termíny ve 20:00, středeční `k202612092000` beze změny (18 přihlášených, 40 otázek),
  `kviz.js` bajtově shodný s repem. **V prohlížeči se službou (service worker) naskočila nová verze
  až na TŘETÍ načtení** — první dvě podala skořápku z cache, revalidace na pozadí doběhla později.
  Podmíněný dotaz se starou ETag vrací 200, takže server je v pořádku. Možná příčina: `sw.js`
  nedrží revalidaci přes `e.waitUntil`, takže ji prohlížeč může uspat. NEŘEŠENO.

- **2026-12-08 — Živý kvíz: JEDEN HLAS HOSTITELE a větší skóre** (dva ze tří nálezů konzultace
  person 7. 12.; hráč: „Doladit kvíz“). **NASAZENO týž večer: `master` = `123f53a`, nasazení
  `f352a245`** (předchozí `bebb8d48`). Šly jen `kviz.js` a `quiz.css` (5 souborů nahráno,
  4 841 beze změny), migrace ani `db:sync` netřeba. Ověřeno na `cestokviz.cz`: oba soubory bajtově
  shodné s repem, `/api/kviz` vrací středeční `k202612092000` beze změny, `/api/leaderboard` 401,
  stránka bez chyb. **Zóna pořád posílá `max-age=14400`** — Browser Cache TTL v Cloudflaru hráč
  zatím nepřepnul. **Wrangler na tomhle PC nebyl přihlášený** — `npx wrangler whoami` v Terminal
  panelu otevřel OAuth, hráč klikl Allow (účet `3005fa92…`).
  - **Po tipu a u odhalení horní bublina mlčí** (`say("")` v `odpovez` a `kresliOdhaleni`).
    Verdikt („Správně!“ / „Tentokrát vedle.“ / „Tahle ti utekla.“) je tučně na začátku bubliny
    pod odpověďmi a hláška za ním; bublina je řeč hostitele, proto **bez uvozovek**. Bez tipu
    bublina nese jen verdikt (dřív se pod odpověďmi neukázalo nic). Během otázky horní bublina
    mluví dál („Tak schválně…“) — tehdy druhý hlas na obrazovce není.
  - **Skóre:** odznak v kvízu má číslo 24 px (bylo 17), zisk pod ilustrací má malovanou hvězdu
    a číslo 27 px jako offline hra a přetočí se od nuly souběžně s odznakem. Jen `.kz-play`,
    offline beze změny.
  - **Vysvětlení po odpovědi 12,5–13,5 → 16 px** (telefon 15 px, řádkování 1,55). Hráč:
    *„tohle je na webu hrozně malým písmem“* — a čte se pod časem, odhalení trvá ~10 s.
  - **Třetí nález (dlouhé hlášky):** medián hlášky 105 znaků + vysvětlení 141, odhalení je vidět
    ~10,5 s (12 s − 1,5 s tolerance). Hráč navrhl „přepnout si na další otázku a počkat, až
    dojedou všichni“ — **ZAMÍTNUTO**: čekalo by se na nejpomalejšího (vždycky někdo odběhne)
    a každý telefon by se musel dotazovat serveru, což je přesně to, proti čemu stojí kvíz podle
    hodin (limit bezplatného Cloudflaru). **Místo toho ROZBOR KOLA** (hráč: „Ano, udělej rozbor“):
    v přestávce pod pořadím a po vyhlášení pod tlačítkem karty `.zk-rev` jako v offline rozboru —
    otázka, ✓ odpověď, tvůj tip / Bez tipu, **vysvětlení rovnou vidět** (15 px, ne pod „Proč?“)
    a „Více o…“ pod `<details>`. Data se sbírají během kola (`zapisRozbor` z `kresliOtazku`
    a `kresliOdhaleni`), ze serveru se dotáhne jen chybějící (obnovení stránky, pozdní příchod)
    přes existující `q/:n` a `odhaleni/:n` — **server beze změny**. Na telefonu jdou štítky
    a vysvětlení přes celou kartu (vedle 96px obrázku zbylo 200 px, 25 znaků na řádek).
    Zkrácení hlášek samotných a délka odhalení zůstávají otevřené.
  - **`test:offline` 1 030 (+12), ověřeno mutací 6 z 6.** Past: kontrola velikosti písma brala
    první nález regexu `(\d+)px` — na „12.5px“ nesedí, takže se chytila telefonního pravidla
    (15 px) a zmenšení webového propustila. Hlídají se obě pravidla s `([\d.]+)`.
  - **Past při ověřování: `preview_start` spouští server z HLAVNÍ složky repa**, ne z pracovního
    stromu, ve kterém se zrovna edituje — server pak podával starý `kviz.js` a úpravy „nefungovaly“.
    Ověřuj obsahem (`curl …/kviz.js | grep`), ne dojmem. Hlavní složka je teď na pracovní větvi
    a starý strom `.claude/worktrees/pokracujeme-e79708` je odpojený (detached), nic z něj nezmizelo.
  - **`test:kviz` padá na 3 kontrolách, když v lokální databázi běží jiný zkušební kvíz** (čeká,
    že jeho kvíz je nejbližší). Není to regrese — pustit znovu, až ruční kvíz doběhne.

- **2026-12-07 — PAST: CLOUDFLARE CACHUJE CSS/JS 4 HODINY, takže hráč viděl starou appku i po
  nasazení.** Zóna cestokviz.cz posílá `quiz.css`, `*.js` i obrázky s `max-age=14400` (Browser
  Cache TTL zóny) a přebije tím i `_headers` — `sw.js` má od nás `no-cache`, ven jde s 4 h.
  Service worker sice skořápku revaliduje, ale holé `fetch(req)` dostalo z HTTP cache prohlížeče
  zase starou verzi. Opraveno v `sw.js`: revalidace jde s `{ cache: "no-cache" }` (304 přes
  ETag, levné) a `VERZE` v3 (nasazení `bebb8d48`). **Doporučeno hráči přepnout v Cloudflaru
  Caching → Browser Cache TTL na „Respect Existing Headers"** — jinak platí 4 h dál pro
  soubory mimo service worker (první návštěva, prohlížeč bez SW). **Ověřování nasazení:**
  `curl -sI` na `quiz.css` a podívat se na `Cache-Control`, ne jen na obsah.

- **2026-12-07 — Odpovědi jsou POD SEBOU NA KAŽDÉ ŠÍŘCE, i na telefonu a tabletu.** Přání
  z 2026-08-14 („pod sebou, ne 2×2") se tehdy zapsalo jen do bloku od 900 px — telefon dál měl
  natvrdo 2×2 a pásmo 768–899 dokonce 4 vedle sebe, takže se dlouhé odpovědi lámaly po dvou
  slovech do šesti řádků. Hráč to našel na screenshotu z mobilu („to už jsme určitě řešili!").
  Teď je jeden sloupec v základním `.qz-ans` a text doleva odsazený od kolečka s písmenem.
  **Poučení: přání o rozvržení ověřit na VŠECH šířkách, ne jen na té, kde se zrovna testuje.**
  Tentýž den i **vzdušnost hrací obrazovky pod 900 px** (hráč: *„nevím proč pořád tak lepíš
  všechno na sebe"*): naměřeno ploše 10–14 px všude, nově štítek → otázka 8, otázka →
  odpovědi 24, mezi odpověďmi 14 (odpověď min. 58 px), odpovědi → hláška 28, rám → karta 26,
  karta → vysvětlení 30, vysvětlení → tlačítka 22. Desktop beze změny.

- **2026-12-07 — Hláška po odpovědi je v BUBLINĚ HOSTITELE s ocáskem a jeho žárovkou vlevo.**
  Hráč, který appku dlouho neviděl, nepoznal, že citace pod odpověďmi je komentář hostitele
  (hostitel sedí vlevo nahoře, na telefonu je po odscrollování mimo obraz). Konzultováno
  s UX designérem a 5 personami (babička, táta, studentka, hospodský kvízař, puberťák):
  samotné kolečko 34 px vedle citace se četlo jako ikonka. Ze dvou ukázaných variant
  (A = větší kolečko bez rámečku, B = bublina) hráč zvolil **B**. Tím se mění rozhodnutí
  „citace vědomě bez rámečku" — bublina má styl `.qz-host-bubble` (papír, tenká linka),
  NE zlatý `.qz-hlaska` box, ten se nevrací. Jen CSS v `quiz.css` (`.qz-quipbox > .qz-ht`
  + `::before` žárovka oříznutá na obličej + `::after` ocásek), takže to platí pro quiz.js,
  kviz.js i online.js najednou. Z person zaznělo navíc: dvě hlášky naráz (bublina nahoře
  + citace) působí zdvojeně, hlášky jsou dlouhé a skóre je malé — NEŘEŠENO.

- **2026-12-07 — NASAZENO: ŽIVÝ KVÍZ JE NA `cestokviz.cz`. `master` = `abfc242`, nasazení `83fd7d04`.**
  Hráč: „pusť se do toho“. Poprvé ven jde celý kvíz (server, klient, přihlášení, profil, karta,
  rychlá hra, komparz). Předchozí produkce `c265050` / `a160095f` (značka `puvodni-produkce`).
  - **Produkce před zásahem: 3 lidé, 18 botů, 2 hry, 21 ratingů, 4 012 otázek — po zásahu tatáž
    čísla**, otázek 4 594 (3 368 nedětských pro kvíz), `db:sync --check --remote` 0 přebytků.
  - **Pořadí:** migrace `2026-11-05-kviz.sql` a `2026-11-06-prihlaseni.sql` (jen CREATE) → `db:sync`
    (184 INSERTů, žádný DROP/DELETE) → `master` → `npm run deploy`. Master byl produkční kopie
    mimo pracovní větev, proto **`git merge -s ours origin/master`** do pracovní větve (obsah beze
    změny, ověřeno prázdným diffem) a pak fast-forward masteru.
  - **Ověřeno na ostré adrese:** `kviz.js` shodný s repem, `/api/kviz` založil `k202612092000`
    (středa 9. 12. 20:00, 14 přihlášených = komparz, 40 otázek, 0 z rychlé hry, 0 bez obrázku),
    `data/questions/*` NEJSOU veřejně (SPA fallback), `data/rychla-hra.json` ano, `/api/leaderboard` 401,
    rychlá hra v prohlížeči hraje, konzole čistá, ukázkový vítěz Hanzelka & Zikmund vidět.
  - **Přihlášení na webu je zatím jen přezdívka + PIN** — `GOOGLE_CLIENT_ID/SECRET` ani
    `RESEND_API_KEY/MAIL_FROM` na produkci nejsou (zadává hráč, `docs/prihlaseni.md`). Formulář
    s PINem se ukáže sám. **Zátěž na Cloudflare ani zkušební večer neproběhly.**
    > **Tentýž den: E-MAIL JEDE.** Doména `cestokviz.cz` ověřená v Resendu (region eu-west-1,
    > nová infrastruktura „Forge“): DNS v Cloudflaru `CNAME send → send.forge.rmta.net`,
    > `CNAME rsend → rsend-euw1.forge.rmta.net` (oba DNS only), `TXT resend._domainkey` (DKIM),
    > `TXT _dmarc = v=DMARC1; p=none;`. **MX pro příjem přes Resend se NEPŘIDÁVÁ** — doména
    > přijímá poštu přes thinline (`mx1d10/mx1b20.thinline.cz`) a ten by se rozbil. Hráč nastavil
    > `RESEND_API_KEY` a `MAIL_FROM = Cestokvíz <kviz@cestokviz.cz>`, nasazení `0501e9f5`,
    > `/api/kviz` vrací `prihlaseni: {google:false, email:true}`. Google zůstává.
    > Past: Cloudflare při ukládání záznamu `send` dvakrát hlásil „Connection blocked“ — napotřetí prošel.
    > **Tentýž den: GOOGLE JEDE TAKY.** Projekt `cestokviz` v Google Cloud (účet hráče), OAuth klient
    > „Cestokvíz web“ (Web application), redirect URI `https://cestokviz.cz/api/auth/google/zpet`
    > a `http://localhost:8788/api/auth/google/zpet` — **patří do „Authorized redirect URIs“, ne do
    > „JavaScript origins“** (tam hlásí „must not contain a path“). Hráč nastavil `GOOGLE_CLIENT_ID`
    > a `GOOGLE_CLIENT_SECRET`, nasazení `2abff0a9`, `/api/kviz` vrací `{google:true, email:true}`
    > a `/api/auth/google` přesměruje na Google se `scope=openid email`. Souhlasová obrazovka musí být
    > zveřejněná (Audience → Publish app), jinak se přihlásí jen testovací uživatelé.
    > Client secret se odpoledne VYMĚNIL (první byl vidět na screenshotu v chatu): nový přes
    > „Add secret“, uložen do Cloudflaru, nasazení `abe38fec`. **Secret se nefotí ani nevkládá do chatu.** Starý klíč pak vypnut a smazán, přihlášení
    > s novým ověřil hráč. Branding vyplněn (domovská stránka, /soukromi, /podminky, doména
    > `cestokviz.cz`), **bez loga** — s logem by Google chtěl ověření. Aplikace je **In production**.
    > **Past: Chrome jednou ukázal na návratové adrese `/api/auth/google/zpet` červenou stránku
    > „Nebezpečný web“**, ačkoli veřejný seznam Bezpečného prohlížení doménu nemá (Transparency Report:
    > „Nejsou k dispozici žádné údaje“) a úvod se načítal normálně. Po vyplnění Brandingu a zveřejnění
    > už se neukázala — příčina neověřená. Kdyby se vrátila: Podrobnosti → nahlásit omyl Googlu,
    > případně ověřit doménu v Search Console a požádat o kontrolu.
  - **PAST NOVÉHO POČÍTAČE: `wrangler login` musí proběhnout v Terminal panelu, a produkční příkazy
    taky** — Bash/PowerShell nástroje asistenta vidí jiný (starý) `default.toml` a hlásí „Not logged
    in“, i když terminál přihlášený je. Výstup se proto přesměruje do `.ilustrace\*.txt` a čte se ze
    souboru (PS 5.1 píše UTF-16). **Přihlášení čeká na Authorize jen ~2 min**, pak „Timed out“ —
    pozdní kliknutí v prohlížeči pak „spadne“.

- **2026-11-09 — Odkaz „Nebo přezdívka a PIN“ na úvodu kvízu SKRYTÝ** (hráč: „tohle taky skryj“).
  Přihlášení do kvízu nabízí jen e-mail (a Google, až bude klient). Přepínač `PIN_ODKAZ = false`
  v `kviz.js`, návrat = `true`. **Přihlášení PINem na serveru zůstává** (staré profily, smazání
  profilu PINem) a formulář s PINem naskočí sám, když e-mail ani Google nejsou k dispozici —
  jinak by se nešlo přihlásit vůbec. Hlídá `test:offline` (969, ověřeno mutací 2 z 2).
  Převzetí na tomto počítači téhož dne: obě migrace kvízu lokálně doběhly, čísla sedí s protokolem.
  Tentýž den: **údaje na úvodu kvízu jsou tři sloupce „velké číslo + popisek“** (`.kz-fakta3`:
  4 kola / Po 10 otázkách · 30 s / Na každou otázku · 40 min / Celý večer, zhruba), oddělené
  linkou, bez rámečků. Čekárna má dál větný seznam `.kz-fakta`. Na 375 px bez přetečení.
  Tentýž den: **pod „Jak to probíhá“ jsou PRAVIDLA** (`pravidlaHtml`, rozbalovací `<details>`,
  tři skupiny Body / Odpovídání / Průběh a pořadí). Do teď nebyla nikde. Každá věta je
  ověřená proti serveru (score, odpoved.js, q/[n].js, RANK v poradi) — **změna bodování
  nebo pravidel na serveru = upravit i text**; `test:offline` (972) hlídá, že čísla bodů
  sedí s `BASE_POINTS`/`BONUS_MAX` v `_lib/game.js` (ověřeno mutací).
  Tentýž den: **podtitulek úvodu kvízu LÁKÁ, nevysvětluje** (hráč: *„tohle není text, který
  láká… máš rád vůni dálek…“*, vybral ze 5 verzí): „Víš, kde leží Fidži, čím se platí
  v Mongolsku a co se jí k snídani v Istanbulu? Pak jsi na správném místě. Každou neděli
  v 19:00 a středu ve 20:00 se hraje o titul cestovatele večera.“ Slovo **„živý kvíz“ z něj
  zmizelo** — hráč nevěděl, co znamená. Bez rodu („Víš“, ne „rád/zběhlý“), humor se nejmenuje.
  **Předložka u času přes `vCas()`: „ve“ před 2, 3, 4, 12–14, 20–24** („ve 20:00“, „v 19:00“);
  platí pro podtitulek i datum na kartě. Hlídá `test:offline` (982, ověřeno mutací 2 z 2).
  Podtitulek jsou pak **DVA odstavce** (lákavá otázka / kdy se hraje, `.kz-terminy`) a nezajíždí
  do nadpisu (hráč: *„moc nalepené na sebe“*): obecný `.qz-modesub` má okraj −44 px kvůli glóbu
  rozcestníku, takže tu přesahoval o 7 px. Naměřeno nadpis → text 22, mezi odstavci 12, ke kartě 34.
  > **Večer téhož dne hráč rozhodl jinak: počet na ÚVODU se nafukuje** (viz `PRIDAVEK_POCTU` níž).
  > Pozvánka zůstává.
  Tentýž den: **počet přihlášených se NEFABULUJE; místo toho POZVÁNKA KAMARÁDOVI pod přihláškou.**
  Hráč chtěl ze začátku „trochu fabulovat“ číslo. Zamítnuto, protože u živého kvízu se
  vymyšlené číslo prozradí v prvním průběžném pořadí (úvod „47 hráčů“, v přestávce tři lidé)
  a vymyšlení hráči v pořadí by mohli vyhrát titul večera proti skutečným lidem. Hráč zvolil
  pozvánku: `pozvatHtml`/`pozvat` v `kviz.js`, blok `.kz-pozvi` (34 px pod souhlasem), na
  telefonu `navigator.share` přímo z kliknutí, na počítači E-mailem / WhatsApp / Zkopírovat.
  **Odkaz nese `?zdroj=pozvanka`** → ukládá se do `kviz_hraci.zdroj`, takže jde změřit,
  kolik lidí pozvánka přivedla. Nabídnuto a NEPROVEDENO: skrýt číslo do 10 přihlášených.
  `test:offline` 985 (ověřeno mutací 2 z 2), na 375 px bez přetečení, tlačítko 44 px.
  Tentýž den: **karta „Příští kvíz“ má novou ilustraci `assets/kviz-hero.jpg`** (hráč: parta
  u stolu je „dost nuda… klidně i z otázek“; vybíral ze tří archů ve skutečném ořezu — batoh
  se žirafou nejdřív vzal a pak chtěl „ještě jinou“). **Zmatený turista s prázdnou mapou**
  — výřez 512×512 na střed z `img/cz-k-hymna-nazev.jpg`. Kandidáti se hledají v `irony_prompt`
  (tourist/traveller/hiker + map/backpack/confused…, 56 nálezů) a ukazují jako arch 230 px.
  Ilustrace je **vlastní soubor** `assets/kviz-hero.jpg`, ať karta nezávisí na tom, jestli otázka zůstane ve fondu. Karta ke sdílení
  po večeru má jako záložní pozadí dál `mode-party.jpg`. `test:offline` 990 nově hlídá, že každý
  `assets/…` obrázek odkazovaný z `kviz.js` existuje (ověřeno schovaným souborem).
  Tentýž den: **RYCHLÁ HRA Z ÚVODU KVÍZU — 500 OTÁZEK NATRVALO VYČLENĚNÝCH Z KVÍZU.** Hráč:
  *„kdyby na to člověk kliknul, nemá možnost si zahrát něco hned sám“* (kvíz je jen 2× týdně).
  Pod kartou večera je klikací karta „Nechceš čekat do neděle/středy? Zahraj si rychlou hru“
  (`rychlaHtml` v `kviz.js`, ilustrace `mode-quick.jpg`) → 10 otázek, bez přihlášení.
  - **Otázky jsou VEŘEJNĚ na webu i s odpověďmi** (`data/rychla-hra.json`), takže je kvíz
    nesmí nikdy vybrat: `vyberOtazky` má `${BEZ_RYCHLE}` (500 id jako SQL literály — vazby by
    přetáhly limit D1; id hlídá generátor `[a-z0-9-]`). **Fond kvízu 3 368 → 2 868, ~36 týdnů.**
  - **Výběr je ZMRAZENÝ** (`scripts/build-rychla-hra.js`, běží v `npm run build-index`): další běhy
    jen obnoví TEXTY vybraných otázek; nový výběr `--vyber` jen dokud nic nebylo nasazené.
    Seznam id drží `functions/_lib/rychla-hra.js`; otázka, která přijde o ilustraci, z klienta
    vypadne, ale server ji vynechává dál. Zastaralé soubory hlásí `validate` jako CHYBU.
  - **Pravidla výběru (hráč):** BEZ DĚTSKÝCH, jen s ilustrací (`hratelnaOffline`), 9–10 na každou
    z 55 zemí, všech 9 témat, 280 lehčích (puberťáckých) z 500 — první dojem má jít. Jen 83 z nich
    má `more_fact` („Více o…“): s faktem je jich jen v 18 zemích, rozložení mělo přednost.
  - **Klient:** `rychlaHra()` v režimu kvízu volá `rychlaHraKviz()` (quiz.js, okno `window.ZKHra`),
    neviděné otázky napřed (`zk_rychla_videne`, po vyčerpání nové kolo). Výsledek místo výzvy
    kamarádovi (odkaz by otevřel úvod kvízu, ne tytéž otázky) zve na večer: „Příští kvíz: …“
    + „Přihlásit se na večer“ (přihlášenému jen věta). `ZKKviz.pristi()` dává termín.
  - **Ověřeno:** dvě hry za sebou 20 různých otázek, návrat na úvod, 375 px bez přetečení,
    sken malých písmen jen plané nálezy. Tři zkušební kvízy (360 otázek) 0 z rychlé hry
    (náhodou by ~53). `test:offline` 1005 (mutace 5 z 5), `test:kviz` 34, `validate` 0 chyb.
    Lokální středeční kvíz `k202611112000` vznikl ráno PŘED změnou a 5 takových otázek má —
    jen lokální data, produkce žádný kvíz nemá.
  Tentýž den: **BLOK „JAK TO PROBÍHÁ“ ZRUŠEN, jeho tři ilustrace jsou u PRAVIDEL** (hráč: „texty
  zbytečné“). Body = pohár (`zk-tourney`), Odpovídání = glóbus s rukavicí (`zk-live`), Průběh
  a pořadí = vlaštovka (`zk-parta`). Pravidla proto už nejsou sbalená v `<details>` (obrázky by
  nikdo neviděl), mají nadpis jako dřív kroky. Každý bod pravidel má za věcnou větou vtip
  (hráč: „nemá to žádný vtip“), bez rodu. Hlídá `test:offline` (1007).
  > **Změněno 2026-12-08: pravidla jsou zase na rozklik**, ale s vlastní ilustrací a vtipem
  > v zavřeném stavu, takže je vidět, že tam něco je (viz zápis nahoře).
  Tentýž den: **UKÁZKOVÝ „VÍTĚZ MINULÉHO KVÍZU“: Hanzelka & Zikmund, 6240 bodů, 68 hráčů.**
  Hráč to chtěl VĚDOMĚ i na webu (upozorněn, že je to vymyšlené a že se to prozradí skokem
  na skutečný počet). `UKAZKOVY_VITEZ` v `kviz.js` se ukáže JEN dokud server nevrátí žádný
  odehraný kvíz (`data.predchozi` je null); po prvním skutečném večeru ho nahradí skutečné
  výsledky samy. Vypnutí = `null`. Body (6240) jsou můj odhad, hráč zadal jen jméno a počet.
  Tentýž den: **KOMPARZ — FALEŠNÍ HRÁČI PRVNÍCH 4 VEČERŮ** (hráč: „nafekovat… jen trochu“,
  „ať je to věrohodné“, „aspoň první 4 hry“; ruší zamítnutí výš). Nejdřív to bylo jen číslo
  přičtené v prohlížeči — to se ale prozradilo hned po startu, takže je to NA SERVERU:
  `functions/_lib/kviz-komparz.js`. Falešní hráči (24 přezdívek jako u hospodského kvízu,
  účty `komparz-NN` s `is_bot = 1`, v `kviz_hraci.zdroj = 'komparz'`) se během týdne sami
  přihlašují (`doplnKomparz`: týden předem 4–7, na začátku 14–20, poslední hodinu +1–3)
  a večer opravdu odpovídají (`doplnOdpovedi`, až po uzávěrce otázky), takže sedí počet
  přihlášených, čekárna, „Odpovědělo/Správně X z Y“, pořadí, výsledky i karta.
  - **TITUL JE VŽDYCKY LIDSKÝ:** po každé otázce má každý z komparzu OSTŘE méně než nejlepší
    skutečný hráč (jinak se mu správná odpověď počítá jako špatná); při shodě bodů je v pořadí
    člověk první. Slabšího člověka komparz porazit může. Bez skutečných hráčů hraje volně.
  - Deterministické (hash id kvízu/hráče/otázky) → souběžná volání nic nezdvojí.
  - **Zapnuto pro prvních `KOMPARZ_VECERU = 4` skončených skutečných večerů** (dev `kdev…` se
    nepočítají); vypnutí hned = 0. Lokálně `POST /api/kviz/dev {komparz:true}` → `kdevk…`.
  - `npm run test:komparz` (14 kontrol: počty, odpovědi, vítěz je člověk, komparz má body,
    B za komparzem) + `test:offline` 1018 hlídá napojení a pojistku (ověřeno mutací).
    `test:kviz` 34 beze změny (dev kvízy komparz nemají).

- **2026-11-07 — KARTA KE SDÍLENÍ PO KVÍZU: každý hráč dostane obrázek se svým výsledkem.**
  Z rozboru konkurence (Kvízákov, Hospodský kvíz, viz konverzace 7. 11.): technicky napřed
  nejsme, výhoda je obsah a „večer jako událost“ — a růst stojí na sdílení. Hráč se chlubí
  SÁM SEBOU, ne appkou, proto karta dostane každý, ne jen vítěz. Postaveno, NENASAZENO.
  - **`GET /api/kviz/:id/karta`** (jen po `konec_at`, jinak 425): místo, počet, body, správně
    a **trefa večera** = správně zodpovězená otázka s nejnižší úspěšností (při shodě rychlejší).
    Její ilustrace je na kartě v pozadí a text zní „Trefa večera: otázka o {about}. Dalo ji jen
    12 % hráčů.“ (nebo „Kromě mě ji nedal nikdo.“). Ukáže se jen při ≤ 60 % a aspoň 2 odpovědích,
    jinak nejrychlejší správná odpověď. Top 3 dostane každý (veřejné jako pořadí).
  - **Kreslí se v prohlížeči na canvas 1080×1080** (karta hráče od 2026-12-09 1080×1350, viz výš) (`kreslitKartuHrace`, `kreslitKartuVecera`
    v `kviz.js`), bez knihovny, CSP beze změny; písmo Nunito se před kreslením dotáhne
    (`document.fonts.load`). Hláška podle umístění je v PRVNÍ osobě a bez rodu.
    Text na dva řádky se láme VYVÁŽENĚ (`odstavec`), jinak zůstalo osamělé „hráčů.“.
  - **Obrázek se připraví HNED po načtení dat**, ne po kliknutí: `navigator.share` chce čerstvé
    gesto (stejná past jako výzva v quiz.js). Sdílet jen kde `canShare({files})`, jinak Stáhnout
    (data URL, protože CSP nepouští `blob:` do `img-src`). Druhá karta „Výsledky večera“ (top 3,
    trofej) je pro FB stránku po kvízu.
  - **Past při ověřování:** v prohlížeči nejde `eval` (CSP bez `unsafe-eval`); upravený skript
    se dá vložit jako inline `<script>` (CSP `unsafe-inline` má). A pozor, ve sdíleném panelu
    může být vepředu cizí záložka — JS s `localStorage.clear()` pak smaže data CIZÍHO webu.
  - **Testy:** `test:kviz` **34** (+5, trefa ověřena mutací ORDER ASC→DESC). Ověřeno dvěma
    zkušebními večery se 3 skriptovanými hráči (2. a 1. místo) + zátěž rozvržení (137 hráčů,
    přezdívka 20× „W“, dlouhé `about`), 375 px bez přetečení.

- **2026-11-06 — PŘIHLÁŠENÍ PŘES GOOGLE A ODKAZEM E-MAILEM; přezdívka + PIN zůstává jako
  ZÁLOHA** (hráč: *„ať se tam registruje přes Google, FB nebo e-mail, jak to bývá běžné“*,
  k PINu: *„záložní možnost“*). Facebook až po založení aplikace u Mety, stejným vzorem.
  Postaveno a otestováno lokálně, NENASAZENO. Co musí hráč založit sám: `docs/prihlaseni.md`.
  - **Tok:** poskytovatel ověří identitu → `prihlasIdentitu()` (`functions/_lib/prihlaseni.js`)
    najde účet v `user_identities (provider, subject)` → známý dostane token, nový podepsaný
    „průchod“ (30 min) a v appce si zvolí PŘEZDÍVKU + potvrdí 13+ (`/api/auth/dokoncit`).
    Profil tedy nikdy nevznikne bez přezdívky a souhlasu. Nový profil má `pin_hash = '!'`
    (`BEZ_PINU`) — přezdívkou se na něj přihlásit nedá.
  - **Od Googlu jen `openid email`** — žádné jméno ani fotka; v pořadí je jen přezdívka.
    Bez Google SDK, čisté přesměrování → CSP beze změny, žádný cizí skript. Login CSRF
    chrání nonce v cookie `zk_oauth` (10 min, jediná cookie appky) + podepsaný `state`.
  - **Výsledek přihlášení jde ve FRAGMENTU** (`/hra#prihlasen=…`, `#novy=…`, `#odkaz=…`),
    takže token nevidí server, logy ani Referer; klient ho hned smaže z adresy.
    **Odkaz z e-mailu se spotřebuje až POSTem z JS** — poštovní skenery, které odkazy
    otevírají předem, ho tak neodpálí. Jednorázový (UPDATE `used_at IS NULL` = zámek), 20 min,
    nejvýš 3 na adresu a 10 z IP za hodinu, odpověď vždy stejná.
  - **Tlačítka se ukážou jen podle nastavení serveru** (`GET /api/kviz` → `prihlaseni`):
    bez `GOOGLE_CLIENT_ID/SECRET` není Google, bez `RESEND_API_KEY/MAIL_FROM` není e-mail
    (lokálně jede e-mail i bez pošty — odkaz se vrátí jako `dev_odkaz`). Nic tedy nevede do chyby.
  - **Dvě pasti ošetřené cestou:** `verifyPin` na `'!'` dřív hodil výjimku v `atob` → přihlášení
    přezdívkou na takový účet by dalo 500 (hlídá test, ověřeno mutací). A mazání profilu chtělo
    PIN, který účet z Googlu nemá → místo PINu stačí ČERSTVÉ přihlášení (token < 15 min).
    Mazání maže i `user_identities` a `login_links`.
  - **Záměr „chci hrát“ přežije odchod ke Googlu i otevření odkazu v nové záložce**
    (`kz_chci_hrat` v localStorage, hodinu) → po přihlášení se hráč rovnou zapíše do kvízu.
  - **Zásady (`soukromi.html`) přepsané:** Google jako zpracovatel, co bereme, cookie `zk_oauth`,
    nové klíče úložiště, A NOVĚ I SEKCE ŽIVÝ KVÍZ (účast, odpovědi, zdroj z reklamy) — ta
    v zásadách od 5. 11. chyběla.
  - **Úvod kvízu dostal ilustrace** (hráč: *„to je dost nuda… žádné ilustrace?“*): karta
    s partou u stolu (`mode-party.jpg`) a „Jak to probíhá“ ve třech krocích (`zk-parta`,
    `zk-live`, `zk-tourney` — z online lobby, které je v kvízu schované).
  - **MŮJ PROFIL V REŽIMU KVÍZU (doplněno 2026-11-07, hráč: „Ano, doplň to“).** Online lobby
    je schované, takže do profilu ani ke smazání (Google Play, zásady) nevedla cesta.
    Přihlášený hráč má na úvodu kvízu vpravo nahoře pilulku s přezdívkou (`.qz-topmenu`,
    stejná jako na původním rozcestníku) → `profil()` v `kviz.js`: přezdívka, jak se
    přihlašuje, odhlášení, smazání. **Vlastní menší obrazovka, ne `renderAccount` z online.js**
    — ta je celá o PINu (e-mail pro obnovu PINu, PIN u každé akce).
    - `GET /api/me` nově vrací `ma_pin`, `prihlaseni` (poskytovatelé) a `cerstve` (token
      < 15 min, `vekPrihlaseni()` v `auth.js`, sdílí ho i DELETE).
    - **Profil bez PINu, který není čerstvý:** obrazovka nabídne přihlásit se znovu (Google,
      nebo `POST /auth/odkaz {sobe:true}` — adresu doplní server z identity, appka ji zná
      jen maskovanou). Klíč `kz_po_prihlaseni` (30 min) pak hráče vrátí rovnou do profilu.
    - **Smazání odhlásí z kvízů, které ještě nezačaly** (`kviz_hraci` se `starts_at > teď`),
      jinak by čekárna počítala „Smazaného hráče“. Odehrané večery zůstávají jako hry.
      Ověřeno mutací. `smazani-uctu.html` a `soukromi.html` přepsané (už ne „ve Světové lize“).
  - **Testy:** nový `npm run test:prihlaseni` **22 kontrol**; `test:api` 186, `test:auth` 12,
    `test:offline` 965, `test:kviz` 29, `test:parta` 17 beze změny. Ověřeno v prohlížeči
    (1280 i 375 px): profil s PINem (špatný PIN → hláška, správný → smazáno, počet hráčů
    v kvízu −1), profil z e-mailu (nečerstvý → odkaz sobě → návrat do profilu → smazáno),
    odhlášení; 0 textů malým písmenem, nic nepřetéká.
  - **Při nasazení** nejdřív `migrations/2026-11-06-prihlaseni.sql --remote`.
  - **Známá mezera (neřešeno):** hráč z Googlu, který se pak přihlásí odkazem na TUTÉŽ adresu,
    dostane NOVÝ profil — identity `google` a `email` se nespojují podle adresy.

- **2026-11-05 — SMĚR: CESTOKVÍZ JAKO ŽIVÝ „HOSPODSKÝ KVÍZ“ ve dvou pevných termínech týdně.
  Ostatní režimy (sólo, párty, škola, online liga) se SKRYJÍ, ne smažou.** Hráč: *„zkusil bych
  to celé strašně zjednodušit… v neděli a středu bych na fb vyhlásil, že v 19.00 začíná kvíz“*.
  Nápad zatím ve fázi plánu, nic se nestavělo.
  - **Formát:** 40 otázek ve 4 kolech po 10, na čas, přestávka s průběžnou tabulkou mezi koly,
    na konci vyhlášení vítěze. Účast s registrací (dnešní profil přezdívka + PIN).
  - **Výhra je jen sláva a vyhlášení, ŽÁDNÁ věcná cena** — tím odpadají pravidla soutěže o ceny
    a podvádění je nepříjemnost, ne problém.
  - **Fond: všechny otázky s ilustrací (4 594 = 3 792 původních + 220 serverových + 582
    z kampaně, roste s ilustracemi).** Hráč vědomě přijal, že veřejné odpovědi jdou stáhnout.
    > **Zúženo 2026-11-06: BEZ DĚTSKÝCH OTÁZEK → 3 368** (1 503 puberťáckých + 1 865 dospěláckých;
    > `vyberOtazky`: `band != 'deti'`). Hráč při ručním průchodu: dětské otázky padaly kvůli
    > řazení od lehčích na začátek večera a nesly štítek „Pro děti“. Zásoba tím ~42 týdnů, ne 57.
  - **Týmy se neřeší:** přezdívka může být jeden člověk i celá rodina.
  - **Středa „pro dobrou věc“:** v přestávkách případ z Donia + QR kód a odkaz. Dar NESMÍ
    ovlivnit soutěž (body ani výhodu) a text sbírky má klidný tón, ne ironii appky.
  - **Proč:** Cestokvíz zatím nikdo nehrál (v produkci 1 lidský účet). Pevný čas soustředí
    hráče do jedné hodiny a řeší prázdnou appku, kvůli které vznikli boti a fiktivní žebříček.
  - **Technika: kvíz řídí HODINY ze serveru, ne dotazování po 2 s** jako živý duel — sto hráčů
    by za večer jinak přetáhlo denní limit 100 000 požadavků bezplatného Cloudflare.
  - **Tempo (odsouhlaseno): 30 s na odpověď, ~12 s odhalení (odpověď, ilustrace, vysvětlení,
    „Více o…“), přestávka ~4 min → večer ~45 min.** Otázka skončí DŘÍV, když už odpověděli všichni
    (s ukazatelem „Odpovědělo X z Y“). Hráč 20 s odmítl jako krátké.
  - **Odpovědi přestanou být veřejné:** se skrytým sólem/párty/školou se `data/questions/` na web
    nenahrává, kvíz bere otázky jen ze serveru po jedné. Tím je fond 4 594 prakticky neveřejný.
  - **Později ARCHIV:** použitá otázka se do živého kvízu nevrací a po večeru se uvolní do „Zahraj
    si středeční kvíz“ (stejná sada a pořadí, srovnání „byl bys 4. z 23“, do výsledků se nezapisuje).
    V první verzi jen ukládat, které otázky kdy padly. ~80 otázek týdně → zásoba ~57 týdnů.
  - **Propagace placenou reklamou na FB.** Proto v první verzi: zdroj registrace z parametru
    `?zdroj=…` (BEZ Meta pixelu — chtěl by změnu zásad, cookie lištu a CSP) a „Přidat do kalendáře“
    (`.ics`) jako připomínka, protože pošta nejede. K tomu FB událost na každý večer.
  - **Čas začátku je konstanta.** Doporučeno první týdny porovnat 19:00 a 20:00 (cílovka jsou
    hlavně dospělí, 19:00 koliduje s večeří a dětmi). Před veřejným spuštěním zkušební večer se známými.
  - **NÁVRAT K PŮVODNÍ VERZI MUSÍ ZŮSTAT MOŽNÝ (hráč výslovně).** Tři pojistky, žádnou neruš:
    1. **Značky v gitu:** `puvodni-produkce` (= `c265050`, nasazení `a160095f`) a
       `puvodni-pracovni` (= `71b8c57`, i s horním menu a kampaní). Nikdy je nepřesouvat.
    2. **Přepínač režimu v kódu** (jedna konstanta, vzor `LOBBY_SKRYTE`): kvíz ×
       původní rozcestník. Původní režimy se jen schovají, kód zůstává funkční a testy
       (`test:offline`, `test:api`) se pro ně dál pouštějí.
    3. **Databáze jen přírůstkově:** kvíz přidává tabulky, nic nemaže ani nepřejmenovává.
       Při návratu se do `dist/` zase nahrají `data/questions/` (build to musí umět podle přepínače).
    Nejrychlejší nouzový návrat: v Cloudflare Pages „Rollback“ na nasazení `a160095f`.
  - **POSTAVENO TÝŽ DEN (lokálně, NENASAZENO):**
    - **Server `functions/_lib/kviz.js` + `functions/api/kviz/`** (`GET /kviz`, `/:id/prihlasit`,
      `/:id/q/:n`, `/:id/odpoved`, `/:id/odhaleni/:n`, `/:id/poradi`). Průběh je čistá funkce
      `casy(k, n)` — **její kopie je i v `kviz.js`, mění se obě.** Kvíz se zakládá sám při prvním
      `GET /kviz` (id `kRRRRMMDDHHmm` z pražského času, `INSERT OR IGNORE`). Termíny v `TERMINY`.
      Otázky: jen nepoužité (`kviz_pouzite`), bez vzájemného prozrazování, večer od lehčích k těžším.
    - **Odpověď NEŘÍKÁ, jestli byla správná**; to až `odhaleni` po uzávěrce + 1,5 s pro všechny.
      Pořadí se vydá jen v přestávce a po konci (během kola by skóre prozradilo trefy).
      Čas se měří od OTEVŘENÍ otázky, ne od jejího stažení.
    - **`/api/kviz/dev` jen s `ALLOW_DEV_SECRET`** (lokálně): kvíz za N vteřin s krátkým tempem.
    - **Klient `kviz.js`** (`window.ZKKviz`, přepínač `var AKTIVNI = true`): úvod s odpočtem,
      přihláškou (přezdívka + PIN + 13+ přímo na místě), kalendářem `.ics` a sbírkou; čekárna
      od T−15 min; otázka s rámem a glóbem; odhalení s „Správně X z Y hráčů“; přestávka
      s pořadím; vyhlášení. Při návratu do záložky se večer dopočítá z času znovu (Chrome
      ve skryté záložce brzdí časovače až na 1×/min — viděno při zkoušce).
    - **`build-public.js` čte `AKTIVNI` z `kviz.js`**: při true se `data/questions` a `data/cards`
      na web nenahrávají. `quiz.js` při AKTIVNI místo rozcestníku volá `ZKKviz.open()`; projde
      jen odkaz na obnovu PINu. `sw.js` VERZE v2 (+ `kviz.js` ve skořápce).
    - **Ruční průchod 2026-11-06 (celý večer se dvěma skriptovanými spoluhráči) našel tři chyby,
      všechny opravené:** (1) štítek vlastního tipu měl po odhalení dál tealový podklad třídy
      `kz-tip`, takže „Správně“/„Tvůj tip“ byl nečitelný — `kresliOdhaleni` třídu sundává;
      (2) odznak skóre ukazoval 0 u každé nové otázky (`otazka()` nuloval `stav`) a po obnovení
      stránky — `GET /kviz` nově vrací `moje_skore`, ale JEN z už odhalených otázek;
      (3) **`seed-d1.js` (a tedy `db:init`) NEFILTROVAL ilustrace** jako `db:sync`, takže lokální
      kvíz vybral otázku bez obrázku (404). Opraveno přes `hratelne.js`. **Před prvním večerem
      ověřit, že produkční D1 nemá otázku bez obrázku.** Neopraveno (drobnosti): počet přihlášených
      v čekárně se sám neobnovuje, „Správně 0 z 2 hráčů“ počítá jen ty, kdo odpověděli.
    - **Testy:** `npm run test:kviz` 29 kontrol (celý zkrácený večer ~40 s), `test:offline` 965
      (kviz.js přidán do kontrol šipek, rodu a komentářů v šabloně), `test:api` 186 beze změny.
      Ověřeno v prohlížeči celým zkušebním večerem (2 kola × 3 otázky): přihláška, čekárna,
      tip, odhalení, přestávka, vyhlášení; 375 px bez přetečení, sken malých písmen jen planý.
    - **ZÁTĚŽ SE LOKÁLNĚ ZMĚŘIT NEDÁ.** Lokální wrangler na Windows padá („Network connection
      lost“) už při ~60–100 souběžných požadavcích — i na STARÉM `/api/leaderboard`, takže to
      není chyba kvízu. Lokální D1 navíc zpracovává požadavky po jednom (~150 ms). `npm run
      zatez:kviz` proto ověřuje jen logiku a počet požadavků (~130 na hráče za 40 otázek).
      **Před prvním ostrým večerem otestovat na Cloudflare** (oddělená testovací D1, ne produkce).
      Klient má proti náporu rozptyl 0–600 ms při stahování otázky (stojí nejvýš ~2 body).
    - **Při nasazení:** nejdřív `migrations/2026-11-05-kviz.sql --remote`, pak obsah (`db:sync`
      kampaně s ilustracemi, v D1 4 594, kvíz z nich bere 3 368 nedětských), pak kód. Nasazuje se z PRACOVNÍ větve, ne z produkční
      kopie — kvíz potřebuje fond s kampaní.

- **2026-10-14 — Žebříček · Výzvy · profil jsou HORNÍ MENU rozcestníku** (hráč: „mělo by to být
  v nějakém horním menu“), ne tichý řádek mezi kartami. `.qz-topmenu` vpravo nahoře naproti
  hostitelovi; profil je pilulka s přezdívkou, nepřihlášený vidí jen „Profil“ (vede na přihlášení
  nebo nový profil). **Pod 768 px jde menu do toku pod bublinu (`margin-top: 48px`)** —
  bublina je tam přes celou šířku a na 375 px má tři řádky (naměřeno: spodek 81, menu od 92).
- **2026-10-14 — Žebříček: 30 FIKTIVNÍCH HRÁČŮ a „Jak se sem dostaneš“** (hráč: *„dej tam aspoň
  30 fiktivních osob, ať to nepůsobí prázdně… nikde není řečeno, jak se tam člověk dostane“*).
  - **Fiktivní hráči NEJSOU účty** — žijí v `functions/_lib/zebricek-osoby.js` a `leaderboard.js`
    je přimíchá ke skutečným podle ratingu (1288–1884, nový hráč s 1500 padne doprostřed).
    Rating se den ode dne hýbe o ±20 a hry přibývají, ale deterministicky podle data. Real hráč
    se stejnou přezdívkou má přednost. **Zrušení = smazat soubor a jeden řádek, v DB nic není.**
  - **Blok „Jak se sem dostaneš“ stojí NAD seznamem** (pod třiceti řádky by ho nikdo nenašel),
    jen dokud tam hráč není, s tlačítkem „Vyzvi soupeře online“ rovnou do hry.
  - Z odpovědi zmizely `wins/draws/losses` (klient je nečetl, fiktivní je nemají).
  - `test:api` 186 (+2: aspoň 30 řádků, seřazeno). Ověřeno v prohlížeči, 0 textů malým.
- **2026-10-14 — NASAZENO: `master` = `2a62586`, nasazení `f5bd35ea`.** Výzva kamarádovi s profilem,
  online souboj a turnaj na rozcestníku (lobby schované), Rychlá hra jako karta, názvy jako pokyny,
  filtr otázek bez ilustrace, localhost bez SW. **Bez nových otázek:** produkční kopie vznikla
  z `origin/master` + kódové soubory z pracovní větve, `build-index` nad produkčními daty
  (index 3 792, `bez-ilustrace.json` prázdné, mapa konfliktů beze změny). Migrace ani `db:sync`
  nebyly potřeba (server se nezměnil). Ověřeno na `cestokviz.cz`: `quiz.js` shodný (bez CR),
  `/api/leaderboard` 401, nová ilustrace 200. **Past: první stažení hned po deployi vrátilo
  STARÝ quiz.js** — počkat ~20 s, jak říká protokol, jinak to vypadá na neúspěšné nasazení.
- **2026-10-14 — Názvy dlaždic na rozcestníku jsou POKYNY K AKCI** (hráč: *„chybí pokyn k akci…
  chci hrát.., hrej“*): Hraj hned, Vyzvi soupeře online (hráč: ať je slyšet, že jde o online), Pozvi partu, Vyber si země (původně „Hraj sólo“ — hráč: skoro totéž co Hraj hned, podstatné je, že si vybíráš), Hrajte u stolu, Hrajte
  ve třídě. Mění se JEN `.t` na rozcestníku — jinde (drobečky, rozehrané hry, lobby) zůstávají
  jména režimů. **„Hraj sám“ ne** (rod), proto „Hraj sólo“. Množné „Hrajte“ u párty a školy
  schválně: hraje víc lidí naráz. `test:offline` 959, v prohlížeči 0 textů malým písmenem.

- **2026-10-13 — ONLINE LOBBY SCHOVANÉ. Na rozcestníku jsou rovnou dvě dlaždice: Online
  souboj a Turnaj pro partu.** Hráč o lobby: *„ja tu obrazovku vlastně nechápu“* — pět dlaždic,
  z nich tři skoro totéž („pošli odkaz, kamarád hraje stejné otázky“). Smysl mu dávalo jen
  online proti soupeřům a turnaj pro partu, a chtěl je přímo na úvodní straně.
  - **Rozhodl: Denní pětka, Souboj na odkaz a Turnaj SCHOVAT** (kód i server zůstávají)
    a Online souboj vede **rovnou do hledání soupeře**.
  - **`LOBBY_SKRYTE = true` v `online.js`.** Na lobby vede ~30 míst; místo přepisování
    každého z nich `renderLobby()` při schovaném lobby spustí cíl z rozcestníku
    (`ZKOnline.open(zpet, kam)`, `kam` = hrat / parta / zebricek / vyzvy / profil, tabulka
    `CILE`), nebo vrátí na rozcestník (a případnou hlášku řekne hostitel). Funguje to i po
    přihlášení/registraci, protože ta končí voláním `renderLobby`. **Návrat lobby = jedna
    konstanta na `false`.**
  - **Přihlášený hráč má pod online dvojicí tichý řádek Žebříček · Výzvy · Profil X**
    (`ZKOnline.kdoJsem()`, asynchronně). Profil musí zůstat dostupný kvůli smazání účtu.
  - **Výsledek online souboje: „Domů“ a „Hrát znovu“** místo „Zpět do online“.
  - Rozcestník má dvě skupiny: online dvojice nahoře, offline trojice (Sólo, Párty, Škola)
    pod ní jako flex se zalamováním (mřížka 2×2 by trojici rozdělila 2+1 i na desktopu).
    Karty `.qz-mode` mají obsah odshora — jinak u sousedních karet s různě dlouhým popiskem
    nesedí obrázky ani nadpisy (naměřeno 10 px rozdílu).
  - **Pořadí (hráč: „dej rychlou hru úplně nahoru, vedle ní bude on line souboj“):** nahoře
    Rychlá hra + Online souboj, pod nimi řádek Žebříček · Výzvy · Profil, pak 2×2 Turnaj pro
    partu, Sólo, Párty, Škola.
  - **Tentýž den i Rychlá hra je KARTA mezi režimy** (nejdřív v offline mřížce 2×2: Rychlá hra, Sólo,
    Párty, Škola; ilustrace letícího kufru se suvenýry `assets/mode-quick.jpg`, prompt
    v `ui-irony-prompts.json`). Gemini dalo 16:9, čtverec je výřez s doplněnou oblohou
    nahoře (jinak by se uřízlo sombrero nebo Eiffelovka). Karta je `div role=button`, protože
    uvnitř je „Změnit“ a volba pásma — **`box-sizing: border-box` a `color: ButtonText`
    nutné**, jinak div vyjde o 48 px širší a s hnědým písmem než tlačítka vedle.
  - Ověřeno v prohlížeči na 1280 a 375 px: obě dlaždice vedou kam mají, odhlášený projde
    registrací rovnou do hry, Domů i Profil z rozcestníku, nic nepřetéká, 0 textů malým
    písmenem. `test:offline` 958.

- **2026-10-13 — Výzvu kamaráda jde PŘIJMOUT JEN S PROFILEM ve Světové lize** (hráč: *„chci,
  aby ho to nutilo si jej založit“*). Odkaz od kamaráda tak přivádí lidi do online části.
  Hra sama běží dál offline v `quiz.js`.
  > **Hned potom i ODESÍLATEL** (hráč: *„ať to musí mít i ten, kdo výzvu posílá“*). Pole na
  > jméno zmizelo, odkaz nese přezdívku z profilu a klíč `zk_vyzva_jmeno` je pryč (i ze zásad).
  > Výsledek se přes `ZKOnline.kdoJsem()` ptá DOPŘEDU, kdo je přihlášený: `navigator.share`
  > musí běžet přímo v kliknutí, po čekání na síť ho prohlížeč odmítne. Po založení profilu
  > (čekání na síť) proto telefon dostane tlačítko „Sdílet výzvu“ místo rovnou sdílení.
  - **PROFIL SE ZAKLÁDÁ PŘÍMO V BLOKU VÝZVY, ne na obrazovce ligy** (hráč na první verzi:
    *„nechci nikam odcházet. vymysli to jinak“*). Přechod na přihlašovací obrazovku
    (`vyzadejProfil`) i věta „Výzvy jdou přes profil ve Světové lize“ jsou PRYČ — nevracet.
  - **`profilVeVyzve(el, btn, hotovo)`** v `quiz.js` (výsledek sóla i úvod výzvy):
    přihlášený vidí „Pod přezdívkou X“, ostatní přezdívku + PIN + souhlas 13+; hlavní tlačítko
    je do vyplnění zablokované. **`ZKOnline.zalozNeboPrihlas`**: registrace, a při 409 (přezdívka
    existuje) přihlášení se stejným PINem — „nová přezdívka založí profil, známá tě přihlásí“.
    Špatný PIN u známé přezdívky vrátí „Přezdívka nebo PIN nesedí“.
  - Ověřeno v prohlížeči: odesílatel bez profilu → formulář → sdílení s přezdívkou v textu;
    známá přezdívka se správným PINem přihlásí; příjemce bez profilu → formulář na úvodu →
    otázka 1/10 tatáž jako u odesílatele. `test:offline` 954.

- **2026-10-13 — Výsledek sóla ukazuje „X z N správně“ jako hlavní číslo a nabízí VÝZVU
  KAMARÁDOVI: odkaz se stejnými otázkami, bez serveru a bez profilu.** Hráč: *„1600 bodů
  z xy mi nic neříká… na této stránce by měla být možnost poslat někomu, abysme se poměřili“*.
  - **Body jsou tichý řádek pod počtem správných** (`★ 550 bodů z 2300 možných`).
  - **Výzva = `/hra?vyzva=<base64url JSON {v,q:[id],s,n,b}>`** (`kodVyzvy`/`dekodujVyzvu`).
    Nic se neukládá na server, takže funguje i offline část a nepotřebuje D1 ani migraci.
    Dekódování je obranné: id jen `[a-z0-9-]`, nejvýš 50, skóre se ořízne do počtu otázek,
    jméno na 20 znaků, neznámé pásmo → dospělí, rozbitý kód → `null`. Jméno jde do HTML
    jen přes `esc()`.
  - **Kamarád hraje tytéž otázky VE STEJNÉM POŘADÍ** — `S.pevnePoradi` obchází
    `bezKonfliktu` (pořadí už jednou prošlo výběrem u odesílatele). Otázka, která mezitím
    z fondu zmizela, se tiše vynechá a srovnává se z menšího počtu.
  - **Výsledek výzvy porovná „Ty × jméno“** a řekne Výhra/Remíza/odvetu; výzva se ukládá
    s rozehranou hrou (`serializeState` → `vyzva`), jinak by se po obnovení srovnání ztratilo.
    „Hrát znovu“ po výzvě spustí rychlou hru, ne tutéž sadu znovu (odpovědi už zná).
  - **Sdílení stejné jako u party:** dotykové zařízení `navigator.share`, počítač E-mailem /
    WhatsApp / Zkopírovat. Jméno se pamatuje v `zk_vyzva_jmeno` — **doplněno do zásad
    (`soukromi.html`) spolu s dříve zapomenutým `zk_rychla_pasmo`**.
  - **Cestou: sólo už nebere hlášku z fondu `victory`.** Ten patří vítězi párty, takže hostitel
    gratuloval „Vítěz! Přijměte korunu“ i při 1 z 10. Nově `hlaskaVysledku()` podle podílu
    správných (4 pásma po dvou hláškách).
  - Ověřeno v prohlížeči celým kolem: hra → odkaz → otevření jako kamarád (tytéž otázky, první
    shodná) → srovnání „3 z 10 × 1 z 10, Výhra! Máš o 2 otázky víc než Evžen.“ Sken malých
    písmen: jediný nález planý (text za tučným číslem). `test:offline` 948, ověřeno mutací 3 z 3.

- **2026-10-13 — OTÁZKA BEZ ILUSTRACE SE NEHRAJE NIKDE — ani lokálně, ani na webu, ani online.**
  Hráč narazil lokálně na švédskou otázku z kampaně s razítkem místo obrázku: *„tyhle otázky
  jsem nechtěl zařadit… až budou mít ilustraci“*. Do teď to hlídalo jen to, že se kampaň
  nesloučila do `master` — pracovní větev je ale nabízela.
  - **Pravidlo žije na JEDNOM místě: `scripts/hratelne.js`** (`maIlustraci`, `hratelnaOffline`
    = ne serverová a existuje `img/{id}.jpg`). Používá ho index počtů, `build-public.js`
    (na web jde jen hratelné) i `sync-d1-questions.js` (bez obrázku do D1 nejde).
  - **Klient: `npm run build-index` nově píše i `data/bez-ilustrace.json`** (seznam id)
    a `ensureQuestionsFor` je po stažení země vyřadí. Je v `SKORAPKA` service workeru
    a v `JEDNOTLIVE` buildu. Zastaralý seznam hlásí `validate` jako CHYBU.
  - **Po každé dávce ilustrací tedy `npm run build-index`** — otázky se zařadí samy, po
    jedné, jak dostávají obrázky. Kampaň tím přestává být „všechno, nebo nic“: na web by
    šlo nasadit i zčásti hotovou, ilustrované otázky by vyšly a zbytek ne.
  - Stav: mimo hru 1 618 otázek. `test:offline` 940 (+2, ověřeno mutací), `validate` 0 chyb.
  - **Hráč pak otázku bez obrázku viděl DÁL (gabonská `ga-q-siroka-rodina`) — vinu nesl
    service worker, ne filtr.** Server i `quiz.js` byly správně; Chrome hráče ale podával
    starý `quiz.js` z cache (stale-while-revalidate). **Na localhostu se proto service worker
    neregistruje a `hra.html` starý odregistruje, smaže `cestokviz-*` cache a jednou znovu
    načte** (navigace jde ze sítě, takže nová `hra.html` dorazí i přes starý worker). Ověřeno
    v prohlížeči: zaregistrovaný worker s cache → po načtení 0 registrací, 0 cache.
    Offline běh se tím lokálně testovat nedá; na to je náhledové nasazení.
    Ověřeno v prohlížeči: rychlá hra přes 10 zemí, 10 otázek s ilustrací, žádná ze seznamu.

- **2026-10-07 — Ilustrace kampaně (2 200 otázek): jedou autonomně po dávkách ~210 kusů,
  vždy 5 zemí abecedně + opravy z předchozí kontroly. ROZPRACOVÁNO, NENASAZENO.**
  Hráč: *„pokračuj autonomně až do vyčerpání kreditu“*. **KREDIT DOŠEL 2026-10-07**
  (402 „prepayment credits are depleted“) po dávce 3. Dávky 1–3 hotové a zkontrolované.
  **Bez ilustrace zbývá 1 618.** Další dávka je připravená (218 id: es, fi, fj, fr, ga
  + opravy z dávek 2 a 3 + 4 obrázky, které v dávce 3 vyšly „bez výsledku“) v
  `.ilustrace/dalsi-davka.txt` (gitignorované, jen na tomhle disku). Po dobití:
  `node scripts/batch-irony-images.js submit --only "$(cat .ilustrace/dalsi-davka.txt)"`.
  Kdyby soubor chyběl: stačí vzít 5 dalších zemí abecedně — `submit` přeskočí, co obrázek má,
  a vadné obrázky jsou z `img/` odložené, takže se vygenerují znovu.
  - **Dávka 3: 21 vad z 212.** 9 podpisů u kraje **odříznuto `orez.js 690`** (kredit
    nestojí, ověřeno archem rohů). **Nová vada: DÁNSKÁ VLAJKA VYCHÁZÍ JAKO ŠVÝCARSKÁ**
    (3× u Dánska, 1× u Egypta, kde vlajka nebyla vůbec potřeba) — „red flag with a white
    cross“ model kreslí jako čtverec s křížem uprostřed. Nutné popsat obdélník
    a severský kříž posunutý k žerdi s rameny až k okrajům; kde vlajka není nutná, pryč.
    Dál „taxi“ (znovu nápis TAXI), kompasová růžice (písmena N/W/E/S) a nástěnný kalendář
    (čísla a dny) — kalendář nahrazen dvěma stoly, prvním sklizeným a druhým prostřeným.
  - **Vady: dávka 1 16 ze 192, dávka 2 7 ze 208** — převážně podpisy. Nové poznatky:
    komiksová postava jmenovaná jen popisem (Mafalda: „velká kulatá hlava, černé mikádo
    s mašlí“) vyjde jako ta postava → scéna bez lidí; „high and dry“ se propsalo jako
    popisek u loďky (idiom = text); „leather footballs“ u Charlese Millera dalo ragbyové
    míče (znovu: psát „round black-and-white patched soccer football“); kompas nese „N“
    a čísla → nahradit dalekohledem; korouhev na střeše dostala písmena.
  - **84 jídel dostalo popis TVARU** (varování `lint-irony`) před první dávkou.
  - **Dávka 3 běží přes 3 h** — `cekej-davka.js` končí po 90 min, pouští se znovu;
    batch API slibuje do 24 h.
  - **Po dokončení:** zvednout `VERZE` v `sw.js`, `build-index`, sloučit do `master`,
    `db:sync --remote` a nasadit — teprve tehdy smí kampaň na web (rozhodnutí 2. 10.).

- **2026-10-07 — Rychlá hra na rozcestníku: jedno klepnutí = 10 otázek z 10 náhodných zemí,
  všechna témata.** Přání hráče: *„hned na úvodní straně chybí nějaká rychlá hra, abych
  nemusel vše proklikávat“*. Tlačítko `#qz-quick` pod podtitulkem, pod ním tichý řádek
  „10 otázek z celého světa · Dospělí · Změnit“.
  - **Pásmo si pamatuje poslední sólo** (vybral hráč) — klíč `zk_rychla_pasmo`, zapisuje ho
    `startGame()` i volba „Změnit“. Poprvé Dospělí.
  - **Stahuje jen `RYCHLA_ZEMI` = 10 zemí, ne celý fond** (55 souborů, ~5 MB). Naměřeno
    370 ms do první otázky lokálně. Podlaha fondu (12 otázek na zemi × pásmo) zaručuje,
    že 10 zemí stačí i dětem.
  - **Jde přes stejné funkce jako ruční výběr** (`selectCountries` → `applyPool` → `startGame`),
    takže rozehrané hry, rozbor i ukládání fungují beze změny. „Hrát znovu“ po rychlé hře
    losuje nové země (`S.rychla`), po ruční výpravě opakuje tutéž volbu.
  - Rytmus změřený: podtitulek → tlačítko 30 px, tlačítko → popisek 8, popisek → režimy 34.
  - `test:offline` 937 (+4), ověřeno mutací.

- **2026-10-06 — Správná odpověď už nevyčnívá délkou: 778 otázkám prodlouženy distraktory.
  NASAZENO 2026-10-06** spolu s turnajem pro partu (zápis níž). Na produkci jde jen 721
  z nich, zbylých 57 patří k nenasazené kampani; produkce po nasazení 38,4 %.
  > **DRUHÉ KOLO TÝŽ DEN (hráč: „pusť druhé kolo s hranicí 1,3“): dalších 679 otázek,
  > nasazeno (`master` `f0ed856`, nasazení `d00d6de2`, na web 570 z nich). Nejdelší
  > možnost je teď správná u 24,0 % fondu a 24,2 % produkce — tedy na úrovni náhody.**
  > Hráčův příklad (Moharraková) opravený je. Cestou opravena i SPRÁVNÁ odpověď u
  > `cz-q-bobr-navrat` („Většinou se sám rozšířil…“ — v Litovelském Pomoraví ho vysadili)
  > a další pravdivé distraktory (Krpálek, Krýzův betlém, Janáček, Roland Garros…).
  > **Hranice 1,3 je konečná:** níž by šlo už o odpovědi delší o pár znaků, kde se délka
  > nedá „přečíst“, a hrozil by opačný vzorec. Nový obsah ať se píše rovnou podle `ZADANI.md`
  > (aspoň jeden distraktor stejně dlouhý jako odpověď).
  Hráč: *„ta nejdelší odpověď je v 99 % případů správně“*.
  Změřeno: nejdelší byla správná u **54,9 %** fondu (starý fond 56 %, dospělí 61 %),
  náhoda je 25 %. Hráč zvolil opravit jen nejkřiklavější: otázky, kde je odpověď víc
  než **1,5×** delší než nejdelší distraktor. Po opravě **34,9 %** (děti 26,7 %, dospělí
  41,6 %) a žádná otázka nad 1,5×. Správné odpovědi se NEZKRACOVALY (pravidlo 2026-09-11).
  - **Neopravovat všechny „nejdelší“:** kdyby u každé otázky byl distraktor delší než
    odpověď, vznikne opačný vzorec („nejdelší nikdy není správně“). Cíl je náhoda, ne nula.
  - **Psalo 13 agentů po 60 otázkách. Past: první kolo (12 agentů po 120) spadlo CELÉ na
    „no progress for 600 s“** — agent psal výstup jedním obřím zápisem a ten trval přes
    10 minut. Zabralo **zapisovat průběžně po 15 otázkách do vlastních souborů**.
  - **Kontrola nebyla jen délka:** agenti sami vyměnili pravdivé distraktory ve starých
    datech (soby na Svalbardu, Kalmycko jako poušť Evropy, SSSR v Mnichově, živá zvířata
    E. Holuba…); ručně jsem vyměnil další 4 sporné (Klimt, pho, UNESCO sklářství, Bismarck)
    a opravil otázku `cz-q-krkonose-prvni-narodni-park` — první národní park v Československu
    byl Tatranský (1949), Krkonoše jsou první na území dnešního Česka.
  - **Typografie:** nové distraktory měly rovné apostrofy a spojovník — sjednoceno na „…“ a –.
  - **Past při ověřování: `git stash` kvůli srovnání auditu selhal při `pop`**, protože audit
    mezitím přepsal svůj výstup `data/audit-konzistence.json`. Nic se neztratilo, ale
    **srovnání „před/po“ se dělá v odděleném `git worktree`, ne přes stash.**
  - Ověřeno: `validate` 0 chyb, `test:offline` 933, audit konzistence beze změny (jediný nový
    nález „hlavni“ je planý — správný tvar od „hlaveň“). **Při nasazení nutný
    `db:sync --remote`** (distraktory jsou v D1) a týká se to i veřejných otázek z `master`.

- **2026-10-05 — TURNAJ PRO PARTU: kamarádi z odkazu, stejné otázky online, i BEZ PROFILU
  (host). Plus nový vzhled lobby. NASAZENO 2026-10-06: `master` = `69ecd11`, nasazení
  `55cdbf0b`, migrace `2026-10-05-parta.sql` na produkci proběhla (stav před i po: 3 lidé,
  18 botů, 2 hry, 21 ratingů, 4 012 otázek). Ověřeno na `cestokviz.cz` obsahem souborů,
  API a neexistující pozvánkou. NEOVĚŘENO v produkci: založení turnaje a hra hosta
  (vytvořilo by ostrá data) — lokálně to kryje `test:parta` a průchod v prohlížeči.**
  Přání hráče: „parta lidí si udělá svůj turnaj… nebudou hrát u jednoho tabletu, ale online.
  Ani nemusejí být přihlášení. Pošle jim mail nebo zprávu.“ Hráč zvolil: stejná sada otázek,
  každý hraje kdy chce v okně od–do; pozvaný jen napíše jméno; pozvánka bez kopírování.
  - **Vzor denní pětky, ne aréna:** `parties` drží jednu sadu (10 otázek, 20 s), každý hráč
    má vlastní hru `mode='parta'` s její kopií (`games.party_id`). Aréna páruje hráče proti
    sobě, a parta, která nehraje současně, by neměla s kým.
  - **HOST = řádek v `users` s `is_guest = 1`**, technická přezdívka `host:<id>`, náhodný PIN,
    žádný rating. Jen proto, aby celý herní stroj (čas na serveru, odpovědi, rozbor) fungoval
    beze změny. **`currentUser()` hosta vrací JEN s `{ host: true }`** — výchozí je odmítnutí,
    takže každý endpoint, který na hosta nemyslí, ho bere jako nepřihlášeného. Povoleno:
    `api/parta/*` a `game/:id` + `q` + `answer`. Login a výzvy hosta navíc výslovně odmítají.
  - **Id turnaje je zároveň pozvánka** → `partaId()` z `crypto.getRandomValues` (60 bitů),
    ne `newId()` (z větší části čas).
  - **Klient:** hostův token v `localStorage` `zk_parta_<id>`, do `req()` ho podstrkuje
    `hostToken` — hlavní přihlášení na zařízení se nepřepíše. `hostToken` nuluje open(),
    renderLobby() a opustPartu(), jinak by lobby volalo /me s tokenem hosta. Odkaz
    `/hra?parta=<id>` vede do turnaje PŘED kontrolou přihlášení.
  - **Pozvánka:** na dotykovém zařízení `navigator.share` (WhatsApp, SMS…), na počítači
    tlačítka E-mailem (`mailto:`), WhatsApp (`wa.me`) a Zkopírovat odkaz. Nic se neposílá
    z našeho serveru (pošta pořád nejede).
  - **Úklid 30 dní po konci** (`uklidPart` v `expireStaleGames`): turnaj, jeho hry i hosté.
    Ověřeno posunutím konce do minulosti. Zásady (`soukromi.html`) nově popisují hosta.
  - **Lobby (tentýž den):** glóbus za nadpisem (`window.ZKGlobe`), ilustrace 120/100 px,
    uvítání na střed, sloupec 860 px od 900 px šířky, Žebříček/Výzvy/Profil jako tichý
    řádek (malované ikony jsou alternativa, nevybráno), dlaždice hraní 4 → 2×2 pod 720 px.
    Nová ilustrace `assets/zk-parta.jpg` (papírová vlaštovka, Gemini, prompt v
    `data/ui-irony-prompts.json`).
  - **Ověřeno:** `test:api` 184, `test:offline` 933, `test:expire/ghost/pool/auth` beze změny,
    nový **`npm run test:parta` 17 kontrol** (host nesmí na /me, do fronty, zakládat ani se
    přihlásit…); v prohlížeči celý tok zakladatel → host bez profilu → 10 otázek → pořadí.
  - **PŘI NASAZENÍ:** nejdřív `migrations/2026-10-05-parta.sql --remote`, pak kód — bez
    migrace by `currentUser` padal na neznámém sloupci `is_guest` a s ním CELÉ online API.
    Nasazovat z čisté kopie `master` (postup v protokolu), ať nevyjdou otázky bez obrázků.

- **2026-10-03 — `zemekviz.pages.dev` SE TRVALE PŘESMĚROVÁVÁ na `cestokviz.cz`** (rozhodl hráč;
  `functions/_middleware.js`, nasazení `4e3a1936`). GET/HEAD 301, ostatní 308 (301 by z POST udělal GET).
  Cesta i parametry se zachovávají, takže staré pozvánky `?duel=` fungují.
  - **Jen přesná shoda hostitele** — náhledy nasazení `xxxx.zemekviz.pages.dev` zůstávají funkční.
    **Po nasazení se proto obsah ověřuje na `cestokviz.cz` a na náhledové adrese z výpisu deploye**,
    ne na `zemekviz.pages.dev` (ta vrací už jen 301).
  - **`/sw.js` staré adresy se NEPŘESMĚROVÁVÁ, ale vrací úklidový worker** (smaže cache, odregistruje
    se, znovu načte karty). Prohlížeč neumí aktualizovat service worker přes přesměrování — bez
    toho by na staré adrese navždy zůstal starý worker s cache.
  - Ověřeno přímým voláním middleware (7 případů) i na ostrých adresách po nasazení.
- **2026-10-03 — Přihlášení do online ligy je skutečný `<form>` a po úspěchu volá
  `navigator.credentials.store(PasswordCredential)`** (nasazení `95122ffc`). Hráč chtěl, aby si appka
  jméno a PIN pamatovala. Přihlášení si pamatuje odjakživa (token 90 dní v localStorage) — hráč viděl
  formulář, protože **localStorage je vázaný na ADRESU: na `cestokviz.cz` je každý prohlížeč nový**,
  přihlášení ze `zemekviz.pages.dev` se nepřenese. Bez `<form>` ale správce hesel nenabízel uložení.
  Enter teď odesílá formulář sám (implicitní odeslání; se zablokovaným tlačítkem ne) — ruční
  `keydown` posluchač zmizel, jinak by se odesílalo dvakrát. Ověřeno v prohlížeči se simulovaným API.
- **2026-10-03 — Rozcestník: nové texty (vybral hráč) a favikona.**
  - Podtitulek „Tisíce otázek o 55 zemích světa. Od Bajkalu po Shakespeara. Každý týden přidáváme
    nové.“ Slovo **„zeměpisný“ hráč vyřadil** (z devíti témat jsou zeměpisná dvě) a **humor se v textu
    nejmenuje** — na ten má hráč přijít sám. Dvojice „Od X po Y“ nesmí začínat stejným písmenem.
    ⚠ **„Každý týden přidáváme nové“ je SLIB** — dnes za ním žádná týdenní dávka není (2 200 otázek
    čeká na ilustrace); kdo nasazuje, ať ho drží, nebo text změní.
  - Popisky režimů: Sólo „Kdo neví, kde leží Fidži, nemusí se nikomu přiznávat.“, Párty „Tablet
    doprostřed stolu, 2 až 6 hráčů. Kdo prohraje, myje nádobí.“, Škola „Promítni na tabuli a nech
    třídu hádat. Zeměpis, při kterém nikdo nespí.“ Hráč odmítá obecné pointy („Vyhrává ten chytrej“).
  - **Favikona** `favicon.ico` (16/32/48, `scripts/gen-favicon.js`) je PLOCHÉ „C“ na tealovém čtverci
    s korálovou tečkou (vybral hráč ze 4 variant). První verze — výřez akvarelové žárovky — byla
    v 16 px „moc složitá a není vidět“; glóbus zamítnut, v 16 px vypadá jako výchozí ikona „web“.
    Po změně ikony zvednout `?v=N` v odkazech (prohlížeče favikony drží v cache dlouho). Do teď stránka žádnou neměla a `/favicon.ico` vracel SPA fallback.
    V `SOUBORY` build-public.js a odkazovaná ze všech čtyř HTML (hlídá test:offline, 928).
- **2026-10-03 — „Pokračuj“ na výběru kontinentu/zemí/témat PLAVE u spodní hrany, ale jen když
  je povolené** (`.qz-sec-confirm:has(.qz-btn-start:not(:disabled))`, nasazení `0ca1eb60`). Hráč
  tlačítko pod 23–56 dlaždicemi neviděl. **Ruší to rozhodnutí z 13. 8.** („napevno v toku“), které
  vzniklo, protože tehdejší sticky lišta měla bílý podklad přes celou šířku a karty se o ni ostře
  usekávaly. Teď místo podkladu běží přechod do `#fdf6e8` (konec gradientu stránky) a kontejner
  má `pointer-events: none` (jen tlačítko `auto`), takže kliknutí na kartu pod přechodem projde.
  Ověřeno měřením: před výběrem tlačítko na 1 438 px (mimo okno 914), po výběru 854–900 px, na
  konci stránky stojí pod poslední řadou. Hlídá `test:offline` (923).
- **2026-10-03 — Párty: praporky hráčů jsou MŘÍŽKA, ne flex-wrap** (`--cols` z `topHtml`: 2–4 v řadě,
  5 a 6 po třech, telefon po dvou). `flex: 1` roztáhl neúplný řádek, takže u 5 hráčů byly 3 malé
  a 2 velké praporky. Nasazení `ee4f95c7`.
- **2026-10-03 — DLAŽDICE SE KRESLÍ Z NÁHLEDŮ 320 px (`assets/male/`), ne z 512px originálů.**
  Hráč: výběr zemí se „hodně dlouho načítá“. Naměřeno na ostré adrese: 56 vlajek = **3,5 MB**
  (512×512, ~62 kB), kreslí se ale nejvýš na 128–160 CSS px. Po změně **1,06 MB**; všech 82
  dlaždic (vlajky, kontinenty, témata, režimy, pásma, zkratka Česko) 5,3 → 1,7 MB. Nasazení `8c7825b8`.
  - **Originály se NEMĚNÍ a zůstávají zdrojem pravdy** (dobarvi.js, split-flag-grid.ps1 míří na ně).
    `male()` v quiz.js přemapuje cestu jen u vyjmenovaných rodin; mimo ně vrací cestu beze změny.
  - **Po každé změně nebo přidání ilustrace dlaždice: `npm run nahledy`.** Náhled nese v EXIF otisk
    originálu a `validate` hlásí CHYBĚJÍCÍ i ZASTARALÝ náhled jako CHYBU (ověřeno mutací) — jinak by
    se přegenerovaná ilustrace na webu tiše neukázala.
  - **Neřešeno:** `zk-*` (online lobby) a `end-*` — jiné velikosti zobrazení, zatím nehlášeno.
  - **Past znovu:** heredoc v Bashi spolkl zpětná lomítka v regexu (`assets/` → `assets/`, kód
    nešel zparsovat). Regex bez lomítek: `assets[/]…[.]jpg`.
- **2026-10-03 — VLASTNÍ DOMÉNA `cestokviz.cz` BĚŽÍ; `WEB` přepnuto a nasazeno (bez nových otázek).**
  Hráč v dashboardu Pages přidal doménu (stav Active, SSL enabled; `CNAME @ → zemekviz.pages.dev`
  vytvořil dashboard sám, protože zóna je ve stejném účtu jako projekt). `WEB` v
  `build-public.js` → `https://cestokviz.cz`, `master` posunut na `3028f62`, nasazení `90bbd12c`
  (předchozí `d1ad786b` pro návrat). Ověřeno na obsahu obou adres, ne na stavovém kódu.
  - **Nové otázky zůstaly venku:** nasazeno z `master` (3 792 veřejných v indexu), obsahová větev se
    do `master` NESLOUČILA. Čistý commit jen se třemi soubory (ne z větve `claude/web-play`, ta má
    omylem commitnutou složku `.obsah/` a je zastaralá).
  - **Zbývá:** `www.cestokviz.cz` (nepovinné), DNSSEC (Cloudflare + DS u registrátora), pak Google Play
    (docs/google-play-podklady.md). Detaily v protokolu, bod F.
  - **Samostatný landing NEVZNIKL — rozcestník jím je** (rozhodl hráč 3. 10.). Google Play landing
    nevyžaduje (povinné jsou jen `/soukromi` a `/smazani-uctu`) a náhled sdílení nesou značky v hlavičce.
    Rozcestník dostal podtitulek „Zeměpisný kvíz s humorem. Tisíce otázek o 55 zemích světa.“ a v
    patičce odkaz „Smazání profilu“ (`0a6c7c5`, nasazení `a3aac298`). **Past při ověřování: service
    worker podává starou skořápku** — po úpravě `quiz.js`/`quiz.css` v prohlížeči nejdřív odregistrovat
    SW a smazat cache, jinak se měří minulá verze (stalo se dvakrát za sebou).
  - **Pasti:** v novém menu Cloudflare je Workers & Pages pod **Compute**; po přidání domény si místní
    DNS krátce pamatuje „neexistuje“ (curl 000), ověřuj `nslookup … 8.8.8.8` a pak počkej; při psaní
    shellových příkazů se zpětné apostrofy uvnitř uvozovek VYKONAJÍ (`\`soubor\`` spustí soubor).
- **2026-10-02 — NOVÉ OTÁZKY SE NENASAZUJÍ, DOKUD NEMAJÍ OBRÁZKY (rozhodl hráč). Web a Google Play
  pokračují BEZ nich.** Appka je celá malovaná a otázka bez ilustrace padá na záložní razítko
  země — 2 200 takových najednou by byla viditelná díra.
  - **PAST: `build-public.js` kopíruje do nasazení CELOU složku `data/questions`** (a `db:sync
    --remote` zapisuje celý fond do D1). Jakékoli nasazení z větve `claude/pokracujeme-e79708` by
    nové otázky vyneslo na web, i kdyby se měnilo úplně něco jiného. Proto se **práce na webu
    a Google Play dělá na větvi založené na `master`** (produkční kód a produkční obsah) a
    nasazuje se z ní; obsahová větev se spojí a nasadí až s ilustracemi. **`db:sync --remote`
    se do té doby nespouští.**
  - **Pořadí vydání:** doména `cestokviz.cz` v dashboardu Pages (jen hráč; DNS už míří na
    Cloudflare a pošta přežila, ale apex nemá záznam na web) → `WEB` v `build-public.js` →
    nasazení → DNSSEC → balíček TWA, účet v Play Console, `/.well-known/assetlinks.json`.
  - **Stav 2. 10.:** `nslookup`: NS `keaton`/`melinda.ns.cloudflare.com`, MX `thinline.cz`,
    apex bez A/CNAME, `https://cestokviz.cz` neodpovídá. Detaily v protokolu, bod F.
- **2026-10-01 — KAMPAŇ „40 OTÁZEK NA KAŽDOU ZEMI“ DOKONČENA: 55 zemí, +2 200 otázek.**
  Fond 4 012 → **6 212** (serverový fond beze změny 220). Hráč ji zadal jako „zcela autonomně,
  bez mého příkazu“; běželo to v devíti vlnách po 5–8 agentech, každý psal jednu zemi podle
  `ZADANI.md` a kontextového souboru s výpisem existujících otázek.
  - **Nově je pro každou zemi 40 otázek v pásmech 13/13/14** (děti / puberťáci / dospělí),
    všechny s `more_fact` a `irony_prompt`. **Všech 2 200 je BEZ OBRÁZKU** — generování
    ilustrací čeká na hráče (náklad a kredit). Fond se tím neporušil: `validate` 0 chyb,
    `test:offline` 917, mapa konfliktů 762 dvojic, serverových pořád 220.
  - **Dvě zaplacené pasti:** (1) **`online_only: true` u „-s-“ otázek je PŮVODNÍ serverový
    fond, ne bug agentů** — omylem se jim sebral a musel se vrátit podle
    `git show 94e1301`; před zásahem do `online_only` vždy porovnat se stavem PŘED kampaní.
    (2) **Agent nahlásí fakta „z paměti neověřená“ — ta se musí ověřit**, našly se tak dvě
    skutečné chyby (PewDiePie × T-Series 2019, žralok obrovský × velrybí).
  - **Provozní:** agent s 40 otázkami naráz umí spadnout na limitu délky odpovědi (zadat
    „po 10, přírůstkově, odpověz krátce“); výpadek sítě shodí všechny agenty naráz a nic
    po nich nezůstane (ověřit `curl`, spustit znovu).
  - **Podrobnosti, seznam hotových zemí, co zbývá (ilustrace → nasazení) a poučení:**
    [docs/predavaci-protokol.md](docs/predavaci-protokol.md). Nástroje kampaně (`prijmi.js`,
    `ZADANI.md`) jsou od 2. 10. V REPU: `scripts/obsah/` (+ `README.md` s postupem a pastmi).
- **2026-09-30 — Dobarvení ilustrací je NOVĚ NÁSTROJ V REPU (`scripts/ilustrace/dobarvi.js`)
  a bere zdroj Z GITU, ne z disku. Čtyři dlaždice online lobby dobarveny.**
  Hráč: dlaždice Světové ligy jsou „příliš vybledlé“. Postup na dobarvení byl popsaný
  v zápisu 2026-09-15, ale **skript ležel ve scratchpadu minulé session, takže se musel
  psát znovu** — přesně ta past, kvůli které se 2026-09-13 stěhovaly nástroje na ilustrace
  do repa. Teď je v repu i tenhle.
  - **Zdroj se čte přes `git show HEAD:assets/x.jpg`, ne ze souboru na disku.** Dobarvit
    už dobarvený JPEG je nevratná ztráta a zápis z 15. 9. před tím varuje slovy („dobarvuje
    se vždy z ORIGINÁLU“) — jenže slovní varování nikdo při pátém spuštění nečte. Takhle
    to nejde ani omylem, ať se skript pustí kolikrát chce. Cena: soubor musí být v HEAD,
    necommitnutý nový obrázek skript odmítne.
  - **PLEŤ SNÁŠÍ SATURACI HŮŘ NEŽ ZBYTEK PALETY a je to nový poznatek.** Při síle 0,7,
    která u dlaždic témat i u glóbu a poháru vypadá dobře, byla ruka na `zk-daily`
    (vějíř karet) **nepřirozeně oranžová**. Porovnání čtyř sil vedle sebe ukázalo, že
    **0,4 zvýrazní pozadí a pleť nechá pletí**. Dlaždice proto nemají jednu sílu:
    `zk-live`, `zk-link`, `zk-tourney` 0,7, **`zk-daily` 0,4**.
  - **Papír se navzorkuje z rohů každé ilustrace zvlášť** (naměřeno 239–248 na červené),
    protože pevná hodnota by u některé dobarvila i podklad. Hlášené „dotčeno 97–100 %
    plochy“ NENÍ chyba: papírová textura je kousek od průměru rohů, takže dostane váhu
    blízkou nule — ne přesnou nulu. Ověřeno okem, podklad nezežloutl.
  - **Past zaplacená cestou: sharp načítá líně a nechá soubor otevřený.** Druhý běh nad
    tímtéž náhledem spadl na „unable to open for write“. Řeší `fs.readFileSync` do bufferu.
  - Ověřeno v prohlížeči na lokálním serveru (lobby po přihlášení), ne jen na archu.
- **2026-09-29 — Sdílený odkaz má konečně náhled. Veřejná adresa appky je JEDNA KONSTANTA
  `WEB` v `build-public.js`, v HTML se píše `{{WEB}}`.**
  Do teď byl odkaz v chatu i na sociální síti holý text, takže appku nikdo nepoznal —
  a sdílení je přitom jediný kanál, který nestojí nic. První krok z revize 29. 9.
  - **Adresa se mění na jednom místě.** Build dosadí `{{WEB}}` do všech HTML v `dist/`
    (tedy i do `index.html`, který vzniká kopií `hra.html` — proto dosazení běží AŽ ZA ní)
    a na konci ověří, že žádný nedosazený placeholder nezůstal. **Ta pojistka není
    kosmetika:** zapomenutý `{{WEB}}` se projeví až tím, že odkaz nemá náhled, což se
    na nasazení nepozná. Přechod na `cestokviz.cz` je změna jednoho řádku.
  - **Lokálně placeholder ZŮSTÁVÁ** (dev servíruje živé soubory, ne `dist/`). Hře to
    nevadí, značky čtou jen scrapery.
  - **`og:image` musí být ABSOLUTNÍ URL** — relativní cestu scrapery neberou. Hlídá test.
  - **`assets/og-cestokviz.jpg` (1200×630) je složený z `auth-hero.jpg`** skriptem přes
    `sharp`. Dvě pasti, obě zaplacené: **barva papíru se NESMÍ vzorkovat z rohu ilustrace**
    (má vinětaci, vyjde z toho khaki — vzorkuje se světlý pruh zevnitř a ještě se mixuje
    s `--paper2` z palety), a **přechod do pozadí musí jít přes alfa masku `dest-in`**;
    `multiply` obrázek ztmaví a vyrobí tvrdou svislou hranu přes celou výšku. Sharp navíc
    neumí `composite` obrázku přesahujícího plátno, takže se výřez dělá předem.
  - **Text v SVG drží Georgia, ne Fraunces** — systémový font sharp nestáhne. Vzhled se
    proto ověřuje OKEM, ne tím, že skript doběhl; a ověřuje se i ZMENŠENINA na ~330 px,
    protože v tak velkém náhledu se v chatu obrázek reálně zobrazí.
  - **`test:offline` 925 kontrol (+15), ověřeno mutací 10 z 10.** Past při psaní: první
    verze kontroly dosazení hledala pouhý výskyt `{{WEB}}` v `build-public.js` — jenže
    ten tam zůstane i v kontrolní části, takže mutace „build přestal dosazovat“ prošla
    nepovšimnuta. **Grep na výskyt řetězce, který je i ve vlastní pojistce, je slepý.**
    Nově se hlídá konkrétní tvar nahrazení.
  - **Cestou opraveno vlastní chybné ověření z téhož dne:** po nasazení jsem hlásil
    „manifest 200“, jenže jsem sáhl na `/manifest.webmanifest`, což je SPA fallback.
    Skutečný je `/manifest.json` a ten je v pořádku. Runbook to říká („kontroluj OBSAH,
    ne stavový kód“) a stejně jsem do toho spadl.
- **2026-09-29 — Utajit správné odpovědi ve veřejných datech NEJDE a nezkoušej to. Jediná
  obrana hodnocené hry je serverový fond; levnější alternativa je detekce chování.**
  Hráč se ptal, proč online hra nemůže brát otázky z offline části a jestli nejde ta data
  ošetřit. Rozhodl **nic neměnit** — zápis je tu proto, aby se to příště neluštilo znovu.
  - **Ověřeno živě na produkci, ne teoreticky:** `GET https://zemekviz.pages.dev/data/questions/cz.json`
    vrátí bez přihlášení 200, 1 705 kB, 964 otázek — a správná odpověď je ve **vlastním poli**
    `answer`, oddělená od `distractors`. Není co luštit, stačí číst.
  - **Je to nutná podmínka offline hry, ne díra.** Sólo, párty i škola vyhodnocují odpověď
    v `quiz.js` u hráče, takže ji musí mít u sebe. Kdo má prohlížeč, má jeho data.
  - **Čtyři cesty prověřeny a všechny padají na totéž:** token/přihlášení k souboru (podvodník
    je legitimní přihlášený hráč a offline hra účet nemá vůbec); šifrování (klíč musí být
    ve veřejném `quiz.js`); **otisk (hash) místo odpovědi — jediná, co zní chytře, a rozbije
    ji to, že možnosti jsou ČTYŘI**: útočník hashne všechny čtyři a porovná, sůl leží
    ve stejném souboru; obfuskace (jen zdržení, postup čtení ukazuje zdroják hry).
  - **Pátá cesta funguje, ale ruší offline:** servírovat otázky po jedné i offline hře.
    Zamítnuto — offline běh je od 2026-09-25 (service worker) doložená vlastnost appky.
  - **Rating je poctivý jen v té míře, v jaké je online fond serverový** (dnes 220 ze 4 012,
    tedy ~20 her na hráče, pak se dobírá z veřejných). Cesta k poctivému žebříčku vede přes
    psaní dalších dávek, ne přes šifrování.
  - **NEPROVEDENÁ alternativa, kdyby na žebříčku začalo záležet dřív: detekce chování**
    místo utajení, jako na šachových serverech. Je dostupná levně, protože **čas odpovědi
    se od 2026-09-01 měří na SERVERU** — data tedy už jsou. Podezřelý účet by se nemusel
    trestat, stačilo by ho nezahrnout do žebříčku. Třetí legitimní volba je přiznat v textu
    appky, že na žebříčku tolik nezáleží.
- **2026-09-26 — SERVEROVÝ FOND ZALOŽEN: 220 otázek `online_only` (4 na každou z 55 zemí),
  pásmo dospělí. Online hra je teď losuje přednostně — nová hra dostala 10 z 10 serverových.
  A cestou dvě díry, kterými by šla odpověď serverové otázky zjistit předem.**
  Krok A z protokolu. Do teď byl fond prázdný, takže hodnocená online hra losovala jen
  z otázek, jejichž správné odpovědi jsou veřejně v `dist/data/questions`.
  - **Proč dospělí:** online profil je od 2026-09-15 vždy „Dospělí“ a v D1 znamená pásmo
    `dospeli` přesně `!kids && difficulty 3` (`band()` v `sync-d1-questions.js`).
  - **Psalo 5 paralelních agentů** podle společného zadání (povinná pole, 9 platných sekcí,
    pravidla o rodu, distraktorech a prozrazování, pasti ilustrací z tohoto souboru). Každý
    si fond své země přečetl a sám našel a opravil 2–5 případů, kdy by nová otázka
    prozradila odpověď existující (nebo naopak). **První pokus spadl celý na limit relace**
    ještě před zápisem — repo zůstalo čisté a běh se jen zopakoval.
  - **Ověřeno:** `validate` 0 chyb, `lint-irony` 0 chyb a 0 varování u nových id,
    `audit:konzistence` přidal jediný (planý) nález, veřejný index dál 3 792 otázek, mapa
    konfliktů 512 dvojic. Všech 220 jsem prošel ručně (otázka, odpověď, distraktory) a texty,
    které agenti označili za nejisté, ověřil. Po `db:sync` lokálně 220 × `dospeli`
    a čerstvá hra 10/10 z `-s-` id. `test:api` 184, `test:pool` 13.
  - **DÍRA 1 — ID PROZRAZUJE ODPOVĚĎ.** Online hra posílá id už během otázky (cesta
    k ilustraci). U veřejné otázky to nevadí, text je stejně na webu; u serverové je id
    jediné, co jde vidět předem. **`validate` nově hlásí CHYBU, když id serverové otázky
    obsahuje kmen slova z odpovědi** (prvních 5 písmen bez diakritiky — čeština ohýbá).
    Ověřeno mutací (`ca-s-inzulin-z-toronta` → CHYBA). Agenti to měli v zadání a jeden id
    kvůli tomu sám přejmenoval.
  - **DÍRA 2 — ILUSTRACE SE STAHOVALA S OTÁZKOU.** Rám ji načítal hned (skrytou, aby se po
    odpovědi ukázala bez čekání), jenže ilustrace kreslí ODPOVĚĎ a šla otevřít ze síťového
    provozu. **Online ji teď stahuje až `revealPic()`** (`picframeHtml(q, odlozit)` →
    `data-src`). Offline přednačítá dál — tam odpovědi v datech leží tak jako tak. Ověřeno
    v prohlížeči: před odpovědí 0 požadavků na obrázek, po ní načtený a vidět.
  - **Ilustrace: 220/220, všechny prošly kontrolou očima** (archy 3×3, arch rohů, výřezy).
    První dávka ~7 $, opravy necelé 2 $. **Vad 22 z 220 (10 %)**, historický průměr:
    - **10 podpisů/monogramů** — přeposlání; dva, co se vrátily podruhé, odříznuty `orez.js`.
    - **Textové:** cedule s hangulem na bráně v Soulu a s japonskými znaky na toriiové bráně
      (obojí bez zmínky v zadání — tradiční brána si o plaketu řekne sama), „YO“ na sklenici
      jogurtu, nápisy na lahvích whisky a vodky (pojmenovaný druh lihoviny = etiketa),
      písmo na víku klavíru.
    - **Obrázek popíral odpověď:** kožatka nakreslená jako kareta se štíty (u kožatky je
      pointa právě hladký kožnatý hřbet — pomohl popis „no separate plates“), zub vorvaně
      vyšel jako tulipán, korfbalový koš s deskou (odpověď je „koš bez desky“), tým korfbalu
      jen ze žen (odpověď je „smíšené týmy“ — holé „young men“ model přeskočil, pomohl
      až popis vzhledu: vousy, krátké vlasy), rakousko-uherská loď se ŠVÝCARSKOU vlajkou
      (vlajka ze scény úplně pryč).
    - **Vkus:** helsinská socha mořské panny zepředu s odhalenými ňadry → pohled zezadu;
      gulag na Soloveckých ostrovech jako vtip s mašlí na ostnatém drátu → střízlivá scéna
      s plotem a strážní věží, MOOD „sombre“. **Citlivé téma nepatří do ironického gagu ani
      jako vedlejší rekvizita.**
  - **Při nasazení:** `db:sync --remote` (otázky jsou v D1), obrázky jdou s `npm run deploy`.

- **2026-09-26 — Odveta proti člověku je výzva. Tím padá poslední otevřený nález z auditu
  kolem odvety; plus vzájemná výzva, `join` do skončené hry a tři hlášky s rodem.**
  - **`rematch.js` proti člověku hru nezakládá, ale pošle výzvu** (`{ challenge: true }`)
    se stejným limitem a UNIQUE jako výzva podle přezdívky. Do té doby server soupeře
    rovnou zapsal do nové hry bez jeho vědomí a klient to obcházel odkazem, který se
    musel poslat ručně. Proti botovi se odveta hraje rovnou jako dřív. Kontrola
    „odveta soupeři neodepíše otázky“ tím přestala být potřeba — hra do přijetí neexistuje.
  - **`odkazNaHru` přišla o parametry `proKoho` a `nadpis`** — sloužily jen odvetě.
  - **Vzájemná výzva se odmítá** (`vyzvalMeUz` v `_lib/game.js`, sdílí challenge i odveta):
    kdo mě už vyzval, tomu výzvu zpátky neposílám — vznikly by dvě čekající výzvy mezi
    toutéž dvojicí a každý by čekal na toho druhého. Hláška radí přijmout tu jeho.
  - **Výzvy po odeslání potvrdí zeleně** „Výzva odeslaná hráči X. Hra začne, až ji přijme.“
  - **`join.js` odmítne skončenou hru (410)**, ale až ZA větví pro hráče, který ve hře už
    je (ten si výsledek zobrazí). Dřív šlo do expirované hry na odkaz vstoupit a hrát
    naprázdno. **Přes HTTP se to otestovat nedá** (expirace je 48 h), hlídá to statická
    kontrola pořadí v `test:offline`.
  - **Tři texty s minulým časem v rodu, které nic nehlídalo:** „Vyhrál jsi!“ → „Výhra je
    tvoje!“, „Přišel jsi z odkazu v e-mailu“ → „Odkaz z e-mailu platí“, „Co jsi hrál“ →
    „Co se hrálo“ (rozehrané hry — zápis 2026-09-02 ten popisek ještě hájí, rozhodnutí
    o popsaných řádcích platí, jen slovo je nové). Nová **obecná pojistka** v `test:offline`
    hledá „…l jsi“ / „jsi …l“ v obou skriptech bez komentářů. **Past: `\b` v JS zná jen
    ASCII** a v „přihlášený“ hlásil „Jsi přihl“ — konec slova hlídá lookahead na česká písmena.
  - **Past v `test:api`: `/api/me` vrací historii jen do 20 her**, takže kontroly „vyzvanému
    nepřibyla hra“ počítaly délku seznamu, který od dvacáté hry stojí, a procházely by
    naslepo. Pomocník teď počítá hry, které od začátku sekce PŘIBYLY.
  - `test:api` **184**, `test:offline` **907**; mutace 2 z 2 (odveta, join) a 4 ze 4
    (vzájemná výzva, tři hlášky). Ověřeno v prohlížeči: odveta skončí na Výzvách se
    zeleným potvrzením, výzva zpět hlásí „Tenhle hráč tě už vyzval…“ a jeho výzva je hned pod tím.

- **2026-09-26 — Rozbor má i sólo, škola a párty (stejné karty jako online).**
  Na přání hráče hned po rozboru online. Offline hra si do teď odpovědi nepamatovala
  vůbec — jen skóre.
  - **`S.log` + `zapisDoRozboru()` v `answer()` i `timeoutReveal()`.** Klíčem je POŘADÍ
    otázky (`S.idx`, v párty `S.qServed`), ne `push`: obnovená rozehraná hra otevře tutéž
    otázku znovu (uloží se až při vykreslení další), takže push by ji zdvojil. Ukládá se
    jen id, tip a výsledek — text se dohledá v `S.order`, ať save v localStorage nebobtná.
  - **Záznam se ukládá s rozehranou hrou** (`serializeState` → `log`) a obnovuje
    (`resumeSave`); hry uložené dřív ho nemají a rozbor pak ukáže jen dohrané po obnovení.
    **Nuluje se ve všech třech startech**, jinak by „Hrát znovu“ ukázalo i minulou hru.
  - **Rozbor stojí POD tlačítky „Hrát znovu / Domů“**, ne nad nimi: u Maratonu v párty
    (12 kol × 6 hráčů = 72 karet) by jinak hlavní akce odjely o desítky obrazovek.
  - **V párty nese karta jméno hráče s tečkou v jeho barvě** a štítek tipu je „Tip: …“;
    ve škole „Tip třídy: …“. Souhrn v párty je „10 otázek“, ne „x z y správně“ — mísí se
    v něm tahy všech hráčů a pořadí podle bodů stojí hned nad tím. Zlatá odpověď má
    okrový štítek i odznak (špatně, ale za polovic bodů).
  - **CSS karet je sdílené s online** (`.zk-rev*` v `quiz.css`); offline `.qz-end` nemá
    strop šířky, proto `.qz-end > .zk-revlist { max-width: 640px }`.
  - **Cestou: „Získal(a) jsi“ na výsledku sóla → „Celkem máš“** (rod hráče appka nezná).
  - Ověřeno v prohlížeči: sólo 10 otázek na 322 px (10 karet, 10 ilustrací, bez přetečení,
    34 px pod tlačítky) a párty Anna + Petr na 1280 px (jména střídavě, správné barvy).
    `test:offline` **902**, ověřeno mutací 8 z 8. **Past v mutačním skriptu:** `quiz.js`
    má CRLF, takže kotvy s `\n` se tiše neaplikovaly (4 z 8 „PRESKOCENO“) — mutace
    se proto dělají nad LF kopií a zapisují zpět s CRLF.

- **2026-09-26 — Rozbor po online hře: karty s ilustrací a štítky místo odstavců.**
  Hráč: *„rozbor by měl obsahovat ilustrace a být strukturovanější. příliš mnoho vět."*
  Dřív byl každý řádek vystředěný odstavec: otázka, „Správně: …“, tip, soupeř a CELÉ
  vysvětlení za sebou — u deseti otázek zeď textu, kterou nikdo nečetl.
  - **Karta = ilustrace vlevo (132 px, na telefonu 96) + otázka + štítky.** Štítky:
    zelený se správnou odpovědí, červený „Tvůj tip: …“ nebo „Čas vypršel“, tichý
    „Soupeř: Trefa / Vedle“. Výsledek nese i odznak ✓/✕ v rohu ilustrace, takže barva
    není jediný nosič informace. Nad kartami „Rozbor · 3 z 10 správně“.
  - **Vysvětlení je pod nativním `<details>` „Proč?“** — kdo chce, rozbalí; klávesnice
    i odečítač ho umí bez jediného řádku JS.
  - **Server nově posílá v rozboru `id` otázky** (`game/[id]/index.js`), jinak by ilustrace
    neměla z čeho vzniknout. Nic neprozradí: rozbor se vydá až po dohrání vlastní půlky
    a správná odpověď v něm je stejně.
  - **Text je zarovnaný vlevo, ačkoli `.qz-end` centruje** — víceřádkový text na střed
    se čte špatně a štítky pod sebou skákaly.
  - **Pryč minulý čas s rodem:** „nestihl jsi odpovědět“ → „Čas vypršel“, „soupeř trefil/
    minul“ → „Trefa/Vedle“ (bot má jméno z mužské i ženské zásoby).
  - Chybějící ilustrace se prostě odebere (`onerror="this.remove()"`), zůstane podklad
    s odznakem. Ověřeno v prohlížeči na 322 a 1280 px: 10 karet, 10 ilustrací, nic
    nepřetéká, 0 textů s malým písmenem. `test:offline` **891**, ověřeno mutací 5 z 5.

- **2026-09-26 — PŘÁTELÉ S KÓDEM ZRUŠENI, NAHRADILY JE VÝZVY PODLE PŘEZDÍVKY (jako
  chess.com). Nepřijatá výzva NENÍ hra — vlastní tabulka `challenges`, hra vzniká až
  přijetím.**
  Hráč na obrazovce Přátel: *„tohle vůbec nechápu"*. Právem — **přidat přítele nedávalo
  nic.** Jediné tlačítko u něj („Vyzvat") založilo souboj na odkaz, který se stejně musel
  poslat ručně, tedy totéž co dlaždice „Souboj na odkaz". Seznam přátel nečetlo nic jiného
  (párování, žebříček, turnaje). Kód místo přezdívky vznikl jako ochrana dětí před
  vyhledáním cizím člověkem — jenže děti od 2026-09-10 profil nemají, takže důvod odpadl.
  Hráč zvolil: **bez přátel, výzva podle přezdívky + poslední soupeři.**
  - **Server:** `GET/POST /api/challenge` (seznam / vyzvi), `POST /api/challenge/:id/accept`
    (TEPRVE TADY VZNIKÁ HRA, `mode='odkaz'`, `rated=1`), `DELETE /api/challenge/:id`
    (odmítnout i zrušit — tatáž operace). `functions/api/friends.js` a `friendCode()` smazané,
    registrace kód negeneruje. Migrace `migrations/2026-09-26-vyzvy.sql`.
  - **PROČ VLASTNÍ TABULKA, NE STAV VE `games`:** výzva jako řádek v `games` by ji potkal
    `expireStaleGames` a po 48 h vyrovnal — vyzvanému by naskočila **hodnocená prohra za
    partii, kterou nikdy neviděl**. To je přesně otevřený nález z auditu u odvety (vkládá
    soupeře bez jeho vědomí). Tady ta třída chyby padá **konstrukcí**, ne podmínkou, na kterou
    by šlo zapomenout. `UNIQUE(from_user, to_user)` = jedna čekající výzva na dvojici.
  - **PŘIJETÍ MÁ DELETE-ZÁMEK proti dvojkliku** (kdo výzvu smaže, ten ji přijal; stejný vzor
    jako UPDATE-zámek v settle.js). **Mutací NEJDE dokázat** a je to v pořádku: postupné dvojí
    přijetí zastaví už dřívější SELECT (výzva je pryč → 404), zámek chrání jen skutečný souběh,
    a ten se přes lokální wrangler vynutit nedá (viz 2026-09-01). Test „druhé přijetí neprojde"
    je kouřová zkouška sekvenčního případu, ne důkaz zámku.
  - **Výzva botovi vrací PŘESNĚ TOTÉŽ co neexistující hráč** (stejný kód i text) — jinak by
    se zkoušením přezdívek dalo zjistit, které účty jsou boti, a tím že „živý" soupeř v rychlé
    hře bývá náhradník. Boti a náhrobky jsou vyřazení i z „posledních soupeřů" (v UI mají
    lidské jméno, výzvu by ale nikdy nepřijali). Limit **20 výzev/h** (`challenge_tries`),
    počítá se PŘED vyhledáním, takže brzdí i zkoušení přezdívek.
  - **NALEZENO CESTOU A OPRAVENO: lobby vůbec neukazovalo hry, ve kterých je hráč na tahu.**
    Historie z `/api/me` se v lobby nikde nevykreslovala. Bez toho by se vyzyvatel o přijaté
    výzvě nikdy nedozvěděl a svou půlku neodehrál — **a totéž platilo odjakživa pro obyčejný
    souboj na odkaz.** `GET /api/challenge` nově vrací `na_tahu` (hry na odkaz, kde hráči
    zbývá jeho půlka) a lobby je ukáže spolu s příchozími výzvami v bloku `#zk-social`.
    Bot se v tom seznamu maskuje lidským jménem přes `souperJmeno` (klíč = id hry, takže jméno
    sedí s tím, co hráč viděl ve hře) — syrová přezdívka „Chytrá sova (ligový)" by ho prozradila.
  - **Prázdný `#zk-social` musí z toku ÚPLNĚ vypadnout** (`:empty { display: none }`). Lobby
    je sloupec s `gap: 18px`, takže i prázdný `<div>` by přidal mezeru a hráči bez výzev by se
    „Hrát teď" posunulo dolů — rozbil by se změřený rytmus uvítání → hlavní akce.
  - **Blok se dotahuje ASYNCHRONNĚ a kontroluje, že `#zk-social` pořád existuje** — odpověď
    může dorazit po odchodu z lobby a kreslit do odpojeného DOMu je chyba, na kterou appka
    padala 2026-08-30. Hlídá to test.
  - **PRÁVNÍ STRÁNKY: přátelé byli na šesti místech** (zásady, smazání profilu, podmínky)
    a zásady neříkaly, že appka nově ukládá, kdo koho vyzval, ani že přezdívka je dohledatelná
    kýmkoli. Přepsáno. **Past, do které jsem cestou málem spadl dvakrát:** (1) „nevyřízené
    mažeme nejpozději po třech dnech" NENÍ pravda — maže se až s dalším provozem (úklid v
    `expireStaleGames` + v `/api/challenge`), takže formulace je stejná jako u IP adres:
    „propadne a smaže se automaticky s provozem hry"; (2) „výzvy, které jsi poslal" je minulý
    čas s rodem — přepsáno na „odeslané i přijaté výzvy".
  - **MIGRACE UKLÍZÍ DATA ZRUŠENÉ FUNKCE** (`UPDATE users SET friend_code = NULL`,
    `DELETE FROM friends`) — jediná část, která mění existující řádky. Důvod: zásady kód ani
    přátele nezmiňují, takže by mlčely o uloženém údaji. Tabulka i sloupec zůstávají, jen
    prázdné — mazat schéma na produkci kvůli úklidu nestojí za riziko. **Na produkci se to
    spustí až při nasazení.** Smazání profilu nově maže i výzvy.
  - **PAST V MÉM MUTAČNÍM SKRIPTU, která by tiše schovala chycenou mutaci:** první verze
    soudila podle textu „NEPROŠLO" na stdout. Mutace „přijmout může i vyzyvatel" ale test
    nechala **havarovat** (`hraZVyzvy.players.length` nad chybovou odpovědí) — ten vypíše
    „Test spadl" na **stderr** a skončí kódem 1, skript to přečetl jako průchod. **Mutační
    skript soudí podle NÁVRATOVÉHO KÓDU, ne podle textu.** Test navíc dostal `|| []`, ať
    rozbitá odpověď dá čitelnou chybu místo havárie.
  - **Past prostředí, znovu:** `wrangler d1 execute --local` se při běžícím dev serveru
    **tiše zasekne** (první dva příkazy úklidu „proběhly" bez výstupu a nezměnily nic, třetí
    visel přes minutu). Při lokálních SQL zásazích dev server zastavit — viz i 2026-09-03.
  - **Ověřeno v prohlížeči se třemi profily:** vyzvaný vidí v lobby „X tě vyzývá“, přijetí
    rovnou spustí hru, vyzyvatel pak v lobby vidí „Hra s …“ s tlačítkem Hrát; obrazovka
    Výzvy ukazuje posledního soupeře i čekající výzvu. Naměřeno: blok výzev v lobby
    přebírá mezeru 34 px pod uvítáním a k „Hrát teď“ má 18 px; nadpisy sekcí 34 nad / 22 pod.
    Sken textových uzlů: 0 textů začínajících malým písmenem.
  - **Nalezeno při tom ověřování: odmítnutá přezdívka zmizela z pole.** Obrazovka se po
    odeslání kreslí celá znovu, takže kdo se v přezdívce překlepl, psal ji celou znovu.
    Nově `renderVyzvy(msg, napsano)` vrátí text do pole a dá mu fokus — ale jen u výzvy
    napsané do pole, ne u „Vyzvat“ z posledních soupeřů. Po úspěchu se pole vyprázdní.
  - **Testy:** `test:api` **183** (friends −11, výzvy +27), `test:offline` **886**.
    Mutace: server **5 z 6** (neprošel jen zámek — viz výš proč) + **3 z 3** pro na_tahu,
    mazání se smazaným profilem a registraci bez kódu; klient **8 z 8** + **2 ze 2**
    (přezdívka v poli po chybě). **Nepokryté:** úklid propadlých výzev podle stáří —
    `test:api` pracuje jen přes HTTP a zpětně datovaný řádek nevyrobí.
  - **Při nasazení:** nejdřív migrace (`--remote`), pak `npm run deploy` — bez migrace by
    `/api/challenge` vracel chybu „no such table".

- **2026-09-25 — Appka je PWA: manifest, service worker, ikony. POPRVÉ OPRAVDU FUNGUJE
  OFFLINE — ověřeno s vypnutým serverem, ne domněnkou.**
  Podmínka pro zabalení do Google Play (TWA chce platnou PWA) a zároveň splnění slibu,
  který appka roky dávala a nedržela: „offline-first" tu odjakživa znamenalo *soběstačná*
  (žádná runtime volání cizích API), ne *bez připojení* — service worker ani manifest
  NIKDY neexistovaly (viz zápis 2026-08-28). Teď existují.
  - **Nové soubory:** `manifest.json` (kořen), `sw.js` (kořen — jeho umístění určuje
    rozsah, odjinud by neobsloužil celou appku), `assets/icon-{192,512}.png` a
    `assets/icon-maskable-512.png` ze skriptu `scripts/gen-pwa-icons.js`. Všechno přidáno
    do `SOUBORY` v `build-public.js` — bez toho by se to na web nedostalo (past 2026-08-25).
  - **PROČ JE MASKABLE IKONA ZVLÁŠŤ:** Android ikonu ořízne do vlastního tvaru a na každém
    telefonu do jiného. Bezpečná zóna je kruh o průměru 80 % obrázku, takže logo sedí
    zmenšené na 78 % na ploše papíru — maska ukousne jen okraj podkladu, ne postavičku.
    Barva podkladu se **vzorkuje z loga**, nepíše natvrdo: papír má přechody a pevné
    „#f7efe0" by kolem zmenšeného loga udělalo viditelný rámeček.
  - **STRATEGIE CACHOVÁNÍ — a proč zrovna takhle.** Špatně napsaný service worker umí
    appku zamrazit na staré verzi a hráč se z toho sám nedostane (smazat cache přes
    nastavení prohlížeče nikoho nenapadne). Všechno je proto stavěné tak, aby se to samo
    spravilo:
    · **skořápka** (HTML/JS/CSS/malé JSONy) jede `stale-while-revalidate` — podá se stará
      verze a na pozadí se stáhne nová, takže po nasazení stačí appku otevřít dvakrát
      a nic se nepovyšuje ručně. **To je ta pojistka proti zamrznutí.**
    · **obrázky a data otázek** jedou `cache-first` — jsou velké a mění se zřídka.
      ⚠ **PLATÍ SE ZA TO: po přegenerování ilustrací se MUSÍ zvednout `VERZE` v `sw.js`**,
      jinak hráč s naplněnou cache uvidí starou. U tohohle projektu, kde se ilustrace
      předělávají po dávkách, je to reálná past, ne teoretická.
    · **`/api/` se necachuje VŮBEC.** Odpovědi jsou vázané na přihlášeného hráče a na stav
      konkrétní partie — ze cache by podaly cizí data nebo rozbitou hru.
    · **`skipWaiting()` se NEVOLÁ.** Vyměnit skripty pod rozehranou hrou je horší než
      chvíli běžet na staré verzi.
  - **Předcache se přidává po jednom, ne přes `addAll`.** Ten při jediném nedostupném
    souboru odmítne celou instalaci a appka zůstane bez service workeru úplně — radši
    neúplná cache než žádná. Cenou je, že překlep v cestě se nijak neprojeví, takže
    `test:offline` kontroluje, že **každá cesta v `SKORAPKA` na disku existuje**.
  - **Strop na obrázky 300 kusů (~66 MB).** Fond má přes 3 700 ilustrací po ~220 kB, tedy
    skoro 800 MB — uložit všechno nejde. Maže se FIFO (Cache API vrací klíče v pořadí
    vložení); pravé LRU by chtělo vlastní evidenci a u ilustrací to za tu složitost nestojí.
  - **OVĚŘENO SKUTEČNÝM VYPNUTÍM SERVERU, ne dojmem.** Po naplnění cache byl dev server
    zastaven (`netstat` potvrdil, že na portu nic neposlouchá, `curl` vracel HTTP 000)
    a v prohlížeči pak prošla **celá hra**: rozcestník → Sólo → Česko → témata → pásmo →
    počet → otázka se čtyřmi odpověďmi → odpověď → vysvětlení a body. Ilustrace, která
    v cache nebyla, spadla na existující záložní stav s razítkem země (`qz-pic-broken`),
    tedy žádný rozbitý obrázek. Cache po průchodu: skořápka 14, trvalé 34, obrázky 1.
  - **PAST PROSTŘEDÍ, KTERÁ MĚ CESTOU SHODILA SERVER: `npm run build` se NESMÍ pouštět,
    když běží `npm run dev`.** `wrangler pages dev .` obsluhuje a hlídá KOŘEN REPA a `dist/`
    je uvnitř něj — build do něj nasype 4 058 souborů a 796 MB, odezvy se propadnou na
    vteřiny a wrangler spadne s chybou. Projevilo se to jako „appka nenačítá otázky",
    takže jsem to nejdřív hledal ve service workeru. **Když dev server začne vracet HTTP 000
    nebo appce chybí data, ověř nejdřív `netstat`, jestli vůbec běží.** `dist/` je
    gitignorovaný artefakt, takže se dá mezi buildy klidně smazat — dev server se tím
    znatelně zrychlí.
  - **`test:offline` 875 (+39), ověřeno mutací 10 z 10** (soubor vypadne ze `SOUBORY`,
    `display` není `standalone`, zmizí maskable ikona, manifest ukazuje na neexistující
    ikonu, v předcache je neexistující cesta, zmizí výjimka pro `/api/`, přibude
    `skipWaiting`, `hra.html` přestane registrovat service worker nebo odkazovat na
    manifest). `test:api` 167 beze změny. `_headers` nově parsuje 3 pravidla:
    `sw.js` dostal `Cache-Control: no-cache`, aby se aktualizace propsaly.
  - **ZBÝVÁ K VYDÁNÍ NA PLAY:** zabalit do TWA (Bubblewrap nebo PWABuilder), k tomu účet
    v Play Console, podpisový klíč a `/.well-known/assetlinks.json` s jeho otiskem na
    doméně, na kterou se appka naváže. Doména `cestokviz.cz` koupena 25. 9.

- **2026-09-25 — APPKA SE JMENUJE CESTOKVÍZ. „Zeměkvíz" je na Google Play obsazený
  jinou českou appkou, takže pod ním vydat nejde.**
  Zjištěno při přípravě vydání: `play.google.com/store/apps/details?id=cz.zemekviz` je
  **Zeměkvíz** od studia Czechia (autoři „Poznáš to?"), 4,6★, 1 770 recenzí, přes
  10 000 stažení. Vydat druhou appku téhož jména ve stejné kategorii nejde kvůli pravidlu
  o matoucí podobnosti a hlavně by to byl obchodní nesmysl — nová appka bez recenzí vedle
  zavedené. `zemekviz.cz` je navíc taky obsazená (registrovaná 25. 8. 2026, tedy měsíc
  před tímhle, soukromou osobou; zaparkovaná, bez webu i pošty).
  - **Co se přejmenovalo:** viditelný název v `quiz.js` (nadpis rozcestníku), titulek
    a popis v `hra.html`, tři právní stránky, předmět a tělo e-mailu v `mail.js`,
    hlavička `online.js`. Kontakt `ahoj@zemekviz.cz` → `ahoj@cestokviz.cz` (34 záměn).
  - **Co se přejmenovat NESMÍ a zůstalo `zemekviz`:** `database_name` v `wrangler.toml`
    a `wrangler d1 execute zemekviz` v `package.json` a `scripts/sync-d1-questions.js`
    (název databáze D1 — přejmenování je migrace produkčních dat), a `name`/`--project-name`
    (projekt Cloudflare Pages — změna by přepsala adresu nasazení). Hráč ani jedno nevidí.
  - **Proč zrovna Cestokvíz:** nese „kvíz", takže je hned jasné, co appka je, a jde
    vyhledat. „Cesto-" sedí na identitu, kterou appka už má (cestovní deník, razítka
    v pase, glóbus — lobby vítá „Pasy orazítkované, glóbus netrpělivý"). **A hlavně sedí
    na OBSAH: z devíti témat jsou zeměpisná dvě**, zbytek je Jídlo, Jazyk & slova, Umění,
    Sport, Kultura & tradice, Lidé, Historie — „Země-" ten fond podceňuje. Ověřeno volné
    na Play („Žádné výsledky") i `cestokviz.cz`, `.com` a `.app`.
  - **PRŮZKUM KONKURENCE, ať se nedělá znovu.** Ten obsazený Zeměkvíz **není hrozba**:
    naposledy aktualizovaný **26. 3. 2023**, má „více než 150 hádanek" (náš fond 3 792,
    tedy 25×) a je to **jiná mechanika** — ukáže fotku místa a hádáš název s nápovědou
    odkrytí písmene, žádný výběr ze čtyř, žádné vysvětlení, žádný párty ani školní režim.
    Širší kategorie („zeměpisný kvíz") má přes třicet appek, ale skoro všechny jsou
    drilovací vlajky/mapy/hlavní města a většinou lokalizované zahraniční produkty.
    **Nikdo nedělá psané otázky s vtipem, vysvětlením, malovanou ilustrací a k tomu párty
    u jedné obrazovky, školu a online rating.** Mezera je široká, jméno byla jediná kolize.
  - **POŘADÍ KONTROL JE OBRÁCENĚ, NEŽ SE NABÍZÍ: napřed Google Play, pak doména, pak
    ochranná známka.** Strávil jsem dlouho hledáním volné domény pro jméno, které bylo
    celou dobu obsazené na Play — a Play je ta tvrdší podmínka, protože tam appka míří.
  - **PAST, KTERÁ MĚ DVAKRÁT SVEDLA: dostupnost domény se NEDÁ zjistit přes DNS.**
    Kontrola „nemá NS záznamy, tedy je volná" označila za volné `stopar.cz` i `zemekviz.cz`
    — obě jsou přitom registrované, jen zaparkované bez nastavených serverů. Spolehlivé je
    `https://www.nic.cz/whois/domain/<domena>/` pro `.cz` (registrovaná vrátí detaily,
    volná HTTP 404) a `https://rdap.org/domain/<domena>` pro generické koncovky.
    **U rdap.org se MUSÍ ověřit, že tu koncovku vůbec pokrývá** — `.eu` a `.io` nepokrývá
    a vrací 404 i pro `europa.eu` a `github.io`, tedy „volná" i u zjevně obsazených.
    Ověřuje se to tak, že se stejnou metodou zkusí doména, o které je jisté, že existuje.
  - **ZBÝVÁ:** logo je pořád žárovka — na Cestokvíz by seděl cestovatelský motiv, ale
    vzhled je území hráče, takže jen nabídnuto. A kontakt `ahoj@cestokviz.cz` pořád
    nepřijímá poštu, dokud se doména nekoupí.

- **2026-09-25 — Online se na pásmo NEPTÁ NIKDE. Volba Puberťáci/Dospělí zmizela
  z Profilu; ruší to rozhodnutí z 2026-08-31, které ji tam dalo.**
  Přání hráče („jen v onlinu odstraň ten výběr mezi puberťák a dospělý"). Rozhodnutí
  z 2026-08-31 vzniklo ve světě, kde pásmo šlo zvolit při registraci a kdo se seknul,
  musel založit nový profil — tehdy byla možnost přepnout jasné zlepšení. **Dvě pozdější
  změny tomu ale podřízly nohy:** 2026-09-10 appka vyřadila děti (13+), a 2026-09-15 se
  registrace přestala na pásmo ptát úplně (každý nový profil je Dospělí). Zbyla tak
  dlaždice, jejíž jediný reálný smysl byl **odejít do menšího fondu a začít s ratingem
  od nuly** — a při dnešní základně navíc rozdělovala hráče do dvou front, což je u lobby,
  kde se dva lidé potkají jen stěží, čistá ztráta.
  - **Pásma v sólu a v párty ZŮSTÁVAJÍ beze změny.** Ta se volí v prohlížeči
    (`S.band` v `quiz.js`) a s účtem nesouvisí vůbec — tahle změna se jich netýká.
  - **Za dlaždicemi šel pryč i odznak pásma u přezdívky** (`zk-idband`, tentýž den na
    přání hráče). Sám o sobě to byl jen štítek, ale pojmenovával nastavení, které se
    přestalo dát měnit — tedy informace, se kterou hráč nemůže nic udělat. **Smazáno
    i jeho CSS**: pravidlo bez jediného uživatele je přesně to, na co appka doplatila
    2026-09-04 u `.qz-a.locked` (hotový vzhled, který nikdo nenasadil, a tři měsíce
    to vypadalo funkčně). Změřeno po zásahu: přezdívka zůstala vycentrovaná a mezery
    nad i pod řádkem symetrické (12 px), takže po odznaku nezbyla díra.
  - **Nesahalo se na schéma ani na server.** `band` je v sedmi tabulkách a na 183
    místech serveru (`ratings` ho má dokonce v primárním klíči), takže vytrhnout ho
    by byla migrace produkční databáze kvůli kosmetice. Sloupec tedy zůstává, jen ho
    nikdo nemění: registrace posílá `dospeli` a jiná cesta v appce není.
  - **Endpoint `PUT /api/auth/band` ZŮSTAL, ale appka ho nevolá.** Je to jediné místo,
    odkud šlo pásmo změnit; ponechán schválně jako záchrana pro účet, který v pásmu
    uvázl (v produkci žádný takový není). Že ho klient nezavolá, hlídá test.
  - **Past, na kterou se dalo naletět a která je tu ta podstatná: smazat dlaždice
    NESTAČÍ.** Na zrušenou volbu odkazovaly ještě TŘI texty jinde — uvítání v lobby
    u obou pásem („Kdo chce lehčí otázky, přepne si v Profilu na Puberťáky") a poznámka
    pod souhlasem v registraci. Appka by vypadala funkčně a přitom slibovala tlačítko,
    které nikde není. Nalezeno až průchodem v prohlížeči, ne grepem na kód.
  - **`LOBBY_TEXTY` je nově JEDNA plochá sada, ne tři podle pásma** (hráč vzápětí:
    „tady není taky potřeba zmínka o dospělých"). Uvítání začínalo větou „Hraješ v lize
    <b>Dospělí</b>…", tedy pojmenovávalo nastavení, které hráč online nevolí, nevidí
    a nezmění — a mezi zbylými dvěma pásmy se lišilo jen nálepkou. Slot po ní nezmizel,
    jen říká, jaké otázky přijdou. Věta o soupeři přešla z věku na **párování podle
    ratingu**, což je ověřeně pravda pro obě cesty (`match.js` hledá živého přes
    `ORDER BY ABS(rating - ?)`, náhradního vybírá podle ratingu taky) a neslibuje
    živého člověka v reálném čase, což appka splnit nedokáže. Navíc to hezky uvozuje
    následující větu o ratingu.
  - **Počet kontrol KLESL (877 → 836) a je to v pořádku:** blok nad `LOBBY_TEXTY` běžel
    třikrát, pro každé pásmo zvlášť (3 × 21 = 63), teď jednou (22). 877 − 41 = 836 sedí
    na kus. **U poklesu počtu kontrol se to musí dopočítat** — jinak se nepozná rozdíl
    mezi „zbytečné opakování zmizelo" a „kontrola tiše vypadla".
  - **`test:offline` 876 (+2):** Profil nemá `zk-accbands`/`zk-bandsave`, `online.js`
    nevolá `/auth/band`, a nikde nezůstal text posílající hráče „přepnout si v Profilu".
    **Ověřeno mutací 4 ze 4** (vrácení dlaždic, vrácení tlačítka, vrácení volání
    endpointu, vrácení textu) — a první pokus o mutaci dlaždic se NEAPLIKOVAL kvůli
    špatné kotvě, takže kontrola chvíli vypadala ověřeně, aniž by byla. **Mutace, která
    se neaplikovala, není důkaz; skript to musí hlásit zvlášť.** Obnova bajtově shodná.
  - Zastaralá kontrola z 2026-09-15 („registrace neříká, že puberťácké pásmo jde zapnout
    v Profilu") **smazána** — hlídala přesně tu větu, která teď lže. `test:api` 167 beze změny.

- **2026-09-25 — Podlaha fondu dorovnána podruhé: 50 nových otázek napříč 25 zeměmi,
  ať Maraton (12 kol) neopakuje otázky. Fond 3 742 → 3 792, všechny mají ilustraci.**
  Navazuje na první dorovnání z 2026-08-31 — appka od 15. 9. má delší párty (Maraton
  12 kol místo 8), takže se podlaha znovu propadla pod potřebnou hranici. `npm run
  validate` hlásilo 29 kombinací země × pásmo pod 12 otázek (chybělo přesně 50,
  skoro všechno dětské pásmo). Pět paralelních agentů (po 5 zemích) napsalo přesně
  chybějící počet — každá nová otázka rovnou s `irony_prompt` (appka už fotky
  nepoužívá vůbec, viz zápis o 202 otázkách výš), `about`, `more_fact` bez překryvu.
  - **`npm run build-index` NESMÍ běžet souběžně ve víc agentech** — přepisuje týž
    soubor (`data/questions-index.json`). Agenti dostali instrukci ho nespouštět,
    spustil se centrálně JEDNOU až po dokončení všech pěti (3742+50=3792 sedělo
    na první pokus).
  - **`test:offline` po sloučení nahlásil 1 chybu: otázka použila sekci „Symboly"**,
    kterou appka zrušila 2026-08-30 (sloučena do zbylých devíti). Agent nevěděl,
    že sekce byla zrušena — spletl si ji s `SECTION_EMOJI`/starým fondem. Oprava:
    `kr-k-taegeukgi-vlajka` → `Kultura & tradice` (stejný merge cíl jako u jiných
    otázek o heraldice/vlajkách). **Poučení pro příští dávku: brief agentům musí
    obsahovat platný seznam sekcí, ne spoléhat na to, že si ho odvodí ze souboru.**
  - **`audit:konzistence` po sloučení odhalil 2 nové nálezy** (z 550 celkových,
    žádný jiný se nezměnil): `sa-k-kraj-sveta` mělo odpověď „Kraj světa (Jebel
    Fihrajn)" dvakrát delší než nejdelší distraktor — dorovnáno přidáním
    vymyšlených arabsky znějících názvů ke všem třem distraktorům (stejný vzorec
    jako `at-k-edelweiss`/`au-k-most` v existujícím fondu), **odpověď se
    nezkracovala** (pravidlo z 2026-09-11). A `pk-k-hokej` mělo v zadání i hláškách
    doslova „kriket", což je přesná odpověď sousední otázky `pk-k-kriket` — přepsáno
    na „jiný míčový sport" na všech třech místech (otázka, `quip_wrong`, `more_fact`
    — prozrazení funguje stejně v obou).
  - **Ilustrace: 50/50, 2 vady (4 %).** `id-k-durian` mělo v zadání „a small paper
    sign propped nearby showing just a crossed-out fruit shape" — i tenhle výslovný
    zákaz textu model porušil a dokreslil čitelné (nesmyslné) písmo na cedulku,
    protože skutečné zákazy durianu v realitě text nesou. Řešeno úplným vypuštěním
    cedulky ze scény (nahrazeno mdlou muškou nad ovocem) — stejný postup jako
    u kanadské archy/obchodu s kožešinami předešlý den. `th-k-tuktuk` mělo v
    zadání slovo „taxi" u vozidla → čitelný nápis „TAXI" na střeše, přestože
    zadání o žádné ceduli nemluvilo — pátý potvrzený případ „slovo pojmenovávající
    typ vozidla/podniku vyvolá jeho reálný popisek" (banka, kavárna, hotel, taxi
    v Bruselu předešlý den, teď tuk-tuk). Oprava: slovo „taxi" pryč, „no sign or
    roof light of any kind" navíc.
  - **Fond: 3 792 otázek, VŠECHNY mají ilustraci** (0 chybí). `validate` 0 chyb,
    `test:offline` 874, `lint-irony` 0 chyb, `audit:konzistence` beze změny oproti
    stavu před dávkou (kromě dvou vyřešených nálezů výš).

- **2026-09-25 — Šest zemí bez `data/cards/{cc}.json` appka při KAŽDÉM výběru víc zemí
  zbytečně stahovala a 404 zalogovala do konzole. Opraveno + zabezpečeno proti driftu.**
  Objeveno při ověřování flow Světové ligy: appka i mimo online (kdykoli se vybere víc
  zemí, typicky „Celý svět"/„Vybrat vše") volá `loadCardsFor(cc)` pro každou vybranou
  zemi. Šest zemí přidaných 2026-08-15 (Belgie, Dánsko, Finsko, Irsko, Norsko,
  Portugalsko) nikdy nemělo kartový import z Hricka, takže `data/cards/{cc}.json`
  u nich neexistuje a nikdy neexistovat nemusí — `loadCardsFor` už to zvládalo
  gracefully (`.then(r=>r.ok?r.json():[])`), jenže **`.catch()` v JS chytí jen
  výjimku, ne síťovou vrstvu** — prohlížeč sám zaloguje „Failed to load resource: 404"
  do konzole za KAŽDÝ neúspěšný request, ať ho kód zpracuje sebelíp.
  - **Oprava: `BEZ_KARET` (Set šesti kódů) v `quiz.js` u `loadCardsFor`** — pro tyhle
    země se `fetch` vůbec nevolá, rovnou se nastaví `data.cardsByCc[cc] = {}`.
    Ověřeno v prohlížeči přes `performance.getEntriesByType('resource')` (skutečný
    zdroj pravdy, ne nástroj na čtení síťových požadavků — ten v týhle session
    vracel viditelně zastaralá data, identické milisekundové časy napříč několika
    čerstvými navigacemi): po výběru všech 55 zemí proběhlo **55× `data/questions/*`
    a jen 49× `data/cards/*`** — přesně 55 − 6, žádná z šestice mezi nimi.
  - **Past, na kterou by šlo snadno narazit: ručně psaný seznam v JS duplikuje realitu
    na disku a může se s ní časem rozejít** (zapomenutá nová země bez karet, nebo
    zapomenutý úklid poté, co karty přibudou). Řeší `npm run validate` — nová kontrola
    parsuje `BEZ_KARET` přímo ze zdrojového textu `quiz.js` (regex, appka nemá build
    krok) a porovná ho se skutečným obsahem `data/cards/`; nesoulad na kteroukoli
    stranu je CHYBA, ne varování. **Ověřeno mutací obou směrů** (smazání země ze
    seznamu i přidání země, co karty už má — obojí `validate` odhalilo).
  - Vedlejší nález ze stejného ověřování: appka dřív (2026-09-03) přidala malovaný
    glóbus a ghost soupeře do online duelu — ověřeno end-to-end přes `/api/me`, že
    Glicko rating funguje oboustranně (výhra 1500→1675, prohra →1565, RD konverguje).

- **2026-09-25 — DRUHÝ ILUSTRAČNÍ DLUH ODHALEN A UZAVŘEN: 202 otázek mělo pořád starou
  FOTOREALISTICKOU ilustraci (import z Hricka, 2026-08), ne malovanou — appka to tvrdila
  za hotové, ale „má obrázek" ≠ „má SPRÁVNÝ styl obrázku". Hráč to odhalil na jedné
  otázce screenshotem („tady není ilustrace, ale fotka"), audit ukázal celkem 202.**
  Rozložení: Kanada 69, Česko 55, Severní Korea 23, Rusko 22, Polsko 15, zbytek
  roztroušeně (Španělsko, Rakousko, Argentina, Belgie, Německo, Egypt, Bulharsko,
  Švýcarsko, Čína po 1–4). Šest paralelních agentů (po zemích/skupině) napsalo všech
  202 `irony_prompt` podle zavedeného receptu a pastí z tohoto souboru — 0 chyb `lint-irony`
  napoprvé u všech šesti dávek. Jedna dávka (~$7) odeslána najednou, po kontrole 21 vad
  (~10 %, v souladu s historickým průměrem) opraveno jednou opravnou dávkou (~$1).
  - **Kontrola PROBÍHALA SYSTEMATICKY PRVNÍKRÁT PŘES CELÝ OBSAHOVÝ ARCH, NE JEN ROHY** —
    23 archů po 9 obrázcích + 9 archů rohů, každý ručně prohlédnutý. Vyplatilo se: **textová
    vada u bonbónů (`cz-q-strc-prst-skrz-krk`) byla UPROSTŘED scény, ne v rohu** — kdyby se
    kontrolovaly jen rohy (jak to appka dělala dřív jako druhý krok), unikla by úplně.
  - **NOVÁ VADA: reálná osoba vyšla ŠPATNÉHO POHLAVÍ (Navrátilová jako muž)** — objevena
    tentýž den ještě před spuštěním celé kampaně (viz zápis o ní níž) a poučení se
    hned promítlo do briefu pro agenty; žádná z 202 nových otázek na to nenarazila.
  - **NOVÁ VADA: `„exactly N segments"` v zadání i BEZ zmínky čísel/písmen vyrobilo ŘÍMSKÉ
    ČÍSLICE** (housenka u nejdelšího slova) — římské číslice JSOU písmena (I, V, X…), i
    když nesou číselný význam, takže spadají pod zákaz na rozdíl od arabských číslic.
    Oprava: nežádat přesný počet (obecné „dozens of"), popsat plochu kladně („bare wood
    grain") bez slova „numbers/letters" — to slovo i v záporu je past (Kanada, 2026-08-25).
  - **NOVÁ VADA, POTVRZENÁ POTŘETÍ: hokejový dres si vyžádal ZNAK (bílý kříž jako švýcarská
    vlajka) DVAKRÁT ZA SEBOU u TÉŽE otázky** (`cz-q-nagano-1998`) — jednou na dresu, po
    opravě ještě jednou (medaile místo dresu, ale medaile dostala dekorativní kříž — ten
    už jako vlajka nečte a ponechán). **Potvrzuje frekvenci: sportovní dres/vybavení si
    o cizí odznak řekne samo, i v jinak čisté scéně bez jediné zmínky vlajky v zadání**
    (`ca-q-kovbojove` — dav na tribuně dostal švýcarskou vlaječku, ačkoli zadání žádnou
    vlajku vůbec nezmiňovalo). Oprava obojího: „no flags, banners or signs of any kind" /
    „no crest, no cross, no badge, no marking of any kind" — druhé opravě SCHVÁLNĚ chybí
    slovo „letters" (lint by ho odmítl i v záporu), řeší to „no marking of any kind".
  - **NOVÁ VADA: „a taxi idling at the curb" vyrobilo čitelný nápis „TAXI"** na střešním
    světle vozu (`be-t-brusel-eu`) — stejný mechanismus jako u banky/kavárny/hotelu
    (2026-09-12): slovo pojmenovávající TYP vozidla/podniku vyvolá jeho reálný popisek.
    Oprava: „a plain yellow car with no markings" místo „a taxi".
  - **NOVÁ VADA: kamenný oblouk národního parku (`ca-q-narodni-parky`) a stěna
    obchodní stanice (`ca-q-obchod-kozesinami`) dostaly nápis/cedulku i BEZ zmínky v
    zadání** — čtvrtý a pátý doklad, že architektura s plochou (nadpraží, průčelí) si
    text řekne sama. Oprava: „its wide stone lintel smooth and completely bare" /
    „its plank walls completely bare with no sign, plaque or notice of any kind".
  - **8 z 21 vad byly čisté náhodné podpisy/vodoznaky** (Quebec, Bay of Fundy, Mucha,
    Háček, Trdelník, Šumava, Chalupa, Kutná Hora, Pektu, Kimchi kultura, Gymnastika,
    Ladoga, Hranolky, Nil, Čínská zeď — 15 celkem) — spraveno prostým přeposláním
    stejného zadání, beze změny textu.
  - **Fond 3 742 otázek: teď VŠECH 3 742 má malovanou ilustraci se stylem appky, 0 fotek.**
    `validate` 0 chyb, `test:offline` 874 beze změny, `lint-irony` 0 chyb.
  - **Poučení pro příště: „bez ilustrace zbývá 0" a „všechny mají SPRÁVNÝ styl ilustrace"
    jsou DVĚ RŮZNÉ otázky.** Import z Hricka (Polsko/Slovensko/Kanada/Rusko/KLDR/Česko)
    přinesl fotky, které appka roky počítala jako „hotové", protože `img/{id}.jpg`
    existoval — `validate` i dřívější kontroly testovaly jen PŘÍTOMNOST souboru, ne jeho
    STYL. Když se příště dělá bilance ilustračního dluhu, kontroluj i pole `irony_prompt`
    (jeho nepřítomnost u existujícího obrázku = starý fotorealistický styl).

- **2026-09-24 — Párty souboj: bublina hostitele se dotýkala praporků hráčů (0 px mezera).
  `.qz-scoreboard` bylo přehlédnuté dvakrát v jedné session.**
  Hráč nahlásil přes screenshot: „tady to není ok. překrývá se to" — vlevo nahoře bublina
  „Tak schválně…", hned pod ní praporek prvního hráče, prakticky bez mezery.
  - **Příčina je stejná zvětšená bublina, co se opravovala pár hodin předtím** (2026-09-24,
    „Bublina hostitele je větší a hravější"). Ta oprava zvedla padding-top u `.qz-modepick`,
    `.qz-top` a `.qz-end`, ale **jen v MOBILNÍ media query** (`max-width:767px`) a jen tam,
    kde se to tehdy zkoušelo (sólo). `.qz-scoreboard` (párty verze `.qz-top`, samostatná
    třída) tak zůstalo na původních **58px i na desktopu, i na mobilu** — a 58px bylo podle
    vlastního komentáře v kódu „tuze na jednořádkovou bublinu" i PŘED zvětšením.
  - **Změřeno, ne odhadnuto:** `getBoundingClientRect()` na `.qz-host-bubble` a první
    `.qz-pl` v běžící párty hře (1024px) — spodní hrana bubliny a horní hrana praporku na
    **stejném pixelu** (rozdíl 0,1 px). U `.qz-top` (sólo) je to vidět míň, protože skórový
    praporek je tam vpravo a hostitel vlevo; v párty jsou oba u LEVÉHO okraje, takže se
    dotýkaly doslova.
  - **Oprava: `.qz-top` i `.qz-scoreboard` base 58px → 76px** (dost na jednořádkovou
    bublinu s rezervou), **a `.qz-scoreboard { padding-top: 96px }` DOPLNĚNO do mobilní
    media query** vedle `.qz-top` — tam předtím nebylo vůbec.
  - **Ověřeno měřením, ne pohledem:** po opravě mezera bubliny a praporku **~18px** na
    1024px (otázka i po verdiktu „To je ono!") a **~16px** na mobilu (375px). `test:offline`
    874 beze změny, sólo mód (`.qz-top`) zkontrolován vizuálně bez kolize.
  - **Poučení pro příště: když se padding kvůli hostiteli opravuje, projít VŠECHNY obrazovky
    s vlastní kopií stejného vzoru, ne jen tu, na které se to zkouší.** `.qz-top` a
    `.qz-scoreboard` dělají totéž (odsazení pod hostitelem), ale jsou to dvě oddělená
    CSS pravidla — hledat podle vzoru `padding.*58px` by tuhle dvojici bylo odhalilo hned.

- **2026-09-24 — ILUSTRAČNÍ DLUH APPKY KOMPLETNĚ HOTOV: 3 742/3 742 otázek má ilustraci, 0 chybí.
  Poslední dávka (7 českých otázek) odhalila tři nové typy vad a jedna otázka (hokejista Hašek)
  potřebovala PĚT pokusů.**
  Hráč dobil kredit Gemini API, poslední dávka (7 zbývajících českých + 1 znovu-zadání pro
  Portugalsko, viz níž) odeslána a zkontrolována stejným postupem jako celá kampaň od 22. 8.
  - **Nová vada, dosud nezaznamenaná: reálná osoba vyšla ŠPATNÉHO POHLAVÍ.** `cz-t-navratilova-
    wimbledon-2` (fakt o Martině Navrátilové, 49 let, poslední grandslamový titul) mělo zadání
    „a sprightly grey-haired tennis player" — bez explicitního pohlaví model nakreslil zjevně
    MUŽSKOU postavu (mužská čelist, plochý hrudník, mužská stavba nohou), ačkoli fakt je o ženě.
    **Stejný mechanismus jako etnicita u filipínské rodiny (2026-08-31): když na tom, KDO ve
    scéně je, záleží, musí to zadání říct explicitně.** Oprava: „a sprightly elderly WOMAN tennis
    player, her grey hair pulled back in a ponytail, wearing a white tennis dress … her feminine
    build and face clearly visible" + soupeř výslovně „younger MALE opponent". Vyšlo napoprvé.
  - **Housenka s délkou slova (`cz-q-nejdelsi-ceske-slovo`) si o číslice řekla sama kvůli
    vlastnímu zadání „exactly ninety-nine clearly visible segments".** Model segmenty očísloval
    ŘÍMSKÝMI ČÍSLICEMI (I, V, XII…) — a římské číslice jsou PÍSMENA, ne číslice, takže je
    kontrola `lint-irony` na `letters` v negaci správně odmítla, když jsem to poprvé opravoval
    frází „no numbers, numerals, letters". **Slovo „letters" i v záporu je past** (zdokumentováno
    už u Kanady) — správně je popsat plochu KLADNĚ: „each one showing bare wood grain and nothing
    else", bez zmínky slova, co by mohlo pozvat text. Zároveň zmizel `„v-shaped wooden accent
    mark"` (diakritické znaménko je taky potenciální písmeno) → nahrazeno neutrálním „plain
    wooden knob". Přesný požadavek na POČET segmentů (99) byl kořen problému — obecné „dozens of"
    stačí na vtip stejně dobře a nenutí model nic počítat/značit.
  - **Hašek (hokejový brankář, MVP dvakrát) je nový REKORD v počtu pokusů kvůli vybavení: PĚT.**
    Sportovní vybavení (hokejka, betony) i dres si o značku/znak řeknou samy, i přes explicitní
    zákaz — potvrzeno počtvrté v řadě po Švédsku/Kanadě/Thajsku/Saúdské Arábii, ale tady to
    vygenerovalo TŘI RŮZNÉ vady popořadě, ne jednu opakovanou:
    1. Nezakázáno vůbec → čitelné „SADOSK"/„TCUM" na hokejce a betonu.
    2. Zákaz textu na betonech + hokejka „schovaná pod betonem, jen čepel ven" → betony čisté,
       ale čitelné „CIOHR" na ŠACHTĚ hokejky (druhý nález stejné vady = scéna se má PŘESTAVĚT,
       ne dolaďovat — ale ještě jsem to zkusil dolaďovat).
    3. Hokejka úplně ODSTRANĚNA ze scény (jen dvě paže objímající trofej) → hokejka pryč, ALE
       na dresech všech čtyř postav se objevil **bílý kříž na kruhovém odznaku — halucinovaná
       ŠVÝCARSKÁ VLAJKA**, kterou zadání vůbec nezmiňovalo. Nová varianta staré pasti (americká
       vlajka na sovětském skafandru, švédská vlaječka v bulharském davu): **sportovní dres si
       vždycky vyžádá NĚJAKÝ odznak, i když je scéna jinak čistá.**
    4. Teprve explicitní „jersey … completely plain solid colours with no crest, no badge, no
       cross, no emblem" u VŠECH postav (gólmana i tří hráčů) vyšlo čistě. **Poučení: u sportovní
       scény nestačí ošetřit vybavení HRDINY, i vedlejší postavy v dresech nesou stejné riziko.**
  - **Vedlejší nález, spravený mimo dávku: gramatická chyba v zadání `cz-k-linecke-cukrovi`**
    („ze dvou křehkých **kolečků**" → správně **koleček**, 2. pád množného čísla od „kolečko"
    stejně jako „jablko" → „jablek") — nahlásil hráč z běžícího UI, ne audit. Ilustrace k této
    otázce nebyla dotčená, jen text zadání.
  - **Vedlejší přepis mimo dávku: `pt-k-portugalstina-brazilie` (fakt, že portugalsky mluví víc
    lidí v Brazílii než v Portugalsku) mělo od začátku appky nečitelnou ilustraci** — dva stejně
    velké davy přes úžinu vody se „stužkou řeči" mezi nimi, abstraktní vizuální metafora, kterou
    hráč označil za zcela nesrozumitelnou. **Stejná past jako u online dlaždice 2026-08-31: DVA
    ROVNOCENNÉ FOKUSY se nedají přečíst, ani ve velkém obrázku u otázky, ne jen na malé dlaždici.**
    Přepsáno na JEDEN dominantní motiv (obří karnevalová tanečnice v Riu, celá scéna kolem ní)
    s JEDNOU podřízenou stopou původu (malý vyšívaný odznak kohoutka na hrudi) — vyšlo čistě
    napoprvé a čitelně na první pohled.
  - **Fond 3 742 otázek: bez ilustrace zbývá 0.** Celá kampaň běžela od 22. 8. napříč desítkami
    zemí; tohle byla poslední dávka. `validate` 0 chyb, `test:offline` 874 beze změny,
    `lint-irony` 0 chyb.

- **2026-09-24 — Bublina hostitele je větší a hravější; na mobilu se konečně neschovává.**
  Hráč: *„ukaž mi to živě v prohlížeči"* přišlo po přání *„chci tu bublinu větší a texty
  vtipnější a více hravé a originální"*. Zvětšeno (12,5→14,5 px, víc paddingu, šířka podle
  textu místo pevné) a přepsáno všech 8 hlášek `say()` na hravější tón v cestovatelském
  duchu appky (např. rozcestník „Vítejte, cestovatelé! Pasy orazítkované, glóbus
  netrpělivý — co si dnes zahrajeme?" místo suchého „Jak si dnes zahrajeme?").
  - **Cestou se ukázalo, že `.qz-host-bubble { display: none }` na mobilu byla mnohem
    vážnější věc, než se zdálo.** `say()` nenese jen uvítání — je to JEDINÁ bublina pro
    verdikty po odpovědi, hlášky při vypršení času i vyhlášení vítěze (`renderQuestion`,
    `timeoutReveal`, `answer`, `endCeremony` do ní všechny píšou). Schovat ji na mobilu
    tedy nemazalo kosmetiku, ale mazalo funkčnost hry na každém telefonu.
  - **Oprava není proste „zrušit display:none"** — text je teď mnohem delší (hravé věty
    místo jednoho slova), takže by na úzké obrazovce přetekl mimo zaoblený `.qz-picframe`
    nebo se srazil s křížkem „Domů". Řešeno: na mobilu menší písmo (13px) a užší šířka
    hostitele (`calc(100% - 74px)`, tj. místo vedle křížku), plus zvednuté odsazení
    obrazovek, které měly nachystané místo jen na jednořádkovou bublinu (`.qz-modepick`
    44→108px, `.qz-top` 58→96px, `.qz-end` 46→108px) — jinak by delší hláška zajížděla
    do nadpisu nebo mřížky pod sebou.
  - **`positionPickHead()` (drobečková lišta) se PODLE KOMENTÁŘE VE VLASTNÍM KÓDU dřív
    sama ošetřovala pro schovanou bublinu** („pod 768px se bublina schovává… pak se
    ukotví pod celého hostitele") — po zviditelnění bubliny na mobilu tahle větev
    přestala platit a lišta se automaticky dopočítává podle SKUTEČNÉ výšky bubliny
    (i víceřádkové), beze změny kódu.
  - **Ověřeno frame-by-frame i vizuálně na 375/768/850/1100 px**, na všech obrazovkách,
    co `say()` používají (rozcestník, výběr kontinentu/země/tématu, škola, sólo start,
    párty setup, otázka, verdikt, vyhlášení) — nikde přetečení ani kolize. `test:offline`
    874 beze změny (žádná z existujících kontrol na přesný text hlášek neváže).

- **2026-09-24 — Glóbus u otázky: místo holé pulzující tečky je na místě zapíchnutá VLAJKA.**
  Hráč: *„ten glóbus se mi zdá hrozně nudnej, co kdyby jsme do toho vtipně zakomponovali
  tu vlajku?"* Řešení recykluje existující ironickou vlajku země (`assets/country-{cc}.jpg`,
  tatáž, co je na dlaždici výběru země a v `flagStamp()`) — je to gag zadarmo, žádný nový
  obsah k vygenerování.
  - **`flagPinHtml(cc)` ([quiz.js](quiz.js)) nahrazuje `.qz-beacon` v `ramHtml()`.** Tečka
    (`.qz-beacon`) žije dál jen jako záložní stav pro otázku bez `cc` (velmi stará uložená
    hra) — nový kód na ni bez `cc` sám spadne.
  - **Žerď roste od bodu na zemi nahoru (`scaleY` z nuly), praporek pak popem naskočí
    a nekonečně se mírně vlní (`skewY` ±4°).** Vlnění a jednorázový pop JSOU ZÁMĚRNĚ na
    DVOU vnořených elementech (`.qz-flagpin-pole` → `.qz-flagpin-flagpop` →
    `.qz-flagpin-flag`), ne na jednom — dvě animace měnící `transform` na TÉMŽ elementu
    by se navzájem přebily, ne složily. Animace se přehrává znovu u KAŽDÉ otázky (nový
    prvek při každém `innerHTML`), takže vlajka „se zapíchne" pokaždé nanovo.
  - > **Doplněno vzápětí, tentýž den: „je to málo vtipné, málo animace".** Klidné
    > vyrůstání ze země nahradil dramatičtější přílet — žerď teď PADÁ SESHORA pod
    > úhlem jako hozený šíp (`translate(-50%,-320%) rotate(-35deg)`), zapíchne se
    > s pružným bouncem (tři překmity `scaleY`/`rotate` než se ustálí) a přesně
    > v okamžiku dopadu (delay 0,55 s) bliknou DVĚ nové věci: `.qz-flagpin-impact`
    > (rázová vlna, větší a rychlejší než klidová `qz-ping` na tečce) a `.qz-medal`
    > sama lehce „trkne" (`scale(.96)` na 0,3 s) — dopad tak cítí i glóbus pod vlajkou,
    > ne jen vlajka sama. Vlnění zrychleno a zvětšeno (±4°/2,4 s → ±8°/1,6 s + jemný
    > `scaleX`). **Ověřeno frame-by-frame vzorkováním `getComputedStyle().transform`
    > po 80 ms** (ne jen okem) — screenshoty let/dopad nechytí, je moc rychlý, ale
    > vzorky potvrdily celou choreografii: let a bounce do ~650 ms, rázová vlna
    > a trknutí glóbu 550–900 ms, pak nepřerušené vlnění.
  - > **Doplněno potřetí, opět tentýž den: „co kdyby ta vlajka přeletěla v hezké
    > animaci přes glóbus zleva doprava".** Přepsáno úplně — vlajka už nepadá
    > seshora NA MÍSTĚ, ale LETÍ CELÝ GLÓBUS ZLEVA DOPRAVA (`.qz-flagpin-fly`),
    > houpe se nahoru/dolů a naklápí (banking) jako praporek tažený proti větru,
    > u přistání maličko přestřelí. Vlnění (`skewY` ±8°) běží NEZÁVISLE na letu
    > (jiný vnořený element) od úplného začátku, takže se vlajka vlní i za letu,
    > ne až po dosednutí. Rázová vlna a trknutí glóbu teď čekají na konec letu
    > (delay 1 s = délka `.qz-flagpin-fly`), ne na 0,55 s jako v druhém kole.
    > **Vzdálenost startu (`--flagfly`, CSS proměnná) se POČÍTÁ V JS**
    > (`mountGlobeMedal()`), ne napevno: `.qz-picframe` má `overflow:hidden`
    > (zaoblený roh) a pevné číslo by na úzkém mobilu vylétlo mimo rám a uřízlo
    > se — spočítá se ze skutečné mezery mezi kruhem glóbu a okrajem rámu
    > (`(frame.clientWidth - stage.clientWidth) / 2`, ořezáno na 40–220 px).
    > Element, na který se proměnná zapisuje (`.qz-globe-stage`), je nadřazený
    > oběma sourozencům (`.qz-medal` i `.qz-flagpin`), takže proměnná se dědí dolů
    > k letící vlajce bez ohledu na to, který z nich ji čte.
    > **Past, na kterou by se dalo naletět: nastavovat proměnnou uvnitř
    > `resizeGlobe()`.** Ta má na začátku `if(g3.px===px) return` — kdyby se do
    > větve za tím dala i proměnná, u druhé a další otázky se stejnou velikostí
    > obrazovky by se vůbec nenastavila (nová `.qz-globe-stage` PŘI KAŽDÉ otázce
    > vzniká znovu přes `innerHTML`, takže si nic nepamatuje ze staré). Proto je
    > nastavení v `mountGlobeMedal()`, která běží vždycky, ne v cachované funkci.
    > **Ověřeno frame-by-frame** (`getBoundingClientRect()` vlajky proti rámu,
    > ne jen okem) na 1100 px (start −139 px od cíle) i na mobilu 375 px
    > (`--flagfly` vyšlo 95 px, start 98 px od levého okraje rámu, který je na
    > 16 px — nikdy neuteklo mimo). `test:offline` 874 beze změny.
  - **Chybějící/nenačtený obrázek vlajky nenechá prázdné místo.** `onerror="this.
    removeAttribute('src')"` (ne `display:none`, jak to dělá `flagStamp()` jinde —
    tam je obrázek jen doplněk, tady je to celý smysl prvku) — bez `src` prohlížeč
    nekreslí rozbitou ikonku a prosvitne `background: var(--coral)` na `.qz-flagpin-flag`
    samotném, takže zůstane aspoň holý korálový praporek. Ověřeno vynucenou chybou v konzoli.
  - **Existující `@media (prefers-reduced-motion: reduce)` (plošné pravidlo `#quiz-root *`)
    pokrývá i tohle** — nové `@keyframes` nepotřebují vlastní výjimku.
  - Ověřeno v prohlížeči (desktop, 1100px, mobil 375px): vlajka viditelná a čitelná i na
    nejmenší šířce, žádný přesah rámu, `.qz-picframe.revealed .qz-globewrap{opacity:0}`
    ji schová spolu se zbytkem glóbu stejně jako dřív tečku. `test:offline` 874 beze změny.

- **2026-09-24 — Polsko: chybějících 34/34 ilustrací dopsáno, 1 vada — náhodný podpis
  v rákosí, spraveno prostým přeposláním. Poslední velká země z fronty, zbývá jen
  7 českých otázek se starým zadáním.**
  Zadání psaná v session (Sonnet 5), `lint-irony` 0 chyb. Dávka `submit --cc pl` prošla
  celá napoprvé (34/34 uloženo), kontrola přes archy 3×3 a arch dolních rohů našla
  jedinou vadu.
  - **`pl-k-losi-biebrza` (los stojící v bažině Biebrza) měl slabý kurzívní podpis
    v rákosí vpravo dole** — potvrzeno zvětšeným výřezem (`vyrez.js` 65/80/30/20 při
    8× zoomu). Standardní náhodná vada, ne past v zadání: opraveno přeposláním
    stejného zadání beze změny (`submit --only pl-k-losi-biebrza`), po opravě čisté
    na obou dolních rozích.
  - **Zbytek fondu (varšavský drak, Chopin, Kopernik, żubr, bociany, Wieliczka, Malbork,
    smigus-dyngus, gorale) prošel bez zásahu** — žádná past s písmem ani reálnou osobou,
    přestože sada obsahovala rizikové motivy (jazykolam s polskými souhláskami,
    Szymborska jako spisovatelka, sazba slovanských jazyků).
  - **Fond 3 742 otázek: bez ilustrace zbývá 7.** Zbývá jen 7 českých otázek
    (`cz-q-macocha-pojmenovani`, `cz-q-hasek-dominator-prezdivka`,
    `cz-q-nejdelsi-ceske-slovo`, `cz-q-vestonicka-venuse-dospeli`,
    `cz-t-navratilova-wimbledon-2`, `cz-k-ctyrlistek-komiks`,
    `cz-k-zdrobneliny-naklonnost`) se starým zadáním čekajícím na obrázek — poslední
    zbytek celého ilustračního dluhu appky.

- **2026-09-24 — Japonsko: chybějících 36/37 ilustrací dopsáno, 6 vad ze 36 (17 %) —
  reálná slavná rytina si vynutila dvě kola oprav, protože model reprodukuje
  SKUTEČNÉ dílo i s jeho textem.**
  Zadání psaná v session (Sonnet 5), `lint-irony` 0 chyb. Riziková sada (tři písma
  kandži/hiragana/katakana, ukijo-e rytina, sudy na sushi) — 4 skutečné textové vady
  a 2 náhodné podpisy/monogram.
  - **NOVÝ TYP: reprodukce SKUTEČNÉHO slavného díla (Hokusaiova Velká vlna) si vynutila
    i jeho reálnou titulní kartuš s japonským textem — DVAKRÁT.** `jp-q-ukijoe` mělo
    „a dramatic woodblock print... its corner completely blank with no title cartouche"
    — model přesto namaloval skutečnou kartuš i s kurzívním podpisem, protože kreslí
    ze skutečné znalosti obrazu, ne z abstraktní instrukce (stejný mechanismus jako
    čínské znaky u `cn-q-znaky` předešlý den). **Negace nestačila ani podruhé.** Zabralo
    až úplné vyloučení okraje ze záběru: samotná vlna vyplňuje celý rám „edge-to-edge...
    cropped so tightly that no print border, frame, margin or panel is visible anywhere".
    Bez okraje není kam kartuš umístit. **Poučení: u reprodukce SKUTEČNÉHO díla s textem
    nejde spoléhat na zákaz jeho součásti — musí zmizet celá plocha, kde ta součást
    v realitě sedí** (rozšíření pravidla z Rumunska na existující umělecká díla).
  - **Past, kterou jsem si vyrobil sám podruhé v řadě: „tally marks scratched into
    barrel's side" vyrobilo vyrytý znak podobný kandži.** `jp-q-sushi` mělo ve vedlejším
    gagu vlastní nápad na „kalendářové čárky" na sudu — model je vykreslil jako
    blokové rytiny připomínající výrobní razítko. Oprava: fráze úplně pryč, nahrazeno
    „the barrel's staves smooth and completely plain with no marks of any kind".
  - **Tři písma (kandži/hiragana/katakana) ilustrovaná jako TŘI RŮZNĚ TVAROVANÉ KLÍČE
    pasující do jednoho zámku** (`jp-q-kandzi`) — po přestavbě ze svitku s kaligrafií
    (první verze vyrobila čitelná písmena všech tří stylů) vyšlo čistě. Fakt o třech
    systémech písma jde ilustrovat bez jediného tahu štětcem.
  - **Konkrétní typ komerční ulice (přechod v Šibuji) si řekl o neonové vývěsky** i bez
    zmínky v zadání — stejný mechanismus jako čínský noční trh (23. 9.) a nizozemský
    coffee shop, potvrzeno počtvrté napříč jazyky/skripty. Oprava: „colorful building
    facades left completely plain and blank".
  - **2 náhodné podpisy/monogramy** (`jp-t-manga-tezuka` kurzívní podpis v rohu kresby,
    `jp-a-ustava-clanek9` monogram „HA" vyrytý do zdi) — oba spravilo přeposlání
    stejného zadání napoprvé.
  - **Vroubkování na klíči (`jp-q-kandzi`) a mahjongové/razítkové vzory posouzeny jako
    mechanický/dekorativní vzor, ne text** — stejná kategorie jako čínský abstraktní
    uzlový vzor předešlý den.
  - **Fond 3 742 otázek: bez ilustrace zbývá 41.** Zbývá jen Polsko (34) a 7 českých
    otázek se starým zadáním.

- **2026-09-23 — Čína: chybějících 36/38 ilustrací dopsáno, 1 vada — SKUTEČNÉ ČÍNSKÉ
  ZNAKY vykreslené i přes výslovný pokyn „abstract, unreadable".**
  Zadání psaná v session (Sonnet 5), `lint-irony` 0 chyb. Fond Číny má logicky vysoké
  riziko (kaligrafie, znaky, dynastie) — přesto jen 1 vada z 36.
  - **NOVÝ TYP VADY: „too stylized to read as any specific character" NESTAČÍ u
    čínských znaků, stejně jako to od Bulharska/Rumunska neplatí na cyrilici.**
    `cn-q-znaky` (fakt o tom, že jeden čínský znak = slovo, ne hláska) mělo zadání
    „abstract inked symbol too stylized... resembling a tree and a mountain merged" —
    model přesto namaloval dominantní tah připomínající skutečný znak PLUS tři slabě
    viditelné, ale čitelné opakující se znaky v pozadí. **Model zjevně kreslí ze
    skutečné znalosti hanzi, ne z abstraktní instrukce.** Potvrzuje definitivní závěr
    z Rumunska: „akt psaní/kaligrafie ve scéně přinese text vždycky, ať se formuluje
    jakkoli" — platí i pro logografické písmo, ne jen abecední skript.
    Oprava: **kaligrafie ze scény úplně pryč**, nahrazeno jiným vizuálním konceptem
    beze slov — zabalený dárek s jednou stužkou (jeden celek) vedle rozsypaných
    dřevěných kostek (mnoho kousků) — funguje stejně dobře na fakt „jeden znak = jedno
    slovo" bez jediného tahu štětcem. Vyšlo čistě napoprvé.
  - **Otisk razítka u `cn-t-jazyk-dialekty`** (dva lidé razítkují STEJNÝ symbol, fakt
    o sdíleném písmu napříč dialekty) vyšel jako abstraktní geometrický/uzlový vzor,
    ne čitelné znaky — stejná bezpečná kategorie jako maďarské rovnice.
  - **Mahjongové kostky, otisky razítek a archeologická cedulka s číslicí „5" prošly
    bez zásahu** — dekorativní vzory a číslice jsou v appce dlouhodobě tolerované.
  - **Fond 3 742 otázek: bez ilustrace zbývá 77.** Zbývá jen Japonsko (36) a Polsko (34)
    plus zbylých 7 českých otázek se starým zadáním čekajícím na obrázek.

- **2026-09-23 — Egypt: chybějících 37/40 ilustrací dopsáno, 0 vad — nejčistší dávka od
  jihokorejských 2,4 %.**
  Zadání psaná v session (Sonnet 5), `lint-irony` 0 chyb po dvou opravách. Citlivá témata
  (sourozenecké sňatky ve vládnoucí rodině, revoluce 2011) řešena symbolicky bez lidských
  postav — dvě propletené korunky na polštáři, prázdné náměstí s opuštěnými sandály a
  prázdnými transparenty (stejný princip jako mexický Tlatelolco a rumunská revoluce).
  - **Hieroglyfy na Rosettské desce prošly bez zásahu** — piktografické symboly (oči,
    postavičky, ptáci), ne abecední písmo, stejná kategorie jako mexický kalendář nebo
    maďarské rovnice. Otevřený svitek papyru zůstal záměrně prázdný.
  - **Mohamed Salah nakreslen jako prázdný dres s číslem 11 na trůnu** — bez podoby,
    stejný princip jako u jiných reálných sportovců (žádná tvář, jen dres/rekvizita).
  - **Mumie faraona Ramesse II. cestující do Paříže (1976) měla mít podle skutečné historky
    „pas" — slovo vynecháno úplně**, nahrazeno „an official travel document ... completely
    blank", aby se nezopakovala past s čitelným nápisem PASSPORT (Jižní Afrika, Řecko).
  - **Fotbalový dres Al Ahly zůstal čistě červený bez loga** — kontrola zvětšeným výřezem
    potvrdila žádnou značku, na první pokus.
  - **0 vad z 37.** Fond 3 742 otázek: bez ilustrace zbývá **113**. Zapsána i zadání pro
    Čínu (36) a Japonsko (36), čekají na odeslání.

- **2026-09-23 — Severní Korea: chybějících 20/44 ilustrací dopsáno, 0 vad.**
  Zbytek fondu Severní Koreje (24 otázek už mělo obrázek ze staršího importu) dostal
  chybějících 20 zadání napsaných v session, `lint-irony` 0 chyb po jedné drobné opravě.
  - **`lint-irony` chytil slovo „writing" ve VEDLEJŠÍM gagu** (`kp-q-hangul`: „a scribe's
    writing brush" u krále vytvářejícího písmo) — stejná past jako jinde, samotné slovo
    „writing" spouští chybu bez ohledu na kontext. Oprava: „a calligrapher's brush", bez
    slova „writing".
  - **Truhla s piktografickými pečetěmi (`kp-q-hangul`) prošla bez zásahu** — při zvětšení
    jde o abstraktní kruhové symboly/čmáranice (postavička, tvary), ne o čitelné hangulské
    ani jiné písmo. Stejná kategorie jako maďarské rovnice nebo mexický kalendář: piktogram
    není zakázaný text, dokud nejde o abecední znaky.
  - **Otevřená obálka v ruce babičky u svátku Sollal** (`kp-t-sollal-svatek`) vyšla čistě
    prázdná i bez explicitního „completely blank" u obálky samotné — zadání mělo blank
    jen u jiných prvků scény, ale obálka i tak vyšla bez nápisu. Ne every prop potřebuje
    vlastní explicitní zákaz, pokud v zadání není slovo, které by nápis vyvolalo.
  - **0 vad z 20** — nejnižší podíl za dlouhou dobu. Žádný náhodný podpis, žádný text.
  - **Fond 3 742 otázek: bez ilustrace zbývá 150.** Zapsána i zadání pro celý Egypt
    (37 otázek), čekají na odeslání v další dávce.

- **2026-09-22 — Jižní Afrika 38/38 ilustrací. POSLEDNÍ ZEMĚ z fronty Mexiko/Nový Zéland/
  Tchaj-wan/Jižní Afrika, celkem 5 zemí za jednu session (+ Mongolsko). 4 vady ze 38:
  chybný tvar vlajky, dvě textové (pas, deník), jeden náhodný podpis.**
  Zadání psaná v session (Sonnet 5), `lint-irony` 0 chyb. Citlivá témata (nucené vystěhování
  District Six, apartheid, král Shaka) řešena stejně jako předchozí precedenty — bez násilí,
  bez lidských obětí, jen důsledek nebo formace/kázeň.
  - **NOVÝ TYP VADY: obecný popis vlajky vyrobil geometricky ŠPATNÝ tvar, ne jen špatné
    barvy.** `za-k-vlajka` (otázka je přímo o tvaru Y uprostřed vlajky) mělo v zadání
    barvy pojmenované, ale ne přesnou geometrii — model nakreslil běžný diagonální
    kříž (X), ne sofistikovaný tvar Y skutečné jihoafrické vlajky. Dosavadní poučení
    „pojmenuj barvy" u vlajky NESTAČÍ, když je fakt o TVARU, ne o barvě — musí se
    vypsat i přesná geometrie („black triangular wedge … tapers into a single horizontal
    band that splits … into two diagonal arms … forming a sideways Y"). Po opravě
    vyšla vlajka prakticky identická se skutečnou.
  - **Slovo „passport" u cestovního dokladu vyrobilo čitelný (byť zkomolený) nápis
    „PASSPORT"** (`za-t-makeba`) — stejná past jako řecká Maria Callas 2026-09-13.
    Oprava: slovo úplně pryč, nahrazeno „a small travel document … completely blank".
  - **„Otevřená stránka deníku" (open ledger page) si vyžádala kurzívní rukopis**
    (`za-a-manzelstvi`), i když zadání o textu nemluvilo — kniha OTEVŘENÁ na stole
    je stejná past jako otevřená kniha/mapa jinde. Oprava: kniha ZAVŘENÁ celou dobu.
  - **1 vymyšlený podpis** (`za-a-district-six`, vyrytý do dlažby) — spravilo přeposlání
    stejného zadání napoprvé.
  - **Drobné stylizované postavičky na terasách diamantového dolu (`za-k-diamanty`)
    a čmáranice pod medailemi (`za-t-coetzee`) ponechány** — při zvětšení jde o abstraktní
    tahy, ne čitelný text, stejná kategorie jako maďarské rovnice.
  - **Fond 3 742 otázek: bez ilustrace zbývá 170.** Fronta zadaná na začátku session
    (Mexiko, Nový Zéland, Tchaj-wan, Jižní Afrika) je kompletně hotová.

- **2026-09-22 — Tchaj-wan 38/38 ilustrací. 5 vad z 38 (13 %, nejvyšší podíl z dnešní
  fronty): dvě textové, jedna past s odometrem, dva náhodné podpisy.**
  Zadání psaná v session (Sonnet 5), `lint-irony` 0 chyb. Otázky o písmu (tradiční čínské
  znaky, bopomofo) měly stejné riziko jako korejské/mongolské precedenty — jedna prošla
  napoprvé (bopomofo, prázdné kartičky), druhá ne.
  - **NOVÝ TYP: noční trh si vyžádal čínsky vyhlížející vývěsku, i když zadání o žádné
    ceduli nemluvilo** (`tw-q-nocni-trhy`) — stejný mechanismus jako holandský coffee shop
    a lvovská obchodní ulice, poprvé s ČÍNSKÝMI znaky místo latinky. Past je tedy jazykově
    univerzální: konkrétní typ ulice s obchody si o vývěsku řekne bez ohledu na skript.
    Oprava: `„every shopfront and awning … left completely plain and blank with no signs
    anywhere"` zabrala napoprvé.
  - **`„Turned away from view"` U PEČETI NESTAČILO — model ji stejně otočil čelem k divákovi
    s vyrytými znaky** (`tw-q-tradicni-znaky`). Slabší varianta negace („otočeno pryč")
    nefunguje stejně jako `left blank` u věcí s pevně svázanou identitou (Švýcarsko).
    Zabralo až silnější fyzické omezení: „each one resting with its smooth blank top facing
    upward, carved undersides pressed flat against the table and **completely hidden**" —
    důvod, ne jen směr, proč znaky nejdou vidět.
  - **Odometr na kole vyrobil čitelné anglické slovo „AIR" a pseudo-číslice**, ačkoli o něm
    zadání nic neříkalo (`tw-q-cyklistika-huandao`) — měřicí přístroj/displej je stará past
    (dánský elektroměr, řecká sázková tabule) a číslicový displej ji nese stejně jako
    analogový. Řešeno úplným vynecháním (nahrazeno kulatým zpětným zrcátkem).
  - **2 vymyšlené podpisy** (`tw-q-vesnice-duha`, `tw-q-bopomofo`) — oba spravilo přeposlání
    stejného zadání napoprvé.
  - **Sporné, ponecháno:** drobné abstraktní čmáranice na roletách tržních stánků
    (`tw-q-hokkien`) — při zvětšení jde o nekonzistentní klikyháky, ne o čitelné znaky,
    stejný typ nálezu jako maďarské rovnice.
  - **Fond 3 742 otázek: bez ilustrace zbývá 208.** Další v pořadí: Jižní Afrika (38/38,
    zcela nedotčená) — poslední země z původní čtveřice (Mexiko, Nový Zéland, Tchaj-wan,
    Jižní Afrika).

- **2026-09-22 — Nový Zéland 38/38 ilustrací. 1 vada z 38: logo výrobce na dresu, stejný typ
  jako u Saúdské Arábie (21. 9.), oprava jedním přeposláním s výslovným zákazem.**
  Zadání psaná v session (Sonnet 5), `lint-irony` 0 chyb. Smlouva z Waitangi (dvě jazykové
  verze se v klíčových bodech liší) vyřešena stejně jako korejské/rumunské precedenty:
  **dva svinuté pergameny se svými voskovými pečetěmi, nikdy nerozvinuté** — fakt o
  NESHODĚ dvou textů se dá ilustrovat bez jediného viditelného písmene.
  - **Logo na dresu (`nz-t-black-ferns`): drobná bílá značka na trenýrkách**, přestože
    zadání o výrobci mlčelo — potvrzuje, že sportovní dres si o logo řekne i bez zmínky.
    Oprava jedním přeposláním s `„completely plain black jerseys with no crest, logo, or
    marking of any kind"` fungovala napoprvé (na rozdíl od Saúdské Arábie, kde to samo
    nestačilo a musela pomoct záplata) — rozdíl je možná v tom, že jde o dres týmu, ne
    o dres s asociací na konkrétní klub/výrobce.
  - **Reálné osoby (Lorde, moderátorka Oriini Kaipara) v zadání nejmenované jmény** — jen
    „young singer's silhouette" a „a news anchor", obě navíc ve stylizované/siluetové pozici,
    která přímo brání konkrétní podobě.
  - **Vlastnoruční pověst o rybě (Maui) a dresová trofej All Blacks** — obě prošly napoprvé
    bez zásahu, žádná past nenastala tam, kde ji zkušenost z minula nepředvídala.
  - **Fond 3 742 otázek: bez ilustrace zbývá 246.** Další v pořadí: Tchaj-wan, Jižní Afrika
    (obě 38/38, zcela nedotčené).

- **2026-09-22 — Mexiko 38/38 ilustrací. 2 vady ze 38: oba náhodné podpisy, žádná textová past.**
  Zadání psaná v session (Sonnet 5), `lint-irony` 0 chyb (jeden zásah `words` u `mx-q-nahuatl`
  opraven přeformulováním). Nejcitlivější dvě otázky prošly napoprvé díky čistě symbolickému
  zpracování:
  - **`mx-a-tlatelolco-1968` (masakr studentů) nemá jedinou lidskou postavu** — jen prázdné
    noční náměstí, rozházené boty a leták, olympijské kruhy na budově v pozadí (hry začaly
    o deset dní později). Přesně stejný princip jako rumunská revoluce (2026-09-13):
    násilí nahrazeno jeho DŮSLEDKEM, ne zobrazením.
  - **`mx-a-narkokartely` (drogová válka) má vojáky s puškami mířícími k zemi**, žádná
    zbraň namířená na cíl, žádné násilí — jen napjatá hlídka za soumraku a obchodník
    stahující roletu.
  - **Mayský kalendář (`mx-t-maysky-kalendar`) NENÍ past, i když vypadá jako kandidát.**
    Skutečný Aztécký sluneční kámen je sám o sobě piktografický reliéf, ne abecední text —
    replika s abstraktními symboly prošla lintem i okem bez zásahu, stejná kategorie jako
    maďarské rovnice nebo švédské notové osnovy („dekorativní/technický vzor není zakázaný text").
  - **Reálné osoby (Frida Kahlo, Diego Rivera, Villa/Zapata) se do zadání nedostaly jmenovitě**
    — Frida je jen „flower-crowned silhouette" v zrcadle, revoluční velitelé jsou anonymní
    „mounted revolutionary leaders". U `mx-a-rivera-rockefeller` (spor o portrét Lenina ve
    fresce) je portrét popsaný jako „one particular unnamed leader's portrait" — Gemini
    domalovalo věrohodnou, ale nekonkrétní tvář, ne skutečnou podobu Lenina.
  - **Past, kterou jsem vyrobil sám: slovo „words" v podřízeném gagu.** `mx-q-nahuatl`
    (odkud čeština/svět převzala „čokoláda, rajče, avokádo") mělo frázi „matching one of the
    borrowed words" — jediné slovo `words` spustilo `lint-irony` chybu. Přeformulováno na
    „the same borrowed names now spoken worldwide" (slovo „names" v seznamu pastí není).
  - **2 vymyšlené podpisy** (`mx-t-azteca-stadion` na trávníku, `mx-a-rivera-rockefeller`
    v rohu rámu fresky) — oba spravilo přeposlání stejného zadání napoprvé.
  - **Fond 3 742 otázek: bez ilustrace zbývá 284.** Další v pořadí: Nový Zéland, Tchaj-wan,
    Jižní Afrika (všechny 38/38, zcela nedotčené).

- **2026-09-22 — Mongolsko 39/39 ilustrací (40. otázka měla obrázek už dřív). 5 vad z 39: tři podpisy,
  doslovné slovo „blue" na vlajce, mantry na modlitebním mlýnku. Po opravě jeden podpis přibyl znovu.**
  Zadání psaná v session (Sonnet 5), `lint-irony` 0 chyb. Rizikové otázky o písmu prošly napoprvé:
  `mn-q-pismo` (jediné svislé písmo světa) má jen TĚSNĚ SVINUTÝ svitek visící jako strom, nikdy
  rozvinutý; `mn-q-cyrilice` (přechod na cyrilici 1941) řeší výměna dvou ZAVŘENÝCH knih se zcela
  holými deskami — stejný princip jako korejské zavřené svazky a rumunská cyrilice. Symbolická
  náhrada reálné osoby fungovala i tady: Čingischán a Süchbátar jsou v zadání jen „mounted Mongol
  khan"/„revolutionary leader", nikdy jmenovaní přímo — Gemini tak nemusel kreslit podobu.
  - **NOVÝ TYP VADY: modlitební mlýnek si vyžádal SKUTEČNÉ mantry.** `mn-q-malba` mělo ve vedlejším
    gagu „a prayer wheel spinning" bez jediné zmínky o textu — model přesto vyryl na buben čitelné
    (byť nesmyslné) písmo připomínající dévanágarí, protože reálné modlitební mlýnky mantry NESOU.
    Stejný mechanismus jako u pojmenovaného typu podniku (Švédsko) nebo účelu věci (Izrael), jen
    poprvé u NÁBOŽENSKÉHO rekvizity. Oprava: mlýnek ze scény úplně pryč (nahrazen tyčinkou kadidla
    v hladkém bronzovém držáku) — `left blank` by tu podle zkušenosti z Švýcarska stejně nepomohlo.
  - **Past, kterou jsem si vyrobil sám: „reading clearly as blue" se přečetlo jako pokyn napsat
    slovo „blue".** `mn-k-vlajka` mělo podle poučení z 21. 9. („u vlajky pojmenuj přesný odstín a
    řekni, že má být vidět") větu „a wide sky-blue stripe reading clearly as blue right in the
    middle" — model vážně napsal anglické slovo BLUE doprostřed modrého pruhu. Sloveso „reading as"
    je slovní spojení o ČTENÍ, a to si o text řekne úplně stejně jako „showing/saying/spelling".
    Oprava: „a vivid sky-blue band filling the middle" — popsat barvu jako FAKT o ploše, ne jako
    něco, co se dá „přečíst". Po opravě čistá vlajka s prostým plaménkovým emblémem (sojombo
    zjednodušený na plamínek, aby nevznikl prostor pro další písmenkové pokušení).
  - **3 vymyšlené podpisy** (`mn-q-dzungar` na skále vedle fotopasti, `mn-q-khorkhog` u tlapek psa,
    `mn-t-khuvsgul` v pravém dolním rohu) — první dva spravilo přeposlání stejného zadání napoprvé.
  - **`mn-t-khuvsgul` dostal PO OPRAVĚ nový, jiný podpis na tomtéž místě** — potvrzuje pravidlo
    „jedna oprava umí vyrobit nový náhodný podpis, kontroluj znovu i po cílené opravě". Řešeno
    ořezem (horních 700 řádků, zpět na 1344×768) místo třetího placeného pokusu — ušetřilo se tím
    negenerovat znovu jen kvůli podpisu 40 px nad okrajem.
  - **Past v samotném provozu dávky, ne v zadání: `cekej-davka.js` spuštěný přes `&` uvnitř
    jednoho backgroundovaného Bash příkazu skončí okamžitě, ne až po dokončení.** Bashový nástroj
    s `run_in_background: true` sleduje CELÝ shell, který se s `&` na konci hned vrátí (echo doběhne
    a proces na pozadí osiří) — task-notification pak přijde prakticky ihned, ale dávka pořád běží.
    Řešení: pustit `node scripts/ilustrace/cekej-davka.js` jako JEDINÝ příkaz s `run_in_background:
    true` (bez `&` uvnitř) — pak nástroj sleduje přímo ten proces a notifikace přijde až po
    doběhnutí (potvrzeno na dvou dávkách týž den).
  - **Fond 3 742 otázek: bez ilustrace zbývá 322.** Další v pořadí (bez zadání): Mexiko, Nový
    Zéland, Tchaj-wan, Jižní Afrika (všechny 38/38, zcela nedotčené).

- **2026-09-21 — Belgie 42/42 ilustrací. 5 vad ze 40: pět podpisů, u cyklistiky navíc cizí vlajky, které zadání vůbec nechtělo.**
  Zadání psaná v session, `lint-irony` 0 chyb. **Komiksové postavy (Tintin, Šmoulové, Lucky Luke)
  se schválně nekreslí** — jsou chráněné: Tintin = kreslířský stůl s PRÁZDNÝMI políčky, teriér
  a kostkovaná raketa; Šmoulové = houbová vesnička s bílými čepičkami na šňůře, bez postaviček;
  Lucky Luke = obecný kovboj tasící rychleji než jeho stín. Vyšlo to napoprvé a čitelně.
  Citlivá témata symbolicky (Kongo = zamčená brána s korunou před pralesem, Baudouin = prázdný
  trůn s přesýpacími hodinami), Manneken Pis v kostýmu.
  - **`be-t-cyklistika`: dav fanoušků dostal modré vlaječky se žlutým křížem** (švédské), aniž
    by zadání vlajky zmiňovalo — stejná halucinace jako u Stoičkova v Bulharsku. **Sportovní dav
    si o vlajky řekne sám; když nejsou potřeba, napsat „with no flags anywhere“.**
  - **Podpisy:** cyklistika, bez vlády, Atomium, NATO, Belfort. `be-a-nato` měl podpis i po
    přeposlání → ořez (horních 700 řádků).
  - **Bez ilustrace zbývá 832.** Další: Finsko, Gabon, Peru, USA, Vietnam (po 40).

- **2026-09-21 — Argentina 48/48 ilustrací. 8 vad ze 40: čtyři podpisy, dvakrát past v MÉM zadání, dvakrát model zadání nedodržel.**
  Zadání psaná v session, `lint-irony` 0 chyb (jednou zachytil slovo „letters“ v záporu u Xula
  Solara — přepsáno kladně na tvary). Citlivá témata prošla napoprvé: Matky z Plaza de Mayo
  (kruh žen v bílých šátcích), Falklandy (fronta k volební schránce + odložená důstojnická
  čepice), Che Guevara (jen motorka a batoh), San Martín zezadu, vlajka u vyhlášení nezávislosti.
  - **`ar-q-empanadas`: přirovnání „like a secret code“ vyrobilo na vršku pečiva škrábance
    podobné písmu.** Metafora o kódu/písmu se propíše stejně jako slovo o nápisu. Oprava: vršky
    „smooth, plain and glossy“, tři druhy záhybů popsané tvarem jen na okraji.
  - **`ar-q-lunfardo`: gag „vše obráceně“ se v obrázku ztratil** (hrnky stály normálně). Zabral
    až výrazný tvar — číšník chodí vzhůru nohama po rukou. Abstraktní vtip chce jednu velkou,
    nepřehlédnutelnou pózu, ne detail na tácu.
  - **`ar-q-maradona`: „seen from behind“ model ignoroval** a nakreslil obličej. Pomohlo
    „seen from directly behind … only the back of his head and shoulders visible“ na začátku věty.
  - **`ar-q-atletika`: „a football“ dal ragbyový míč** — v angličtině je slovo dvojznačné. Psát
    „round black-and-white patched soccer football“.
  - **Podpisy:** asado, pólo, Ushuaia, medialunas — všechny spravilo přeposlání.
  - **Bez ilustrace zbývá 872.** Další: Belgie, Finsko, Gabon, Peru, USA, Vietnam (po 40).

- **2026-09-21 — Filipíny 42/42 ilustrací. 5 vad ze 41: čtyři podpisy a jedna rodina, která vyšla EVROPSKÁ.**
  Zadání psaná v session, `lint-irony` 0 chyb. Rizikové otázky prošly napoprvé: obě vlajky
  (modrá nahoře, cihlově červená dole, slunce s osmi paprsky), Rizal jen jako odložené pero,
  boxeři a hráči bez log, jeepney z boku bez SPZ, sari-sari bez cedule (štítky na krabičkách
  nesou jen linky, ponecháno), medaile u manga s číslicí 1 (číslice se tolerují).
  - **NOVÝ TYP VADY: etnicita.** `ph-q-rodina` („an enormous family group“) vyšla jako dav
    blonďatých evropských dětí — na filipínskou otázku zjevně mimo. Model si neurčené lidi
    doplní podle vlastního výchozího typu. **Když na tom, KDO ve scéně je, záleží, musí to
    zadání říct** („Filipino family with warm brown skin and black hair“ + místní dům na kůlech).
    Po úpravě správně napoprvé. Totéž platí pro dav u lechonu, ten ale jako vedlejší kulisa prošel.
  - **Podpisy:** `ph-q-jeepney` (slabý, pod vozem), `ph-q-lechon`, `ph-q-spanelsko`,
    `ph-k-tinikling` — všechny spravilo přeposlání; jeepney navíc dostal „plain bare walls“,
    protože v pozadí prosvítaly náznaky vývěsek.
  - **Bez ilustrace zbývá 912.** Další: Argentina, Belgie, Finsko, Gabon, Peru, USA, Vietnam (po 40).

- **2026-09-21 — Norsko 42/42 ilustrací. 5 vad ze 41: tři podpisy (ořez) a dvakrát cedule z pojmenovaného podniku.**
  Zadání psaná v session. Rizikové otázky prošly napoprvé: black metal (kytarista a hasič
  s hasicím přístrojem, žádný oheň), cela jako hotelový pokoj, velryba daleko před harpunou,
  všechny norské vlajky správně (i u Amundsena a v Antarktidě), elektromobily z boku bez SPZ,
  značka „pozor los" jen se siluetou.
  - **`no-t-holmenkollen`: „a hot chocolate stall" → stánek s nápisem „HOT CHOCO…“.** Nahrazeno
    dítětem s hrnkem v palčácích. **`no-a-ustava-17-kvetna`: „a toy tank in a shop window" →
    výloha s cedulí.** Tank na obyčejném parapetu a „every house front completely plain".
    Obojí je stará past (pojmenovaný podnik = vývěska), jen jsem ji tentokrát sám napsal do
    VEDLEJŠÍHO gagu — **i v podřízených detailech se slovo „stall/shop/stand" nesmí objevit.**
  - **Podpisy ořezem:** `no-k-vlajka`, `no-t-nordkapp`, `no-t-bryggen` (horních 700 řádků).
  - **Ponecháno:** čísla na biatlonových terčích (číslice se tolerují), prázdný štítek na dresu
    házenkářky, hřebíky v krabici u stavkirke (zvětšením ověřeno, že nejde o písmo).

- **2026-09-21 — Indonésie 41/41 ilustrací. Zadání psaná v session podle poučení z 21. 9. — ani jedna textová vada, jen podpisy.**
  Rizikové otázky prošly napoprvé: Sukarno (vlajka správně cihlově červená nahoře, bílá dole),
  Kartini a Habibie anonymně, VOC s holými plachtami, badminton bez log, Garuda bez pásky
  s heslem, tempeh jako bílá cihlička. **Potvrzuje, že poučení fungují, když jsou v zadání
  od začátku** — opravovat se nemuselo žádné zadání.
  - **1 obrázek „bez výsledku"** (`id-t-angklung`) — výpadek API, stejné zadání prošlo napoprvé.
  - **Podpisy:** Nyepi, sopky, Toba spravilo přeposlání. `id-t-jakarta` měl podpis podruhé →
    ořez (horních 680 řádků). `id-q-bahasa-indonesia` dostal podruhé dokonce **razítko s logem
    a podpisem uprostřed moře** → záplata z vody nad ním (`zaplata.js`, posun −150 px).
  - **Rendang:** stupně vítězů mají čísla 1–3, ač zadání chtělo „no numbers". Číslice se
    tolerují (jako hodiny či „221B"), ponecháno.

- **2026-09-21 — Dánsko 42/42 ilustrací. 6 vad ze 41 generovaných; tři podpisy ořezem, budík u elektráren dvakrát vyrobil text a musel ze scény pryč.**
  Rizikové otázky prošly napoprvé: Bluetooth (Viking se svítícím modrým zubem, na přístrojích
  žádná runa), Carlsberg (duhová řada zkumavek bez čísel), Kierkegaard (víc verzí téhož muže),
  Karen Blixen (pánský klobouk), Egtved (v rakvi jen oděv a disk), Dannebrog (správná vlajka).
  - **`dk-a-vitr`: „a meter dial swung right past its stop" → čitelné „STOP".** Druhá verze
    („round gauge … only plain tick marks") vyrobila pod ručičkou pseudotext s procenty.
    **Měřidlo si o nápis řekne vždycky** — třetí verze ho vypustila úplně, přebytek elektřiny
    nese kabel pod mořem k rozsvícenému pobřeží.
  - **Podpisy u spodní hrany odstraněny ořezem** (`dk-t-oresund`, `dk-a-monarchie`, pseudotext
    v obilí u `dk-k-nejvyssi-bod`) — horních 700 řádků vycentrovaně a zpět na 1344×768.
    `dk-k-fastelavn` měl podpis uprostřed scény, ten šel znovu.
  - **Počet v dávce (41) ≠ počet otázek (42)** — jedna otázka měla obrázek už dřív; není to chyba.
  - **Stav: bez ilustrace 1 035 otázek.** Zásoba připravených zadání je vyčerpaná, další země
    (Indonésie, Norsko, Filipíny…) potřebují nejdřív napsat `irony_prompt`.

- **2026-09-21 — Saúdská Arábie 44/44 ilustrací. Jediná vadná otázka, ale tři pokusy: „contract" vyrobil nápis, sportovní dres pak DVAKRÁT LOGO VÝROBCE.**
  Žádný podpis v rozích (poprvé od začátku série). Rizikové otázky o písmu prošly — nabatejské
  kameny nesou jen geometrické a oblé rýhy.
  - **`sa-q-al-nassr`: „a contract lying on a table with its pages face down" → čitelné „CONTRACT".**
    Slovo si nápis vynutilo i přes „face down". Nahrazeno „a single golden fountain pen lying
    alone on a bare wooden table".
  - **NOVÝ TYP VADY: logo obchodní značky.** Dres vyšel s fajfkou (Nike), po přeposlání
    s kočkou (Puma) — ačkoli zadání mělo „no crest or marking of any kind". Model má fotbalový
    dres pevně spojený s logem výrobce. Třetí verze zachráněna **záplatou**: pruhy dresu jsou
    svislé, takže místo loga překryl kousek téhož pruhu o 72 px níž se změkčenými okraji
    (skript `zaplata.js` ve scratchpadu; malá záplata nechá na okraji konečky loga, musí logo
    přesahovat). **U budoucích dresů hlídat logo výrobce stejně jako podpis.**

- **2026-09-21 — Portugalsko 42/42 ilustrací. 5 vad ze 42: dvakrát text z POPISU ÚČELU nebo typu ulice, třikrát podpis.**
  - **`pt-a-eu-vstup`: „a bridge under construction with new funding" → pytel s čitelným
    „NEW FUNDS".** Další případ pasti „slovo o účelu se propíše jako nápis". Nově „cranes and
    plain stacked building materials" — čisté napoprvé.
  - **`pt-a-diaspora`: „a foreign city street" → obchody s cedulemi pseudopísma.** Obchodní ulice
    si o cedule řekne sama (jako Lvov). Obě rodiny přesunuty do dvorků s holými zdmi.
  - **Podpisy:** Vasco da Gama, ovos moles a `pt-t-vinho-porto` — ten dokonce jako vodoznak
    „@…" a podruhé i po přeposlání. **Oříznut** (horních 715 řádků, vycentrovaně, zpět na
    1344×768) místo třetího placeného pokusu. **Past při ořezu: `sharp(soubor)` drží soubor
    otevřený a zápis na stejné místo spadne na „UNKNOWN: open"** — načíst nejdřív
    `fs.readFileSync` do bufferu a vypnout `sharp.cache(false)`.
  - **Prošlo, ač hrozilo:** sloup na Cabo da Roca, šály Benfica/Porto, mikrofony u Mourinha,
    Pessoovy heteronymy. Tabulka u Benfiky vyšla prázdná (jen linky), bez čísel i písmen.

- **2026-09-21 — Pákistán 42/42 ilustrací. 4 vady ze 42; náklaďák potřeboval tři pokusy, protože ZADNÍ ČÁST vozu si řekne o SPZ.**
  Všechny rizikové otázky o písmu (kaligrafie, psaní zprava doleva, truck art s verši) prošly
  napoprvé bez znaku — thajský postup „nedat scéně plochu na písmo" drží dál.
  - **`pk-k-malovane-nakladaky`: „back panel of a lorry" → čitelná SPZ „TRO-1999".** Druhý pokus
    s „malba pokračuje přes nárazník, jen obrázky a vzory" vyrobil SPZ znovu (číslice). Zákaz
    nepomohl, pomohlo **otočit vůz z boku** („seen exactly side-on"), kde značka není. Stejná
    lekce jako u tramvaje v Kanadě a skafandru v Rusku: po druhém nálezu se scéna otáčí.
  - **Podpisy:** `pk-q-rozdeleni`, `pk-k-delfin`, `pk-t-karachi-largest-city`. U vlaků přeposlání
    vyrobilo místo podpisu písmena na nárazníku lokomotivy; teprve třetí pokus čistý.
  - **Záměrné, ne vady:** pyramida a zikkurat na obzoru u Harappy (srovnání stáří) a vzdálené
    přístavní město u Islámábádu (Karáčí) — obojí je v zadání.

- **2026-09-21 — Malajsie 42/42 ilustrací. Vlajka selhala podruhé kvůli PALETĚ STYLU, ne popisu.**
  Kredit dobit, nový klíč v `.dev.vars` (nový formát `AQ.…`). Pět odložených malajsijských
  obrázků přegenerováno: sultanát (už bez „SPICES") a most Petronas čisté hned.
  - **Vlajka vyšla krémově-tyrkysová s osmicípou hvězdou, přestože zadání vypisovalo
    „red and white stripes" doslova.** Stylový recept (tlumená okrová a tyrkysová paleta) holou
    „red" přebil. Zabralo „deep brick red … the red clearly reading as red" + pořadí pruhů +
    poloha kantonu; přesný počet cípů („fourteen points") model stejně nedodrží, tak je v zadání
    „many-pointed". **Poučení: u vlajky nestačí barvy vyjmenovat, musí se pojmenovat odstín,
    který do palety sedí, a výslovně říct, že má být vidět.** Otazník nad kočkou („curious")
    zmizel s „watching quietly".
  - **Hráč vědomě ponechal dva sporné kusy:** pás kartiček s čmáranicemi u `my-q-nicol-david`
    a tahy připomínající písmo na malém plátně u `my-q-batik-my`. Při přegenerování je nenahrazovat.
  - Bez ilustrace zbývá 1 202 otázek. Další: Pákistán, Portugalsko, Saúdská Arábie, Dánsko
    (zadání hotová a po lintu).

- **2026-09-16 — NASAZENO: produkce i `master` na `0dfa574` (60 commitů od `cb04b3d`). Migrace žádné, obsah přes `db:sync`.**
  Ilustrace z 12.–13. 9., dobarvené dlaždice, výsledkové ilustrace, remíza a nepovinná jména
  v párty, registrace bez volby pásma, obnova PINu po chybném přihlášení, „Česko" a hlášky
  bez staženého rodu. Pořadí podle `docs/nasazeni.md`: obsah → `master` → kód.
  - **`db:sync --check` bez `--remote` kontroluje LOKÁLNÍ databázi**, ne produkci — snadno
    se přehlédne, protože výstup vypadá stejně. Produkce: `--check --remote` (0 přebytků).
  - **`npm run db:sync` jen vyrobí `data/d1-sync.sql`**; na produkci ho pošle až
    `wrangler d1 execute zemekviz --remote --file=data/d1-sync.sql`. Soubor: 150 INSERTů,
    žádný řádek začínající `DROP`/`DELETE`.
  - **Stav před i po stejný:** 1 člověk, 18 botů, 1 hra, 19 ratingů, 3 742 otázek.
    „Česká republika" v `country` 29 → 0, „Uhodls" v hláškách 0.
  - **`git fetch . vetev:master` odmítne, když je `master` vybraný v hlavní složce repa**
    („refusing to fetch into branch … checked out"). Pak `git -C <repo> merge --ff-only vetev`
    — ale jen po ověření, že tam `git status` nic nehlásí.
  - **Porovnání souborů z produkce přes `Invoke-WebRequest … .Content` v PowerShellu 5.1 lže**
    (dekóduje odpověď jako Latin-1, takže vyjde „neshoda"). Stáhnout `-OutFile` a porovnat
    `Get-FileHash` — `quiz.js`, `online.js` i `quiz.css` bajtově shodné.
  - **Ověřeno na ostré adrese:** nasazení `4afd4b14` je `Production / master / 0dfa574`,
    `/api/leaderboard` bez přihlášení 401, `CLAUDE.md` jen SPA fallback, rozcestník se všemi
    čtyřmi obrázky, start stahuje dva datové soubory, konzole čistá. **Neověřeno: registrace
    a duel v produkci** (náhrobek po smazání účtu) — lokálně to kryje `test:api`.
  - **Kontakt `ahoj@zemekviz.cz` pořád poštu nepřijímá** (viz 2026-09-11) a obnova PINu e-mail
    nedoručí — obojí čeká na doménu.

- **2026-09-15 — Po chybném přihlášení se pod hláškou nabízí „Obnovit PIN e-mailem"; „Zapomněl jsem PIN" → „Zapomenutý PIN?".**
  Hráč po špatném PINu obnovu nenašel — malý odkaz u pole PIN v tu chvíli nikdo nehledá.
  Odkaz `#zk-errforgot` stojí v `.zk-autherr` hned pod hláškou (jen u přihlášení) a obě cesty
  (`naObnovu`) předají do `renderForgot(msg, hotovo, nick)` už napsané jméno.
  - **„Zapomněl jsem PIN" porušovalo pravidlo o minulém čase s rodem** — appka pohlaví hráče
    nezná. Hlídá to nově `test:offline`.
  - **⚠ E-mail pořád NEDOCHÁZÍ:** `mail.js` bez domény a `RESEND_API_KEY` odkaz jen zaloguje
    (viz zápis 2026-08-25). Tlačítko vede na hotový tok, poslední článek chybí.

- **2026-09-15 — Registrace se na pásmo neptá: nový profil je vždy Dospělí, Puberťáky jde zapnout v Profilu.**
  Hráč měl volbu „Kdo bude hrát?" po vyřazení dětí (2026-09-10) za zbytečnou. Z tří možností
  (výchozí Dospělí / sloučit ligy / jen zmenšit) vybral výchozí Dospělí — pásma, ligy
  a žebříčky zůstávají, jen se nevolí při zakládání.
  - **Server se neměnil:** klient posílá `band: "dospeli"` výslovně, takže `register.js`
    dál vyžaduje známé pásmo a `test:api` platí beze změny. Změna pásma přes
    `PUT /api/auth/band` (Profil) zůstává.
  - **Zrušen komentář „pásmo se schválně NEPŘEDVYBÍRÁ"** — ten chránil dítě před zápisem
    mezi dospělé, a děti profil od 2026-09-10 nemají. Cena: třináctiletý dostane těžší
    otázky, dokud si v Profilu nepřepne; pod souhlasem to proto stojí jednou větou.
  - **Uvítání lobby přepsáno (Puberťáci, Dospělí):** „Tvoje pásmo je…" a „Hraješ proti
    dospělým. Puberťáci hrají zvlášť, takže není na koho svádět prohru" mluvily, jako by si
    hráč pásmo vybral, a nedávaly logiku. Nově „Hraješ v lize…", „Soupeři jsou taky…"
    + kde se pásmo přepíná (Profil). Dětské texty zůstaly kvůli starším účtům.
  - `test:offline` hlídá: žádný `zk-bands` v registraci, `band: "dospeli"` v payloadu,
    tlačítko nečeká na pásmo, a zmínku o Profilu. **Ověřeno mutací 5 z 5.** Past při psaní:
    první verze hledala doslova `band: "dospeli"`, kód ale má `var band = "dospeli"`
    a v payloadu `band: band` — test tedy padal na správném kódu.
  - Ověřeno v prohlížeči: „Nový profil" bez volby pásma, „Založit profil" se odemkne
    zaškrtnutím souhlasu, pod ním věta o puberťáckém pásmu.

- **2026-09-15 — Nastavení párty dostalo vzdušnost: odstupňované mezery místo jedné ploché.**
  Výtka hráče „boxy i texty jsou příliš nalepené na sebe". Naměřeno předtím 12–20 px mezi
  VŠEMI bloky a 8 px pod nadpisem karty. Nově (změřeno po úpravě na 1100×800): nadpis →
  karty **34**, karta ↔ karta **18**, karty → poznámka o fondu **30**, poznámka → „Jdeme na to"
  **12** (patří k sobě), odsazení karty 20/22, nadpis karty → obsah 16, řádky hráčů 14.
  - **Scoped na novou třídu `.qz-partysetup`**, protože `.qz-setup` a `.qz-setcard` používá
    i online část (15×) — sdílené pravidlo by jí mezery tiše změnilo.
  - Obrazovka se na 1100×800 pořád vejde bez scrollu (772 px). Pod 520 px je odsazení karty 16.

- **2026-09-15 — Délky párty: Rychlá 5, Klasik 8, Maraton 12 kol (bylo 3 / 5 / 8). Výchozí je Klasik = 8.**
  Přání hráče. Výchozí `S.totalRounds` se posunulo s Klasikem, jinak by nastavení otevřelo
  bez vybrané volby. **12 kol je víc než podlaha fondu (10 otázek na pásmo v každé zemi)**,
  takže u jedné země a úzkého pásma se otázky zopakují — `partyOpakovaniNote` to hlásí sama,
  počítá s `S.totalRounds`. Rozehrané hry si drží svůj uložený počet kol.
  - **⚠ ZADÁNO K DODĚLÁNÍ: podlaha fondu se zvedá z 10 na 12 otázek na zemi × pásmo**, aby
    ani Maraton nemusel opakovat. Stav 15. 9.: 29 kombinací pod 12, chybí 50 otázek (skoro
    vše dětské pásmo). `npm run validate` je vypisuje jako upozornění „pod 12 otázek", dokud
    nejsou dopsané. Postup: předávací protokol, fronta bod 0a.

- **2026-09-15 — Obrazovka v párty se otáčí JEN tlačítkem „Otoč obrazovku", a to jen na tabletu. Automatika i přepínač zrušeny.**
  Přání hráče: přepínač „Otáčet obrazovku k hráči" v nastavení nechtěl; chtěl malé tlačítko
  během hry, které otáčí jedním směrem. Rozhodl i tři otázky: **o 90° po směru hodinek**,
  **automatika podle strany hráče pryč** a **jen v párty**.
  - **Zmizelo:** `S.rotate`, `S.manualRot`, `SIDES`, `sideDeg`, pole `side` u hráčů i poklep
    na praporek hráče (praporek `.qz-pl` je teď `div`, ne `button`). Staré uložené hry `side`
    nesou dál, nic ho nečte.
  - **Nově `S.rot` (0/90/180/270) a `otocObrazovku()`** — tlačítko `.qz-rotbtn` v `.qz-subtop`.
    Otočení **drží přes změnu tahu** (`next()` ho nemění, jen přepočte zmenšení), vynuluje se
    při startu párty, obnově hry a vyhlášení.
  - **Tablet = `(pointer: coarse) and (min-width: 600px) and (min-height: 600px)`**, jinak
    `display: none`. Podmínka na VÝŠKU je nutná: telefon naležato má šířku ~844, takže by
    šířkou prošel. Na počítači tlačítko není, protože myš není `coarse`.
  - **`applyRotation` je nově na `resize`** (jen když je shell otočený) — tím padá otevřená
    položka z auditu 2026-09-04. Při 90° se hra zmenší (naměřeno `scale(0.7)` na 700×1000).
  - **`test:offline` 864 kontrol (+8)**: bez přepínače, bez automatiky, tlačítko v liště
    a napojené, kroky 90,180,270,0,90, `next()` nesahá na `S.rot`, CSS skryté mimo tablet.
    **Past při psaní: HTML komentář v šabloně `bezKomentaru` NEodstraní** (bere jen JS
    komentáře), takže poznámka se slovy „Otáčet obrazovku" shodila vlastní kontrolu.
    **Ověřeno mutací 8 z 8** (přepínač zpět, automatika, krok 180°, tlačítko mimo lištu,
    nenapojené, `next()` nuluje, CSS neskryté, media bez výšky), obnova bajtově shodná.
  - **Ověřeno v prohlížeči** na 700×1000 s dotykem: tlačítko vidět (36 px), sekvence otočení
    sedí, po změně tahu zůstává `rotate(90deg)`, nastavení přepínač nemá.

- **2026-09-15 — Párty při shodném skóre vyhlásí remízu, ne toho, kdo seděl první. A výsledkové obrazovky mají ilustrace.**
  - **Do teď vyhrál při shodě první v pořadí** — i při 0:0 dostal korunu a hlášku „Zeměkoule se
    dnes točí jen pro tebe!". `endCeremony()` teď při shodném nejvyšším skóre ukáže „Remíza!"
    a hlášku z nového fondu **`tie`** ve `fondy.json` (tři pásma jako `victory`). Pásmo hlášky je
    **nejmladší mezi remizujícími**, ať tón sedí i dítěti u stolu. Medaile se počítá jako počet
    hráčů s VYŠŠÍM skóre, takže stejné body = stejná medaile i u druhého a dalších míst.
  - **Jméno hráče v párty je NEPOVINNÉ.** Start dřív chtěl aspoň dvě vyplněná jména a řádky bez
    jména tiše vyřadil. Teď prázdné pole dostane „Hráč N" podle pořadí řádku (ukazuje to rovnou
    placeholder) a hraje každý řádek. Výchozí jména se neukládají mezi poslední jména
    (`VYCHOZI_JMENO` v `rememberNames`) a kolečko má číslo místo „H" (`inicial()`), jinak by se
    nepojmenovaní lišili jen barvou.
  - **Hlášky remízy nezačínají slovem „Remíza"** — stojí v nadpisu hned nad nimi a hlas je
    předříkává taky (`speakTTS("Remíza! " + vic)`).
  - **`fondy.json` NEJDE přepsat přes `JSON.stringify`** — round-trip s odsazením 2 mezery nesedí
    (ruční formátování jinde v souboru). Vkládá se textově a pojistka to hlídá.
  - **Sedm koncových rovných uvozovek `„${…}"` v `quiz.js` → `“`** (hláška u odpovědi, po vypršení
    času, vyhlášení, zprávy o pásmech). Audit konzistence je nechytal: čte data, ne šablony v kódu.
  - **Ilustrace na výsledku sóla/školy (`end-solo.jpg`) a vyhlášení párty (`end-party.jpg`)**, třída
    `.qz-endimg` s rámečkem jako dlaždice rozcestníku. Dlaždice kontinentů a režimů byly týž den
    dobarvené lokálně (`sharp`, sytost jen tam, kde barva už je — papír nežloutne; váha podle
    vzdálenosti pixelu od barvy papíru navzorkované z rohů, síla ~0,55 — takhle později
    i `auth-hero.jpg` na obrazovce Nový profil a všech 10 dlaždic témat `section-*.jpg`
    se silou 0,7 — hráči 0,4 nestačilo; dobarvuje se vždy z ORIGINÁLU v gitu, ne podruhé
    z už upraveného JPEGu); Evropa je nová
    z Gemini, přebarvením staré, protože „MUCH more saturated" v promptu dalo komiks.
  - **Past zaplacená znovu: `node -e` s regulárním výrazem v Bashi.** `\\$` v dvojitých uvozovkách
    výraz rozbilo a nahrazení hlásilo 0 nálezů. Skripty s regexy psát nástrojem Write.

- **2026-09-14 — Stažené tvary „Uhodls", „věděls" prošly kontrolou rodu; 11 hlášek přepsáno. Plus „Česko" všude a jedna nestabilní kontrola v `test:api`.**
  Nalezeno při převzetí na druhém počítači, ručním průchodem hry — ne nástrojem.
  - **Zápis z 2026-09-11 „419 → 0" nebyl úplný.** `audit-konzistence.js` hledal dvojici osoba +
    sloveso („Trefil jsi"), jenže stažený tvar nese obojí v jednom slově. Nová kontrola `stazeny`
    staví ze stejného seznamu sloves (`SLOVESA`) tvar s koncovým -s. **Ověřeno na datech:**
    před přepisem našla přesně 11, po něm 0; vlastní jména končící na -ls (Falls, Nils) nechytá,
    protože hledá jen slovesa ze seznamu. Přepis drží tón: „Uhodls" → „Trefa", „Zkusils to, ale
    netrefil" → „Pokus dobrý, trefa žádná", „poznals/věděls to" → „přesně on" / „sedí to".
  - **29 českých otázek mělo `country: "Česká republika"`, zbytek „Česko"** — v záhlaví otázky se
    to střídalo. Přišlo to z `import-cz-gemini.js`, opraveno i tam, ať to opakovaný import nevrátí.
    V prose zůstává „Česká republika" tam, kde je vlastní jméno („Charita Česká republika").
  - **`test:api`: „body z kola proti botovi se přičetly" padala v ~6 % běhů** (0,75¹⁰), protože
    `playAll` tipuje vždy A a při deseti minelách je skóre turnaje 0. Nově `playAll(…, spravne)`.
    Ověřeno mutací (špatný index → kontrola spadne se skórem 0), obnova bajtově shodná.
  - **Past při ověřování: v malém písmu prohlížeče vypadá „é" jako „ě".** Ze screenshotu jsem
    nahlásil překlep „Chodové Planě", v datech je správně „Plané". Text ověřuj z DOM/dat, ne okem.
  - **Při nasazení nutný `db:sync --remote`** — `country` i hlášky jsou v D1.

- **2026-09-13 — Nástroje na kontrolu ilustrací jsou NOVĚ V REPU (`scripts/ilustrace/`).
  Do teď ležely ve scratchpadu session, a to je past: při přechodu na jiný počítač
  by se ztratily i s celým postupem kontroly.**
  Šest skriptů, dohromady ~200 řádků, které za dva dny odbavily 22 zemí a bez kterých
  se ilustrace kontrolovat nedají. Přesunuto při přípravě předávky na druhý počítač.
  - **Cesty si dopočítají samy z umístění skriptu** (`path.resolve(__dirname, "..", "..")`),
    takže fungují na jakémkoli stroji a pod jakoukoli cestou k repu. Dřív měly natvrdo
    `C:/Users/Evzen/Desktop/kviz` i absolutní cestu na `sharp` — obojí pryč, `require("sharp")`
    si Node dohledá sám nahoru z `scripts/ilustrace/`.
  - **Výstup jde do `.ilustrace/` v kořeni repa a je GITIGNOROVANÝ.** Archy a výřezy jsou
    pracovní materiál ke kontrole očima, ne obsah appky — do nasazení nesmí a v historii
    by jen nafukovaly repo.
  - **`vyrez.js` bere souřadnice z příkazové řádky, ne z hlavičky skriptu.** Dřív se
    seznam míst editoval přímo v souboru, což znamenalo po každé kontrole upravovat
    nástroj. Nově `node scripts/ilustrace/vyrez.js id levý% horní% šířka% výška% [zoom]`.
  - **Zálohy vadných verzí (`vadne-zaloha-{cc}`) zůstávají mimo repo a přechodem se
    ztratí — a to je v pořádku:** jsou to vadné obrázky, `img/` je nemá, takže
    `submit --only` je prostě vygeneruje znovu.

- **2026-09-13 — Malajsie: 37/42 ilustrací. PRÁCE PŘERUŠENA — došel kredit Gemini API
  uprostřed opravné dávky. Pět vadných obrázků je odložených a čeká na dobití.**
  Zadání psaná v session (Sonnet 5), `lint-irony` 0 chyb. Z 42 obrázků bylo 37 čistých.
  - **CO ZBÝVÁ UDĚLAT (první věc po dobití kreditu na `ai.studio/projects`):**
    ```
    node scripts/batch-irony-images.js submit --only my-t-vlajka,my-q-malacky-sultanat,my-q-nicol-david,my-q-batik-my,my-k-petronas-most
    ```
    Opravená zadání jsou už v datech a po lintu. **Obrázky v `img/` schválně NEJSOU** —
    kdyby tam byly, `submit` by je přeskočil.
  - **Chybějící popis vlajky se vymstil potřetí (Německo, Bulharsko, teď Malajsie).**
    `my-t-vlajka` mělo zadání napsané v dřívějším sezení jen jako „a large striped flag"
    — model nakreslil krémovo-tyrkysový hadr o pěti pruzích, ačkoli otázka zní přímo
    „kolik pruhů má malajsijská vlajka" (odpověď 14). **Zadání, které se ptá na vlajku,
    musí barvy, počet i rozvržení vypsat doslova**; opravené zní „fourteen alternating
    red and white horizontal stripes with a dark blue rectangle in its upper corner
    carrying a yellow crescent moon and a yellow star with fourteen points".
  - **Slovo „spices" v podřízeném gagu vyrobilo čitelné „SPICES" na pytlích**
    (`my-q-malacky-sultanat`) — pátý případ v řadě (Švédsko, Švýcarsko, Řecko, Turecko,
    teď Malajsie) a druhý, kde vinu nese VEDLEJŠÍ gag, ne dominanta. Oprava: „bulging
    plain unmarked sacks and rolled bales".
  - **3 náhodné podpisy** (`my-q-nicol-david`, `my-q-batik-my`, `my-k-petronas-most`).
  - **Rizikové scény prošly napoprvé:** malované náklaďáky (past na verše na korbě —
    „every panel carrying only pictures and patterns and nothing else"), jawi (vitrína
    s pouzdrem na pero, všechny plochy prázdné), manglish (prkno s polštářkem),
    malajština bez rodů (vkládačka s jedním tvarem do všech otvorů) a tři koloniální
    fasády Malacky bez jediné cedule.
  - **Fond 3 742 otázek: bez ilustrace zbývá 1 207.** `validate` 0 chyb, `test:offline` 853.

- **2026-09-13 — Jižní Korea: 42/42 ilustrací. JEDINÁ vada ze 42 (2,4 %) — nejnižší podíl
  ze všech 22 zemí zpracovaných za poslední dva dny, a byl to náhodný podpis. Všechny
  TŘI otázky o písmu hangul i Tripitaka Koreana (81 258 desek s texty) prošly napoprvé.**
  Zadání psaná v session (Sonnet 5), `lint-irony` 0 chyb před odesláním.
  - **Potvrzení thajského postupu, tentokrát na nejtěžší možné sadě.** Korea má v jednom
    fondu čtyři otázky, které si o text říkají přímo: `kr-q-sejong` (král VYTVOŘIL písmo),
    `kr-q-hangul-jizni` (kdy bylo písmo ZVEŘEJNĚNO), `kr-k-hangul-vznik` (proč se dá
    rychle naučit) a `kr-q-tripitaka-koreana` (81 258 desek s buddhistickými TEXTY).
    **Ani jedna nevyrobila jediný znak, protože zadání předem neposkytlo plochu, kam
    by se znak vešel:** král podává rolníkovi jeden malý dřevěný klíč, zatímco truhla
    s tisíci pečetěmi zůstává zavřená; kniha je zavřená a sepnutá na polštáři; dvoje
    přesýpací hodiny (malé skoro hotové, obří pořád tekoucí); a desky stojí **HRANOU**,
    takže vidět jsou jen jejich úzké dřevěné konce, nikdy vyřezaná plocha.
  - **Stejně prošly i tři další rizikové otázky:** sedm rovin zdvořilosti (sedm úklonů
    různé hloubky), dvě soustavy číslovek (dva různé abakusy nad jedním košíkem jablek)
    a příjmení na prvním místě (rodinná fotka, kde prarodiče stojí VPŘEDU) — všechno
    bez jediného nápisu.
  - **Kontejnery v přístavu a zámky lásky na věži zůstaly holé** díky explicitnímu
    „in plain solid colours with no marking of any kind" a „every one of them plain
    and unmarked" — čtvrtá a pátá potvrzená aplikace kanadského pravidla.
  - **Jediná vada: podpis u `kr-q-getbol-suncheon`** (přílivové pláně), náhodný, spravilo
    přeposlání stejného zadání napoprvé.
  - **Falešný poplach ponechán:** čela desek Tripitaky nesou dekorativní květinové
    a souměrné motivy, které na první pohled vypadají jako znaky. Při zvětšení jde
    o čistý ornament — stejný typ nálezu jako maďarské rovnice a švédské notové osnovy.
  - **Fond 3 742 otázek: bez ilustrace zbývá 1 244.** `validate` 0 chyb, `test:offline` 853.

- **2026-09-13 — Izrael: 42/42 ilustrací. 5 vad ze 42 (12 %) + 1 selhané generování —
  a čtyři z pěti byly podpisy. Jediná textová vada vznikla z popisu ÚČELU rekvizity,
  ne z jejího jména.**
  Zadání psaná v session (Sonnet 5), `lint-irony` 0 chyb před odesláním.
  - **NOVÁ VARIANTA staré pasti: nestačí nejmenovat věc, nesmí se popsat ani její ÚČEL.**
    `il-q-mrtve-more` mělo v podřízeném výčtu „a marker post standing far up a distant
    cliff **showing where sea level would be**" — slovo „post" je neutrální, ale popis
    toho, CO ten sloupek ukazuje, vyrobil na obrázku čitelné „sea level" s šipkou.
    Oprava: účel z popisu úplně pryč, zůstal jen tvar („one horizontal blue band painted
    round it and nothing else on it"). Po opravě čisté. **Řadí se k řecké „extrémní zóně"
    na ciferníku — nepřímé pojmenování funkce je stejně nebezpečné jako přímé jméno.**
  - **4 podpisy** (`il-q-masada`, `il-k-stehovavi-ptaci`, `il-k-hebrejstina-ozivena`,
    `il-k-sabat-den-klidu`), všechny náhodné, všechny spravilo přeposlání stejného
    zadání napoprvé. Tři ze čtyř ležely v rohu, takže je arch rohů odhalil.
  - **1 selhané generování bez chyby** (`il-q-batsheva`, „bez výsledku") — stejný jev
    jako u bulharských delfínů a ukrajinského Ševčenka. Přeposlání stejného zadání
    prošlo napoprvé; není to vada zadání, ale výpadek na straně API.
  - **Rizikové scény prošly napoprvé:** hebrejské písmo zprava doleva (kniha se otevírá
    z pravé strany a VŠECHNY stránky jsou prázdné), svitky od Mrtvého moře (zůstaly
    svinuté v džbánech), vyhlášení státu (řečník zezadu, listy prázdnou stranou k nám),
    oživení hebrejštiny (ceremoniální pohár mezi otlučenými hrnky), vlajka (správně
    bílé pole, dva modré pruhy, Davidova hvězda) a šest trofejí Maccabi s prázdnými
    podstavci.
  - **Falešný poplach ponechán:** `il-q-hummus` má na pozadí pergamenu velmi bledé
    tvary připomínající písmo. Při zobrazované šířce 405 px jsou pod jedním pixelem —
    stejný typ nálezu jako `ca-k-imax-kino` a slovenský lišejník, přegenerovat se nevyplatí.
  - **Fond 3 742 otázek: bez ilustrace zbývá 1 286.** `validate` 0 chyb, `test:offline` 853.

- **2026-09-13 — Irsko: 42/42 ilustrací. 4 vady ze 42 (9,5 %) — a jedna z nich je NOVÝ
  TYP: obrázek popřel odpověď kvůli MÉMU VLASTNÍMU vedlejšímu gagu a kvůli jedinému
  slovu v řádku MOOD. Trojlístek vyšel jako ČTYŘLÍSTEK dvakrát po sobě.**
  Zadání psaná v session (Sonnet 5), `lint-irony` 0 chyb před odesláním.
  - **NOVÉ A DŮLEŽITÉ: vedlejší gag a slovo v MOOD dokážou přebít dominantu, i když
    je dominanta popsaná číslem.** `ie-k-jetelicek` (otázka zní „jaká rostlinka
    s TROJLÍSTKEM je symbolem Irska") mělo dominantu „a single bright green clover leaf
    with three perfect round lobes", ale v podřízených gagách stálo „one rare four-lobed
    leaf hiding at the edge" a řádek končil `MOOD: fresh, lucky.` Model nakreslil
    čtyřlístek. **Druhý pokus s „exactly three round lobes and no more" a s odstraněným
    čtyřlístkovým gagem selhal ÚPLNĚ STEJNĚ** — protože v MOOD pořád stálo „lucky",
    a „lucky clover" je pro model čtyřlístek.
    **Teprve přestavba scény podle pravidla „po druhém stejném nálezu se scéna otáčí,
    ne doplňuje" zabrala:** slovo `clover` i `lucky` ze zadání ZMIZELO úplně, list je
    popsaný jako „one small trefoil leaf made of exactly three heart-shaped leaflets
    joined at a single point, a trio and nothing more" a scéna dostala jiný důvod
    existence (svatý Patrik vysvětlující trojici davu). Vyšlo správně napoprvé.
    **Poučení obecně: řádek MOOD není dekorace — nese asociace stejně silně jako popis
    scény.** Je to druhá zaplacená lekce o MOOD po dlaždici Česka (2026-09-08), kde
    „dignified" v dešti vyrobilo mrzutého starce.
  - **Textová vada (1): `ie-t-halloween` mělo vepsané pseudopísmo přímo do TRÁVY**
    („IHGD-MEERS"), ne na žádný předmět. Zadání nic takového nezmiňovalo. Stejný typ
    jako thajský zlatý déšť — **prázdná plocha země je pro model taky plocha na podpis.**
  - **Nálepky na kufru si řekly o text** (`ie-a-joyce-nobel`): „a battered leather
    suitcase" → nálepky s čitelnými zkomolenými slovy. Oprava „a plain scuffed brown
    leather suitcase with nothing stuck to it anywhere, its sides bare" vyšla čistě.
    Řadí se k dresům, vývěskám a cedulkám: **co v realitě nálepky/nápisy NESE, musí
    být v zadání výslovně popsané jako holé.**
  - **1 podpis** (`ie-a-australie-trestanci`), a **oprava textové vady u Halloweenu
    i podpisu u trestanců vyrobila napoprvé DVA NOVÉ podpisy** — potvrzeno počtvrté
    v řadě (Slovensko, Nizozemsko, Řecko, teď Irsko). Třetí kolo už bylo čisté.
  - **Rizikové scény prošly napoprvé:** Book of Kells (jen zavřená kniha ve vitríně),
    mniši opisující antické texty (jen zavřené okované truhly), irština jako první
    úřední jazyk (dvě křesla, žádná písmena), pohraničí po brexitu (jen změna odstínu
    asfaltu, žádná cedule), Velkopáteční dohoda (prázdný pergamen s pečetěmi) a euro
    (mince jen s harfou a věncem hvězd).
  - **Fond 3 742 otázek: bez ilustrace zbývá 1 328.** `validate` 0 chyb, `test:offline` 853.

- **2026-09-13 — Turecko: 43/43 ilustrací. 5 vad ze 43 (11,6 %) — ČTYŘI z pěti byly
  náhodné podpisy, jediná textová vada vznikla ze slova ve VEDLEJŠÍM gagu, ne v dominantě.
  Mapa světa, tři jazykové otázky i bazar — všechno, co mělo selhat — prošlo čistě.**
  Zadání psaná v session (Sonnet 5), `lint-irony` 0 chyb před odesláním.
  - **Nejrizikovější scény prošly napoprvé, protože zadání předem nepřipustilo plochu
    pro text:** `tr-q-piri-reis` (mapa světa na gazelí kůži) — mapa si o popisky říká
    vždycky (past ze Slovenska), tady dostala jen obrysy pobřeží, loxodromy a větrnou
    růžici a zbytek kůže „completely blank"; `tr-q-pismenova-reforma` (arabské písmo →
    latinka) — tabule setřená dočista, psací náčiní se jen balí do bedny;
    `tr-q-samohlaskova-harmonie` — řada stejně červených matrjošek; `tr-q-aglutinace` —
    lokomotiva s nekonečnou řadou vagónů; `tr-q-konstantinopol-istanbul` — pošťák
    s úplně prázdnou obálkou; `tr-q-iznik-kachle` (reálné iznické kachle často nesou
    kaligrafii) — „swirling cobalt tulips, carnations and vine curls **and nothing else
    at all**"; `tr-k-velky-bazar` — „every storefront front completely plain and blank
    above the doorway".
  - **Jediná textová vada přišla z VEDLEJŠÍHO gagu, ne z dominanty.** `tr-k-simit` mělo
    v podřízeném výčtu „a ferry queue behind" → model postavil do pozadí budovu s čitelným
    nápisem „FERRRI TERMINAL". Dominanta (prodavač s tácem preclíků na hlavě) byla
    v pořádku. **Potvrzuje to italské poučení, že vedlejší rekvizita nese stejné riziko
    jako hlavní motiv** — a švédské, že stačí SLOVO pojmenovávající typ budovy. Oprava:
    „ferry queue" pryč, nahrazeno „a crowd of hurrying commuters passing behind him along
    a plain stone quayside". Po opravě čisté.
  - **4 podpisy z 43 (9 %) je nejvyšší podíl čistě podpisových vad od Slovenska.**
    `tr-q-hagia-sofie`, `tr-q-pismenova-reforma` (monogram vedle bedny s pery),
    `tr-k-balony-kappadokie` (vepsaný do skály) a `tr-q-bospor`. Všechny spravilo
    přeposlání stejného zadání napoprvé. **Dva z nich by arch dolních rohů sám o sobě
    našel, dva ne** — u reformy i balonů ležely nad spodní hranou uvnitř scény, takže
    je odhalil až zvětšený výřez podezřelého místa z přehledového archu.
  - **Vlajka vyšla správně napoprvé** (bílý půlměsíc otevřený doprava a hvězda za jeho
    hroty na sytě červeném poli) díky explicitnímu popisu — poučení z Bulharska drží
    už potřetí v řadě.
  - **Fond 3 742 otázek: bez ilustrace zbývá 1 370.** `validate` 0 chyb, `test:offline` 853.

- **2026-09-13 — Thajsko: 45/45 ilustrací. Jen 3 vady ze 45 (6,7 %) — a POPRVÉ neselhala
  ANI JEDNA ze čtyř nejrizikovějších otázek, přestože všechny čtyři jsou o písmu nebo
  číslech. Poučení z Rumunska („scéna nesmí obsahovat plochu, která by text nesla")
  zabralo napoprvé.**
  Zadání psaná v session (Sonnet 5), `lint-irony` 0 chyb před odesláním.
  - **Čtyři otázky, které by podle dosavadní zkušenosti musely selhat, prošly čistě,
    protože zadání symbol vůbec nepřipustilo:** `th-q-thajske-pismo` (král vytvořil
    písmo) → pilíř je ještě ZCELA PRÁZDNÝ a dláto se teprve zvedá k první ráně;
    `th-q-thajska-abeceda` (44 souhlásek) → police se 44 hliněnými figurkami zvířat,
    protože thajská abeceda se tak opravdu učí; `th-q-jmeno-bangkoku` (nejdelší jméno
    světa, 168 písmen) → nekonečný svitek rozvinutý až na ulici, ale úplně prázdný,
    vtip nese délka; `th-q-tony` (pět tónů) → pět barevných stuh zvuku z otevřených úst.
    **Je to potvrzení, že fakt o písmu se dá ilustrovat bez jediného písmene — jen
    to musí být v zadání vymyšlené předem, ne opravované potom.**
  - **Tabule/displej se nesmí do scény dostat vůbec.** `th-q-comaneci` v Rumunsku
    ukázalo, že displej si nápis vynutí i s prázdným popisem; u Thajska proto žádná
    otázka žádnou tabuli neměla a text se neobjevil ani jednou.
  - **Vada, která se zopakovala potřetí (Kanada, Slovensko, teď Thajsko): DRES.**
    `th-q-buakaw` mělo „red shorts" a model na pas dokreslil bílý panel s pseudonápisem —
    reálné muay thai trenýrky jméno tělocvičny nesou, takže si o něj scéna řekla sama.
    Oprava explicitním „the wide waistband one continuous strip of red with no panel,
    patch, badge or trim sewn onto it anywhere" panel NEODSTRANILA, ale nechala ho
    **úplně prázdný** — a to stačí. **Prázdná plocha je přijatelný výsledek, nemusí se
    honit její zmizení.**
  - **2 podpisy, oba na nečekaném místě, ani jeden v rohu obrázku podle archu:**
    `th-q-smaragdovy-buddha` měl podpis na podlaze vpravo dole (arch rohů ho ukázal)
    a `th-t-narodni-kvetina` vymyšlený popisek napsaný přímo do hlíny pod stromem.
    Obojí spravilo přeposlání stejného zadání.
  - **Vlajka vyšla správně napoprvé** (`th-k-vlajka`, pět pruhů červená/bílá/modrá/
    bílá/červená) díky explicitnímu výpisu barev i pořadí — poučení z Bulharska drží.
  - **Fond 3 742 otázek: bez ilustrace zbývá 1 413.** `validate` 0 chyb, `test:offline` 853.

- **2026-09-13 — Rumunsko: 46/46 ilustrací. 6 vad ze 46 (13 %) — dvě textové, jedna
  písmová, jedna VKUSOVÁ (skácená socha se četla jako lidské tělo), jedna RIZIKOVÁ
  (značka připomínající hákový kříž) a jeden podpis. Poprvé byla vada jinde než
  v textu nebo podpisu.**
  Zadání psaná v session (Sonnet 5), `lint-irony` 0 chyb před odesláním i po opravách.
  - **NOVÉ: vada nemusí být technická, ale VKUSOVÁ — a tu žádná kontrola nechytí.**
    `ro-q-revoluce` (otázka o revoluci zakončené popravou) dostalo podle zadání
    „a toppled bronze statue lies broken on a city square" — a model to vykreslil jako
    realistické lidské tělo ležící na dlažbě. Technicky přesně podle zadání, `lint-irony`
    bez nálezu, žádný text ani podpis. **U citlivého tématu nestačí napsat „not graphic";
    scéna nesmí obsahovat ležící lidskou figuru vůbec.** Oprava: prázdný podstavec, na
    němž zbyly jen dvě ulomené bronzové boty, dav s vlajkami s vystřiženým znakem.
    Vyšlo čistě napoprvé a gag je navíc silnější než původní.
  - **NOVÉ: „weathered Roman tool marks on its walls" vyrobilo na oblouku jednu značku
    připomínající hákový kříž** (`ro-a-rosia-montana`). Obecné „stopy nástrojů" si model
    vyplní libovolným geometrickým znakem. Oprava: popsat je jako TVAR, ne jako „značky" —
    „ridged with even parallel chisel grooves left by Roman picks". Po opravě čisté.
  - **Slovo pojmenovávající ÚČEL objektu si řeklo o nápis, počtvrté v řadě** (Švédsko,
    Švýcarsko, Řecko, teď Rumunsko). `ro-q-bran` mělo „a customs toll gate" → na budce
    čitelné „CUSTOMS"; `ro-q-comaneci` mělo „a scoreboard" → čitelné „STIZERAD".
    U brány stačilo slovo vypustit (závora + váha, bez budky); **tabule se musela
    zrušit úplně** — displej s čísly a jmény si nápis vynutí vždycky. Fakt o desítce
    ilustruje nově řada rozhodčích se zdviženýma rukama, tedy bez jediné číslice.
  - **„Ornate script too stylized to read clearly" selhalo i potřetí** (po Bulharsku
    a Ukrajině) — `ro-q-azbuka` mělo písaře opisujícího z jednoho písma do druhého
    a vyšlo z toho čitelné pseudopísmo. **Definitivní závěr: jakmile je ve scéně akt
    psaní nebo popsaná plocha, text přijde bez ohledu na formulaci.** Oprava odstranila
    psaní úplně: ruce ZAVÍRAJÍ starý okovaný svazek a sahají po novém, oba zavřené,
    žádná stránka není vidět. Čisté napoprvé.
  - **Podpis (1): `ro-a-palac-demolice` měl vymyšlený rukopisný podpis NA RADLICI
    buldozeru, ne v rohu.** Arch dolních rohů ho proto minul — našel se až na zvětšeném
    výřezu spodní třetiny. **Poučení: podpis nemusí ležet v rohu; stroj s velkou hladkou
    plochou je druhé oblíbené místo.** Spravilo přeposlání stejného zadání.
  - **Sporné, ponecháno:** hradby Branu (`ro-q-bran`) nesou při 8× zvětšení drobné
    čmáranice připomínající písmena, vysoké ~2 px v originále (tedy pod 1 px na
    zobrazované šířce 405 px). Stejný typ nálezu jako `ca-k-imax-kino` — přegenerovat
    kvůli tomu celý obrázek se nevyplatí.
  - **Fond 3 742 otázek: bez ilustrace zbývá 1 458.** `validate` 0 chyb, `test:offline` 853.

- **2026-09-13 — Ukrajina: 47/47 ilustrací. 4 vady z 47 (9 %) — a POPRVÉ ŽÁDNÝ PODPIS,
  jen textové/vlajkové vady. Všechny 4 opravilo jedno přeposlání (jen Ševčenko potřeboval
  ještě druhé kolo kvůli selhanému generování, ne kvůli vadě).**
  Zadání psaná v session (Sonnet 5), `lint-irony` 0 chyb před odesláním.
  - **Konkrétní typ ulice s obchody si řekl o cedule, i když zadání cedule vůbec
    nezmiňovalo** — stejný mechanismus jako u Nizozemska (coffee shop) a Německa
    (espresso bar). `ua-q-lvov` mělo jen „ornate medieval and Habsburg-era buildings…
    café tables on the cobblestones" → model dokreslil na fasády čitelné cedule
    obchodů. Oprava: explicitní „every storefront front completely plain and blank
    above the doorway".
  - **Obecné „a national flag" bez barev vyrobilo špatnou vlajku DVAKRÁT.**
    `ua-q-andrij-sevcenko` (jeden hráč, jedna vlajka) dostal tyrkysovo-bílou vlajku
    místo modro-žluté; `ua-t-euro2012` (dav, dvě vlajky Ukrajina+Polsko) dostal dvě
    zcela jiné abstraktní vlajky. Oprava obojí: barvy vypsat explicitně po plochách
    („a flag with a blue top half and yellow bottom half"), u dvou vlajek navíc
    rozdělit dav na poloviny se sadou barev pro každou.
  - **Trofeje si řekly o cedulku stejně jako v Řecku** (`ua-t-eurovize`) — oprava
    „each standing on a plain round base with no plaque or marking of any kind".
  - **Fond 3 742 otázek: bez ilustrace zbývá 1 504.** `validate` 0 chyb, `test:offline` 853.

- **2026-09-13 — Zadání pro Rumunsko (46) napsána, zkontrolována a odeslána.**
  Psáno Sonnetem 5 v session. Extrémně citlivá témata psaná symbolicky/nezobrazivě:
  Vlad Țepeš (jen prázdný kůl v lese, žádné násilí), Elie Wiesel (kniha a svíčka,
  žádné zobrazení holokaustu), revoluce 1989 (skácená socha a vlajka s vystřiženým
  znakem — skutečný historický detail — místo zobrazení popravy), demolice pro
  Ceaușescův palác (jen důsledek, ne diktátor). Cyrilice u rumunštiny (než přešla na
  latinku) řešena stejně jako u Bulharska/Ukrajiny — abstraktní nečitelné symboly.

- **2026-09-13 — Španělsko: 62/62 ilustrací. Jen 3 vady z 62 (5 %) — nejnižší podíl
  za celou noc — ale ŽÁDNÁ nebyla textová ani vlajková, všechny podpisy. Jeden obrázek
  (`es-a-vinice`) potřeboval ČTYŘI generování a nakonec i ořez.**
  Zadání psaná dřív (Sonnet 5), `lint-irony` 0 chyb. Vzorek za noc potvrzuje, že
  poučení z předchozích zemí (přesné barvy/orientace vlajky, žádné „ornate script",
  slovo nepojmenovávat účel věci) fungují — Španělsko mělo `es-q-paella` s regionální
  vlajkou (Valencie, správně jiná než národní — to je fakticky správně, otázka je
  o paelle jako REGIONÁLNÍM jídle) a čtyři vlaječky jazyků jako čistě abstraktní
  symboly (slunce, ozubená kola) bez jediného písmene.
  - **`es-a-vinice` je nový rekord v počtu pokusů kvůli podpisu.** Čtyři po sobě
    jdoucí generování (stejné zadání beze změny) vrátila čtyři RŮZNÉ vymyšlené podpisy
    na čtyřech různých místech scény — teprve ořez (` sharp extract` horních ~85 %
    plochy + zvětšení zpět na 1344×768) obrázek zachránil, aniž by se muselo znovu
    platit za další generování. **Poučení: když čtvrté přeposlání pořád vrací podpis,
    ořez je rychlejší a levnější než pátý pokus** — funguje to spolehlivě, pokud
    podpis leží blízko okraje (zde v pravém dolním rohu, ořezána byla jen prázdná
    sopečná půda, ne nic z kompozice).
  - **2 další podpisy** (`es-q-nadal`, `es-a-ceuta-melilla`) opraveny běžným
    přeposláním napoprvé.
  - **Fond 3 742 otázek: bez ilustrace zbývá 1 551.** `validate` 0 chyb, `test:offline` 853.

- **2026-09-13 — Zadání pro Ukrajinu (47) odeslána** (napsána a zkontrolována dřív,
  `lint-irony` 0 chyb). Citlivá témata (Holodomor, mumifikovaní mniši) psaná čistě
  symbolicky/nezobrazivě — viz zápis u odeslání zadání výš.

- **2026-09-13 — Bulharsko: 52/52 ilustrací. 9 vad z 52 (17 %) + 1 selhané generování —
  poprvé se objevila ŠPATNÁ NÁRODNÍ VLAJKA místo textu jako hlavní typ vady (3×), a jedna
  otázka (shopska) potřebovala ČTYŘI pokusy.**
  Zadání psaná v session (Sonnet 5), `lint-irony` 0 chyb před odesláním.
  - **Obecný popis „a tiny flag in its home country's colors" bez konkrétních barev
    vyrobil ŠVÝCARSKOU vlajku** (`bg-q-jogurt`) a **bez určení orientace pruhů
    ITALSKOU/RAKOUSKOU vlajku** (`bg-q-shopska`, dvakrát — druhý pokus s „white,
    green and red stripes" bez slova „horizontal" vyšel jako svislý italský trikolor).
    Model si obecné zadání vyplní podle vlastní asociace, ne podle skutečné země otázky.
    **`bg-q-stoickov` dostal švýcarskou vlaječku v davu, aniž by ji zadání vůbec
    zmiňovalo** — čistá halucinace, opraveno nahrazením za neutrální oranžovou cedulku
    rohového praporku.
  - **Shopska nakonec vyřešena AŽ přestavbou scény bez vlajky vůbec** — po dvou
    neúspěšných pokusech s explicitním popisem barev/orientace (3. pokus: chyběla
    červená úplně) čtvrtý pokus nechal barvy nést přímo SALÁTEM (vrstva zelené
    petrželky/bílého sýra/červených rajčat), ne oddělenou vlaječkou. Vyšlo čistě,
    i když pořadí zelená/bílá je prohozené oproti skutečné vlajce — vtip (náhodná
    shoda barev) funguje i tak. **Poučení pro příště: když fakt vyžaduje PŘESNÉ
    národní barvy, nespoléhat na vlaječku jako rekvizitu — nechat barvy nést něčím,
    co už ve scéně je z jiného důvodu.**
  - **`gr`/`ch` poučení o písmenech platí i pro KURZIVU, ne jen tiskací písmena.**
    `bg-q-cyrilice` s „elegant flowing script too ornate to read clearly" vyrobilo
    ČITELNÁ (byť nesmyslná) kurzívní slova na pergamenu — formulace „ornate script"
    sama o sobě nestačí jako záruka nečitelnosti. Opraveno úplnou změnou scény:
    sochař tvaruje abstraktní hliněné destičky s geometrickým vzorem místo psaní
    na pergamen — žádná scéna nablízko připomínající psací proces.
  - **`bg-k-banica-napln` dostalo čitelný (zkomolený) štítek na sklenici jogurtu**,
    ačkoli zadání štítek vůbec nezmiňovalo — oprava „a jar with a plain unlabeled lid".
  - **1 obrázek selhal při generování bez chyby** (`bg-k-black-sea-dolphins`,
    „bez výsledku") — přeposláno stejné zadání, prošlo napoprvé.
  - **2 podpisy** (`bg-a-kostadinova`, `bg-t-tsarevets-fortress-lights`).
  - **Fond 3 742 otázek: bez ilustrace zbývá 1 613.** `validate` 0 chyb, `test:offline` 853.

- **2026-09-13 — Zadání pro Španělsko (62) odeslána** (byla připravena a zkontrolována
  už dřív, `lint-irony` 0 chyb). Vzhledem k dnešnímu poučení o vlajkách u Bulharska:
  žádná španělská otázka nevyžaduje vlaječku jako rekvizitu s přesnými barvami, takže
  riziko je nízké.

- **2026-09-13 — Řecko: 53/53 ilustrací. 9 vad z 53 (17 %) — nejvyšší podíl dosud —
  ale jen 3 skutečně textové/vizuální, zbytek podpisy. Akropolis potřebovala TŘI pokusy.**
  Zadání psaná v session (Sonnet 5), `lint-irony` 0 chyb před odesláním.
  - **Slovo pojmenovávající KONKRÉTNÍ PŘEDMĚT (ne jen scénu) si řeklo o nápis potřetí
    za dvě noci, stejný mechanismus jako u Švýcarska.** `gr-q-maria-callas` mělo
    „An American passport… a Greek passport" → oba kryty dostaly čitelné (zkomolené)
    „PASSPORT". Oprava: slovo „passport" úplně pryč, nahrazeno „a small closed travel
    document…, its cover left completely blank".
  - **Slovo „odds board" (sázková tabule) vyrobilo čitelné „BOOKGMAKRS/ODDS".**
    `gr-q-euro-2004` přestavěno na analogový budík MÍSTO tabule — ale i tak si druhý
    pokus řekl o popisek „EXTREME ZONE", protože zadání použilo slovo „extreme zone"
    jako POPIS polohy ručičky. **Teprve třetí verze („its face completely blank and
    unmarked except for plain evenly spaced tick lines") prošla čistě.** Poučení:
    i nepřímé pojmenování stavu (ódy → „extrémní zóna") dokáže vyvolat popisek, ne
    jen přímé jméno předmětu.
  - **Zadání se má vyhýbat konkrétním písmenům, i když je fakt PŘÍMO o abecedě.**
    `gr-q-abeceda` (nejstarší abeceda se soustavným zápisem samohlásek) mělo „colorful
    vowel-shaped sound bubbles" → model nakreslil čitelná písmena A, E, I, O, U jako
    bubliny. Oprava: „abstract sound-wave ribbons" bez zmínky o tvaru písmen — funguje,
    protože fakt o abecedě lze ilustrovat i BEZ zobrazení konkrétních písmen.
  - **Vizuální (ne textová) chyba: vlajka u `gr-q-valka-za-nezavislost` nevypadala
    jako řecká** (jen modrý čtverec s bílým křížem, žádné pruhy) — obecné „blue and
    white flag" nestačí, když je otázka přímo o TÉ vlajce. Popsáno explicitně
    („alternating blue and white horizontal stripes and a white cross in its corner").
  - **5 podpisů** (`gr-q-atheny-1896`, `gr-k-more`, `gr-t-kolos-rhodu`, a `gr-q-akropolis`
    DVAKRÁT — po prvním přeposlání nový podpis jinde ve scéně, čistý až třetí pokus).
    Stejný vzorec jako slovenská železnice, nizozemský Sinterklaas a švýcarské Lugano —
    čtvrtý případ v řadě, kde jedna oprava vyrobí novou náhodnou vadu.
  - **Fond 3 742 otázek: bez ilustrace zbývá 1 665.** `validate` 0 chyb, `test:offline` 853.

- **2026-09-13 — Zadání pro Bulharsko (52) napsána, zkontrolována a odeslána.**
  Psáno Sonnetem 5 v session, `lint-irony` 0 chyb. Citlivá témata (osmanská nadvláda
  482 let, rusko-turecká válka, revolucionář Vasil Levski, medvědi tančící na řetězu
  před přesunem do sanktuáře) psaná neutrálně/nezobrazivě. Cyrilice (otázka o vzniku
  písma) řešena stejně jako řecká abeceda — nečitelný „elegant flowing script", žádná
  konkrétní písmena v popisu.

- **2026-09-13 — Švýcarsko: 62/62 ilustrací. 7 vad z 62 (11 %) — čtyři textové, tři podpisy; Lugano potřebovalo TŘI pokusy, dvakrát kvůli textu a jednou kvůli podpisu.**
  Zadání psaná v session (Sonnet 5), `lint-irony` 0 chyb před odesláním.
  - **Slovo popisující KONKRÉTNÍ TYP PODNIKU si samo řeklo o nápis, počtvrté stejný
    mechanismus jako u Švédska/Nizozemska.** `ch-q-lugano` mělo „an Italian espresso
    bar's striped awning" → model dokreslil na markýzu „ESPRESSO BAR". Oprava: slovo
    „espresso bar" nahrazeno obecným „café awning" — po opravě prošlo čistě, ale
    obrázek pak ještě DVAKRÁT dostal náhodný podpis (viz níž), takže Lugano je
    učebnicový příklad dvou nezávislých vad v jedné otázce.
  - **„Export permit" v zadání (i s `left blank`) se propsalo jako čitelný nápis
    na deskách.** `ch-t-neutralita-zbrane` mělo „a stack of export permit folders,
    their covers left blank" → na deskách bylo přesto „EXPORT PERMIT". `left blank`
    tentokrát nestačilo, protože fráze pojmenovávala KONKRÉTNÍ ÚČEL desek — pomohla
    až úplná přestavba scény bez desek vůbec (jen ruce s olivovou ratolestí a puškou).
  - **Slovo „quartz" v popisu hodinek se propsalo přímo na ciferník** (`ch-a-quartz-kriz”):
    „A tiny, plain quartz watch" → čitelné (zkomolené) „QUARTZ" na číselníku. Stejná
    past jako u desek výš — když popis SÁM POJMENUJE, co věc je nebo dělá, model si
    myslí, že to má napsat. Oprava: slovo „quartz" úplně pryč z popisu hodinek
    (zůstalo jen v id/kategorii dat, ne v `irony_prompt`), navíc explicitní
    „its face left blank and unmarked".
  - **Mince s nápisem „1 franc" u `ch-t-schokoladentaler`** — „a silver franc coin"
    vyrobilo čitelný (zkomolený) nápis na minci. Oprava: mince popsané jako
    „left plain and unmarked", slovo „franc" pryč z popisu samotné mince.
  - **3 podpisy** (`ch-q-henri-dunant`, `ch-q-le-corbusier`, `ch-t-hodinky`) plus
    Lugano dvakrát navíc (po opravě textu nový podpis, po přeposlání ještě jeden,
    jinde ve scéně) — stejný vzorec jako u slovenské železnice a nizozemského
    Sinterklaase: oprava jedné vady umí náhodně vyrobit jinou.
  - **Sporné, ponechané:** drobný modrý ornament na ubrousku u `ch-k-raclette`
    (dekorativní kudrlinka, ne písmeno) a číslice na hřbetech knih u `ch-a-eugenics`
    (číslice jsou povolené).
  - **Fond 3 742 otázek: bez ilustrace zbývá 1 718.** `validate` 0 chyb, `test:offline` 853.

- **2026-09-12 — Nizozemsko: 63/63 ilustrací. 8 vad z 63 (13 %) — druhá nejvyšší dosud po Slovensku, tři nová poučení, žádné z ostatních zemí předtím nenastalo.**
  Zadání psaná v session (Sonnet 5), 60 z 63 nejdřív chybělo klíčová fráze „fills the
  frame" (viz zápis o zadáních výš) — po doplnění a dvou opravách tvaru jídla `lint-irony`
  0 chyb, teprve pak odesláno.
  - **NOVÉ: konkrétní slovo abstraktního pojmu ve scéně SAMO vyvolalo popisek, stejně
    jako konkrétní slovo instituce u Švédska.** `nl-q-vilem-oransky` mělo „a banner of
    independence" → model napsal na prapor čitelné „INDEPENDENCE". Oprava: prapor popsán
    jako „plain unmarked... its fabric completely blank", bez slova, které pojmenovává,
    co má nést. Platí to i pro abstrakta, ne jen pro fyzické objekty jako banka nebo hotel.
  - **NOVÉ: „dollop" (chomáč) u bílé omáčky se modelu čte jako tvar točené zmrzliny.**
    `nl-t-hranolky-majoneza` mělo „an enormous white dollop of mayonnaise" → vyšlo jako
    naprosto čitelná točená zmrzlina na hranolkách, ne majonéza — obrázek by popíral
    vlastní odpověď. Oprava nebyla o slově „mayonnaise", ale o TVARU: „a thick smear…
    squeezed messily… drooping down… in flat opaque ribbons" místo „dollop". Po opravě
    vyšlo čistě napoprvé — racek dokonce krade hranolek, gag navíc zdarma.
  - **NOVÉ: nápisová tabule (menu/ceník) uvnitř interiéru se vynořila, i když ji zadání
    vůbec nezmiňovalo.** `nl-a-coffeeshop-paradox` mělo jen „a cosy coffee shop's front
    door… welcoming customers inside" — model si do interiéru domyslel viditelnou
    nástěnnou tabuli s řádky textu, protože kavárna/coffee shop si o ceník řekne sama,
    podobně jako banka o vývěsku. Oprava: „past plain bare walls with no menu board or
    price list anywhere in sight" — explicitní zápor pomohl, i když obecné bary/kavárny
    ve zbytku fondu (Nizozemsko má hausbót i sýrový trh s klidnými interiéry) takový
    problém neměly — zjevně jde o konkrétní asociaci „coffee shop = ceník na zdi".
  - **Falešná vada, kterou zvětšení na 10× rozpustilo v šum:** bledý kruhový vodoznak
    a slovo připomínající razítko na `nl-k-van-gogh-slunecnice` byly REÁLNÉ (potvrzeny
    5× zvětšením) — ale u druhého podezřelého místa (fasáda Košic ve Slovensku, viz výš)
    stejné zvětšení naopak potvrdilo, že jde jen o šum. **Vyšší zvětšení rozhoduje oběma
    směry, ne jen k odhalení.**
  - **6 podpisů** (`nl-q-kinderdijk`, `nl-q-fristina`, `nl-q-delta-plan`, a `nl-q-sinterklaas`
    dokonce potřeboval TŘETÍ pokus — druhé přeposlání vrátilo nový podpis jinam, stejný
    vzorec jako u slovenské železnice). `nl-k-van-gogh-slunecnice` mělo podpis i vodoznak
    najednou — jedno přeposlání spravilo obojí.
  - **Fond 3 742 otázek: bez ilustrace zbývá 1 780.** `validate` 0 chyb, `test:offline` 853.

- **2026-09-12 — Slovensko: 66/66 ilustrací. 10 vad z 66 (15 %) — nejvyšší podíl ze všech zemí dosud, ale osm z deseti byly podpisy (náhodná vada), jen dvě byly textové.**
  Dokončeno na začátku session: obrázky byly z minulé session vygenerované, ale NEPROŠLY
  kontrolou očima (viz `docs/predani-ilustrace.md`). Kontrola udělala rozdíl — postup stejný
  jako u předchozích zemí: archy 3×3, arch dolních rohů, zvětšené výřezy podezřelých míst.
  - **Dvě textové vady, obě ze stejné příčiny jako u Švédska: KONKRÉTNÍ SLOVO v zadání
    popisuje předmět, který nápis v realitě nese.** `sk-q-sagan` mělo „three identical
    rainbow jerseys hanging proudly behind him like trophies" → model dokreslil na dresy
    čitelné „IUL/UCL" a barevnou nášivku; `sk-a-valka-usa` mělo „a large plain world map"
    → model přidal nesmyslná písmena nad Afriku, i když slovo „plain" tam bylo. Obecné
    přídavné jméno u mapy nestačilo — pomohlo až explicitní „no place names, no labels
    and no writing of any kind anywhere on it" a u dresů „completely blank and unmarked
    with no crest, no patch, no lettering of any kind". Oboje opraveno jedním přeposláním.
  - **Osm podpisů, a to je nejvíc, kolik jich kdy padlo v jedné dávce.** `sk-t-tajchy`,
    `sk-k-morena-spring`, `sk-q-fujara`, `sk-q-demanovska-jaskyna`, `sk-q-velka-morava`,
    `sk-q-snp`, `sk-k-ciernohronska-zeleznica`, `sk-t-modra-majolika` — všechny náhodné,
    scéna za ně nemohla. **`sk-k-ciernohronska-zeleznica` potřebovalo TŘI pokusy**: druhé
    přegenerování zbavilo obrázek prvního podpisu, ale vyrobilo nový, jinde ve scéně (tráva
    u fotbalistů místo rohu u lokomotivy) — potvrzuje to poučení z Německa, že zákaz podpisu
    v receptu riziko jen omezuje, nikdy nevynuluje.
  - **Sporné nálezy, ponechané:** drobné škrábance na dřevěném trámu u `sk-q-stur` (rukopis
    mnichů — nečitelné čmáranice, stejný typ jako u italského zápisníku), suk ve dřevě
    u `sk-q-stur` (druhá kontrola), lišejník na kamenném sloupu u `sk-t-stred-evropy`
    a fasáda domu u `sk-t-kosice-cathedral` — při 10× zvětšení se rozpadla na šum, ne na
    čitelná písmena, takže se ponechala beze změny.
  - **Fond 3 742 otázek: bez ilustrace zbývá 1 843.** `validate` 0 chyb, `test:offline` 853.

- **2026-09-12 — Zadání pro Nizozemsko (63) napsána, zkontrolována a odeslána; obrázky zatím negenerované.**
  Psáno Sonnetem 5 přímo v session (bez API), stejně jako u předchozích zemí. Tři reálné
  historické osoby v zadáních (Rembrandt, Van Gogh, Vermeer) i dvě citlivá témata druhé
  světové války (Anne Franková, Hladová zima) záměrně vynechávají portrét/tvář a stavějí
  scénu na symbolu — prázdný stojan na obraz, pootevřená knihovna se schodištěm, talíř
  s kaší — stejný princip jako Evita v Argentině.
  - **Past objevená při lintu: 60 z 63 zadání chybělo klíčové slovní spojení „fills the
    frame"/„dominates the frame".** Kontrola `DOMINANTA` v `lint-irony-prompts.js` na něj
    váže celé varování „nepojmenovaná dominanta" — psal jsem scény s jasným jedním hrdinou,
    ale bez doslovné fráze z receptu. Po doplnění do všech 60 zadání varování zmizelo.
    **Poučení: samotný popis jednoho jasného hrdiny nestačí, recept vyžaduje SLOVO, které
    si lint umí ohlídat** — jinak je kontrola slepá vůči scénám, které jsou kompozičně
    v pořádku, ale nepojmenované.
  - **Šest jídel dostalo varování na chybějící tvar** (gouda, slaneček ×2, tulipánová kaše,
    hranolky, poffertjes) — dopsán tvar přesným slovem ze seznamu (`round`, `shaped like`,
    `paste`, `cone-shaped`, `stick-shaped`). Po opravě `lint-irony` 0 vlastních varování.
  - **Odesláno `submit --cc nl`** (~$2), stav se zjišťuje přes `batch-irony-images.js status`.

- **2026-09-12 — Francie: 66/66 ilustrací. 4 vady z 65 generování (6 %), všechny podpisy — žádná textová vada, přestože zadání obsahuje dvě rizikové scény (tiskárna/noviny, kino).**
  Zadání psaná v předchozím sezení, teď jen odeslána a zkontrolována — stejný postup jako
  u ostatních zemí. Jedna otázka (`fr-t-tour`) měla obrázek už dřív, takže dávka poslala 65.
  - **4 podpisy, všechny náhodné, všechny spravilo přeposlání stejného zadání:**
    `fr-a-sireny` (holubi na střeše), `fr-t-lumiere` (kino s parním vlakem), `fr-t-sacre-coeur-
    montmartre` (malíři na schodech) a `fr-k-crepes-bretan` (utěrka s třásněmi u sporáku).
    Žádná scéna se nemusela přestavovat.
  - **Past nenastala tam, kde se čekala.** `fr-t-lumiere` (kino, promítací plátno) a
    `fr-q-versailles`/`fr-q-carcassonne` (cedule, plakáty) jsou přesně ten typ scény, který
    u jiných zemí vyráběl text — tady prošly čistě. Potvrzuje to, že past je pravděpodobnostní,
    ne jistá: i rizikový motiv projde bez vady, jen s nižší pravděpodobností.
  - **Fond 3 742 otázek: bez ilustrace zbývá 1 907.** `validate` 0 chyb, `test:offline` 853.

- **2026-09-12 — Švédsko: 67/67 ilustrací. 5 vad ze 67 (7,5 %) — tři textové, dva podpisy; obě textové vady vznikly ze SLOVA v zadání, ne ze scény samotné.**
  Dokončeno samostatně. Postup stejný jako u předchozích zemí: `lint-irony` 0 chyb, dávka, kontrola
  přes archy 3×3, arch dolních rohů, zvětšené výřezy podezřelých míst.
  - **Tři textové vady měly společnou příčinu: KONKRÉTNÍ SLOVO v zadání si řeklo o vývěsku,
    i když zbytek věty popisoval scénu jako prázdnou.** `se-t-stokholmsky-syndrom` mělo
    „bank's brick facade" → model dokreslil ceduli „BANK"; `se-a-alkohol-paradox` mělo
    „state liquor store" → cedule „STATE LIQUOR STORE"; `se-k-icehotel` mělo „glowing hotel"
    → nápis „HOTEL" vyrytý do ledu. **Zákaz textu na tom nic nezměnil — model kreslí to, co
    ten typ budovy v realitě MÁ, bez ohledu na obecné „no text" ve stylu.** Oprava ve všech
    třech: slovo, které pojmenovává objekt nesoucí popisek (banka, obchod, hotel), z promptu
    ÚPLNĚ ODSTRANIT a nahradit neutrálním popisem („plain brick building with a completely
    blank facade", „plain shuttered storefront with a completely blank sign board",
    „fortress-like structure" místo „hotel"). Stejný princip jako Kanadin autobus/tramvaj —
    tady ale poprvé u BUDOVY, ne u dopravního prostředku.
  - **Podpisy (2): `se-k-aurora` a `se-a-goteborska-pozar`, oba náhodné, oba spravilo
    přeposlání stejného zadání.** Žádná scéna se nemusela přestavovat.
  - **`se-q-abba` (drobné čmáranice na deskách) posouzeno jako abstraktní kresba desky,
    ne text — stejný typ nálezu jako notové osnovy a rovnice u jiných zemí.**
  - **Fond 3 742 otázek: bez ilustrace zbývá 1 972.** `validate` 0 chyb, `test:offline` 853.

- **2026-09-12 — Maďarsko: 74/74 ilustrací. Nejnižší podíl vad ze všech pěti zemí zpracovaných tuhle session — jen 3 z 74 (4 %), a všechny tři byly podpisy, žádná textová.**
  Dokončeno samostatně. Zadání pro Francii (66) napsána a zkontrolována souběžně s čekáním
  na dávku, obrázky zatím negenerované.
  - **Podpisy: Aggtelek (jeskyně), marcipánové muzeum, Hortobágyský most.** Všechny tři
    opraveny jedním přegenerováním stejného zadání — žádné z nich nepotřebovalo přepis
    scény. U mostu zůstala po opravě drobná abstraktní kresba (kolo/kompas bez písmen)
    v rohu — posouzeno jako neškodná dekorace, ne podpis, ponecháno.
  - **Rovnice na tabuli u „Marťanů" (čtyři maďarští vědci) jsou v pořádku** — matematický
    zápis s proměnnými (x, a, b) se nepočítá jako zakázaný text, stejně jako notové osnovy
    u Švédska nebo Adiny náčrty u Británie. Lint na to správně nereaguje.
  - **Fond 3 742 otázek: bez ilustrace zbývá 1 973** (bylo 2 113). `validate` 0 chyb,
    `test:offline` 853.

- **2026-09-12 — Británie: 75/75 ilustrací. 7 vad ze 74 (9,5 %) — čtyři textové, tři podpisy; poštovní schránka potřebovala TŘI pokusy, protože reálná britská schránka nese vývěsku i vyražený nápis, a model si je domýšlí i přes zákaz.**
  Dokončeno samostatně, zadání připravena souběžně s čekáním na předchozí dávky.
  - **Textové vady (4): u tří stačilo popsat předmět jako prázdný, u jedné to chtělo tři kola.**
    Sherlockova adresa měla na zdi čitelnou ceduli „FANS' NEW ADDITION" (mapa na zdi si o
    popisek řekla, i když zadání mluvilo jen o „starých mapách"); Tikka Masala měla na plechovce
    rajčatové polévky vymyšlenou značku a nápis; Turingovy popsané listy měly čitelné šifrové
    znaky (i když jde o kód, ne slova, lint i oko to hodnotí stejně — **libovolný text, i „in-universe"
    kód, je vada**). Všechny tři opraveny jedním popisem navíc („zcela prázdný", „bez popisku").
    **Poštovní schránka je jiný případ:** frázi „entirely plain and unmarked" model ignoroval a
    přidal vývěsku se svozovými časy (reálné schránky ji mají). Až explicitní „absolutely nothing
    pinned, printed or fixed to it anywhere" pomohlo — obecné přídavné jméno nestačí, když
    skutečný předmět tu součást prostě MÁ; musí se řct, že konkrétní věc (vývěska) chybí.
  - **Podpisy (3): dva náhodné (poslány znovu se stejným zadáním), jeden false positive.**
    Sherlockova adresa má čísla „221B" na dveřích — to je v pořádku a žádoucí, číslice nejsou
    v zákazu, jen písmena. Drobné svislé čárky v trávě u Hadriánova valu vypadaly na první pohled
    jako podpis, po zvětšení šlo o obyčejnou texturu trávy (stejný typ nálezu jako u vlajky Švédska).
  - **Fond 3 742 otázek: bez ilustrace zbývá 2 113** (bylo 2 187). `validate` 0 chyb,
    `test:offline` 853. Zadání pro Maďarsko (74) a Švédsko (67) napsána a zkontrolována
    souběžně, obrázky zatím negenerované.

- **2026-09-12 — Itálie: 81/81 ilustrací. Jeden obrázek (Giro d'Italia) potřeboval PĚT pokusů — past nebyla v zadání, ale v samotném NÁPADU (tiskařský stroj/noviny si o text řekne pořád dokola, ať se scéna upravuje jakkoli).**
  Práce pokračovala samostatně (bez uživatele) po předchozím zápisu — psaní zadání, `lint-irony`, dávka, kontrola, opravy. Zadání psal Sonnet 5, hráč u toho zvažoval, jestli je pro psaní zadání potřeba Opus — rozhodnuto zůstat na Sonnetu, kvalita byla dostatečná.
  - **6 vad z 81 (7,4 %) v první dávce:** dvě otázky si vynutily čitelný text i přes formulaci „illegible squiggles“ (Leonardova poznámka, noviny u Gira), jedna měla falešnou smlouvu s rukopisem (Lateránská smlouva), tři měly vymyšlený podpis (sjednocení Itálie, Jaderské moře, trulli). Opraveno stejným postupem jako u Německa — **text: přestavět scénu tak, aby předmět nemohl nést popisek** (zrcadlové technické náčrtky místo poznámkového sešitu, prázdný pergamen jen s pečetěmi místo psané smlouvy); **podpis: poslat totéž zadání znovu.**
  - **Giro d'Italia je učebnicový případ „po druhém nálezu se scéna PŘESTAVUJE, ne dolaďuje“ — tady to platilo doslova PĚTKRÁT:**
    1. Novinový svitek → cyklisté prorážejí díru v titulní straně: **čitelný odstavec textu** na stránce.
    2. Tiskařský lis (bez novin, jen stroj): **vymyšlená výrobní cedulka** na rámu stroje.
    3. Tiskařský lis + explicitní „no plaques or markings of any kind": **vyražené nesmyslné slovo** na dřevěném trámu — model si cedulku domyslel přesto.
    4. Stejné zadání znovu (náhodná vada, ne systém): **nový vymyšlený podpis** v rohu.
    5. **Teprve úplná výměna dominanty vyřešila problém**: hora zlatých mincí místo tiskařského stroje — cyklisté šplhají po svahu k novinářské čepici na vrcholu. Bez stroje a bez novin nebylo pro text kam se schovat. **Vedlejší detail „loose newspaper pages“ v prvním pokusu s mincemi ale PADL NA STEJNOU past** (stránky s viditelným sloupcovým rozvržením a rámečky na fotky — i bez čitelných písmen to oko čte jako „noviny s textem“), takže musel zmizet i ten. **Poučení nad rámec „tiskařský stroj/noviny si vždycky řekne o text": i VEDLEJŠÍ REKVIZITA se stejným tématem nese stejné riziko, ne jen dominanta.**
  - **Fond 3 742 otázek: bez ilustrace zbývá 2 187** (bylo 2 268). `validate` 0 chyb, `test:offline` 853.
  - Zadání pro Británii (74) a Maďarsko (74) napsána a zkontrolována (`lint-irony` 0 chyb) souběžně s čekáním na dávky — obrázky zatím nevygenerované.

- **2026-09-12 — Německo a Rakousko: 130/130 ilustrací. Zadání psaná v předchozím sezení, teď jen odesláno a zkontrolováno — 5 vad z 130 (3,8 %), jedna faktická (špatné vlajky), ne jen kosmetická.**
  Dokončení rozdělané práce z `docs/predani-ilustrace.md`. Postup stejný jako u Ruska/Kanady:
  `lint-irony` 0 chyb, `submit --only <130 id>` (dávka ~4 min), 130/130 uloženo, kontrola přes
  archy 3×3, arch dolních rohů, zvětšené výřezy podezřelých míst. Cena ~$4,4.
  - **Nový typ vady, který dosavadní seznam nekryl: obrázek popřel vlastní odpověď.**
    `de-q-zugspitze` (vrchol leží na hranici s Rakouskem) dostal švýcarskou a švédskou vlajku
    místo německé a rakouské — zadání říkalo jen „two small flags", model si domaloval, co ho
    napadlo. **Obecné „dvě vlajky" nestačí, když je otázka přímo o tom, KTERÉ dvě** — muselo se
    napsat barevné schéma obou vlajek výslovně (černo-červeno-zlatá / červeno-bílo-červená).
    Po opravě zadání čisté napoprvé.
  - **Podpis se objevil TŘIKRÁT ve 130 kusech, pokaždé jinde a jednou i PO přegenerování stejného
    zadání** (`de-t-schwarzwald` dostal při prvním přegenerování nový podpis „Bongiem" místo
    původního renderovacího artefaktu — vyžádalo si to ještě třetí pokus). Potvrzuje to zápis
    u Kanady: zákaz v receptu podpis omezuje, ne ruší.
  - **Jeden nález byl čistý renderovací artefakt** (`de-t-schwarzwald`, první verze) — bílý
    obdélník vyplavaný uprostřed oblohy, nesouvisí s textem ani podpisem. Přegenerování stejného
    zadání ho odstranilo (a nahradilo dočasně podpisem, viz výš).
  - **Falešný poplach:** drobné škrábance ve stylu dřevoryt/vousky u několika obrázků
    (`at-k-ticha-noc-oberndorf`, tráva u `at-k-vlajka`) vypadaly na první pohled jako písmena —
    po zvětšení šlo o obyčejnou texturu (paprsky světla, trsy trávy). Zvětšený výřez je tu
    jediný spolehlivý rozhodčí, přehledový arch 600 px na to nestačí.
  - **Fond 3 742 otázek: bez ilustrace zbývá 2 268** (bylo 2 398). Německo a Rakousko mají
    obrázek u všech svých otázek (`validate` 0 chyb, `test:offline` 853).

- **2026-09-12 — Kanada: 74/74 ilustrací. Sedm vad z 81 generování, a všechny čtyři textové si vyžádala SCÉNA, ne slabý zákaz.**
  Druhá velká dávka po Rusku, stejný postup: zadání psaná v session (za ně se neplatí), `lint-irony`,
  `submit --cc ca`, dávka ~9 minut, 74/74 uloženo, kontrola očima přes archy 3×3, arch dolních rohů
  a zvětšené výřezy deseti podezřelých míst. Cena celkem ~$2,75 (74 + 6 + 1 generování).
  - **Vadných 6 z 74 (8 %), tedy stejný podíl jako u Ruska**, ale jiné složení: čtyřikrát nápis,
    dvakrát podpis. Zákaz podpisu v receptu (od Ruska) tedy zabírá, ale ne stoprocentně.
  - **Text vždycky nesl PŘEDMĚT, který se bez popisku nekreslí:** cedule nad obchody v podzemním
    městě, cíl na čele tramvaje, bublina u krávy („N!“) a písmeno na kšiltovce sojky. Pomohlo až
    scénu přestavět tak, aby pro popisek nebylo místo — holé stěny nad výlohami, sojka bez čepice,
    kráva bez bubliny. **Obecně: co v reálu nese nápis (cedule, dres, bublina, výloha), se do zadání
    nesmí dostat jako věc, jen jako prázdná plocha — nebo se musí vynechat.**
  - **Tramvaj to vrátila i podruhé**, jen o kus výš (střešní cedule místo čela). Platí tedy pravidlo
    z Ruska i tady: po druhém stejném nálezu se scéna otáčí, ne doplňuje zákaz — nově je tramvaj
    vidět **zezadu**, kde cedule není. Napotřetí čistá.
  - **PAST V KONTROLE, a hlásí ji právem: `lint-irony` bere slova „written“ a „letter“ jako chybu
    i v ZÁPORU** („nothing written anywhere“, „no letter on it“). Není to planý poplach — model čte
    zákaz jako pozvánku a přesně tyhle dvě formulace vyrobily nápis. Správně je popsat plochu
    kladně: „smooth unmarked paintwork“, „every surface is plain and unmarked“.
  - **Podpis a razítko jsou náhodná vada, zadání za ně nemůže** (Capilano, bowling) — stačí poslat
    totéž zadání znovu. **Ořez by tu nepomohl:** obě značky ležely ~50 px nad spodní hranou, kdežto
    ořez ubírá 40 řádků; hodí se jen na podpis těsně u kraje.
  - **Výřez dvakrát zachránil obrázek, který v náhledu vypadal vadně:** Terry Fox protézu opravdu má
    (v archu splývá se stínem) a kečupové brambůrky jsou plátky, ne zmrzlina. Naopak bublina u krávy
    vypadala jako tři tečky a nese písmeno. **Z náhledu 600 px se to nepozná ani nahoru, ani dolů.**
  - **Sporné, ponecháno:** `ca-k-imax-kino` má u chlapce dva drobné znaky velké ~20 px (na papíře
    mimo scénu), nečitelné a ve zobrazované velikosti ~6 px. Přegenerovat kvůli tomu celý obrázek
    se nevyplatí; kdyby vadily, jde to kdykoli přes `--only`.

- **2026-09-11 — Ilustrace k otázkám jsou ZPĚT NA 16:9, šířka 1344 px (nativní výstup modelu). Čtverec z 2026-09-01 padá.**
  > **Doplněno týž den: šířka 1000 (níž) NEPROŠLA na iPadu na výšku.** Změřeno v okně 820×1180:
  > stránka je tam jednosloupcová a obrázek se kreslí na **770×440 bodů**, retina (iPady mají
  > vždy 2×) tedy chce ~1540 px. Tisícovka pokryje 65 %, staré 1200 px 78 %, nativních 1344 px
  > z modelu 87 % — víc model v 16:9 nedá. Naležato má iPad rozvržení notebooku (~405 bodů) a
  > stačí cokoli. **Ukládá se tedy bez zmenšování, 1344×768**; cena generování je stejná, platí se
  > jen místem — naměřeno 206–255 kB, průměr **222 kB** na kus (tisícovka měla 127), takže
  > zbylých ~2 600 ilustrací zabere ~580 MB. Úplně ostré by to na tabletu na výšku bylo jen se
  > stropem šířky obrázku ~670 bodů v pásmu 768–899 px — to je změna vzhledu, NEPROVEDENO.
  > Pět zkušebních obrázků (sedm generování — Němcová a Foglar šli dvakrát) přegenerováno
  > v 1344 (dávka ~5 min), všech pět čistých. Podezřelá „písmena“ na Čapkově rukávu byly při
  > zvětšení knoflíky — **pochybné místo zvětšit výřezem, ne odhadovat z celého obrázku**.
  Čtverec se volil kvůli prázdnu kolem obrázku, dokud rám lícoval s textovou kartou. Od 2026-09-06
  se rám po odpovědi smrskne PŘESNĚ na obrázek (`.qz-pic` v toku), takže pruhy zmizely při
  jakémkoli poměru — hráč to ukázal screenshotem. Čtverec by teď jen prodloužil pravý sloupec
  o ~170 px a „Další otázka“ by spadla pod spodní okraj notebooku. 16:9 navíc sedí na mobilní
  rám i na 1 133 hotových obrázků.
  - **Dávkový skript byl celou dobu na 16:9** (proto je české dávka široká), přepnutý byl jen
    okamžitý generátor. Teď jsou oba srovnané: `gen-irony-images.js` bere 16:9 (dlaždice `--ui`
    zůstávají čtverec), `batch-irony-images.js` má šířku 1000 místo 1200 a přepínač `--only id,id`
    pro zkušební vzorek. **Šířka 1000:** rám se kreslí na ~405 CSS px, retina chce ~810, a oproti
    1200 to ušetří zhruba třetinu místa v repu. Cena generování na šířce nezávisí.
  - **ZAMÍTNUTO: dvě ilustrace na jednom obrázku** (napůl levnější). Panel by měl ~770–860 px,
    na telefonu s DPR 3 je potřeba ~1030; stejný závěr jako 2026-08-15. K tomu řez mezi panely,
    prosakování scén a filtr, který shodí obě naráz. Úspora by byla ~1 000 Kč za celý fond.
  - **Klíče Gemini byly smazané a hráč vytvořil nový** do `.dev.vars` (gitignorovaný, v historii
    gitu klíč nikdy nebyl). Nový formát klíče nezačíná „AIza“ — skripty berou celý řádek.
  - **Zkušební dávka 5 obrázků (`submit --only`) prošla celou linkou:** dávka hotová za ~4 minuty,
    5/5 uloženo, 1000×571 px, průměr **127 kB** (dosud 165) — zbytek fondu tedy ~330 MB, ne 430.
    Tři obrázky čisté hned, dva měly TEXT:
    - **Bankovka (Němcová) si o písmena řekne sama, i když zadání chce „jen ornamenty“** — model
      dokreslil pseudonápisy („DENENA“, „CONINADT“). Nepomůže zákaz, pomůže **jiná scéna bez
      potištěné plochy**: nově dáma vystupující z prázdného portrétového rámu s košíkem hladkých
      papírků. Platí obecně: bankovky, mince, knihy, cedule, mapy s popisky do scény nepatří.
    - **Vymyšlený podpis v rohu (Foglar) je náhodná vada**, zadání za ni nemůže — stačí přegenerovat
      stejné zadání. Ořez by rozbil 16:9.
    - Po opravě oba čisté. Varování `lint-irony` „dlouhé (723 znaků)“ tu nevadilo.
  - **Obrázky se musí projít očima všechny** — písmena v obraze automaticky spolehlivě nepoznáš.
    U velké dávky přes přehledové archy po desítkách, vadné znovu přes `--only`.
  - **Pozor: `submit` otázku s existujícím `img/{id}.jpg` přeskočí** — před přegenerováním starý
    obrázek přesunout stranou (ne `--force`, ten dávkový skript nemá).
  - **Rusko, první velká dávka: 132 zadání psaných v session (za zadání se neplatí), dávka ~9 min,
    132/132 uloženo, průměr 231 kB, celkem 29,8 MB.** Kontrola očima vyřadila **10 ze 132 (~8 %)**:
    - **6× vymyšlený podpis malíře v dolním rohu — nejčastější vada vůbec.** Recept (`STYL` v obou
      generátorech) má nově „no artist signature, no monogram, no scribbled name in any corner“.
    - **2× pseudonápisy, které si vyžádala scéna, ne zákaz:** fronta úředníků nesoucích trofeje
      „rok po roce“ dostala do rukou cedulky s vymyšlenými letopočty (**časový průběh nekreslit
      přes popisky**) a stará továrna cedule nad dveřmi a skříňku s čísly.
    - **1× americká vlajka na skafandru sovětského kosmonauta** — model si „vintage spacesuit“
      spojuje s NASA. U skafandrů psát výslovně, jaký odznak má, a že vlajky nemá.
    - **1× dva andělé místo tří u ikony Trojice** — obrázek tak popíral odpověď. Počet, na kterém
      stojí fakt, psát výslovně („exactly three … one on the left, one in the middle…“).
    - Všech 10 posláno znovu přes `--only`; původní verze leží v zálohách ve scratchpadu.
      **Druhé kolo: 8 z 10 čistých hned.** Zákaz podpisu v receptu pomohl, ale ne stoprocentně —
      chrám Vasila Blaženého měl podpis znovu, a Gagarin dostal vedle rudé hvězdy zase nášivku
      s pruhovanou vlajkou (obecné „no flag patches“ nestačí; teprve „jediná ozdoba celého
      skafandru je rudá hvězda, zbytek hladká oranžová látka“). **Ani to nestačilo:** třetí pokus
      měl hvězdu na hrudi a americkou vlajku na RUKÁVU. Model má kosmonauta ve skafandru pevně
      spojeného s NASA — **zákaz nepomůže, pomůže skafandr vůbec neukázat** (loď s okénkem,
      z něj jen obličej v helmě a rukavice). Obecně: když model třikrát vrátí tutéž nechtěnou
      věc, přestaň ji zakazovat a přestav scénu tak, aby pro ni nebylo místo. Čtvrtý pokus
      (stříbrná kulatá loď, v okénku jen obličej a mávající rukavice) vyšel čistý napoprvé.
    - **Výsledek Ruska: 132/132 ilustrací, všechny prošly kontrolou očima.** Stálo to ~4,50 USD
      (132 + 10 + 1 + 1 generování).
    - **Podpis u kraje se dá ODŘÍZNOUT, ne zakrýt.** Záplata z papíru vedle byla dvakrát vidět
      jako světlý obdélník, protože podpis ležel na okraji stínu dlažby a záplata ho přetnula.
      Spolehlivé je vzít horních 728 řádků, oříznout stejně z obou stran (poměr 1344:768 = 7:4,
      ne přesně 16:9) a zvětšit zpět na 1344×768 — zvětšení 5,5 % není vidět a přijde se jen
      o pruh prázdné dlažby. Hodí se jen tehdy, když u kraje nestojí nic podstatného; jinak
      znovu vygenerovat.
  - **Jak se kontroluje, aby to bylo rychlé a nic neuteklo** (skripty ve scratchpadu, postup platí):
    1. **archy 3×3** (náhled 600 px + pořadí a id) — obsah, vtip, zjevné nápisy;
    2. **arch dolních rohů** všech obrázků vedle sebe — podpisy jsou vždycky v rohu a v celkovém
       náhledu se snadno přehlédnou;
    3. **výřez pochybného místa ve dvojnásobku** — „písmena“ bývají i knoflíky nebo reliéf (Čapek,
       Bolšoj), a naopak nášivka, která v náhledu vypadá jako proužek, je vlajka.

- **2026-09-11 — Obsahový dluh, body 4 a 5: žádná hláška už nemá minulý čas s rodem (419 → 0) a žádná správná odpověď nevyčnívá délkou (205 → 0).**
  - **Rod:** 166 dětských úvodů „Tys to věděl!“ / „Jé, tys to věděl!“ vyměněno střídavě za „Jupí, správně!“
    a „A je to tam!“ (zbytek věty beze změny); 253 dalších hlášek přepsáno ručně („sis spletl s…“ →
    „plete se s…“, „než sis tipnul“ → „než napovídá tvůj tip“, „Tenhle jsi měl v kapse“ → „Tahle byla
    v kapse“). **Oba úvody vypadly i z rotace v `scripts/diversify-kids-openers.js`** — jinak by je
    další běh vrátil. Zapisovač odmítal nové znění, které by samo neslo rod nebo začínalo malým písmenem.
  - **Délka:** 205 otázkám (615 distraktorů) prodlouženy distraktory na podobnou délku a konkrétnost —
    správná odpověď se nezkracovala. Zapisovač odmítal dávku, kde by odpověď pořád vyčnívala podle
    stejného kritéria jako audit, a hlídal i shodu s odpovědí, duplicitu a velké písmeno.
  - **Cestou dvě faktické chyby v datech:** `ph-k-zralok` měl v odpovědi, vysvětlení, `about`
    i `image_prompt` „žralok obrovský“, ačkoli butanding z Donsolu je **žralok velrybí** (hláška
    „největší ryba světa“ to celou dobu říkala správně) — opraveno ve všech čtyřech polích. A u
    `gb-q-lochness` byl distraktor „Nikdy nezamrzá ani v zimě“ **pravdivý**, takže otázka měla dvě
    správné odpovědi — nahrazen.
  - **Distraktor nesmí být pravda ani „skoro pravda“.** U prodlužování se to hlídat musí ručně:
    Belfastský mír nechán s rokem 1922 (Velkopáteční dohoda se jmenuje i Belfastská), u Kodeše
    vypadlo „první hráč z komunistického bloku“ (nešlo ověřit, že to neplatí), u Tchaj-wanu
    japonština (starší generace jí opravdu mluví).
  - **Nalezeno, NEOPRAVENO — k ověření:** `cz-k-vecernicek-hvezdicka` tvrdí, že pohádku uvádí
    „kreslená hvězdička“; znělku Večerníčku přitom uvádí kreslený chlapec v papírové čepici.
    A `pk-q-truckovi-umelci` je otázka o Malále Júsufzai — obsah sedí, jen id je zavádějící.
  - **Ověřeno:** audit konzistence `rod_k_hraci` 0, `odpoved_vycniva_delkou` 0 a ostatní kontroly
    možností a typografie 0; `validate` 0 chyb, `lint-facts` 9 (beze změny), `test:offline` 853,
    mapa konfliktů přestavěná (503 dvojic). **Při nasazení nutný `db:sync --remote`.**

- **2026-09-11 — NASAZENO: 13+, právní stránky, opravy obsahu a výběr bez konfliktů. Kontakt `ahoj@zemekviz.cz` zatím poštu nepřijímá — nasazeno VĚDOMĚ.**
  Produkce běžela na `03d314f` (8. 9.), teď na `cb04b3d`. **Zákaz „právní stránky NENASAZOVAT,
  dokud nebude doména" (zápis 2026-09-10) zrušil hráč** — dostal na výběr i nasazení bez nich
  a zvolil všechno. Dluh zůstává: dokud doména a schránka nejsou, žádosti o výmaz na uvedenou
  adresu nedojdou. **Doména + pošta (Resend) je proto teď nejnaléhavější věc mimo kód.**
  - **Migrace žádné** (od `03d314f` se `migrations/` ani `schema.sql` nezměnily). `db:sync --check`
    0 přebytků, pak sync 150 příkazů. **Stav před i po stejný:** 1 člověk, 18 botů, 1 hra,
    19 ratingů, 3 742 otázek.
  - **Pojistka „žádný DROP/DELETE v d1-sync.sql" zastavila běh na planém poplachu** — komentář
    v hlavičce („bez DROP a bez DELETE") a nizozemská lékořice *drop* v textu otázky. Kontrola
    patří na PŘÍKAZY (řádek začínající `DROP`/`DELETE`), ne na slovo kdekoli v souboru.
  - **`master` posunut bez přepnutí větve:** `git fetch . <vetev>:master` + `git push origin master`.
    Odmítne cokoli jiného než fast-forward a nenechá tě stát na masteru — past z 2026-09-10 tím odpadá.
  - **Ověřeno na ostré adrese:** `quiz.js` i `online.js` bajtově shodné s repem, `/podminky`,
    `/soukromi`, `/smazani-uctu` jsou skutečné stránky (`.html` Pages přesměruje na adresu bez
    přípony, takže `curl` bez `-L` vrací prázdné tělo — to není chyba), `data/konflikty.json`
    venku, `/api/leaderboard` bez přihlášení 401, `CLAUDE.md` jen SPA fallback, start stahuje dva
    datové soubory, konzole čistá. **Neověřeno: registrace a duel v produkci** — založený účet
    by po sobě nechal náhrobek; lokálně to kryje `test:api` (167).

- **2026-09-11 — Otázky, které si navzájem prozrazují odpověď, se nedostanou do jedné hry. Oprava je ve VÝBĚRU, ne v textech.**
  Obsahový dluh, bod 2 (případ Jirásek): „Který panovník založil roku 1348 univerzitu?" a vedle
  ní zadání „…kterou Karel IV. založil roku 1348". Přepsat ~70 otázek by stálo obrázky a nové
  otázky by za měsíc vyrobily nové kolize; výběr pokryje i obsah, který teprve vznikne.
  - **Mapa je GENEROVANÁ a zapisuje se dvakrát:** `data/konflikty.json` pro offline hru (bez
    serverových otázek) a `functions/_lib/konflikty.js` pro online. Staví ji
    `scripts/build-konflikty.js`, spouští **`npm run build-index`** (ten staví i index počtů),
    zastaralou hlásí `validate` jako CHYBU — takže po úpravě textu otázky je nutné ji obnovit.
  - **Pravidlo: odpověď X celým slovem v zadání Y, NEBO ve vysvětlení a hláškách Y.** Ty hráč čte
    hned po odpovědi, takže prozrazují stejně (klokan ve vysvětlení u quokky). Jen zadání dávalo
    219 dvojic, i s texty po odpovědi **503 dvojic u 621 otázek**. `more_fact` se nepočítá (jen na
    klik). Vynechané: odpověď pod 6 znaků (jako místo děje stojí všude), čísla, názvy zemí.
    Ručně (`RUCNI`) jen dvojice s jiným tvarem slova — Kafka: „Německy" × „psal v němčině".
  - **Planý konflikt nevadí a hra se NIKDY nezkrátí:** když fond jinak nestačí, odložená otázka
    se dobere. Radši nápověda než kratší hra — stejný princip jako u serverového fondu.
  - **Offline:** sólo i škola losují přes `bezKonfliktu()`. `buildPartyOrder` hlídá mapu napříč
    pásmy (u stolu je jedna obrazovka, otázku souseda čtou všichni) a **cestou přestal pouštět
    tutéž otázku dvakrát** — „starsi" je podmnožina „dospeli", takže dvě fronty ji tahaly obě;
    naslepo se to v testu stalo v 293 losech z 300. Mapa se stahuje s první zemí
    (`ensureQuestionsFor`), **ne při startu** — rychlý start dál stojí na dvou souborech.
  - **Online:** `pickQuestions` bere z D1 o `REZERVA = 8` kandidátů víc a konfliktní přeskočí.
    Ve fázi „viděné právě jedním" se odmítnuté NEDOBÍRAJÍ a všem hráčům se bere stejný počet —
    jinak by padla symetrie, na které ta fáze stojí. Denní pětka jde přes `bezKonfliktu()`.
  - **Mapa pro server je JS modul, ne import JSON.** `test:pool` načítá `pool.js` v Node, kde
    by import JSON chtěl `with { type: "json" }`, a jak s tím naloží bundler Pages Functions,
    se lokálně spolehlivě neověří. Generovaný `export const` funguje všude stejně.
  - **Guláš:** `cz-k-hovezi-gulas` měl v zadání „…českého hovězího guláše?" a odpověď „Hovězí".
    Audit (`odpoved_v_zadani`) ho nechytil, protože hledá celé slovo a tady jde o jiný tvar.
  - **Ověřeno mutací (13×, všechny chyceny):** mapa ignorovaná v sólu/škole, v párty i na
    serveru, chybějící dobrání offline i online, startGame/startSchool naslepo, párty s dvojí
    otázkou, mapa se nestahuje / nenasazuje, denní pětka naslepo, zastaralá klientská
    i serverová mapa. `test:offline` **853**, `test:pool` **13**, `validate` 0 chyb.
  - **Při nasazení:** kód s mapou jde běžným `npm run deploy`; kvůli guláši je nutný `db:sync --remote`.
  - **Zbývá, a výběrem to nejde:** „Ve které zemi…?" uvnitř fondu té země (`cn-t-nudle` — „V Číně").

- **2026-09-10 — Obsahový dluh, body 1 a 3: 9 duplicit přepsaných na nové fakty, 4 nápovědy vytažené ze zadání. Nic se nemazalo.**
  Z každé dvojice zůstala jedna otázka a druhá dostala jiný fakt o tomtéž tématu — **id beze změny**,
  protože na ně vedou odkazy z produkční D1 (`seen_questions`, `games.question_ids`). Přehled, co
  se čím nahradilo, je v `docs/obsahovy-dluh.md`.
  - **Nový fakt se musel vybírat tak, aby ho neprozradila sestra-otázka** — jinak by oprava vyrobila
    přesně tu vadu, kterou řeší. Tři kandidáti tím spadli: „Čí portrét je na pětistovce?“ (Boženu
    Němcovou jmenuje zadání druhé otázky — proto „na které bankovce“), Pražské jaro začínající Mou
    vlastí (Má vlast stojí v zadání sestry o Smetanově hluchotě) a Haškovy nájezdy v Naganu (tu
    otázku fond už má, `cz-q-hasek-nagano-rozstrel-kanada`). **Před psaním nového faktu projít fond.**
  - **8 přepsaným otázkám zmizel obrázek** — ilustroval starou odpověď (devět pohárů, brankář-gladiátor…),
    a to je horší než žádný. Nové `irony_prompt` jsou napsané a prošly `lint-irony`. Výjimka: Hurvínkův
    pejsek Žeryk si obrázek nechal, protože pejsek na něm je.
  - **Nápovědy:** změnilo se jen zadání, odpověď i obrázek zůstaly. U nisse přitom „Perníček“ mezi
    kašemi nahradila „Krupicová kaše“ — bez „rýžové“ v zadání by jinak jako jediný vypadl z řady.
  - **Faktická chyba v otázce, která zůstala:** `cz-k-ctyrlistek` popisoval hrdiny jako „kocour, pes,
    myšák a králík“. Bobík je prasátko — Myšpulín jen zní jako myš a je to kocour. Obrázek té otázky
    myš ukazuje; opravený prompt čeká na přegenerování.
  - **`lint-facts` chytil dvě nová „Více o…“:** uvozovací frázi „Kromě toho…“ u Haška a fakt
    o Navrátilové, který sdílel 64 % kmenů se zadáním (zase grandslamy a čtyřhra). Druhý byl
    schovaný pod „… a dalších 2“ — lint vypisuje nejvýš šest nálezů na kategorii. **Celý výpis
    se dá dostat kopií skriptu bez limitu ve scratchpadu, repo se tím nemění.**
  - **PAST NÁSTROJE: dlouhý příkaz s několika heredocy Bash nezparsuje** („unexpected EOF while
    looking for matching“) — nespustí se nic, ani první krok. Stalo se dvakrát. Delší skripty
    psát nástrojem Write do scratchpadu a Bashem je jen spouštět.
  - **Ověřeno:** audit konzistence `skoro_duplicita` 0, `odpoved_v_zadani` 0, u upravených otázek
    žádný nález; `validate` 0 chyb, `lint-facts` 9 (beze změny), `lint-irony` 0 chyb, `test:offline` 842.
    **Při nasazení nutný `db:sync --remote`** — texty otázek jsou v D1.

- **2026-09-10 — Audit obsahu a konzistence: mechanické vady opravené, obsahová práce sepsaná v `docs/obsahovy-dluh.md`. Nový nástroj `npm run audit:konzistence`.**
  Na přání hráče před psaním serverových otázek. Stávající nástroje beze změny v povaze:
  `validate` 0 chyb, `audit` 837 (bylo 813 — přírůstek je ze 40 otázek z 31. 8. a kategorie
  jsou prověřený šum), `lint-facts` 9, `lint-irony` 0 chyb, databáze = data.
  - **`scripts/audit-konzistence.js` hlídá, co ostatní nástroje ne:** duplicity a vzájemné
    prozrazování ve stejném fondu, odpověď v zadání, odpověď vyčnívající délkou, malé písmeno
    na začátku (i u možností), minulý čas s rodem v hláškách i v UI, typografii a diakritiku.
    U každé kontroly je v hlavičce napsané, co je na ní šum.
  - **Opraveno v datech:** 96 možností odpovědí ve 24 otázkách začínalo malým písmenem
    (skoro celá Austrálie) — kreslí se tak, jak jsou v datech, takže to porušovalo pravidlo
    nahoře; 16× rovné uvozovky → „“, 7× tři tečky → výpustka. Zápis ověřený round-tripem
    (1 mezera + CRLF), diff 119/119 řádků, `validate` 0 chyb. **Při nasazení to chce
    `db:sync --remote`** — online si možnosti bere z D1, ne z JSONu.
  - **Nekonzistence, kterou jsem ten den způsobil sám:** lobby dospělých pořád říkalo „Děti
    mají vlastní ligu", ačkoli změna na 13+ ji zrušila → „Puberťáci hrají zvlášť". Cestou
    i „Spletl ses ve jméně?" (minulý čas s rodem) → „Překlep v přezdívce?".
  - **Obsahový dluh, který se bez hráče nedělá** (podrobně v `docs/obsahovy-dluh.md`):
    9 dvojic duplicit ve stejném fondu, vzájemné prozrazování (Zátopek, Seifert, Heyrovský,
    Karel IV. a vzorec „Jak se jmenuje X?" vedle otázek, které X jmenují), 4 odpovědi přímo
    v zadání, **422 hlášek s minulým časem v rodu** (171× „Tys to věděl!" — rozporuje pravidlo
    z 2026-09-02, které zápis o rotaci openerů sám cituje) a 205 otázek, kde správná odpověď
    vyčnívá délkou. **Duplicity se nemažou, přepisují** — na id vedou odkazy z produkční D1.
  - **PAST, KTEROU JSEM SI POSTAVIL VE FILTRU ŠUMU:** otázky „A, nebo B?" jsem nejdřív
    vynechával podle slova „nebo" — a schoval tím skutečnou nápovědu u moravských koláčků
    („s tvarohem, mákem nebo povidly" je výčet, ne volba). Správně: vynechat jen tehdy, když
    zadání jmenuje i některý distraktor. **Filtr šumu je taky kontrola a může být slepý.**
  - **Ověřeno, že nástroj měří:** tytéž kontroly před opravou našly 96 / 16 / 6 nálezů, po ní
    nulu. Průchod obrazovek v prohlížeči (offline i online) bez jediného malého písmena
    na začátku — jediný nález byl planý (text za tučným číslem, pokračování věty).
  - **Dokumentace srovnaná:** protokol měl produkci z 8. 9., „master srovnaný s větví"
    a testy 817 / 4 / 163; tabulka se už neváže na konkrétní commit, protože stárla s každým.

- **2026-09-10 — Světová liga je od 13 let a IP adresy z limitu registrací se mažou. Z právních stránek zbývá nepravdivý už jen kontakt.**
  Body 1 a 2 z předchozího zápisu. Hráč rozhodl „13+, dětské pásmo jen jako obtížnost“.
  - **`REG_BANDS` (Puberťáci, Dospělí) stojí VEDLE `BANDS`, ne místo něj.** `BANDS` dál používá
    offline hra, denní pětka, žebříček i zakládání her — ty si pásmo berou z účtu, takže případný
    starší dětský účet musí fungovat dál. Omezuje se jen VSTUP do pásma: registrace i změna
    pásma dětské pásmo odmítnou s vysvětlením. V produkci dětský účet žádný není (ověřeno
    čtením produkční databáze), takže se nic nemigrovalo.
  - **Registrace chce `age13: true` a musí to být boolean.** Zaškrtávátko „Je mi aspoň 13 let
    a souhlasím s podmínkami použití.“ nahradilo pasivní větu pod formulářem — hráč souhlas
    vyjadřuje, ne jen čte patičku. Server kontroluje přesnou shodu s true, ne pravdivost:
    řetězec „ano“ by jinak prošel, a přesně ten by poslal špatně napsaný klient.
  - **S dětským pásmem odešly generované přezdívky a „e-mail rodiče“.** Ochrany dětského pásma
    na serveru (zavřený žebříček, název turnaje se nebere) v kódu ZŮSTÁVAJÍ pro případné starší
    účty, ale **přes API je otestovat nejde** — dětský profil založit ani do pásma přejít nejde.
    Kontrola názvu turnaje proto z `test:api` zmizela, s komentářem proč.
  - **IP adresy se mažou na dvou místech:** `limitIp` při každé registraci smaže VŠECHNY prošlé
    řádky (ne jen svůj — registrace je vzácná) a `expireStaleGames`, kterou volá `/api/me`
    při vstupu do lobby. **Tam musí úklid stát PŘED časným návratem „žádné staré hry“** —
    ten nastává skoro pokaždé, takže za ním by se úklid nespustil; mutace to potvrdila. Hodina
    je jediná konstanta `REG_WINDOW_MS`, na kterou se odvolávají i zásady, a hranice `<=`
    sedí přesně na podmínku, podle které okno limitu končí.
  - **Zásady teď říkají „maže se automaticky s provozem hry“**, ne holé „po hodině“: Pages
    Functions cron neumí, úklid jede s provozem. V praxi `/api/me` volá každý hráč.
  - **Cestou dvě starší porušení pravidel na obrazovkách, které se měnily:** hlášky serveru se
    v appce kreslily malým písmenem (server je píše malým, skládají se i do vět) — velké
    písmeno teď nasazuje `errBox` při zobrazení; a v profilu stálo „Kdybys zapomněl PIN“
    (minulý čas s rodem) — teď „Kdyby ti PIN vypadl z hlavy“.
  - **Test API rozbil sám sebe, ne server:** dvě kontroly („cizí hráč se do hry nepodívá“,
    „hráč z jiného pásma se nepřipojí“) braly jako cizího hráče dětský účet. Ten se po změně
    nezaložil, neměl token, a kontroly dostaly 401 místo očekávaného odmítnutí. Cizí hráč je
    teď z toho pásma, které hráč A nemá. **Poučení: když změna zakáže vytvořit nějaký účet,
    projdi, kde ho testy používají jako pomocníka — ne jen kontroly, které ho testují přímo.**
  - **Testy:** `test:api` **167** (bylo 163), `test:expire` **8** (bylo 4), `test:offline` 842.
    Pomocná `api()` v testu doplní `age13` sama, ALE jen když ho volající neuvedl — odmítnutí
    se testuje přes `age13: undefined` (klíč existuje, JSON ho zahodí) a `age13: false`.
  - **Ověřeno mutací: 8 z 8 chyceno, obnova bajtově shodná a server zpět na původním kódu.**
    U serverových mutací skript čekal, až dev server zmutovaný kód načte (sonda na změněné
    chování), jinak by testoval starou verzi a „chycení“ by byla náhoda.
  - **Ověřeno v prohlížeči:** registrace nabízí jen dvě pásma, tlačítko čeká na pásmo i
    zaškrtnutí a registrace doběhne do lobby; profil nabízí jen dvě pásma; chybová hláška
    začíná velkým písmenem.
  - **Zbývá bod 3:** kontakt `ahoj@zemekviz.cz` a doručovatel Resend potřebují doménu. Do té
    doby právní stránky NENASAZOVAT.

- **2026-09-10 — Právní stránky napsané: podmínky, ochrana údajů, smazání profilu. NENASAZENO — tři věci v nich zatím nejsou pravda.**
  Krok B z předávacího protokolu (blokér obou obchodů). Hráč rozhodl dvě věci, na kterých stál rozsah:
  - **Appka je 13+, dětské pásmo zůstává jen jako obtížnost.** Dítě hraje sólo, párty i školu bez
    profilu (a v nich se o něm nic neukládá mimo zařízení), online s rodičem na jeho profilu.
    Plnohodnotné dětské účty by znamenaly ověřitelný souhlas rodiče (GDPR čl. 8) a dětský režim
    v obou obchodech — řádově víc papírování než celý zbytek kroku.
  - **Kontakt je adresa na budoucí doméně, `ahoj@zemekviz.cz`** — ne osobní e-mail ani jméno.
    Je ZÁSTUPNÁ: dokud doména není, poštu nepřijímá, a ze zákona na ni chodí žádosti o výmaz.
  - **Tři statické stránky BEZ JS** (`podminky.html`, `soukromi.html`, `smazani-uctu.html` + `pravni.css`).
    Musí jít otevřít z obchodu i z vyhledávače bez spuštění hry — Google Play výslovně chce odkaz
    na smazání účtu dostupný bez přihlášení. Proto nesdílí `quiz.css`; paleta je kopie tokenů,
    takže **změna palety v quiz.css se musí zopakovat i v pravni.css**. Stránky jsou v `SOUBORY`
    v `build-public.js` — bez toho by se na web nedostaly (past z 2026-08-25).
  - **Odkazy v appce na třech místech:** pod registrací („Založením profilu souhlasíš s podmínkami
    použití.“ a odkazy do nové karty, ať hráč nepřijde o rozepsaný formulář), v profilu hned pod
    „Smazat profil natrvalo“ a v patičce rozcestníku — i offline hra ukládá do prohlížeče hry a jména.
  - **Každé tvrzení v zásadách je ověřené proti kódu, ne proti paměti.** Inventura našla dvě věci,
    které jsem nečekal: prohlížeč drží **pět klíčů, ne dva** (`zk_online_token`, `zk_seen`,
    `zk_daily_done`, `hricka_quiz_saves`, `hricka_quiz_names` — literální grep minul ty, jejichž
    název je v konstantě), a **IP adresy z limitu registrací (`reg_attempts`) se nemažou vůbec** —
    v celém kódu na tu tabulku nevede jediný `DELETE`.
  - **PROČ NENASAZENO: stránky tvrdí tři věci, které appka zatím nedělá.**
    1. „Profil je od 13 let“ — registrace přitom pořád nabízí pásmo Děti a na věk se neptá.
    2. „IP adresu po hodině mažeme“ — nemaže se nikdy, viz výš.
    3. Kontakt `ahoj@zemekviz.cz` a doručovatel Resend — doména ani pošta zatím nejsou.
    **Nasadit je dřív, než se to srovná, znamená zveřejnit dokument, který lže.** Body 1 a 2 jsou
    kód, bod 3 potřebuje doménu. Provozovatel je zatím obecně „provozovatel hry Zeměkvíz“ — pro
    placenou verzi nebo obchody bude potřeba jméno či IČO.
    > **Doplněno 2026-09-10: body 1 a 2 jsou vyřešené** (registrace jen 13+ s potvrzením, IP
    > adresy se mažou) — viz zápis výš. Nepravdivý zůstává jen kontakt a doručovatel e-mailů.
  - **Odkaz uprostřed věty nesmí začínat malým písmenem.** Sken velkých písmen čte textové uzly,
    takže `v <a>zásadách…</a>` hlásí jako chybu; odkazy proto nesou název stránky („Ochrana údajů“).
    **Výjimkou je e-mailová adresa** — velkým začínat nemůže, stejně jako placeholder u registrace.
  - **Cestou opraven starší štítek „nepovinný“ u e-mailu na „Nepovinný“.** `.zk-opt` má
    `text-transform: none`, takže se opravdu kreslil malým — porušení pravidla nahoře, ne planý poplach.
  - **`test:offline` 842 kontrol (+19):** každá stránka existuje, je v `SOUBORY` (i s uvozovkami,
    takže prefix `podminky.html.bak` neprojde), má styl, v navigaci označuje sama sebe a nemá plochou
    šipku; appka na ně odkazuje ze všech tří míst. **Ověřeno mutací: 7 ze 7 chyceno, obnova bajtově
    shodná**, plus opačná kontrola — šipka jen v HTML komentáři projít MUSÍ, jinak nefunguje
    odstraňování komentářů.
  - **PAST, KTERÁ STÁLA DVA POKUSY: heredoc v nástroji Bash tu požírá ZDVOJENÁ zpětná lomítka.**
    Regulární výrazy v testu přišly o všechna lomítka (z třídy bílých znaků zbylo holé písmeno s)
    a test nešel ani zparsovat. Jednoduché lomítko před n přežije, zdvojené ne — proto to u
    dřívějších skriptů nebylo vidět. **Kód s regulárními výrazy psát nástrojem Write, ne heredocem.**
    Táž vrstva shodila i jeden heredoc s HTML („unexpected EOF“) a soubor tehdy vůbec nevznikl.
  - **`dist/` má 1 399 souborů** (4 nové). Výpis `wrangler pages deploy` ukáže o jeden míň:
    `_headers` nahrává zvlášť a do počtu ho nezahrnuje.

- **2026-09-08 — Ve výběru kontinentu je zkratka na Česko; Antarktida vypadla. A pevná okna v testech jsou past.**
  Přání hráče. Česko má **964 otázek z 3 742**, tedy zdaleka největší fond a nejčastější volbu —
  a vedlo k němu proklikání přes Evropu a mřížku 23 zemí. Nová dlaždice jde rovnou na výběr témat.
  - **Antarktida byla dlaždice, která nikdy nemohla nic nabídnout.** V `COUNTRY_CONT` na ni
    neukazuje jediná země, takže se odjakživa kreslila jako zašedlé „Připravujeme". Vypadla ze
    seznamu `CONTINENTS` a mřížka zůstala plná (8 dlaždic, 4×2). `assets/cont-antarctica.jpg`
    tím osiřel — nemazán, kdyby se někdy hrálo o polárních stanicích.
  - **Dlaždice NENÍ kontinent, a proto má `data-jump`, ne `data-cont`.** Mezi kontinenty by ji
    vzala logika vícenásobného výběru, kam nepatří: klik na Česko je hotové rozhodnutí, stejně
    jako u „Celý svět", takže se nečeká na Pokračuj.
  - **`S.sel.conts` se při skoku musí naplnit (`["europe"]`), i když hráč Evropu nikdy neviděl.**
    `renderSectionPick` z něj staví drobečky přes `contsLabel()` a hlavně `backToCountry` —
    bez toho by Zpět ani drobeček neměly kam vést. Ověřeno: Zpět z témat vede na evropské země.
  - **Návod patří POD nadpis, ne nad tlačítko — na všech třech výběrových obrazovkách.**
    Hráč to nahlásil nejdřív u kontinentů, pak u zemí; sjednoceno rovnou i u témat, aby
    obrazovky nebyly rozházené. Je to `<p class="qz-pickhint">` hned za `<h2>`, **natrvalo
    vykreslený**: kdyby mizel po výběru jako dřív, uskočila by při prvním kliknutí celá
    mřížka dlaždic o dva řádky nahoru. Tím taky zmizel důvod, proč tlačítko stálo mimo
    střed — hláška vedle něj byla druhá položka ve flex řádku `.qz-sec-confirm`.
    **`hintAkce()` zůstává jen sólo startu**, kde tlačítko čeká na dvě různé volby
    (pásmo a počet), takže se text mění podle toho, co ještě chybí; pevný podtitulek
    by musel být napsaný pro oba stavy najednou.
  - **U prázdného kontinentu se podtitulek nevykreslí** (`hasSome`), jinak by radil klepnout
    na zemi, která tam žádná není.
  - **Hláška u zablokovaného tlačítka přeformulována**, protože „Vyber aspoň jeden kontinent —
    nebo rovnou Celý svět" na obrazovce, kde je i země, přestala platit.
  - **Test spadl a NEBYLA to regrese: `test:offline` měl okno pevných 3 000 znaků od začátku
    funkce.** Zkratka volání `hintAkce` odsunula za tu hranici, takže test hlásil ztrátu hlášky,
    která tam celou dobu byla. **Falešný poplach z pevného okna vypadá úplně stejně jako skutečná
    vada** — proto se okno počítá z těla funkce: konec je další deklarace funkce se stejným nebo
    menším odsazením. **Na odsazení tu záleží:** `refreshStart` je vnořená v `renderStart`,
    takže hledat jen deklarace nejvyšší úrovně by jí dalo okno až do konce souboru a test by
    prošel díky cizímu volání `hintAkce` v jiné funkci.
  - **Dlaždice Česko potřebuje VLASTNÍ ilustraci, ne vlajku** (`assets/jump-cz.jpg`, prompt
    `jump-cz` v `data/ui-irony-prompts.json`). Sousedi na té obrazovce jsou malované scény
    s jedním hrdinou, takže plocha vlajky mezi nimi vyčnívá. **A past, na kterou jsem doplatil
    hned prvním pokusem: náladu je nutné napsat NAHLAS.** Scéna „vodník v dešti, s důstojným
    výrazem“ byla technicky přesně podle receptu — jeden hrdina, vtip na něm, tři podřízené gagy —
    a vyšel z ní zamračený zelený stařec v šedi. Déšť srazí paletu a „dignified“ model přeloží
    jako mrzutost. Prompt proto nově končí řádkem MOOD (veselé, slunečné, vtipné) a hrdina je
    veselý na první pohled. **Motiv nakonec zvolil hráč a je to sebeironie, ne zvíře:**
    kulaťoučký voják v těsné uniformě zvedá půllitr s blaženým úsměvem někoho, kdo si nikdy
    s ničím nedělal starost — „my jsme Švejci, pivaři“. **Hrdinou je ale ČLOVĚK, ne ten půllitr:**
    velká nádoba jako dominanta by na téže obrazovce soupeřila s obřím kelímkem Severní Ameriky.
    **Vygenerováno a nasazeno** jako `assets/jump-cz.jpg`. Gemini podle očekávání přidalo
    papírový rámeček (známá past) — ořez `sharp`em na čtverec 900 px z 1024 s posunem
    (left 80, top 70), pak zmenšení na 512×512 q88 jako ostatní dlaždice. Posun není
    kosmetika: rovnoměrný ořez nechal třetinu plochy prázdnou oblohou a hrdina byl proti
    sousedním dlaždicím malý.
  - **Slepá kontrola potřetí, a zase ji odhalila až mutace.** Nový test měl ověřit, že
    dlaždice Česko odkazuje na existující obrázek. Hledal ale první `img:"assets/…"` v celé
    funkci — a to je dlaždice „Celý svět“ (`cont-world.jpg`), takže procházel i s úplně
    rozbitým Českem. **Kotvit se musí na to, co se měří** (`const czTile`), ne na první
    podobný tvar v okolí. Po opravě chytá překlep v názvu i návrat k vlajce, každý vlastní
    hláškou. Testů 823.
  - **Ověřeno mutací všech čtyř obrazovek** (ne jen té změněné): po odstranění všech volání
    `hintAkce` z těla funkce test pokaždé spadne a pojmenuje správnou obrazovku. Základ 817 kontrol.

- **2026-09-08 — Větev sloučena do `master` a NASAZENA; produkci chyběly tři migrace a hodnoty obtížnosti.**
  Hráč nahlásil, že úpravy kolem ilustrace na `zemekviz.pages.dev` nejsou vidět. Nebyla to chyba
  kódu ani nasazení: **produkce běžela na masteru z 3. 9. (`86d362b`)**, zatímco všech 12 commitů
  od té doby leželo jen na větvi `claude/pokracujeme-e79708` — tedy i přesun zisku bodů pod
  ilustraci, dělení fondu, rychlý start a bezpečnostní opravy. Nasazeno postupem z
  [docs/nasazeni.md](docs/nasazeni.md), pořadí migrace → obsah → kód.
  - **Produkce měla migrace jen do `2026-09-04-difficulty` včetně.** Doběhly tři chybějící:
    `2026-09-06-online-only`, `2026-09-06-token-epoch`, `2026-09-07-smazani-uctu`. Zjištěno
    porovnáním `pragma_table_info` proti `migrations/`, ne odhadem podle data nasazení —
    a vyplatilo se to, protože `difficulty` už tam podle data být nemělo, a bylo.
  - **`db:sync --remote` dopsal obtížnost, kterou sloupec do teď neměl:** po migraci 09-04 měly
    všechny otázky default 1, teď má 2 095 z 3 742 hodnotu vyšší. `--check` hlásil 0 přebytků,
    `rating` otázek zůstal nedotčený (0 řádků mimo 1500 — v produkci je zatím jediná odehraná hra).
  - **Zapsat si stav PŘED zásahem se vyplatilo:** 1 živý účet, 18 botů, 1 hra, 19 ratingů — a po
    všech třech migracích i po syncu tatáž čísla. Bez toho je „nic se neztratilo" jen dojem.
  - **Oprava údaje z předávacího protokolu: „19 živých účtů" jsou 19 řádků v `users`, z toho
    18 botů.** Skutečný lidský účet je v produkci jeden jediný. Na opatrnosti se tím nic nemění,
    ale je rozdíl mezi hracím provozem a prázdnou databází s bot fondem.
  - **Ověřeno na ostré adrese, ne jen podle výstupu deploye:** `quiz.js` z produkce je bajtově
    shodný s repem, při načtení `/hra` jdou z `data/` dva soubory (rychlý start drží),
    `/api/leaderboard` bez přihlášení vrací 401, `CLAUDE.md` vrací SPA fallback (není v `dist/`),
    konzole čistá a odehraná otázka ukazuje `+300 bodů` bez hvězdy pod ilustrací.
  - **NEOVĚŘENO: online přihlášení a duel.** Šlo by to jen založením účtu v produkci, a ten by
    po sobě i po smazání nechal náhrobek „Smazaný hráč" (mazání profilu účty schválně neodstraňuje).
    Lokálně to pokrývá `test:api` (163 kontrol), včetně `token_epoch`.

- **2026-09-07 — Zablokovaná hlavní akce už říká, na co se čeká. A zisk bodů je konečně vidět.**
  Hráč nahlásil: *„proč nefunguje tlačítko Pokračuj?"* Ono fungovalo — bylo `disabled`,
  dokud nevybral zemi, a **appka to nikde neřekla**. Naměřeno `cursor: not-allowed`
  a ztlumení na 38 %, jenže ztlumené korálové tlačítko na krémovém papíře pořád vypadá
  jako tlačítko: klikneš, nic se nestane, nikde není proč.
  - **Netýkalo se to jedné obrazovky, ale VŠECH ČTYŘ** (kontinent, země, téma, sólo
    start). Sdílená `hintAkce(btn, text)` vypíše nad tlačítko větu, co appce chybí,
    a po výběru ji zase odstraní; má `aria-live`, jinak by odečítač o důvodu neřekl nic.
  - **Sám jsem do toho spadl týž den při průchodu appkou** — klikl jsem „Jdeme na to",
    nic se nestalo, a odepsal jsem to jako vlastní nepozornost místo jako vadu. Když se
    o zablokované tlačítko potkne i ten, kdo appku právě programuje, je to vada UI.
  - **Sólo start volá `refreshStart()` hned po vykreslení.** Do té doby se stav
    aktualizoval až po prvním kliknutí, takže hlášku „vyber, kdo hraje" viděl jen ten,
    kdo už něco klikl — tedy nikdy ten, kdo neví kam.
  - **Zisk bodů byl řádek o 12,5 px v barvě štítků** a mezi obrázkem a vysvětlením
    zanikal (výtka hráče: *„text získáváš 100 bodů je málo výrazné"*). Nově je z toho
    **malovaná hvězda + velké číslo** (27 px, ochrová) — tatáž `ico-star.png` jako
    v bodovém praporku, ať se to čte jako totéž skóre. **Plus je nutné, ne ozdobné:**
    samotné „100 bodů" se dá číst jako celkové skóre, a u první otázky je to dokonce
    totéž číslo, co svítí v praporku. Rámeček to nedostalo schválně — v pravém sloupci
    už je ohraničený obrázek a dvě tlačítka.
  - **PAST: velikost ikony nejde přebít z CSS.** `ICO_*` mají inline `style="width:1em"`
    a inline styl vyhraje nad pravidlem v souboru — hvězda se proto zvětšuje `font-size`
    celého řádku, ne pravidlem na `img`.
  - **PAST, KTEROU JSEM SI VYROBIL SÁM: mutační skript běžící na pozadí PŘEPSAL úpravu,
    kterou jsem mezitím udělal.** Skript si na začátku udělá kopii souboru a na konci ji
    vrátí — takže všechno, co do toho souboru přibude během běhu, tiše zmizí. Projevilo
    se to tak, že appka servírovala starý text, ačkoli v editoru byl nový.
    **Když běží mutace, na dotčené soubory se nesahá** (a když se musí, skript se nechá
    doběhnout a úprava zopakuje).
  - **Nová kontrola v `test:offline` hlídá, že všechny čtyři obrazovky hlášku
    nastavují — a v komentáři přiznává, co NECHYTÍ:** obrazovky volají `hintAkce`
    dvakrát (při vykreslení a po kliknutí) a zmizení jednoho z těch volání test
    propustí. Ověřeno mutací; je to hlídka proti ztrátě vazby, ne důkaz.
  - **SKÓRE SE PŘETÁČÍ, NE PŘEPISUJE** (druhé přání hráče: *„šlo by to udělat jako
    počítadlo, že se číslice točí?"*). `animujCislo` dopočítá praporek ze starého skóre
    na nové a zisk od nuly; obojí doběhne zároveň, takže je vidět, že spolu souvisí.
    Sdílí to i online část přes nové okno `ZKAnim` — kopie funkce v `online.js` by se
    dřív nebo později rozešla, což je přesně to, co se dnes dvakrát opravovalo.
  - **PODSTATNÝ NÁLEZ, na který jsem přišel jen díky tomu, že rAF v testovacím panelu
    neběží: ANIMACE NESMÍ BÝT JEDINÉ, CO ČÍSLO ZAPÍŠE.** V praporku zůstal STARÝ počet
    bodů (0), zatímco vedle svítil zisk (+300) — `requestAnimationFrame` se v odložené
    kartě nezavolá ani jednou. Řeší to `setTimeout(dokonci, ms + 250)`: časovač na pozadí
    běží, takže cíl dosedne vždycky. **Napřed jsem přitom udělal opak** — mutační test
    ukázal, že tehdejší „pojistný" zápis nikdy nic nezměnil (kubický náběh dosedne na cíl
    už o snímek dřív), tak jsem ho jako mrtvý kód smazal. Byl mrtvý ve správně běžící
    animaci, ne v té, která se vůbec nespustí. **Pojistka patří ven z rAF, ne dovnitř.**
  - **Past při ověřování: přepsat `document.visibilityState` na „visible" nestačí.**
    Prohlížeč rAF v neviditelné kartě throttluje bez ohledu na tu vlastnost, takže se
    tím jen obejde vlastní guard a animace stejně neběží — akorát se tím vyrobí přesně
    ta situace, na kterou se pak přišlo. Skutečné chování animace se v bezhlavém panelu
    ověřit nedá; testuje se jednotkově s falešným rAF (`rafBezi: false`).

- **2026-09-07 — Profil jde smazat. HRY ZŮSTÁVAJÍ, jen se odpojí od identity — a účet se proto NEMAŽE z tabulky, ale přepíše na náhrobek.**
  Poslední blokér obou obchodů (a povinnost v EU): appka uměla účet založit, ale ne zrušit.
  **Rozhodl hráč:** odehrané hry zůstanou, jen se od účtu odpojí.
  - **Smazat řádek z `users` NEJDE** a je dobře, že se to nezkoušelo: `game_players` na
    něj odkazuje, takže by se tím rozpadla historie CIZÍM hráčům a turnajová umístění.
    Účet se místo toho přepíše na náhrobek — jméno „Smazaný hráč", `nick_lower` na
    technický klíč, e-mail a kód pro přátele na NULL, náhodný PIN, `deleted_at` a
    `token_epoch + 1` (což okamžitě ruší všechna přihlášení, viz zápis o epoše níž).
    Mažou se `ratings` (jinak by účet zůstal v žebříčku), `friends`, `queue`,
    `pin_resets` a `seen_questions`.
  - **PAST, kterou odhalil až DRUHÝ pokus: `users.nick` má UNIQUE, nejen `nick_lower`.**
    První smazání prošlo, druhé spadlo na 500 — náhrobek nemůže mít u všech stejné
    jméno. Přívěsek je proto **náhodný, ne odvozený z id**: z „Smazaný hráč 4m6n" se
    nedá zpětně poznat, čí účet to byl. **Kdybych to otestoval jen jednou, jde to do
    produkce rozbité** a narazil by na to druhý člověk, který by profil smazal.
  - **Ověřeno na skutečné dvojici hráčů:** po smazání má soupeř svou hru dál v historii,
    se skóre 594:594, jen jméno je „Smazaný hráč 4m6n". Rating soupeře beze změny.
  - PIN se vyžaduje i u přihlášeného (stejně jako u změny e-mailu) a v UI je nad tím
    ještě potvrzení — PIN chrání před cizím u odemčeného zařízení, potvrzení před
    vlastním překliknutím. Text v Profilu **říká rovnou, že hry zůstanou**; tiché
    „účet je pryč" by lhalo.
  - `test:api` **162** (bylo 152), ověřeno mutací včetně toho druhého smazání.
  - **PAST V ONLINE.JS: uvnitř řetězce v uvozovkách nesmí být české `„…"`** — ASCII
    uvozovka řetězec ukončí. `node --check` to chytí, ale ukáže na jiné místo, než kde
    je vina. Správně je typografická `“` (v template literalech v quiz.js to nevadí).

- **2026-09-06 — REVIZE TECHNICKÁ, LOGISTICKÁ, BEZPEČNOSTNÍ. Tři nálezy, které by se v provozu projevily až pozdě: volné textové pole u turnaje, neodvolatelné přihlášení a nasazování do NÁHLEDU místo produkce.**
  - **NÁZEV TURNAJE BYL VOLNÉ TEXTOVÉ POLE, KTERÉ VIDÍ CIZÍ LIDÉ.** Neověřoval se nijak
    (jen `trim().slice(0,40)`) — ověřeno, že prošlo `<img src=x onerror=alert(1)> vzkaz`.
    XSS z toho nebylo (obě místa v `online.js` escapují), ale **escapování dělá neškodný
    TEXT, ne neškodný KANÁL**: dětské přezdívky se generují právě proto, aby se do nich
    nedal schovat vzkaz, a název turnaje tu ochranu obcházel jinými dveřmi. Nově stejná
    znaková sada jako u přezdívek a **v dětském pásmu se název nebere vůbec**.
  - **Avatar se ukládal, jak přišel** — ověřeno 10 000 znaků. Klient ho neposílá vůbec,
    takže omezení na číslo nic neubírá.
  - **PŘIHLÁŠENÍ NEŠLO ZNEPLATNIT.** Token je bezstavový a platí 90 dní, takže ho
    nespravila ani změna PINu: kdo někomu půjčil odemčený telefon, neměl jak ho vypnout.
    Nově má účet čítač `token_epoch`, který se propisuje do tokenu (`uid.exp.epoch.mac`);
    obnova PINu ho zvýší a všechna starší zařízení vypadnou.
    - **Starý tvar `uid.exp.mac` se bere jako epocha 0**, což je i výchozí hodnota
      sloupce — migrace tedy nikoho neodhlásí. **A login MUSÍ podepisovat aktuální
      epochu účtu**, jinak by se po obnově PINu nešlo přihlásit vůbec (účet by měl 1,
      čerstvý token 0). To je ta past, na kterou se u tohohle vzoru padá.
  - **`npm run deploy` postrádal `--branch master`**, takže nasazoval NÁHLED a ostrá
    adresa dál servírovala starý kód. Je to přesně ta past, před kterou CLAUDE.md sám
    varuje od 2026-09-03 — jen zůstala v nasazovacím skriptu. Nově je tam, a před
    nasazením se automaticky pouští `predeploy` (validace dat + offline + fond + token).
  - **Three.js je v repu, CSP je čistě `self`.** Byla to jediná externí věc, kterou appka
    za běhu načítala. Stažený soubor má **týž otisk, jaký byl v `integrity`**, takže je
    bajtově shodný s tím, co appka brala z CDN. `.gitattributes` ho drží bez převodu
    konců řádků, jinak by ho git na Windows přepsal a otisk by přestal sedět.
    Ověřeno v prohlížeči: **nula zdrojů mimo doménu**. Doplněny HSTS a Permissions-Policy.
  - **Naměřená technická čísla pro rozhodování o obchodech:** `dist` má **199 MB
    v 1394 souborech**, z toho 184 MB ilustrace (průměr 161 kB). Pro Pages je to
    v pohodě (limit 20 000 souborů, 25 MiB/soubor), ale **do obalu pro obchody se to
    zabalit nedá** — obal je bude muset brát z webu. Minimální prohlížeč vychází na
    **Chrome 105 / Safari 15.4** kvůli `:has()` a `mask-composite`; obojí má v kódu
    záchranu, takže starší prohlížeč appku nerozbije, jen zhorší.
  - **Co je v pořádku a nemusí se to řešit:** PIN je PBKDF2-SHA256 se solí a porovnáním
    v konstantním čase (15 000 iterací je vědomý kompromis kvůli stropu CPU u Workers),
    zámek přihlašování eskaluje a nepustí ani správný PIN, SQL jde výhradně přes vazby
    (tři interpolace v kódu jsou generátory otazníků, ne vstup), souběžná registrace
    téže přezdívky vrací 409, nečitelné tělo 400, `npm audit` čistý, žádná runtime
    závislost, časovače se ruší a posluchače na `document`/`window` se věší jednou.
  - **Nový `docs/nasazeni.md`** — runbook: pořadí migrace → obsah → kód, past se špatným
    účtem (7403/7404), SPA fallback vracející 200 na cokoli (kontroluj OBSAH, ne kód),
    tajemství, rollback a Time Travel u D1.
  - **Testy:** `test:api` **152**, `test:offline` **805**, nový **`test:auth`** (12 kontrol).
    Vše ověřeno mutací. **Past při psaní testu:** české uvozovky `„…"` uvnitř JS řetězce
    ho ukončí — `node --check` to chytí, ale hláška ukazuje na jiné místo, než kde je vina.
  - **ZŮSTÁVÁ OTEVŘENÉ:** účet pořád **nejde smazat** (blokér pro oba obchody a povinnost
    v EU) — je to krok 3 a potřebuje rozhodnutí, co se stane s odehranými hrami
    (smazat × anonymizovat); appka pořád **není instalovatelná** (krok 4).

- **2026-09-06 — PŘÍPRAVA NA VYDÁNÍ (kroky 1 a 2 z plánu). Největší nález: HLAVNÍ REŽIM „Hrát teď" NEHODNOTIL, takže rating ani žebříček nikdy nikomu nefungovaly.**
  Zadání znělo připravit appku pro Google Play, App Store a desktopový web, a to tak,
  aby vydělávala. Cílovka **nejsou jen děti, hrají to hlavně dospělí** (hráč to upřesnil) —
  tím padá většina omezení kolem reklamy v dětských appkách. Plán je v artefaktu
  „Zeměkvíz do obchodů"; tady je, co se z něj UDĚLALO.
  - **NÁLEZ, KTERÝ JE ZÁSADNÍ PRO CELÝ PRODUKT: „Hrát teď" bylo celé mimo rating.**
    Když se do 4 s nenašel živý soupeř, klient **opustil frontu, založil si hru typu
    `odkaz` a pustil do ní bota** — a `/game/:id/bot` hru odznačí jako nehodnocenou.
    Při dnešní základně se člověk skoro nikdy nenajde, takže **veškerý** provoz hlavního
    režimu byl nehodnocený: naměřeno po celé odehrané partii **rating 1500, RD 350,
    0 her**, žebříček (5 her a RD < 150) trvale prázdný — a dlaždice přitom slibuje
    „Rychlé souboje o rating". V historii se navíc hlavní režim tvářil jako „odkaz".
    - **Byla to SLEPÁ SMYČKA:** `calibrateBot` váží posun důvěrou v hráčův rating
      (RD 350 → nula), takže dokud hráči nehráli hodnoceně, **nekalibrovali se ani boti**.
      Ani jedna půlka toho stroje se nikdy nerozjela.
    - **ROZHODNUTÍ: hra Z FRONTY je hodnocená i proti ghostovi** (nový `PUT /api/match`
      zakládá rovnou `duel` s `rated = 1`, `settle.js` ji hodnotí proti kalibrované síle
      bota s RD 120). **Není to změkčení anti-farming pravidla** z `/game/:id/bot`: tam
      si soupeře vybíráš (nahrazuješ kamaráda, co nedorazil), tady sis vybral jen to,
      že chceš hrát. Soupeř se losuje podle tvého ratingu, jeho síla se kalibruje
      z reálných výsledků a ghost přehrává skutečné lidské odpovědi. Bot v souboji na
      odkaz i turnajová kola zůstávají nehodnocené.
  - **START: 4,72 MB → 4,6 kB.** Appka stahovala při startu celý fond (56 souborů)
    a do té doby byla bílá stránka — **2 923 ms na localhostu, kde není žádná síť**.
    Nově se stahuje `data/questions-index.json` (666 B) s počty na zemi a otázky se
    dotahují až při výběru země (`ensureQuestionsFor` v `selectCountries`, tedy před
    `applyPool`). Index je **generovaný a verzovaný** (`npm run build-index`), protože
    ho appka musí najít i v lokálním vývoji; že nezastaral, hlídá `validate` jako CHYBU.
    Záchranná síť: bez indexu se stáhne všechno jako dřív — radši pomalý start než
    mrtvá appka.
  - **FOND SE DĚLÍ NA VEŘEJNÝ A SERVEROVÝ (`online_only`).** Správné odpovědi musí být
    v prohlížeči kvůli offline hře, takže si je kdokoli mohl dohledat i pro hodnocenou
    online partii. Otázka s tímhle příznakem zůstává v repu i v databázi, ale
    **`build-public.js` ji z `dist/data` vyhodí**, do indexu se nepočítá a `pickQuestions`
    ji **preferuje**; zbytek dobírá z veřejných, protože prázdná online hra by byla horší
    než hra, kterou jde podvádět. Migrace `2026-09-06-online-only.sql`.
    **Obsah zatím žádný — je to mechanismus, ne hotový fond**, a `validate` to hlásí.
  - **Detail turnaje nehlídal pásmo.** Výpis ho hlídá od 2026-09-03, detail se zapomněl,
    takže si dospělý účet přečetl **dětský turnaj i s přezdívkami a skóre**. Reprodukováno
    živě. Vrací 404, ne 403 — cizí pásmo se nemá dozvědět ani to, že turnaj existuje.
  - **Výpis turnajů bral 20 NEJSTARŠÍCH**, takže při víc než dvaceti se čerstvě založený
    turnaj do seznamu nevešel a zakladatel ho nenašel. Nově nejnovější první. Odhalilo se
    to tím, že v testovací databázi se turnaje nahromadily (29 běžících) — **testovací
    „smetí" tu posloužilo jako simulace budoucího provozu**.
  - **DVĚ POLOŽKY Z OTEVŘENÉHO SEZNAMU NEPLATÍ, ověřeno:** poškozený token vrací **401**
    (ne 500 — nejspíš zásluha `_middleware.js`), a **odveta hodnocenou prohru nevyrobí** —
    zkusil jsem přesně ten scénář (zakladatel odehraje, soupeř o hře neví, posun o 3 dny,
    expirace) a rating soupeře se nehnul, protože `expireStaleGames` nehodnotí hru, kterou
    hráč nezačal. Odveta pořád vkládá soupeře bez jeho vědomí, ale škoda z toho není.
  - **CO ZŮSTÁVÁ JAKO BLOKÉR PRO OBCHODY** (neopraveno, je to krok 3 a 4):
    **účet nejde smazat** (mezi 24 endpointy taková cesta není, a Apple i Google to
    vyžadují u každé appky, která zakládá účty) a **appka není instalovatelná** —
    chybí manifest i service worker, takže offline nefunguje a Apple by ji jako pouhý
    obal webu odmítl.
  - **Testy:** `test:api` **148** (bylo 140), `test:offline` **800**, nový **`test:pool`**
    (8 kontrol, falešné `env.DB`, v CI). Všechny nové kontroly **ověřeny mutací** —
    včetně toho, že serverová otázka neunikne do `dist` a že se nepočítá do indexu.
  - **PAST PŘI MUTAČNÍM TESTOVÁNÍ NA WINDOWS, dvakrát za sezení:** PowerShell čte `.ps1`
    jako ANSI, takže **skript s diakritikou bez BOM spadne na parse error**; a
    `$ErrorActionPreference = "Stop"` + `npm ... 2>&1` shodí běh na prvním varování npm,
    protože 5.1 dělá z nativního stderr chybu. Skripty na mutace psát **bez diakritiky**
    (nebo s BOM) a exit kód číst z `$LASTEXITCODE`, ne z textu výstupu.

- **2026-09-06 — HOTOVO: vysvětlení a tlačítka jsou POD ILUSTRACÍ. Prázdno kolem obrázku 206 → 3 px na stranu. Rozhodla DVĚ věci: jeden obal místo dvou řádků mřížky, a obrázek POSTAVENÝ DO TOKU.**
  Dotažení předchozího zápisu (ten zůstává níž, protože jeho tři slepé uličky platí dál).
  Karta drží otázku, odpovědi a hlášku; **zisk bodů, vysvětlení a obě tlačítka se po
  odpovědi stěhují pod obrázek** (`presunPodObrazek` v [quiz.js](quiz.js), volaná
  z `answer()`, `timeoutReveal()` i `finishSteal()`). Karta tím zkrátí a rám, který ji
  lícuje, se stáhne s ní.
  - **1. Rám a blok pod ním jsou v JEDNOM OBALU `.qz-picwrap`**, mřížka zůstala
    dvousloupcová `"top top" "box pic"` beze změny. Obal lícuje s kartou
    (`align-self: stretch`), rám si uvnitř bere zbytek výšky (`flex: 1; min-height: 0`).
    Před odpovědí je blok prázdný, takže **rám = karta na pixel a glóbus zůstává velký**
    (naměřeno na osmi otázkách za sebou: 527/527, 503/503, 454/454…, glóbus 250–290 px).
  - **2. Po odpovědi se rám smrskne PŘESNĚ NA OBRÁZEK**, protože `.qz-pic` přejde do TOKU
    (`position: relative`) místo absolutního centrování. **Ne přes `aspect-ratio`** — ten
    by platil jen pro dnešní fond 16:9 a u čtvercových ilustrací (generátor je dělá od
    2026-09-01) by pruhy jen otočil o 90°. Takhle si rám vezme výšku toho, co v něm
    doopravdy je, ať je poměr jakýkoli. Komentář u `.qz-pic` varuje před obrázkem v toku
    (vnesl by přirozenou výšku 686 px) — to platí pro NEODHALENÝ rám tažený kartou; tady
    je šířka omezená na 412 px, takže se výška dopočte na 235 a nic se nenafoukne.
  - **3. Blok pod obrázkem je flex sloupec s `flex: 1`**, aby `.qz-frow { flex: 1 }` +
    `.qz-fbtns { margin-top: auto }` fungovaly stejně jako dřív uvnitř karty: vysvětlení
    hned pod obrázkem, **akce u spodní hrany — a ta lícuje s dolní hranou karty** (dolní
    hrany naměřeny shodně na všech vzorcích). Bez toho tlačítko viselo v půlce sloupce.
  - **PAST, na kterou jsem naletěl: `.qz-extra:empty { display: none }` má STEJNOU
    specificitu jako desktopové `.qz-picwrap > .qz-extra { display: flex }`**, takže ho
    pozdější pravidlo přebilo — prázdný blok si vzal `flex: 1` a rám se s ním o sloupec
    podělil (rám 225 px proti kartě 454, glóbus srazený z 290 na **149**). Vypadalo to
    jako chyba mřížky, přitom to byla kaskáda. Řeší `.qz-picwrap > .qz-extra:empty`.
  - **Mobil: obal se rozpouští `display: contents`** a řadí se `order` 1–4 (top, rám,
    karta, blok). Bez toho by „Další otázka" skončila hned pod obrázkem, tedy NAD
    odpověďmi. Pozor: `display: contents` mění rozvržení, ne strom — selektory se proto
    musely přepsat z `.qz-play > …` na potomkové.
  - **Online se nezměnil ani o pixel** — kreslí si otázku vlastní funkcí a obal nemá,
    takže mu dál platí pravidlo pro PŘÍMÉHO potomka. Ověřeno tak, že jsem rám v DOMu
    vyndal z obalu: `grid-area: pic`, `align-self: stretch`, výška = karta, jako dřív.
  - **Naměřeno** (1400 px, osm otázek): prázdno kolem obrázku **3 px** na stranu (bylo
    206 u nejhoršího případu), obrázek si drží plnou velikost 406×232, dolní hrany karty
    a pravého sloupce shodné. Ověřeno i na 375 / 768 / 899 / 900 / 1920 px, u otázky bez
    ilustrace (rám spadne na 116px pruh s vlajkou), po vypršení času a v párty.
  - **DRUHÉ KOLO TÝŽ DEN — kompozice pravého sloupce.** Hráč: *„ty dvě tlačítka můžou být
    klidně nad sebou… aby tato obrazovka dávala nějakou souměrnost."* Dvě změny, obě
    měřené:
    1. **Blok se drží OBRÁZKU, ne spodní hrany karty.** První verze ho roztahovala na
       zbytek sloupce (`flex: 1`) a akce lepila dolů — dolní hrany sice lícovaly, ale mezi
       vysvětlením a tlačítky zela **naměřená díra 214 px** a dvojice tlačítek se četla
       jako něco, co s textem nad ní nesouvisí. **Blízkost vyhrála nad zarovnanou spodní
       hranou:** obrázek, vysvětlení a akce jsou jedna věc (výsledek odpovědi). Prázdno
       pod nimi je vzduch, ne díra — nic se v něm nekreslí.
    2. **Tlačítka pod sebou, každé přes celou šířku sloupce.** Vedle sebe měla v 405px
       sloupci jen 199 px, takže se dlouhý popisek („Více o králi Janu Lucemburském")
       lámal na tři řádky a natáhl OBĚ na 75 px. Pod sebou drží pravý sloupec jednu
       svislou linku: obrázek, text, tlačítko, tlačítko — všechno 405 px.
    - **`min-height: 52px` + `line-height: 1.25` na obou tlačítkách**, jinak je jednořádkové
      38 px a dvouřádkové 56 a pod sebou je ten rozdíl vidět jako nedodělek (vedle sebe ho
      zakrývalo `align-items: stretch`). Nově 52/53. **Platí i na mobilu** (bylo 44 vs 62)
      a shodou okolností tím padá jeden bod z otevřeného seznamu dotykových cílů pod 44 px.
    - **TŘETÍ KOLO — MEZERY. Hráč: „tlačítka v pravé části příliš blízko u sebe. radil ses
      s designerem?" Neradil (dělal jsem to sám), tak jsem se zeptal dvou nezávislých.**
      Rytmus je nově **22 / 8 / 16 / 28** (obrázek → body → vysvětlení → „Více o…" →
      „Další otázka"), na mobilu o stupeň sražený **18 / 6 / 14 / 24**.
      - **Chyba nebyla velikost mezery, ale to, KDE vedla hranice skupiny.** Bylo 20 nad
        dvojicí a 10 uvnitř ní, tedy přesně obráceně: „Více o…" patří k vysvětlení téhle
        otázky, „Další otázka" je odchod ze scény. Hranice musí vést MEZI tlačítky.
      - **Číslo 28 je spočítané, ne odhad:** mezera pod ~25 % výšky prvku slepí dva bloky
        v jeden. Při tlačítku 52 px bylo 10 px **0,19×** a oko to četlo jako segmentovaný
        přepínač. Na oddělení je potřeba aspoň 0,5×. **Nediferencovaný přírůstek 10 → 14
        je past** — jen povolí, skupinu nevytvoří.
      - **8 px u zisku bodů je schválně nejtěsnější místo na obrazovce:** „Získáváš 100
        bodů" je nadpis výsledku a vysvětlení jeho tělo; při 12 px z nich byly dvě
        nesouvisející věty.
      - **PAST V KASKÁDĚ, na kterou jsem naletěl podruhé za den:** odsazení uvnitř bloku
        musí dělat výhradně `gap`, protože vlastní marginy dětí se k němu PŘIČÍTAJÍ.
        `.qz-play .qz-expl { margin-top: 6px }` stojí v souboru později a má stejnou
        specificitu jako reset, takže z 8px mezery udělalo 14 (a na mobilu 6 + 10 = 16).
        Řeší to reset o třech třídách.
      - **Designeři se rozešli v jedné věci a rozhodovalo se podle měření:** druhý chtěl
        mezi tlačítky jen 12 px a místo toho blok tlačítek ukotvit ke dnu karty
        (`margin-top: auto` se stropem 64 px). To je ale ta samá cesta, ze které vzešla
        naměřená **díra 214 px**, jen zastropovaná — a mezera by se navíc měnila otázku
        od otázky. Zvolen stabilní rytmus, který vypadá stejně u každé otázky.
      - **NEDĚLAT:** oddělovací linku mezi tlačítka (vektorová čára v malované appce je
        cizí těleso — stejný důvod jako plochá šipka), obal/podklad kolem pravého sloupce
        (čtyři rámečky nad sebou a próza v boxu), nafukovat tlačítka na 64–80 px, ani
        zaplňovat prázdno pod sloupcem dekorací. Prázdný papír je tu legitimní materiál.
      - **ČTVRTÉ KOLO — sekundární tlačítko odlehčeno** (hráč: „zkus to odlehčené
        tlačítko"). Ubírá se VÁHA, ne barva: rámeček 1 px místo 1,5, písmo 600 místo 700,
        rádius o 2 px menší, jemný podklad `rgba(47,125,120,.07)` a na desktopu výška
        **44 px místo 52**. Plocha zůstane, obrys zeslábne — „Další otázka" je plná,
        „Více o…" jen naznačená. Na mobilu zůstává 52 px (44 je dotykové minimum).
        - **Scoped na `.qz-picwrap > .qz-extra .qz-more`**, protože třídu `.qz-more`
          používá i online část („Zpět do turnaje", „Odveta"), kde to jsou samostatná
          tlačítka, ne druhé housle.
        - **Past se specificitou potřetí za den:** `… .qz-fbtns > button { min-height: 52px }`
          má díky elementu `button` specificitu 0,3,1 a přebilo by `… .qz-more` (0,3,0),
          takže 44 px se neprojevilo. Nutné `button.qz-more`.
        - **ZMĚŘENÝ DLUH: kontrast textu na tom tlačítku je 4,05–4,33 : 1**, WCAG chce
          u písma pod 18 px 4,5. Podklad z toho ubral ~0,15 — před ním to bylo 4,20–4,48,
          tedy taky pod hranicí. Spraví to ztmavení textu na `#27736f` (4,77–5,10) nebo
          rovnou na `#1f5f5c`, který v paletě už je (6,31–6,74). **Neprovedeno schválně:**
          paleta je hráčovo území (stejný důvod jako u devíti míst v seznamu níž).
      - **NABÍDNUTO A ZATÍM NEPROVEDENO:** vytáhnout kurzívní hlášku z karty ven pod ni,
        čímž by vznikla symetrie typu „vlevo objekt + volný text, vpravo objekt + volný
        text" a karta by se zkrátila o 60–110 px.
    - **Vysvětlení 12,5 → 13,5 px a řádkování 1,55.** V kartě bylo v rámečku mezi sousedy,
      teď stojí samo na papíře vedle silného obrázku a plného tlačítka — drobné šedé písmo
      by v té pozici zmizelo. Rytmus mezer je odstupňovaný podle pravidla o VZDUŠNOSTI:
      obrázek → text 14, uvnitř bloku 12, text → akce 20, mezi tlačítky 10.
  - **`test:offline` má 799 kontrol** (bylo 792) a všech šest nových je **ověřeno mutací**.
    Dvě mutace nejdřív PROŠLY, protože kontrola hledala podřetězec: `qz-picwrapX` prošlo
    přes `/qz-picwrap/` a `.qz-hl.pointsX` přes `/\.qz-hl\.points/`. **U kontroly názvu
    třídy nebo selektoru patří do vzoru i uvozovky** — jinak testuješ prefix, ne jméno.

- **2026-09-06 — ZADÁNÍ A TŘI SLEPÉ ULIČKY k tomu, co je o zápis výš hotové. Platí dál: takhle se to dělat NEMÁ.**
  Hráčův návrh, jak dostat pryč prázdno kolem ilustrace, aniž by se ořezávalo nebo
  zužovala karta: **zisk bodů, vysvětlení a obě tlačítka přesunout z karty pod obrázek.**
  Karta tím zkrátí, rám (který ji lícuje) s ní — a prázdno zmizí samo.
  - **ZADÁNÍ, které musí platit současně** (každý bod je věta, kterou hráč skutečně řekl):
    1. **Oba obdélníky stejně vysoké.** „Ty obdélníky měly zůstat stejně vysoké."
    2. **Karta si drží šířku.** „Nechtěl jsem zmenšit ten box" (zúžení 514 → 412 zamítnuto).
    3. **Glóbus před odpovědí zůstává velký.** „Proč jsi zmenšil i ten globus??? To jsem
       nechtěl." — poměr 16:9 se tedy smí týkat JEN odhaleného rámu.
    4. **Nic se neořezává.** Ani v CSS, ani ořezem souborů.
  - **OVĚŘENO, ŽE TO FUNGUJE** (prototyp i implementace): desktop ✓, mobil ✓, prázdno
    kolem obrázku **206 → 28 px**, obrázek si drží plnou velikost 412×235.
    Na mobilu MUSÍ blok dostat `order: 4`, jinak „Další otázka" skončí nad odpověďmi —
    ověřeno, že bez toho se hráč proklikne dál dřív, než uvidí výsledek.
  - **CO JE HOTOVÉ V KÓDU** (vráceno `git checkout`, ale postup platí): prázdný
    `<div class="qz-extra" id="qz-extra">` v `renderQuestion` uvnitř `.qz-play`, funkce
    `presunPodObrazek(box)` volaná z `answer()` i `timeoutReveal()` (přesune
    `.qz-frow` a `.qz-hl.points`), CSS `grid-area: extra` + `order: 4` na mobilu.
    **Steal se nepřesouvá** — je to akce pro dalšího hráče u stolu, patří k odpovědím.
  - **TŘI SLEPÉ ULIČKY. Problém je vždycky VÝŠKA RÁMU PŘED ODPOVĚDÍ**, protože karta se
    v mřížce `"top top" "box pic" "box extra"` táhne přes dva spodní řádky, a řádek
    s rámem tedy nemá co by ho roztáhlo:
    1. **`aspect-ratio: 16/9` na oba stavy** → rám 418×238 i s glóbem. Zmenší glóbus
       z 256 na 56 px. Porušuje bod 3 zadání.
    2. **`min-height: 100%` na neodhalený rám** → nefunguje, procenta se počítají z výšky
       rodiče, která je `auto`. Rám 418×**80**, glóbus 56.
    3. **`grid-template-rows: auto 1fr auto`** → řádek s rámem dostane zbytek výšky
       `.qz-play` (ta má `flex: 1`), takže rám **přeroste kartu** — naměřeno 765 vs 691.
  - **DIAGNÓZA PRO PŘÍŠTĚ: rám a text pod ním chtějí být v JEDNOM OBALU, ne ve dvou
    řádcích mřížky.** Mřížka ať zůstane dvousloupcová `"top top" "box pic"` (beze změny)
    a do pravé buňky přijde obal `<div>` s rámem a extra blokem pod sebou. Tím rám dál
    lícuje s kartou přes obal a nic se nesráží. Pozor: obal rozbije selektory
    `.qz-play > .qz-picframe` (jsou na přímého potomka) a mobilní `order` — obojí se
    musí přepsat na nový obal. V rychlém prototypu přes DOM to takhle fungovalo.
  - **Proč se to tehdy nedodělalo:** tři nepovedené pokusy za sebou v jedné dlouhé session.
    **Diagnóza se druhý den potvrdila a je postavená** — viz zápis o kus výš; tenhle bod
    zůstává kvůli těm třem uličkám a kvůli zadání, které dál platí.

- **2026-09-05 — VYZKOUŠENO A ZAMÍTNUTO (potřetí): sahat na rám ilustrace kvůli prázdnu kolem ní. Čeká se na ČTVERCOVÉ obrázky, ne na CSS.**
  Hráč hlásil, že ilustrace u otázky je „zbytečně oříznutá". Měřením se ukázalo, že
  oříznutá NENÍ — jen zabírá **35 % rámu**: obrázek 412×235 v rámu 418×648, tedy dva
  rozmazané pruhy po 206 px. Rám je vysoký proto, že lícuje s kartou (`align-self:
  stretch`), a karta u dlouhé otázky se čtyřmi odpověďmi pod sebou vyroste na 648 px.
  - **Klíčové číslo, ze kterého plyne všechno ostatní: obrázek je limitovaný ŠÍŘKOU
    rámu, ne jeho výškou.** Ilustrace 16:9 v rámu širokém 412 px může být vysoká
    nejvýš 235. Zvětšovat rám na výšku tedy nepomůže, jen přibude prázdna.
  - **Zkusil jsem dvě cesty a hráč obě zamítl:**
    1. **Strop výšky rámu** (320 px, pak 250 px). Prázdno kleslo z 206 na 10 px, ale
       rám se přestal rovnat kartě — *„ty obdélníky měly zůstat stejně vysoké"*.
    2. **Poměr sloupců 5:4 → 4:5** (rám širší než karta). Obrázek by byl o 56 % větší
       (514×294 místo 412×235), jenže se to platí šířkou karty: 514 → 412 px, kde se
       otázka i tlačítko „Více o…" lámou na příliš mnoho řádků — *„nechtěl jsem zmenšit
       ten box"*. Pro pořádek naměřeno i 3:4 (obrázek 160k px), tam je karta 397.
  - **ROZHODNUTÍ: nechat to být a počkat na obsah.** Generátor dělá od 2026-09-01
    čtvercové ilustrace (1:1); ty budou v témže rámu vysoké **412 px místo 235**, tedy
    o 75 % víc, a to bez jediného oříznutého pixelu. Cesta je tedy přegenerovat fond
    (`node scripts/gen-irony-images.js --force`), ne dolaďovat CSS.
  - **Ořez po stranách (`cover`) byl nabídnut a odmítnut** — u 340 px výšky by se
    skrylo 30 % šířky, u 450 px skoro polovina. U scén, kde se něco děje po stranách,
    by to ubralo pointu.
  - **PAST PŘI MĚŘENÍ, kvůli které jsem nejdřív hlásil neexistující ořez:** panel
    prohlížeče byl skrytý (`document.visibilityState === "hidden"`), takže se animace
    odhalení nespustila a obrázek držel počáteční `scale(1.07)` z `@keyframes qz-picin`
    — `getBoundingClientRect` pak vrátil 440 px v rámu 418 a vypadalo to na ořez.
    **Skutečný stav se změří až po `img.getAnimations().forEach(a => a.finish())`.**
    Je to tatáž třída pasti jako zapsané „rAF neběží, když je panel skrytý" (2026-09-03).

- **2026-09-04 — Průřezový audit: fond raději PRÁZDNÝ než cizí, a dvě „připravené, ale nezapojené" věci v CSS.**
  Čtyři paralelní audity (server, online klient, offline klient, CSS/přístupnost).
  Nálezy jsem ověřoval sám — agenti hlásí i věci, které neplatí, a jeden dopad nadsadil
  o tři řády (viz „ghost v blesku" mezi otevřenými).
  - **`bandPool()` tiše podstrčil cizí fond a byl to nejzávažnější nález.** Každá větev
    měla `if(f.length) pool=f`. `data.questions` je přitom fond UŽ ZÚŽENÝ výběrem země
    a tématu, takže „pásmo tu nemá nic" je běžný stav: **203 z 495 kombinací země × sekce
    nemá jedinou dětskou otázku.** Dítě, které si vybralo Rakousko → Sport, tedy dostalo
    otázky psané pro dospělé a poznalo to leda podle hvězdiček — přesně to, co se
    opravovalo 2026-08-24, jen jinými dveřmi. **Fond teď říká pravdu (klidně prázdno)**
    a hráči se to řekne: start je zablokovaný a obrazovka vysvětlí proč
    (`prazdnoNote` v sólu, `partyPrazdnoNote` u stolu) + pojistky ve `startGame`/`startParty`.
  - **Dvě věci byly v CSS připravené, ale nikdo je nezapojil.** `.qz-a.locked` má
    hotový vzhled odpovězené dlaždice včetně komentáře, proč vznikl — jenže tu třídu
    **nikdo nenastavoval**, takže odznak zůstal tealovým kolečkem s písmenem a zelený
    text v něm měl kontrast **1,45:1**. Správnost fakticky nesla jen barva rámečku.
    Poučení: **existující CSS pravidlo není důkaz, že se používá** — grep na název třídy
    v JS je otázka na dvě vteřiny.
  - **`repeat(4, 1fr)` u odpovědí = táž past jako u dlaždic 2026-09-03**, jen na hlavní
    obrazovce a tři měsíce nepovšimnutá. `1fr` je `minmax(auto,1fr)`, `auto` u dlouhého
    slova je jeho šířka, `.qz-shell` má `overflow: clip` → text zmizí a nedá se
    doscrollovat. Změřeno na 320 px: 8 px za okrajem, u nejdelšího slova ve fondu 167 px;
    **559 z 3742 otázek** má v možnosti slovo ≥ 13 znaků. Nutné je `minmax(0,1fr)`
    **i** `overflow-wrap: anywhere` — jedno bez druhého nestačí.
  - **Karta „Více o…" visí v `#qz-shell` jako SOUROZENEC `#qz-body`**, takže ji překreslení
    otázky neodstraní. Enter pod otevřenou kartou proto posunul hru a karta zůstala viset
    nad novou otázkou (v párty se navíc posunul tah). Nově ji Enter/mezera/Escape zavře
    a hrou nehne. **Escape neuměl do té doby nikdo.**
  - **Server:** `matchedResponse` mazal řádek fronty dřív, než ověřil, že hra existuje —
    kdo pollnul v okně mezi zamčením soupeře a `INSERT INTO games`, dostal `matched` na
    neexistující hru, spadl na 404 a po 48 h mu naskočila **hodnocená prohra za partii,
    kterou nikdy neviděl**. `match.js` byl navíc pátá cesta zakládající hru a jediná bez
    rate limitu (počítá se až při skutečném založení, ne při zařazení do fronty).
  - **`schema.sql` neměl `q_served` a `replay_answers` v seznamu `DROP TABLE`** — přesně
    past, před kterou varuje komentář o tři řádky výš (`db:init` spadne v půlce).
    Hlídá to nově `test:offline`.
  - **`fondy.json` → `victory` nemělo pásmo `starsi`.** `resolveQuip` spadne přes
    `?? Object.values(quip)[0]` na první klíč, tedy na DĚTSKÉ hlášky — puberťák po každé
    výhře dostával „Zeměkoule se dnes točí jen pro tebe!". Test teď hlídá všechna tři
    pásma u každého fondu členěného po pásmech.
  - **PAST, na kterou jsem naletěl DVAKRÁT za jedno sezení: grep na zakázaný vzor chytá
    vlastní komentáře.** Kontrola „není v migraci `DROP`?" vyhlásila poplach na větě
    „žádný DROP ani DELETE", a kontrola nasazeného `bandPool` na komentáři, který ten
    starý stav popisuje. **Před hledáním zakázaného vzoru odstraň komentáře.**
  - **PAST, která mě stála práci: `git checkout -- soubor` na necommitnuté opravy.**
    Chtěl jsem vrátit mutaci a smazal jsem tím celou dávku úprav v `quiz.js`. Na mutační
    testy patří kopie souboru stranou, ne git.
  - **Testy:** `test:offline` **792** (bylo 693), `test:api` 138, `test:ghost` 67.
    Nové kontroly ověřeny mutací.
  - **CO ZŮSTÁVÁ OTEVŘENÉ** (ověřeno, že platí, ale neopraveno):
    - **Odveta umí vyrábět hodnocené výhry** — `rematch.js` vloží soupeře bez jeho vědomí
      a po 48 h se hra vyrovná. Nese to CLAUDE.md jako otevřené od 2026-09-03.
    - **Odchod z čekárny křížkem nechá hráče ve frontě** (`DELETE /match` posílá jen
      tlačítko „Zrušit hledání"), takže může být spárován do hry, o které neví.
    - **Hra proti botovi se založí i když server bota odmítl** (503/409 se nekontroluje).
    - **`join.js` nekontroluje `game.status`** — do expirované hry na odkaz jde vstoupit,
      odehrát ji a nedostat žádný rating.
    - **`GET /api/tournament/:id` nemá kontrolu pásma** (listing ji od 2026-09-03 má).
    - **Poškozený token vrací 500 místo 401**, takže si ho klient nesmaže a API zůstane
      zablokované; `auth.js` volá `atob` bez `try`.
    - **Ghost přehrává odpovědi napříč časovými kontrolami** — `replay_answers` neukládá
      `limit_s`, takže odpověď z dvacetivteřinové hry se v blesku počítá jako vypršení.
      **Agent to označil za „systematické", ale změřeno je to 2 z 3212 vzorků (0,06 %)**
      — dnes zanedbatelné, s růstem podílu denní pětky ale poroste.
    - **Appka stáhne při startu 4,71 MB otázek a do té doby je bílá stránka** (žádný
      spinner), i když hráč míří jen do Světové ligy.
    - **Kontrast malých textů pod 4,5:1** — naměřeno u devíti míst (`.qz-tbadge` 2,21:1,
      `.zk-statusico` 2,06:1, placeholder 2,30:1, `.qz-plturn` 2,97:1, `.qz-hl` 3,62:1,
      `.zk-dangerlink` 3,74:1, `.qz-globecap` 4,11:1; bílá na korálu 3,04:1 projde jen
      u 19px `.qz-go`, ne u `.qz-btn-start`). **Neopraveno schválně:** je to plošný zásah
      do palety a vzhled je hráčovo území, ne moje. `--muted` je naopak v pořádku (5,02:1),
      starší poznámka o 4,15:1 už neplatí.
    - **Dotykové cíle pod 44 px** — `.qz-bandbtn` 40×25, `.qz-resume-del` 24×24 (9×),
      `.qz-crumb` výška 18, `.qz-close` 34×34. Herní `.qz-a` je v pořádku (64/52 px).
      Taky plošná změna rozměrů, tedy k rozhodnutí, ne k tichému provedení.
    - **Dlaždice pásem nejsou na desktopu čtvercové** — `.qz-tiles:not(.qz-tiles-sec) .ic-img`
      (specificita 0,3,0) přebíjí `aspect-ratio: 1/1` (0,2,0); na 1400 px naměřeno 115×134.
    - **`applyRotation()` není navěšená na `resize`/`orientationchange`** — otočení tabletu
      uprostřed párty nechá starý `scale` a obsah může zůstat useknutý do další otázky.
      `resizeGlobe` i `positionPickHead` na `resize` navěšené jsou, takže je to opomenutí.
    - ~~Párty jméno bez `maxlength`, „✕ odebrat" mimo obrazovku, karta „Více o…" mimo
      obraz, pop-up bez fokusu a Escapu, online hláška se zlatým rámečkem, online bez
      fokusu na první odpověď~~ — **VYŘEŠENO 2026-09-04** (tentýž den, druhá dávka):
      `min-width: 0` + `overflow-wrap` u `.qz-plmeta` a `.qz-standname`, `maxlength=20`,
      `.qz-cardov` na `position: fixed` (v párty se díky `transform` na shellu dál otáčí
      se hrou), fokus a Escape v pop-upu, `.qz-ht` místo `.qz-hlaska` v online.

- **2026-09-03 — „Ghost" soupeř: online hra přehrává SKUTEČNÉ lidské odpovědi z banky místo syntetického bota. MECHANIKA hotová a nasazená; PREZENTACE (jméno, přiznání bota) je vědomý další krok.**
  Řídká základna (~19 účtů) znamená, že dva lidé se ve stejném ~15s okně živého duelu
  prakticky nepotkají — „Hledám soupeře" skoro vždycky skončí botem a to čekání je
  divadlo. Řešení podle toho, jak to dělají casual hry: **soupeř přehraje reálnou lidskou
  odpověď na tutéž otázku** (její trefu i čas), takže má lidské načasování a chyby a nedá
  se prokouknout jako skript. Reálný člověk vs. člověk pak žije přes odkaz a turnaje.
  - **Nová tabulka `replay_answers`** (migrace [2026-09-03-replay-answers.sql](migrations/2026-09-03-replay-answers.sql),
    přírůstková) = banka lidských odpovědí po otázkách: `question_id`, `band`, `correct`,
    `ms`. **Anonymní schválně** — bez user_id a bez přezdívky. Nese jen chování, ne
    identitu: kvůli soukromí a aby to nebyla impersonace konkrétního účtu.
  - **Plní se v `settleIfDone`** ([functions/_lib/settle.js](functions/_lib/settle.js), `bankHumanAnswers`)
    z odpovědí LIDSKÝCH hráčů (daily/duel/odkaz — offline sólo server nevidí, to nevadí).
    Boti i ghost jsou vyfiltrovaní přes `is_bot` (píšou pod účet bota), takže **banka
    nesbírá sama sebe — žádná zpětná smyčka.** Best-effort a AŽ ZA zámkem `status='done'`,
    takže běží právě jednou a případný pád nerozbije vyrovnání hry.
  - **Zabudováno do `botPlay`** ([functions/_lib/bot.js](functions/_lib/bot.js)), ne jako
    nová funkce: tři volání (`/game/:id/bot`, `/tournament/:id/bot`, `rematch`) se tím
    stala ghost-schopná **beze změny**. Pro každou otázku losuje vzorek z banky (dané
    pásmo); **chybí-li otázka v bance (cold start), spadne na pravděpodobnostní model
    bota** — otázku po otázce. `question_id` (ne `q_index`, ten je pozice v konkrétní hře).
  - **Rating zůstává poctivý:** ghost hraje pod účtem bota, takže se kalibruje týmž
    strojem (`calibrateBot`) — síla bota časem konverguje k tomu, jak reálně z banky hraje.
    Self-correcting, žádný fake člověk v žebříčku.
  - **PREZENTACE — POSTAVENO 2026-09-04 (hráč schválil).** Mechanika je neviditelná; tohle
    ji zviditelnilo, aby soupeř působil jako člověk:
    - **Lidské jméno místo přezdívky bota.** `souperJmeno(nick, isBot, klic)` v online.js:
    účet bota se NEPŘEJMENOVÁVÁ (`nick_lower` je UNIQUE — baking jmen do účtů by je zabral
    reálným hráčům a byla by to jen zásoba 6), jméno je jen ZOBRAZENÍ ze zásoby 36, odvozené
    z **id hry**: stabilní v rámci hry (na všech místech i při dotazování), různé hru od hry.
    Aplikuje se u živého proužku soupeře, ve výsledcích a v hlášce „Nastoupil …". **Server
    dál posílá `is_bot`** (rozbor/žebříček ho potřebují, `test:api` na něj spoléhá) — jen se
    nekreslí. Štítek „(bot)" i slovo „bot" z UI pryč.
    - **Zrušené fingované čekání.** `BOT_AFTER_MS` 15→**4 s** (a turnaj 8→4 s); klient na
    `offer_bot` nasadí soupeře **AUTOMATICKY** (`vezmiSoupere`, guard `vzato` proti dvojímu
    založení), místo aby čekal na klik. Reálný člověk se stihne spárovat v těch pár vteřinách
    (`matched` má přednost). Tlačítko „Vezmi bota" → „Hrát hned" (přeskočí i ty 4 s).
    - **Dlaždice přeznačena:** „Proti živým soupeřům. Zatím převážně z Česka." → **„Rychlé
    souboje o rating. Zatím hlavně z Česka."** (drží českou sebeironii, neslibuje real-time
    živého člověka). Uvítací texty lobby („Hraješ proti dospělým…") zůstávají — popisují
    věkovou ligu, ne živost, a ghost přehrává reálné lidi daného pásma, takže platí.
    - **Ověřeno v prohlížeči end-to-end:** „Hrát teď" naskočí rovnou do hry (žádné čekání),
    výsledek ukázal soupeře **„Marek ★ 795"** — lidské jméno, žádné „(bot)". `souperJmeno`
    ověřeno i jednotkově (36 jmen, stabilní na hru, jen na bota). `test:api` 138 beze změny.
  - **Testy:** [scripts/test-ghost.js](scripts/test-ghost.js) (`npm run test:ghost`, v CI)
    ověřuje přes FALEŠNÉ `env.DB` (žádná síť/D1), že se banka přehrává a při prázdné
    spadne na model — **ověřeno mutací** (vypnutí banky → test spadne). Plnění banky
    ověřeno ŽIVĚ: dohraná daily přidala přesně 5 řádků. `test:api` 138 beze změny
    (prázdná banka = původní chování bota).
  - **Past: `wrangler d1 execute --local --file migrace.sql` shodila zámek běžícího dev
    serveru** (exit 255, tabulka nevznikla), zatímco jednotlivé `--command` prošly. Když
    migrace přes `--file` lokálně tiše selže, pusť příkazy po jednom, nebo dev server na
    chvíli zastav.

- **2026-09-03 — Online část kreslila plochou šipku „→"; sjednoceno na malovanou `handArrowSvg`. Pravidlo jsem NEMĚL zapsané, proto se vracelo.**
  Hráč ukázal tlačítko „Pokračuj" s malovanou šipkou a řekl *„všude měla být tahle"*.
  Offline část (`quiz.js`) používá ručně kreslenou `handArrowSvg()` odjakživa, ale **celý
  `online.js` kreslil plochý typografický glyf `→`** na 20+ tlačítkách, v `backBar` (`←`)
  i na dlaždici „Hrát teď" (`zk-heroarrow`). Je to stejný princip jako u hvězdy skóre
  (2026-09-03: plochý vektor v malované appce = cizí těleso → malovaná `ico-star.png`).
  - **Příčina, proč „zase": pravidlo nikde nebylo.** Prošel jsem CLAUDE.md, paměť
    i `git log --grep=šipk` / `-S zk-heroarrow` — ani zmínka. Naopak jediný záznam
    (2026-07-23) šipky jako „typografické ovládací glyfy" výslovně POVOLOVAL. Řídil jsem
    se špatným záznamem. **Nově je pravidlo mezi konvencemi nahoře, ne jen tady v logu.**
  - **`handArrowSvg` je v `online.js` KOPIE** (soubor je samostatný IIFE, na funkci
    z `quiz.js` nedosáhne — stejně jako `esc`/`plur`). Napsaná konkatenací místo template
    literalu, ať sedí do stylu `online.js`; výstup je bajtově shodný s quiz.js. Komentář
    u obou říká „změníš-li doodle, uprav OBĚ".
  - **Dvě tlačítka nastavovaná přes `.textContent` (nabídka bota v čekárně) přepnuta na
    `.innerHTML`** — do textContent SVG nejde. Text je statický, bez vstupu hráče.
  - **`.zk-heroarrow` CSS se neměnilo** — má `font-size:22px; color:var(--teal)`, SVG bere
    velikost v `em` a `currentColor`, takže sedne barvou i velikostí bez zásahu. Na
    korálovém `.qz-go` je šipka bílá ze stejného důvodu (`currentColor`).
  - **Regresní pojistka v `test:offline` (683 kontrol, +4):** po odstranění komentářů nesmí
    v `quiz.js` ani `online.js` zůstat jediný glyf `←`/`→`. Ověřeno mutací (vložení plochého
    `→` do tlačítka → chyceno; čistá appka 0).
  - **Ověřeno v prohlížeči** na třech kontextech: dlaždice „Hrát teď", „Zpět do hry" (levá,
    flipnutá) i korálové „Uložit e-mail" / „Změnit pásmo" (bílá šipka). Nasazeno na produkci.

- **2026-09-03 — Druhá dávka z auditu: rate limity jsou ATOMICKÉ a platí na všech čtyřech cestách. Plus zámek PINu, whitelist a záchytný bod API.**
  Pokračování předchozího zápisu; otevřené body dál v `AUDIT_REPORT.md`.
  - **`checkRateLimit` nahrazen `limitUctu` / `limitIp`** — jedním atomickým příkazem
    místo dvojice `SELECT` → `UPDATE`. Stará verze pustila souběžné požadavky všechny
    najednou, protože přečetly stejnou hodnotu: limit fakticky znamenal „N DÁVEK za
    hodinu, každá libovolně velká". O všem teď rozhoduje `WHERE` uvnitř příkazu
    a odpověď se čte z `meta.changes` — stejný vzor jako zámek v `settle.js`.
    **Poučení: mé tehdejší „ověřeno trojím způsobem" bylo třikrát SEKVENČNÍ**, takže
    tuhle třídu chyby minulo. Souběh se přes lokální wrangler vynutit nedá.
  - **Limit zakládání hry platí na VŠECH čtyřech cestách**, ne jen v `api/game/index.js`.
    Nejlevnější obchvat byl turnajový bot: každé volání založilo hru, dva hráče, deset
    odpovědí a deset viděných otázek, a to bez jediné odpovědi hráče.
  - **U friend_code se počítadlo navyšuje PŘED vyhledáním kódu — NEPŘEHAZUJ TO.**
    Zkusil jsem vyhledávat první a počítat až neúspěch (vypadá to čistěji, protože
    „počítají se jen neúspěchy"), jenže tím zámek přestal platit pro správný kód: kdo
    si deseti tipy zamkne hodinu a v jedenáctém se trefí, mohl by ho použít. U ochrany
    dětí je to zrovna to podstatné. **Odhalil to existující test** „ani platný kód po
    limitu neprojde". Aby přitom dál platilo „kdo kód dostal, na limit nenarazí",
    se pokus při ÚSPĚCHU zase odečte.
  - **Past při té úpravě:** smazal jsem s blokem limitu i `const now`, kterou používá
    zápis přátelství o dvacet řádků níž — projevilo se to jako 500 na úspěšné cestě.
    Test to chytil okamžitě; grep na osiřelé proměnné po smazání bloku se vyplatí.
  - **`TC_NAMES` místo indexace `TIME_CONTROLS[x]`.** `TIME_CONTROLS["constructor"]`
    vrací funkci z prototypu, takže kontrola `if (!tc)` takové jméno pustila — a u turnaje
    se dokonce ULOŽILA do databáze, čímž vznikla položka, která každému, kdo do ní vstoupí,
    vrací chybu. Do `bot.js` a `play.js` přidána i pojistka pro už uložené rozbité turnaje.
  - **Zámek přihlašování se při zamčení už nenuluje** a s každým dalším neúspěchem se
    prodlužuje (10, 20, 30 … minut). Dřív se zapisovalo `login_fails = 0`, takže po
    vypršení zámku měl útočník znovu plných osm pokusů — trvale ~48 za hodinu donekonečna.
    Úspěšné přihlášení počítadlo pořád nuluje, takže poctivého hráče eskalace nepotká.
  - **Pásmo turnajů se bere z účtu, ne z `?band=`.** Přes parametr šlo vypsat běžící
    DĚTSKÉ turnaje a přes detail pak přezdívky a skóre jejich účastníků. Stejná třída
    díry, jakou se u denní pětky a her zavírala 2026-08-31 — na turnaje se zapomnělo.
  - **Nový `functions/_middleware.js`.** Neošetřená výjimka dřív minula `json()`/`fail()`
    a klient dostal HTML stránku Cloudflare, na které `r.json()` selhalo. Podrobnost
    chyby se ven neposílá, jen loguje.
  - **Ověřeno:** `test:api` 138, `test:offline` 679, `validate` 0 chyb.
    **Pozor na známou nestabilitu:** kontrola „usazený hráč silou bota pohnul" je
    nedeterministická (rating bota závisí na losu otázek, viz zápis 2026-09-01) —
    spadla jednou ze tří běhů, pak dvakrát po sobě prošla. Není to regrese.

- **2026-09-03 — Audit našel DVĚ VOLBY, na které se nedalo kliknout. Obojí byla stará vada, obojí měřitelná.**
  Průřezový audit (server, klient, CSS a přístupnost) — celý zápis je v `AUDIT_REPORT.md`.
  Nejzávažnější nález nebyl bezpečnostní, ale úplně obyčejný: **dvě volby na hlavní
  cestě do hry byly fyzicky nedosažitelné.**
  - **Výběr pásma přetékal na KAŽDÉM telefonu.** Při 375 px `scrollWidth 430` proti
    `clientWidth 375` — dlaždice „Dospělí" byla rozseknutá v půlce a na její pravou
    půlku nešlo kliknout. A protože `.qz-shell` má `overflow: clip`, nedalo se k ní
    ani doscrollovat. „Jdeme na to" je přitom `disabled`, dokud pásmo nevybereš.
  - **Výběr témat ořezával DVĚ Z DESETI témat na tabletu** (640–817 px). Při 700 px
    mřížka `142px ×5` = 796 px v kontejneru širokém 700.
  - **Společná příčina: `1fr` je `minmax(auto, 1fr)`, a `auto` u obrázku s pevnou
    šířkou je ta šířka.** Stopa se proto nesmrskla a mřížka rostla přes kontejner.
    Řešení je `minmax(0, 1fr)` u sloupců **a zároveň** `max-width: 100%; height: auto;
    aspect-ratio: 1/1` u obrázku — jedno bez druhého nestačí. Online část to měla
    správně už dřív (`.zk-bandpick` sráží obrázek pod 480 px).
  - **Ověřeno měřením na 320 / 375 / 640 / 700 / 1400 px: přetečení 0 px všude.**
    Screenshotem doloženo, že „Dospělí" i „Historie" jsou celé v obraze.
  - **Zrušeno `user-scalable=no`** v `hra.html`. Porušovalo WCAG 1.4.4 a bylo to
    zároveň jediná úniková cesta z obou přetečení, dokud existovala.
  - **`qz-school` se nově sundává i v `close()`.** Přidává ji `startSchool()`, ale
    odebíraly jen `startGame`/`startParty`/`resumeSave` — po sekvenci škola → „×" →
    Světová liga tedy zůstávala na shellu a online otázka se kreslila v promítacím
    písmu, protože online recykluje přesně ty třídy, které `.qz-school` zvětšuje.
  - **`cc` doplněno do `SELECT`u** v `q/[n].js` — přidal jsem 2026-09-03 do odpovědi
    `cc: q.cc` s komentářem, že se posílá výslovně, ale do dotazu jsem sloupec nedal.
    Glóbus v online tedy fungoval jen díky fallbacku z prefixu id, který jsem označil
    za pojistku pro staré hry. **Kód a komentář si odporovaly.**
  - **Nově je CI** (`.github/workflows/kontroly.yml`): `node --check` na oba klientské
    skripty, `validate`, `test:offline`. Schválně jen to, co nepotřebuje síť ani
    databázi. Důvod je konkrétní: téhož dne jsem si `quiz.js` rozbil zpětným apostrofem
    v komentáři uvnitř template literalu a appka se přestala vykreslovat úplně.
  - **CO ZŮSTÁVÁ OTEVŘENÉ, viz `AUDIT_REPORT.md`:** obnova PINu je v produkci mrtvá
    a přitom loguje odkaz i s e-mailem; rate limit pokrývá jednu ze čtyř cest
    zakládajících hru a `checkRateLimit` není atomický (obojí moje práce z 2026-09-02);
    odveta umí vyrobit hodnocené výhry; `TIME_CONTROLS[x]` prochází přes prototyp;
    zámek přihlašování se při zamčení nuluje; kontrast `--muted` je 4,15:1 místo 4,5:1.

- **2026-09-03 — Glóbus na rozcestníku je za NADPISEM, ne za dlaždicemi. Dvě předchozí verze spadly na magickém čísle.**
  Hráč se ptal, „kdo změnil posunutí glóbu dolů za dlaždice" — odpověď byla, že nikdo
  (je tam beze změny od 2026-07-21), ale výsledný dojem mu vadil a chtěl ho výš.
  - **Posunout nestačilo, muselo se i zmenšit.** Nad dlaždicemi je jen ~195 px místa,
    zatímco glóbus měl 500 px. Nově **360 px** (`min(360px, 70vw)`).
  - **DVĚ ŠPATNÉ CESTY, ať je nikdo nezkouší znovu:**
    1. **`top: -40px`** (kotva k hornímu okraji obrazovky) — rozešlo se na okně vysokém
       1250 px: obsah se centruje svisle a klesl doprostřed, glóbus zůstal nahoře
       a nadpis skončil až na jeho spodní hraně.
    2. **`translateY(-317px)`** od středu obsahu — přežilo změny výšky okna, ale spadlo
       na TELEFONU: tam jsou dlaždice pod sebou, obsah je dvakrát vyšší a pevný posun
       nestačil, takže glóbus skončil za první kartou.
    Obojí byla **magická čísla vázaná na výšku obsahu**, která se mezi rozvrženími mění.
  - **Co funguje: glóbus je SOUROZENEC NADPISU uvnitř `.qz-titlewrap`** (drobná změna
    HTML v `renderModePick`). Centruje se na nadpis, takže drží při jakékoli výšce okna.
  - **TŘETÍ past, čistě CSS: `inset: 0; margin: auto` NECENTRUJE prvek, který je VĚTŠÍ
    než jeho rodič.** Obal má šířku nadpisu (~194 px), glóbus měl 360 — vodorovně se
    `margin: auto` vzdalo a zarovnalo ho doleva, ZATÍMCO SVISLE vycentrovalo. Vypadalo
    to jako záhadný posun v jedné ose. Správně je `left/top: 50%` + `translate(-50%, …)`,
    které na poměru velikostí nezávisí.
  - **ČTVRTÁ past: `#qz-shell` má skryté přetečení**, takže glóbus vyčnívající nad horní
    okraj se ořezával (o 39 px na okně vysokém 900). Nahoře je jen 44 px odsazení, kdežto
    glóbus sahá 150 px nad střed nadpisu, a zvětšit odsazení nejde — na 700 px se obsah
    sotva vejde. Vyřešeno posunem na `translate(-50%, -35%)` (tedy o kousek níž než
    přesný střed) a zmenšením na 300 px. Posun je v procentech VLASTNÍ velikosti glóbu,
    takže přežije i jeho případnou změnu.
  - **Ověřeno na pěti velikostech** (375×812, 1280×700, 1280×1250, 1920×900, 1920×1080):
    posun středu proti nadpisu **0 px** a ořez shora **0 px** všude. Důkaz, že se glóbus
    váže na nadpis a ne na okno, je v tom, že překryv s dlaždicemi vyjde na desktopu
    shodně bez ohledu na výšku okna — to se u obou zamítnutých verzí lišilo.
  - **PAST, na kterou jsem naletěl cestou: HTML komentář uvnitř template literalu nesmí
    obsahovat ZPĚTNÉ APOSTROFY.** Napsal jsem do něj `` `.qz-titlewrap` `` a tím řetězec
    ukončil — appka se přestala vykreslovat úplně a v konzoli bylo jen záhadné
    „titlewrap is not defined". `node --check quiz.js` to odhalí okamžitě.

- **2026-09-03 — NASAZENO NA PRODUKCI. Tři pasti, z toho dvě nové, a jedna z nich by mě málem donutila hlásit neexistující únik.**
  Nasazeno všechno z 2026-09-02 a 09-03. **Produkce má 19 SKUTEČNÝCH ÚČTŮ** (zápis
  z 2026-09-01 mluví o nule — od té doby se lidé zaregistrovali), takže destruktivní
  postupy byly úplně mimo hru a všechno se dělalo přírůstkově.
  - **Pořadí: migrace → obsah → deploy.** `migrations/2026-09-02-rate-limits.sql`
    (4× ALTER + 1× CREATE, ověřeno grepem, že tam není `DROP`/`DELETE`), pak
    `db:sync` (150 INSERTů s `ON CONFLICT DO UPDATE`), pak `pages deploy`.
    Po každém kroku ověřeno, že **19 účtů a 19 ratingů zůstalo netknutých**.
    Obsah byl skutečně zastaralý: dětské otázky měly starý opener u **617 otázek**,
    po syncu 155 — přesně jako v repu.
  - **PAST 1 (známá, ale s jiným číslem): wrangler sáhl po CIZÍM ÚČTU.**
    `npx wrangler whoami` hlásilo správný účet `3005fa92…`, ale požadavek šel na
    `88fa409d…` a spadl na **7403** („account is not valid or is not authorized"),
    ne na 7404, které má zapsané `wrangler.toml`. Řeší to dokumentovaná proměnná:
    `CLOUDFLARE_ACCOUNT_ID=3005fa92056c05be6e87ea85a5df5ab9` **před každým**
    `wrangler d1 execute --remote`. **Samotné `whoami` tedy NESTAČÍ jako ověření.**
  - **PAST 2 (nová): `wrangler pages deploy` bez `--branch` nasadí NÁHLED, ne produkci.**
    První nasazení skončilo na `claude-lobby-rozehrane-hry.zemekviz.pages.dev` a ostrá
    adresa `zemekviz.pages.dev` starý kód **nadále servírovala** — ověřeno grepem na
    „Světová liga": náhled 1×, produkce 0×. Produkční větev projektu je **`master`**
    (`wrangler pages deployment list` ji ukáže ve sloupci Environment). Nasazuj tedy
    `npx wrangler pages deploy dist --project-name zemekviz --branch master`
    a **předtím posuň `master`**, ať produkce neběží na kódu, který v master větvi není;
    tady to byl čistý fast-forward (ověřeno `git merge-base --is-ancestor`).
  - **PAST 3 (nová, a nejzrádnější): kontrola úniku souborů podle HTTP kódu NEFUNGUJE.**
    `CLAUDE.md`, `schema.sql`, `wrangler.toml` i `d1-seed.sql` vracely na produkci **200**
    a vypadalo to na sedminásobný únik. Ve skutečnosti je to **SPA fallback** — každá
    neznámá cesta vrátí `index.html` s kódem 200, což potvrdila vymyšlená
    `/tohle-neexistuje`, která vrátila totéž. **Kontroluj OBSAH odpovědi, ne status.**
    (Skutečná pojistka je stejně jinde: `dist/` ty soubory vůbec neobsahuje, což se
    ověřuje lokálně po `npm run build`.)
  - Ověřeno na ostré adrese s obejitím cache: `Světová liga`, `ZKPicframe`, `ico-star`,
    „vítej v aréně vědomostí" i „Co jsi hrál" jsou venku, `assets/ico-star.png` vrací 200,
    `/api/leaderboard` bez přihlášení 401, konzole čistá.

- **2026-09-03 — Online otázky mají konečně glóbus a ilustraci. A hvězdička u skóre byla rozbitá geometrie, ne špatný vkus.**
  Hráčova otázka: *„proč u online otázek není globus?"* Odpověď: **online si otázku kreslí
  vlastní funkcí.** `nextQuestion()` v [online.js](online.js) recykluje jen CSS třídy
  `.qz-play`/`.qz-box` a nikdy nevolala `picframeHtml()`, takže rám neexistoval vůbec.
  Není to rozhodnutí, je to díra z doby, kdy online vznikal — 2026-09-01 jsem opravil jen
  její důsledek (mřížka rezervovala prázdný sloupec), ne příčinu.
  - **`window.ZKPicframe` je JEDINÉ okno z quiz.js ven** (`html`/`wire`/`globe`/`reveal`).
    Schválně jen čtyři funkce kolem `.qz-picframe` — stav (`S`, `data`) zůstává zavřený,
    jinak by se online začal vázat na offline. Funguje to proto, že **obě části sdílí
    `#qz-body`**, takže `body.querySelector()` uvnitř quiz.js trefí i online obrazovku.
    Když modul chybí, `picframe()` vrátí prázdný řetězec a mřížka dá kartě obě sloupce —
    přesně jako dřív, takže online.js nepotřebuje žádné `if` navíc.
  - **Server nově posílá `cc`** ([q/[n].js](functions/api/game/[id]/q/[n].js)). Dalo by se
    odvodit z prefixu `id`, ale to je nepsaná dohoda o tvaru id; klient si ji drží jen
    jako fallback pro hry rozehrané před touhle změnou. Nic to neprozrazuje — jméno země
    je v payloadu vedle.
  - **Vlastní ilustrace uvnitř karty (`.zk-picframe`) SMAZÁNA** i s CSS. Existovala právě
    proto, že online neměl rám; s ním by se obrázek kreslil dvakrát vedle sebe. Její
    komentář ten důvod sám popisoval („jen tu není glóbus, který by rám vyplnil").
  - **PAST, KTERÁ MĚ STÁLA NEJVÍC ČASU: `requestAnimationFrame` NEBĚŽÍ, když je panel
    prohlížeče skrytý.** Glóbus proto v testech „nikdy nedotočil na zemi" — po devíti
    sekundách ukazoval Karibik místo Maďarska a vypadalo to na skutečnou chybu. Ve
    skutečnosti se posunul jen tehdy, když screenshot vynutil překreslení. Doloženo tím,
    že smyčka `rAF` se v konzoli nedokončila a nástroj sám ohlásil „the Browser pane is
    currently hidden". **Než začneš ladit animaci nebo CSS přechod přes headless panel,
    ověř, že rAF vůbec běží** — jinak laboruješ s artefaktem.
  - **Druhá slepá ulička: otisk WebGL canvasu přes `drawImage` vrací PRÁZDNO.** Bez
    `preserveDrawingBuffer` je buffer po vykreslení zahozený, takže moje „měření, jestli
    se glóbus hýbe" vracelo samé nuly a tvářilo se jako „glóbus stojí". Na WebGL použij
    screenshot (ten kompozici zachytí), ne čtení pixelů z canvasu.
  - **Hvězdička u skóre (`ICO_STAR`) měla ROZBITOU cestu.** Devět bodů místo deseti,
    nestřídající se poloměry a jeden bod na `y = 24,8`, tedy **mimo `viewBox`** — ořízl se
    a hvězdě chyběl levý dolní hrot; v 16 px to byla placatá skvrna. Nejdřív opraveno
    **spočítanou** cestou (10 bodů po 36°, poloměry 9,4 a 4,35 od středu 12; 12,6),
    nakonec ale **nahrazeno malovanou `assets/ico-star.png`** — appka je celá malovaná
    a plochý vektor v ní působil jako cizí těleso; `ico-resume.png` byl precedens.
    Porovnáno vedle sebe ve **skutečných 17 px** i ve čtyřnásobku: v odznaku jsou obě
    čitelné, ve zvětšení maluje jasně vyhrává. `ICO_STAR_DIFF` u obtížnosti se neměnila,
    ta je v pořádku (ověřeno vykreslením, ne parserem — viz níž).
  - **Bílé pozadí z Gemini se odstraňuje ZÁPLAVOU OD OKRAJŮ, ne prahem na bílou.**
    Práh by udělal díry ve světlých místech uvnitř hvězdy. Prompt je uložený
    v `data/ui-irony-prompts.json` pod `ico-star` (jako jediný má i pokyn k pozadí,
    protože ikona potřebuje průhlednost, ne papír).
  - **Past: cesty SVG nejde parsovat naivně.** Můj rozklad `d` atributu hlásil u obou
    hvězd nesmyslné počty bodů, protože neuměl zkrácený zápis (`l2.9 5.9 6.5.9` jsou
    DVA příkazy, ne jeden se čtyřmi čísly) — u `ICO_STAR_DIFF` mě to málem svedlo
    „opravovat" ikonu, která byla celou dobu správně. **Vykresli a podívej se**, nebo
    použij `getBBox()`/`getTotalLength()` v prohlížeči.
  - Ověřeno: `test:offline` 679, `test:api` 138.

- **2026-09-03 — Režim „Online" se jmenuje „Světová liga". Vtip je v tom, že je česká.**
  Hráčova věta: *„název online je hrozná nuda."* Měl pravdu a bylo to horší, než se zdálo:
  ostatní režimy se jmenují **Sólo jízda / Párty souboj / Škola hrou**, takže „Online"
  byla jediná technická nálepka mezi hravými jmény.
  - **Vtip zadal hráč sám:** *„je to české, tak nějak vtipně říct, že je to česká, čili
    světová liga."* Klasická česká sebeironie — malá domácí věc, co si hrdě říká světová.
    Nese ho popisek dlaždice: **„Proti živým soupeřům. Zatím převážně z Česka."** Bez něj
    by „Světová liga" byla jen nabubřelá, s ním je to pointa.
  - **Nahrazuje „Rating nelže."** O ratingu se hráč dozví hned v uvítání lobby (viz zápis
    z 2026-09-02), takže ho popisek na rozcestníku už nemusí nést podruhé.
  - Přejmenováno na **třech** místech: dlaždice rozcestníku ([quiz.js](quiz.js)), nadpis
    lobby a štítek na přihlašovací obrazovce (`zk-authtag`, [online.js](online.js)).
    Interní názvy (`ZKOnline`, id `qz-mode-online`, `assets/mode-online.jpg`) zůstávají —
    je to jméno v UI, ne přejmenování modulu.
  - **Ověřeno v prohlížeči, že ilustrace dlaždic nezmizely** — screenshot hned po reloadu
    je ukázal prázdné a vypadalo to jako regrese, ale `img.complete && naturalWidth > 0`
    hlásilo načteno u všech čtyř a v síti byly samé 200. **Screenshot umí zachytit stav
    před dokreslením obrázků; než z něj usoudíš na chybu, ověř si to v DOM.**

- **2026-09-03 — Online lobby a výsledky schovávaly „Zpět" pod hostitelovu hlavu. Stará vada, kterou už appka jinde vyřešila.**
  Na telefonu se tlačítko „Zpět do hry" překrývalo s avatarem hostitele o **40×18 px**.
  `.qz-host` je absolutně ukotvená k shellu a **sahá do 62 px**, jenže lobby dědí
  `padding-top: 44px` z `.qz-modepick` a výsledkové obrazovky **46 px** z `.qz-end`.
  - **Řešení už v repu bylo, jen se nepoužilo všude:** `.zk-auth` má od 2026-08-25
    `padding-top: 76px` s komentářem, který přesně tuhle kolizi popisuje, a `.zk-acc`
    taky. Zapomnělo se na lobby a na výsledky. Nastaveno na stejných 76 px.
  - **Scoped SCHVÁLNĚ na `.zk-lobby` a `.qz-end.zk-wrap:has(> .qz-back)`, ne obecně na
    `.zk-wrap:has(> .qz-back)`.** Obecný selektor má vyšší specificitu než `.qz-setup`
    a srazil by mu 112 px na 76 u obrazovek, kterých se problém netýká; `.qz-pick`
    dokonce potřebuje 124 px kvůli liště `.qz-pickhead`.
  - **`:has()` u výsledků je nutné** — jedna ze čtyř výsledkových obrazovek „Zpět" nemá
    (sólo výsledek má akce dole), takže by se odsazovala zbytečně.
  - **Ověřeno měřením průniku obdélníků na VŠECH online obrazovkách** (lobby, žebříček,
    přátelé, profil, turnaje, souboj na odkaz), ne jen na té nahlášené: překryv nikde.
  - **Past při ověřování:** žebříček hlásil „Zpět" na 311 px, což vypadalo, že tam
    tlačítko nahoře není a odsazení je zbytečné. Ve skutečnosti je to první prvek —
    `.qz-end` má `justify-content: center`, takže při krátkém obsahu obsah plave
    uprostřed. Změřeno v půlce načítání by to svádělo ke špatnému závěru; ověřuj
    `firstElementChild`, ne polohu.

- **2026-09-03 — Dlaždice „Hrát teď" je glóbus s boxerskou rukavicí. Čtyři pokusy, a poučení je v tom, PROČ ty tři předchozí spadly.**
  Náhrada za robota (viz zápis o botovi níž). Hráč zamítl tři návrhy po sobě a každý
  z jiného důvodu — všechny tři důvody stojí za zapamatování, protože recept v sekci
  „Ilustrace" je popisuje jen obecně.
  1. **Zvonek „fills the entire frame in close-up" → useknutá kopule, béžová elipsa bez
     identity.** Ta formulace funguje u karet, láhve a poháru, protože mají výrazný obrys
     i po oříznutí. **U nízkého širokého předmětu ne** — po přiblížení z něj zbyde tvar,
     který nejde poznat. Do promptu pak musí přijít výslovný zákaz oříznutí, protože
     „velký a dominantní" a „celý vidět" se perou a model si vybere to první.
  2. **Dva zvonce sražené k sobě → chumel.** „Dva kusy něčeho" je vzor, který projekt
     zamítl už 2026-08-31 (dva pokoje, dvě polokoule). Doufal jsem, že sražené do jednoho
     tvaru projdou; neprošly. **Nezkoušej to potřetí.**
  3. **Čertík v krabičce s rukavicí → technicky dobrý, ale „je to nuda, neevokuje to online
     ani zeměpis".** Tohle je ten nejdůležitější bod: obrázek byl čistý, vtipný a čitelný,
     a stejně k ničemu, protože **mohl být na jakékoli appce**. Dlaždice musí říct, čí
     appka to je. Jakmile se stejný gag posadil na GLÓBUS, bylo hotovo.
  - **Co zabralo:** glóbus na stojánku, z Pacifiku vyletuje na pružině boxerská rukavice.
    Zeměpis je vidět hned (glóbus), soupeř taky (rukavice), „teď hned" nese pružina.
  - **Prompt musí být KRÁTKÝ.** Sousední dlaždice, které vyšly napoprvé, mají ~40 slov;
    moje zamítnuté měly 80+. Čím víc pokynů, tím víc si jich model přebere po svém —
    dvě z těch tří selhání byla u nejdelších promptů.
  - **Ověřeno ve SKUTEČNÉ velikosti, ne v plné.** Dlaždice se kreslí na 56–72 px
    (komentář u `dlazdice()` v gen-irony-images.js). Nový kus vyrenderován na 72 px vedle
    tří sousedů — glóbus se pozná okamžitě. Tenhle test v projektu už dvakrát shodil
    návrh, co ve velkém vypadal dobře.
  - **Ořez: obsah musí vyplnit ~85 % rámu jako sousedi.** Gemini vrátilo glóbus na 63 %
    (kolem spousta papíru). Změřeno detektorem kresby (teal `b > r` nebo tmavé pixely —
    NE podle jasu, papír má vlastní skvrny a lhalo by to, stejná past jako u masky souše
    u textury glóbu 2026-09-01) a oříznuto na střed obsahu. `crop-gemini-frame.ps1`
    se nehodil, ten ořezává rovnoměrně od kraje a obsah tu nebyl uprostřed.
  - **Past cestou: `data/ui-irony-prompts.json` má odsazení 2 MEZERAMI, ne 1.** Pravidlo
    o jedné mezeře platí pro `data/questions/*.json`, ne tady. Zápis přes
    `JSON.stringify(j,null,1)` přeformátoval celý soubor (7 řádků diffu místo 1); vráceno
    na `,2`. Obsah se neztratil (parse/stringify klíče zachová), ale diff to zbytečně
    rozmázlo. **Před zápisem do cizího JSONu si ověř jeho skutečný formát**, nespoléhej
    na to, co platí jinde v repu.
  - **Známá vada, kterou vědomě NEŘEŠÍM: glóbus má na sobě drobné popisky zemí**
    („Canada", „Japan", „Australia", pár zkomolených), ačkoli styl text zakazuje. Ve
    zobrazované velikosti 56–72 px nejsou vidět vůbec, takže přegenerovat kvůli tomu
    další dávku by byla ztráta času i kreditu.

- **2026-09-02 — Online lobby má uvítání místo proužku „Kuba · PUBERŤÁCI · Rating 1500 · Zatím nezahráno". A bot se v něm NESLIBUJE.**
  Hráčova věta: *„Rating 1500 · Zatím nezahráno… z toho uživatel nic nechápe."* Proužek
  byl úsporný, ale nikde neříkal, co pásmo znamená, proti komu se hraje ani co je rating.
  Nově čtyři věty: pozdrav jménem, co je tvoje pásmo, proti komu nastupuješ, co je rating.
  Tón se drží pásma stejně jako hlášky u otázek (standard 2026-08-15).
  - **BOT SE V UVÍTÁNÍ ANI NA DLAŽDICI „Hrát teď" NEZMIŇUJE.** Napsal jsem tam nejdřív
    „když nikdo není online, nastoupí bot" a hráč to zamítl: *„to se pak nebude chtít
    nikomu hrát."* Je to **totéž rozhodnutí jako 2026-08-31** u dlaždice Online („bot je
    náhradní řešení pro prázdnou frontu, ne důvod, proč sem jít") — jen se tehdy uplatnilo
    na rozcestníku a lobby zůstalo. Při té příležitosti smazáno i z popisku „Hrát teď",
    kde to bylo od začátku.
    **Kde bot naopak ZŮSTÁVÁ, a je to správně:** v čekárně (`zk-bot`, po 15 s se povýší
    na hlavní akci) a ve výsledku u jména soupeře. Tam už hráč čeká nebo dohrál — je to
    služba a poctivé přiznání, ne lákadlo. Hlídá to `test:offline`.
    **Ilustrace `assets/zk-live.jpg` byla taky robot** (obrázek sliboval to, co text už ne)
    — přemalována na **glóbus s boxerskou rukavicí vyletující z Pacifiku**. Viz zápis níž.
  - **Oslovení v 5. pádu (`vokativ()`) je ÚMYSLNĚ NEÚPLNÉ.** CLAUDE.md má tvrdou lekci,
    že český pád se v kódu odvodit nedá — proto je 6. pád u otázek v datech (`about`).
    Přezdívku ale uložit nejde, píše si ji hráč. Řešení: použijí se jen pravidla bez
    výjimek (-a→-o, -ek→-ku, měkké souhlásky→-i, -k/-g/-h/-ch→-u, samohláska beze změny,
    ostatní souhlásky→-e) a **u všeho ostatního se jméno z pozdravu VYNECHÁ** („Ahoj!").
    **Schválně neošetřené: -r a -el** — obojí má dvě různá pravidla podle toho, co je
    před koncovkou (Petr→Petře, ale Viktor→Viktore; Pavel→Pavle, ale Daniel→Danieli),
    a splést se dá u velmi běžných jmen. Vynechává se i všechno, co není jedno slovo
    z písmen, ať se generovaná dětská přezdívka („Veselý krtek 20") neskloňuje.
    **Chyba ve jméně je vidět, chybějící jméno ne** — proto je fallback tichý.
  - **`test:offline` nově čte i `online.js`** (do teď ho nekontroloval nikdo — `sim-online`
    testuje model ratingu a `test:api` server). **679 kontrol** (bylo 568 před dneškem).
    Ověřeno mutací: zobecnění -r na „Petre", zobecnění -el, skloňování víceslovných
    přezdívek, špatná koncovka u měkkých souhlásek, vrácení bota do uvítání i na dlaždici,
    minulý čas s rodem, malé písmeno na začátku.
    **Poučení z průběhu: `Petr` je chráněný DVAKRÁT** (výslovný guard na -r + to, že „r"
    není v seznamu koncových souhlásek), takže mutace jedné pojistky projde nepovšimnuta.
    Mutace musí sundat obě, jinak se testuje vlastní redundance, ne kontrola.
    **A druhé poučení: kontrolní soubor sám měl syntaktickou chybu** (uvozovka uvnitř
    řetězce), takže padal pořád a první běh mutací hlásil samé „chyceno" falešně.
    **Před mutacemi vždy ověř, že základ PROCHÁZÍ.**
  - **V textech NESMÍ být minulý čas s rodem** („zapsal ses", „věděl jsi") — appka pohlaví
    hráče nezná. Stejné pravidlo jako u `_verdikt` v `fondy.json`; nově ho hlídá test.

- **2026-09-02 — Rozehrané hry: tři POPSANÉ řádky („Co jsi hrál: …"), ne úsporné zkratky. Deset her vypadalo jako desetkrát totéž.**
  Hráč nahlásil, že v seznamu „nevidí datum, témata, obtížnost" a že to graficky není ono.
  Měl pravdu a příčina byla jedna: položka byla **jeden řádek** (`avatary · vlajka · režim
  · postup`), do kterého se nic dalšího nevešlo. Deset uložených her tak vypadalo stejně
  a lišilo se jen zlomkem „8/10".
  - **NEJDŘÍV JSEM TO UDĚLAL ÚSPORNĚ A BYLO TO MÁLO.** První verze měla tučný titulek
    „Česko · Sólo" a pod ním šedou řádku „Všechna témata · dospělí · před 20 minutami".
    Vypadalo to líp, ale hráč to vrátil s tím, že to musí být **naprosto srozumitelné** —
    a měl pravdu: co znamená který údaj, se dalo jen hádat. Teď má **každý řádek popisek
    s dvojtečkou**: `Co jsi hrál:` / `Úroveň obtížnosti:` / `Kdy:`. **Nevracej to na
    zkratky** — čitelnost tu vyhrála nad úsporností vědomě.
  - **Data k tomu z velké části UŽ BYLA uložená, jen se nezobrazovala** — `ts` se ukládá
    odjakživa (řadí se podle něj seznam) a `section` taky. Doplnit se musely jen `band`,
    `level` (`schoolLevel`) a `band` u hráčů do `meta`; všechno ve `state` bylo. `meta` je
    zobrazovací projekce, aby se při kreslení seznamu netahalo celé pole otázek.
  - **„Úroveň obtížnosti" se u KAŽDÉHO REŽIMU bere odjinud, a je to nutné, ne kosmetika:**
    sólo → pásmo; **párty → pásma VŠECH hráčů** („děti, puberťáci a dospělí"), protože
    `S.band` je jen sólová volba a jedno jméno by lhalo; **škola → ★–★★★**, protože škola
    pásmo nepoužívá vůbec (`startSchool` filtruje podle `schoolLevel`), takže zděděná
    hodnota z posledního sóla by tam přímo lhala. Slovo u školy je schválně TOTOŽNÉ
    s tlačítky v `renderSchoolStart` — učitel má najít přesně to, co klikl.
  - **Pásma v párty se řadí podle VĚKU, ne podle pořadí u stolu** — jinak by tentýž stůl
    vypsal pásma pokaždé jinak podle toho, kdo se zapsal první.
  - **Relativní čas místo data** (`relCas`): u hry z dnešního odpoledne nikoho nezajímá,
    kolikátého bylo. Nad týden se přepne na datum, protože „před 23 dny" si nikdo nepřevede.
  - **`selSectionLabel()` rozdělena na `sectionLabel(s, vse)` + tenký obal**, protože
    `section` má **tři podoby** (`null`/`"__all__"`, pole, jeden název) a naivní výpis by
    hráči ukázal doslova „__all__". Cestou opraveno skloňování: „5 témata" → „5 témat".
  - **Seznam už neřeže na první čtyři.** `writeSaves()` drží 10 her a pop-up má vlastní
    scroll, takže šest z nich se ukládalo, ale hráč se k nim nedostal a vypadalo to, že
    se hra ztratila.
  - **Řádky se ZALAMUJÍ, neořezávají** — u popsaného údaje je useknutý konec horší než
    o řádek vyšší karta („Úroveň obtížnosti: pu…" nikomu nepomůže). Na telefonu je položka
    pod 520 px **mřížka**, kde odznak s postupem sleze pod text a obrázek drží přes oba
    řádky se `align-items: start` (vycentrovaný by u pěti řádků plaval bez vztahu k textu).
    Naměřeno na 375 px: 0 ořezaných řádků, karta 122 px (před sevřením ~250).
  - **Hodnoty za dvojtečkou začínají VELKÝM písmenem** („Úroveň obtížnosti: Děti", ne
    „…: děti"). Napsal jsem to nejdřív malými a hráč to vrátil — je to porušení pravidla,
    které v projektu platí od 2026-09-01, jen jeho zápis nemyslel na případ „popisek:
    hodnota". Pravidlo je proto **nově nahoře mezi konvencemi**, ne jen v datovaném logu.
    Řeší to `velke()` při zobrazení; `BAND_NAMES` zůstává malé, protože uvnitř věty se
    tak hodí. Ověřeno skenem textových uzlů v prohlížeči přes rozcestník, výběr kontinentu,
    zemí i témat: **0 textů začínajících malým písmenem**.
  - **Ověřeno MUTACÍ, ne tím, že svítí zeleně** (`test:offline` **589** kontrol, bylo 568).
    Deset mutací, všechny odhaleny — a **jedna z nich našla skutečnou chybu v mém kódu**:
    fallback hráčů se ptal na POČET (`m.players.length`) místo na to, jestli nesou pásmo,
    takže párty uložená před touhle změnou (kde `meta.players` mají jméno a barvu, ale ne
    `band`) by hlásila „různá podle hráče", i když se pásma dají zjistit ze `state`.
    Ostatní mutace: sestavení cesty z pole (`assets/country-at,cz,sk.jpg` — **přesně ta
    chyba, co se 2026-09-01 opravovala na výběru témat**), vypsání `__all__`, jedno pásmo
    místo všech, neseřazená pásma, opakující se pásma, pásmo místo školní úrovně, chybějící
    fallback `band`, neskloňovaná témata, výčet bez spojky „a". Po mutacích `diff` proti
    záloze čistý a `quiz.js` má dál CRLF.

- **2026-09-02 — Rate limit na registraci, zakládání her a turnajů (poslední tři body z auditu 2026-09-01 bez limitu).**
  Registrace, hry a turnaje neměly žádné omezení počtu volání — šlo skriptem navyrábět
  libovolný počet účtů (sybil farming ratingu i denního žebříčku) nebo zaplavit tabulky
  `games`/`tournaments`.
  - **Registrace: klíčováno IP, ne účtem** — v okamžiku volání účet ještě neexistuje,
    takže na něj nejde pověsit sloupec jako u `friend_tries`. Nová tabulka `reg_attempts`
    (migrace [2026-09-02-rate-limits.sql](migrations/2026-09-02-rate-limits.sql)).
    **8 za hodinu** — nad tím, co reálně udělá rodina zakládající účty víc dětem
    (typicky 2–4), ale sybil farmění zpomalí o dva řády.
  - **Hry a turnaje: klíčováno účtem**, stejný vzor jako `friend_tries` z 2026-09-01
    (nové sloupce `game_tries`/`tourney_tries` + `_at`). **30 her / 5 turnajů za hodinu**
    — `test:api` má nejnáročnější scénář 14 her z jednoho účtu v kalibrační smyčce,
    tohle mu zůstává hodně nad hlavou; turnaj je vzácnější akce, proto přísnější strop.
  - **Sdílená logika v `checkRateLimit()`** ([functions/_lib/game.js](functions/_lib/game.js))
    — na rozdíl od `friends.js`, kde se počítají jen NEÚSPĚŠNÉ pokusy (kdo kód dostal,
    nikdy nenarazí), se tady počítá KAŽDÉ volání, protože pokus sám o sobě je to, co
    se omezuje. Bere callbacky na čtení/zápis, ne přímo SQL, protože per-účet (UPDATE
    existujícího řádku) a per-IP (UPSERT, řádek nemusí existovat) potřebují jiné dotazy.
  - **`ALLOW_DEV_SECRET` (stejná proměnná jako u `sessionSecret()`) vypíná limit
    registrace v lokálním vývoji** — `test:api` samo zakládá přes 20 účtů v jednom
    běhu ze stejné IP, což by o produkčním stropu 8/hod nešlo spustit. Produkce tuhle
    proměnnou nikdy nemá nastavenou, takže limit tam platí bez výjimky. Hry a turnaje
    bypass NEPOTŘEBUJÍ — jsou klíčované účtem a `test:api` nikdy nepřekročí 14/účet.
  - **Ověřeno TROJÍM způsobem, ne jen tím, že svítí zeleně:**
    1. Čistý unit test `checkRateLimit()` s falešným úložištěm — 8 povoleno, 4 zamítnuto,
       počítadlo po zamítnutí neroste, po vypršení okna se obnoví. Mutací (`>` místo `>=`)
       ověřeno, že by špatná hranice prošla nepovšimnuta (pustila by 9 misto 8).
    2. Živě proti skutečné D1: turnaj limit 5 živě otestován beze změny kódu (5 projde,
       6.+ dostane 429). Hry a registrace ověřeny DOČASNÝM snížením stropu (3 místo
       30/8) a živým voláním — po ověření vráceno na produkční hodnoty, `diff` proti
       verzi před mutací čistý.
    3. `test:api` 138 kontrol po celé úpravě beze změny (dev-bypass funguje).
  - **Past cestou:** `sed -i` na Windows/Git Bash převedlo CRLF na LF u jednoho ze
    tří upravovaných souborů (`register.js`) — soubory `functions/**/*.js` v tomhle
    repu CRLF mají (na rozdíl od `data/questions/*.json`, kde je to vynucené schválně,
    zde je to jen dědictví editoru). Opraveno zpátky, `diff` teď čistý bajt po bajtu.

- **2026-09-02 — Dětská hláška „Tys to věděl!" se opakovala u 62 % otázek; rozbito na 8 rotujících variant.**
  Hráč si všiml, že hláška po správné odpovědi v dětském pásmu zní pořád stejně, a zeptal
  se „jak často?". Změřeno přesně: **494 z 990** dětských otázek (50 %) mělo `quip_correct`
  začínající doslova „Tys to věděl!", plus dalších **123** (12 %) variantou „Jé, tys to
  věděl!" — dohromady **617/990 = 62,3 %**. Pro srovnání nejčastější opener u puberťáků
  i dospělých sedí na 4–5 % (`Bod pro tebe,…`), takže je to specifické jen pro dětské pásmo.
  - **Příčina je zdokumentované rozhodnutí, ne bug:** zápis z 2026-08-15 zavedl pro dětské
    hlášky pevnou šablonu „opener „Tys to věděl!" + mírná ironie" — na rozdíl od ostatních
    pásem, kde se hlášky psaly volně. Rozhodnutí samo bylo v pořádku (řešilo tehdejší
    „Přesně!" u 80 % otázek), jen nikdy nedostalo víc než jeden opener.
  - **[scripts/diversify-kids-openers.js](scripts/diversify-kids-openers.js)** (nový,
    spustitelný znovu) nahrazuje jen úvodní frázi — zbytek věty (konkrétní vtipný fakt)
    zůstává beze změny. Rotace je **deterministická** (`index % 8`, ne náhoda), ať je běh
    opakovatelný. Sada 8 variant drží obě původní fráze (frekvence se sníží, nemizí úplně)
    + 6 nových stejného tónu: „Bod pro tebe!", „Trefa do černého!", „Bystrá hlava!",
    „Paráda, sedí to!", „To bylo hned vidět!", „Hop, a je to!" — nadšené, ne sarkastické,
    bez rodu v minulém čase (stejné pravidlo jako u `_verdikt` v `fondy.json`).
  - **Výsledek: 617 → 78+77 = 155/990 (15,7 %)**, obě frekvence teď ~7,8 % každá — blíž
    zdravému základu (4–5 %) než dřív, ale schválně ne níž, protože „Tys to věděl!" je
    fráze, kterou appka nechce úplně ztratit, jen aby nedominovala.
  - **Zápis do JSON drží formát 1 mezera + CRLF** (`JSON.stringify(qs,null,1).replace(/\n/g,"\r\n")`),
    ověřeno round-tripem na netknutém souboru, že je bajt po bajtu shodné s originálem.
  - Ověřeno v prohlížeči na deseti odpovězených otázkách za sebou (`fetch` dotáhl správnou
    odpověď z dat, aby šlo klikat schválně správně): žádná hláška se neopakovala víc než
    dvakrát. `test:api` 138, `test:offline` 568, `lint-facts` 9 upozornění (beze změny),
    `validate` 0 chyb.

- **2026-09-01 — Poměr sloupců na desktopu 3:2 → 5:4 (karta užší a vyšší, rám širší).**
  Přání „zvýšit na výšku, snížit na délku" u první (textové) karty. Řešeno jen posunem
  poměru mřížky — protože rám drží `align-self: stretch` (viz zápis o líčování výš),
  zúžení karty ji automaticky prodlouží (víc zalomených řádků) a rám vyroste s ní, aniž
  by bylo nutné sahat na cokoli jiného.
  - Naměřeno na sedmi otázkách za sebou (1920 px): karta 556 → **514 px**, rám 376 →
    **418 px**, výšky se dál drží shodné páry (311/311, 294/294, 349/349…).
  - Ověřeno na dolní hranici pásma (900 px), kde je karta nejužší — text i odpovědi
    zůstávají čitelné, žádné nepříjemné zalomení na dvě slova na řádek.
  - `test:offline` 568 kontrol beze změny.

- **2026-09-01 — Online souboj od 900 px plýtval třetinou šířky — nemá ilustraci a mřížka pro ni pořád rezervovala sloupec.**
  Objeveno na žádost „zkontroluj to i online obrazovky". `online.js` si otázku kreslí
  **vlastní** funkcí (`nextQuestion()`, ne `renderQuestion()` z `quiz.js`) a jen recykluje
  CSS třídy `.qz-play`/`.qz-box` — nikdy nevolá `picframeHtml()`, takže `.qz-picframe`
  v online souboji neexistuje vůbec. Dvousloupcová mřížka z `.qz-play` (od 2026-07-31)
  ale pravý sloupec (2fr, pro rám) rezervuje bez ohledu na to, jestli tam něco je —
  na 1024 px tak karta měla jen 556 px a skoro 300 px vedle zůstávalo prázdných.
  **Stará vada, ne dnešní regrese** — mřížka existuje přes měsíc, jen jsem na ni narazil
  až při dnešním systematickém průchodu šířek.
  - **Oprava jedním pravidlem, bez zásahu do `online.js`:** `.qz-play:not(:has(.qz-picframe))
    > .qz-box { grid-column: 1 / -1 }`. Když karta nemá souseda s ilustrací, dostane obě
    sloupce mřížky. `:has()` je stejný vzorec jako jinde v souboru (`#qz-body:has(.qz-play)`
    dřív) — v nepodporujícím prohlížeči se jen neuplatní, nic se nerozbije.
  - Ověřeno na 1024 px: karta 556→**944 px** (neodhalený i odhalený stav), offline sólo
    hra (rám existuje) beze změny — 556/376, lícuje jako předtím. `test:offline` 568.

- **2026-09-01 — Telefon: obrázek nahoře, tlačítka „Více o…"/"Další otázka" pod sebe.
  Cestou i objevena a opravená mezera 768–899 px, kde appka měla pruh horší než tablet.**
  Hráč požádal o dvě věci na mobilu: obrázek (nebo glóbus) nahoře nad kartou, a stažení
  dvou tlačítek v patičce z vedle sebe pod sebe.
  - **Pořadí se řeší `order` na flex položkách, ne přehozením HTML.** Desktop řadí podle
    `grid-area` (jméno oblasti, ne pořadí v DOM), takže přehození pořadí v šabloně by
    desktop nezajímalo, ale bylo by to riziko bez důvodu — zdroj pravdy zůstává jeden.
    `.qz-play` na mobilu (`max-width:767px`) dostal `display:flex; flex-direction:column`
    + `order: 1/2/3` na `.qz-top`/`.qz-picframe`/`.qz-box`. Ověřeno v obou stavech
    (otázka s glóbem i odhalená fotka) — obrázek je nahoře v obou, žádný jump mezi nimi.
  - **Tlačítka: `.qz-fbtns { flex-direction: column }` + `.qz-fbtns > button { flex: 0 1
    auto; width: 100% }`.** Základní pravidlo dává tlačítkům `flex: 1 1 0` (stejná ŠÍŘKA
    vedle sebe); ve sloupci by to dalo stejnou VÝŠKU, ne to, co chceme — proto se to musí
    přebít, ne jen otočit `flex-direction`.
  - **VEDLEJŠÍ NÁLEZ cestou: `.qz-picframe` na mobilu měla pevnou výšku (210/190 px),
    která byla vyladěná jen pro ÚZKÝ telefon (~375 px).** Appka ale „mobil" počítá až
    do 767 px (phablety, telefon naležato) — tam rám rostl do šířky, ale výška zůstala
    stejná. Naměřeno při 700 px: rám 668×196, fotka uvnitř 332×190 → **pruh 168 px na
    stranu**, horší než na tabletu těsně nad touhle hranicí (viz zápis níž). Nahrazeno
    poměrem `aspect-ratio: 16/9` (dnešní fond je 100% na šířku) — stejná hodnota pro
    otázku i odpověď, takže rám navíc mezi stavy neposkočí. Na úzkém telefonu (375 px)
    je výsledek prakticky identický s předchozím (193 px místo 190) — nic se nezhoršilo.
  - Ověřeno na 375 a 768 px (druhá beze změny, patří jinému pravidlu) a na 1400 px
    (desktop beze změny — vedle sebe, tlačítka vedle sebe). `test:offline` 568 kontrol.

- **2026-09-01 — Mezera 768–899 px (tablet na výšku) měla pruh HORŠÍ než mobil i desktop — stará od založení appky, ne z dneška.**
  Objeveno na žádost „zkontroluj to i na mobilu a tabletu". Appka má dva ladicí body:
  `max-width:767px` (telefon) a `min-width:900px` (desktop, dvousloupcové). Pásmo mezi
  nimi — typicky tablet na výšku — spadalo na ZÁKLADNÍ pravidlo `.qz-picframe`
  (`height:320px` / `revealed: clamp(200px, 26vh, 280px)`), které počítá výšku z výšky
  OKNA, ne ze šířky karty. Karta v tomhle pásmu je přitom široká (700–870 px, jeden
  sloupec jako mobil), takže vznikl rám široký a nízký s obrovským bočním pruhem.
  Naměřeno na 768 px: rám 736×272, fotka uvnitř 466×266 → **pruh 135 px na stranu**,
  přes třetinu rámu — horší, než co se dnes opravovalo jinde.
  - **Řešení kopíruje poznatek ze zamítnutého stacked pokusu níž:** v jednosloupcovém
    rozložení (tohle pásmo jím je, stejně jako mobil) rám nemusí s ničím lícovat, takže
    může mít prostě poměr skutečné fotky. `aspect-ratio: 16/9`, scoped na
    `(min-width:768px) and (max-width:899px)`. Po opravě 768 px → rám 736×417, fotka
    718×411 — pruh **9 px** na stranu.
  - **Proč TADY neplatí důvod, kterým hráč zamítl stejný nápad na desktopu** („zbytečně
    velké"): tablety na výšku mají typicky ~1024 px výšky okna, takže rám 400–500 px
    vysoký nenutí ke scrollování tak jako na nízkém okně notebooku (1400×800), kde padl
    zamítavý verdikt. Ověřeno na krajích pásma (768 a 899 px) i na obou sousedních
    hranicích (767 px zůstává mobilní pravidlo, 900 px přebírá desktopový grid) —
    žádný skok, žádná regrese.
  - `test:offline` 568 kontrol beze změny.

- **2026-09-01 — VYZKOUŠENO A ZAMÍTNUTO: karta a rám POD SEBOU místo vedle sebe.**
  Nápad zněl dobře: když rám nemusí lícovat s ničím po straně, může mít prostě poměr
  skutečné fotky (16:9) a pruh zmizí úplně — beze zbytku, ne jen zmenšený. Vizuálně to
  fungovalo přesně takhle (rám 950×537, fotka 929×531 — pruh prakticky nulový).
  **Hráč to i tak zamítl: „to je zbytečně velké. nepůsobí to dobře."** Rám na celou
  šířku sloupce (~950 px) dělal z appky výrazně vyšší stránku — na notebooku s výškou
  okna ~800 px se karta s fotkou pod ní přestaly vejít na jeden pohled a bylo nutné
  scrollovat, což předtím (vedle sebe) nebyl problém.
  - **Druhý důvod, proč to nebyl jasný kompromis ani po vizuální stránce:** appka dnes
    (2026-09-01) **negenerovala žádnou skutečnou čtvercovou ilustraci k otázce** — jen
    se přepnul generátor v kódu (`gen-irony-images.js`, `1:1`), dávka se nikdy nespustila.
    Test na simulovaném čtverci (ořez existující fotky) ukázal, že by čtvercové obrázky
    dostaly stejně velký pruh, jen PO STRANÁCH (~210 px na stranu) — takže i kdyby
    hráč velikost přijal, řešení by za pár týdnů, jak poroste čtvercový fond, přestalo
    fungovat pro rostoucí část otázek.
  - **NEZKOUŠEJ TO ZNOVU jen kvůli pruhům** — důvod zamítnutí byl vizuální dojem
    (`velikost`), ne technický. Vrátit se k tomu má smysl jen jako SAMOSTATNÉ rozhodnutí
    o layoutu (např. při redesignu), ne jako vedlejší efekt honby za pruhy.
  - Vráceno beze zbytku na stav z předchozího zápisu (karta vedle rámu, `align-self: stretch`,
    žádný pevný poměr). `git diff` proti commitu `182eeed` po vrácení prázdný.

- **2026-09-01 — Pruh kolem starých 16:9 fotek zmenšen sevřením TEXTOVÉ KARTY, ne honěním rámu.**
  Hráč se ptal na pruhy u fotky (viz zápis „Rám se tahne podle karty" výš) — rám je od
  dnešního odpoledne `align-self: stretch`, takže se drží výšky karty, a čím vyšší karta,
  tím širší rozmazaný pruh kolem malé fotky. Nabídl jsem tři varianty (rám podle fotky /
  strop výšky rámu / počkat na čtvercový fond) — hráč místo toho navrhl jinou osu: **zmenšit
  kartu**. Je to chytřejší řešení, protože se rám drží karty automaticky — zmenšit kartu
  zmenší rám se sebou, aniž by se muselo cokoli dolaďovat na rámu samotném.
  - **Ověřeno na PŘESNÉ otázce z hráčova screenshotu** (`cz-k-punkevni-jeskyne`, špatná
    odpověď „Koněpruské jeskyně"): karta **494 → 319 px**, pruh kolem 227px vysoké fotky
    **133 → 46 px na stranu** (z 54 % rámu na 29 %). Napříč 10 dalšími otázkami medián
    klesl z dřívějších ~330–374 px na **~280 px**.
  - **Kam se ušetřilo:** `.qz-box` gap 12→8 px, `.qz-result .half` padding 12→8 px,
    `.qz-quipbox`/`.qz-expl` margin-top 10→6 px, `.qz-frow` gap 12→8 px, tlačítka
    (`.qz-more`/`.qz-next`) padding 11→8 px, hláška `.qz-ht` line-height 1.45→1.32.
    Všechno jsou to **prázdné mezery**, ne text ani font — obsah (hláška, vysvětlení,
    odpovědi) se nekrátil ani nezmenšil čitelnost.
  - **STROP TÉHLE CESTY: hláška a vysvětlení jsou JÁDRO appky** (roky práce na jejich
    kvalitě, viz standard z 2026-08-10 a přepisy 2026-08-15/08-30) a zkracovat JE by
    appku ochudilo o to, proč appka vlastně je vtipná. Sevření dokázalo ubrat prázdné
    místo kolem obsahu, ne obsah samotný — proto je zisk citelný (35 % na outlieru), ale
    ne dost na to, aby pruh zmizel úplně. Zbytek je pořád na dřívějších třech variantách,
    kdyby hráč chtěl jít dál.
  - **Scoped jen do `@media (min-width:900px)`** (blok `.qz-play`) — mobil má vlastní
    pevnou výšku rámu (210px) a s pruhem tenhle problém nemá, takže se nezměnil vůbec.
    Ověřeno na 375 px beze změny.
  - **Vedlejší úklid:** smazán zastaralý komentář u `.qz-picframe`, který ještě popisoval
    zrušený přístup s pevným poměrem 4:3 (nahrazený `align-self: stretch` od dřívějšího
    commitu dnes) — dvě protichůdná vysvětlení nad sebou by matla, ne pomáhala.
  - `test:offline` 568 kontrol beze změny.

- **2026-09-01 — Výběr 2+ konkrétních zemí (ne „Vše") tahal zbytečné 404 na `country-at,cz.jpg`.**
  Pokračování regresního testování. Objevilo se při ověřování dřívější opravy obnovy hry
  (2026-08-31, `ccs`/`selectCountries`) — obnovil jsem sólo hru uloženou přes dvě konkrétní
  země a v síti přistál request na `assets/country-at,cz.jpg`. `flagStamp()` skládá
  `assets/country-${cc}.jpg`; `renderSectionPick()` (obrazovka „Vyber témata") jí ale
  posílala `cc = S.sel.ccs || S.sel.cc`, což je u 2+ vybraných zemí **pole**, ne řetězec —
  šablonový literál ho vezme přes `.toString()`, tedy `"at,cz"`.
  - **Stejná třída chyby, jako appka už jednou řešila** (komentář o kousek níž v kódu):
    u „všech zemí" je `S.sel.cc` `null` a `flagStamp(null)` tahalo `country-null.jpg`.
    Ta oprava se ale netýkala případu konkrétního vícenásobného výběru — pole `S.sel.ccs`
    tenkrát ještě neexistovalo (přibylo až s opravou obnovy her 2026-08-31).
  - **Neprojevovalo se to viditelně** — `flagStamp()` má `onerror` schovávající obrázek,
    takže žádné rozbité UI, jen zbytečný request a záznam v konzoli. Přesně proto to
    validate/audit/test:offline nechytily; odhalilo to až sledování síťových požadavků
    při ručním průchodu.
  - **Oprava kopíruje existující vzor** (`(S.sel&&S.sel.cc) ? flagStamp(S.sel.cc)+" " : ""`,
    použitý už u sólo úvodní obrazovky) — razítko se ukáže jen u JEDNÉ vybrané země,
    jinak nic. Nadpis u dvou zemí teď zní „2 země | Vyber témata" bez ikony, stejně jako
    „Celý svět" dřív ukazoval bez ikony u „Vše".
  - Ověřeno: reprodukce (výběr Rakousko + Česko → 404 v síti) → oprava → stejný postup
    bez jediného requestu na `country-*,*.jpg`. `test:offline` 568 kontrol beze změny.

- **2026-09-01 — Regresní průchod: `.qz-setup` mělo špatné pořadí CSS pravidel, drobečková lišta přesahovala do nadpisu „Nová výprava".**
  Zadání znělo „proveď testy" (`test:api` 138, `test:offline` 568, `validate`, `audit`,
  `lint-irony`, `lint-facts`, `sim-online` — všechno bez regrese) + ruční průchod obrazovkami
  napříč šířkami. Ten odhalil jednu skutečnou vadu, starou přes měsíc, ne z dnešních úprav.
  - **Příčina: dvě pravidla `.qz-setup` v opačném pořadí, než mají.** `.qz-pick, .qz-start`
    mají vzor „nejdřív zkratka `padding: 70px…`, pak SAMOSTATNÉ `padding-top: 124px`
    PŘEBIJÍCÍ tu zkratku" — to je schválně, protože `.qz-pickhead` je `position: absolute`
    a potřebuje mít nahoře rezervované místo. `.qz-setup` mělo pořadí obrácené: zkratka
    `padding: 58px…` byla AŽ ZA `padding-top: 112px`, takže tu 112 přebila zpátky na 58.
    Lišta (`Zpět · PÁRTY · Evropa › Česko › Vše`) tak končila na 112 px a nadpis začínal
    na 78 px — **34 px překryvu**, viditelné na obrazovce „Nová výprava" v párty i sólo
    režimu, na všech šířkách (ověřeno 375, 768; na desktopu stejně, jen s jinou lištou).
    Nebyla to náhoda dneška — `git log -L` ukázal poslední dotčení řádku k 2026-07-31.
  - **Oprava: `.qz-setup` nově NEPOUŽÍVÁ zkratku `padding`, jen `padding-left/right/bottom`.**
    Bez zkratky nemá co přebít `padding-top` z dřívějšího pravidla, takže na pořadí souborů
    už nezáleží. Bezpečnější než přehazovat pořadí (to by za rok zase někdo omylem prohodil).
  - **Vedlejší nález: komentář u `.zk-auth` (přihlašovací obrazovka, sdílí třídu `.qz-setup`)
    popisoval neplatnou příčinu** („qz-setup dává 58 px") — `.zk-auth` má vlastní explicitní
    `padding-top: 76px`, který kaskáda nemění bez ohledu na základ, takže se touhle opravou
    chová beze změny. Přepsáno, ať příští session neluští odkaz na hodnotu, co už neplatí.
  - Ověřeno v prohlížeči na 375 a 768 px: párty i sólo „Nová výprava" bez překryvu,
    přihlašovací obrazovka online režimu beze změny. `test:offline` 568 kontrol po opravě.

- **2026-09-01 — Průřezový audit (4 oblasti). Opraveny první čtyři nálezy; zbytek je sepsaný níž a NENÍ hotový.**
  Čtyři paralelní audity (bezpečnost serveru, XSS/klient, offline logika, online férovost).
  Nálezy jsem ověřoval sám v kódu — auditní agenti hlásí i teoretická rizika, která neplatí.
  **Opraveno teď** (vše ověřeno MUTACÍ, `test:api` 126 kontrol místo 119):
  - **Dětský DENNÍ žebříček šel stáhnout BEZ PŘIHLÁŠENÍ.** `leaderboard.js` byl jediný
    endpoint mimo `/auth/*` bez `currentUser()`, a větev `daily` se vyhodnocovala **dřív**
    než ochrana dětského pásma. `?daily=1&band=deti` tedy vydal přezdívku, skóre a přesný
    čas dohrání — denní rytmus konkrétního dítěte. Rozhodnutí z 2026-08-31 tuhle druhou
    cestu přehlédlo; v jeho vlastním komentáři dokonce stálo „dětem zůstává denní pětka".
    **Poučení: když se něco zavírá, hledej VŠECHNY větve, které to vracejí** — tady stačilo,
    že `daily` měla vlastní `return` nad kontrolou. Klient `?daily=1` nikdy nevolal, takže
    to byla čistě nepoužívaná plocha, která jen vydávala data.
  - **Přítele nešlo odebrat.** `friends.js` měl jen GET a POST. Přidání je přitom oboustranné
    a bez souhlasu druhé strany, takže kdo se jednou dostal do seznamu, zůstal tam napořád —
    a to u appky, kde je friend_code podle vlastní dokumentace *jediná* ochrana dětí před
    oslovením cizím člověkem. Nově `DELETE` (maže oba směry) + tlačítko v UI s potvrzením.
  - **Hádání friend_code nemělo žádný limit.** Prostor 31⁶ chrání konkrétní účet, ne populaci:
    útočník nehledá konkrétní dítě, stačí mu **jakékoli**, takže očekávaný počet pokusů je
    31⁶/N. Nově klouzavé okno 10 neúspěchů za hodinu (`users.friend_tries*`, migrace
    [2026-09-01-friend-limit.sql](migrations/2026-09-01-friend-limit.sql)). **Schválně NE zámek
    jako u loginu** — ten se v `login.js` při zamčení resetuje na nulu, takže útočníka
    nezpomalí víc než prvních deset minut.
  - **Časomíra z párty prosakovala do sóla a do školy.** `S.timer` je globální stav, ale
    nabízí ho jen párty setup; `startGame`/`startSchool` ho neresetovaly. Kdo si zahrál párty
    se „svižný · 15 s", hrál pak pod limitem i v sólu a ve škole — a **neměl ho kde vypnout**,
    protože ani jedna obrazovka přepínač nemá. Ve škole navíc `timeoutReveal()` po 15 s sám
    odhalil odpověď promítané třídě.
  - **Rozehraná hra přes víc zemí se obnovila jako RUSKÁ.** `serializeState()` ukládalo
    `cc:(S.sel&&S.sel.cc)||"ru"`, jenže `selectCountries()` nastavuje `cc=null` pokaždé, když
    je zemí víc, a `ccs` se neukládalo vůbec. Fond se tedy postavil jen z Ruska, žádné z
    uložených id se nenašlo (jsou prefixovaná zemí) a hra spadla na `shuffle(data.questions)`
    — z desetiotázkové výpravy „Celý svět" byla 154otázková ruská. **Týkalo se to každé hry
    přes „Celý svět" nebo „Všechny země".** Nově se ukládá `ccs` a obnova volá `selectCountries()`
    místo ruční kopie té logiky; `S.idx` se navíc zařízne do nové délky, jinak po zmizení id
    ukáže na `undefined` a obrazovka spadne bez cesty ven.

- **2026-09-01 — Souběhy v online hře opraveny. A POUČENÍ: tyhle opravy se přes HTTP otestovat NEDAJÍ.**
  Tři místa, kde chyběl zámek. Všechna poškozovala skutečné hráče, ne hypotetické
  podvodníky — proto měla přednost před anti-cheatem.
  - **`answered` se zapisovalo absolutní hodnotou** přečtenou o pár řádků výš
    ([answer.js](functions/api/game/[id]/answer.js)). Dvě souběžné odpovědi (dvojklik,
    retry po výpadku sítě, dvě zařízení) spočítaly totéž číslo, čítač zůstal pozadu,
    `finished_at` se nenastavilo a **hra visela v `open` navždy** — `settleIfDone` se
    nespustil a soupeř nikdy nedostal výsledek. Nově `answered = answered + 1`
    (relativně), skóre i počet se čtou zpětně a `finished_at` se nastavuje zvlášť
    s `WHERE finished_at IS NULL`, ať je zápis idempotentní.
  - **`settleIfDone` neměl atomické přepnutí** ([settle.js](functions/_lib/settle.js)).
    Kontrola `status === 'done'` a `UPDATE ... SET status='done'` byly dva kroky, takže
    dva souběžné vstupy (poslední odpověď × `settleIfDone` z `/bot`) prošly oba → dvojí
    zápis do Glicka a dvojí připsání turnajových bodů. Nově `WHERE id = ? AND status =
    'open'` + kontrola `meta.changes`; UPDATE je zároveň zámek.
  - **`game_players` neměl unikátnost na slot.** PK je `(game_id, user_id)`, takže
    `SELECT počet → INSERT slot 1` v `join.js`/`bot.js` měl mezeru: dva lidé
    s přeposlaným odkazem se vložili oba jako slot 1 a `settle.js` pak hru na
    `players.length !== 2` tiše uzavřel BEZ ratingu. Nově `UNIQUE INDEX (game_id, slot)`
    (migrace [2026-09-01-slot-unique.sql](migrations/2026-09-01-slot-unique.sql)),
    handlery chytají výjimku a vrací 409.
  - **POUČENÍ, ať to nikdo nezkouší znovu: ani jednu z těchhle tří oprav nejde ověřit
    testem přes HTTP.** Napsal jsem test se dvěma odpověďmi přes `Promise.all` a ověřil
    ho mutací — po vrácení původního absolutního zápisu **třikrát po sobě PROŠEL**.
    Totéž u indexu: po `DROP INDEX` test dál procházel, protože v sekvenčním volání
    zabere dřív aplikační kontrola počtu hráčů. Requesty se proti lokálnímu wrangleru
    fakticky serializují a závod se vynutit nedá. **Testy proto v souboru zůstávají
    s poznámkou, co doopravdy měří** (kouřová zkouška invariantu, ne důkaz zámku) —
    jinak by příští session věřila, že souběh je pokrytý. Záruku dává tvar zápisu
    a databázový index, ne zelený test.

- **2026-09-01 — Expirace her, odveta neubírá otázky, a appka má konečně `_headers` s CSP.**
  Doběhnutí bodů 2–4 z auditu.
  - **Nedohraná hra se po 48 h uzavře sama** (`expireStaleGames` v [settle.js](functions/_lib/settle.js)).
    Kdo prohrával a zavřel prohlížeč, nechal hru v `open` NAVŽDY: soupeř nedostal
    výsledek, nemohl dát odvetu (`rematch.js` chce `status='done'`) a rating se nezapsal.
    **Cron tu nepomůže — Pages Functions `[triggers]` neumí**, takže se úklid veze na
    `/api/me`, kam klient chodí při každém vstupu do lobby. Dávka je omezená na 20 her
    za volání, ať jeden požadavek nezaplatí za celou historii; ověřeno na 200 hrách
    posunutých o tři dny zpět — 200 → 180 → … → 0.
    **Kontumace se ZÁMĚRNĚ nezavádí**: nedohraným se dopíše `finished_at` a hra se
    vyrovná normálně podle bodů. Kdo odešel po třetí otázce, prohraje kvůli skóre, ne
    kvůli trestu. Trestat odchod je herní rozhodnutí, ne oprava chyby, a u appky pro
    děti by to postihlo i spadlé připojení.
  - **Odveta přestala soupeři ubírat otázky.** `rematch.js` mu volal `markSeen` rovnou
    při založení — tedy dřív, než odvetu uviděl, a bez limitu na počet odvet. Šlo mu
    tak ve smyčce vyprázdnit fond, dokud mu každá další hra nespadla na 503. Nově se
    otázka započítá, až si ji hráč vyžádá ([q/[n].js](functions/api/game/[id]/q/[n].js));
    `markSeen` je `INSERT OR IGNORE`, takže opakované načtení nic nestojí.
    **Tohle mutací ověřit šlo** (na rozdíl od souběhů): po vrácení `markSeen` soupeři
    test spadl s „15 → 25".
  - **[_headers](_headers) s CSP, `X-Frame-Options: DENY`, `nosniff` a `Referrer-Policy`.**
    Appka překresluje přes `innerHTML` na desítkách míst a neměla žádnou druhou obrannou
    linii. **`_headers` MUSÍ být v kořeni NASAZENÉ složky**, takže ho `build-public.js`
    kopíruje do `dist/` — jinak se neuplatní vůbec. `'unsafe-inline'` u skriptů zatím
    zůstává (hra má inline `onerror` fallbacky na emoji), ale `connect-src 'self'`
    zastaví odeslání ukradeného tokenu jinam.
  - **Three.js z CDN má `integrity`.** Otisk je **spočítaný ze staženého souboru**
    (`sha384-WgG62q…`, three.js r137, MIT), ne opsaný odjinud. Když se hash nesejde,
    prohlížeč skript neprovede a glóbus se nevykreslí — `quiz.js` s tím počítá
    (`typeof THREE === "undefined"`), takže hra běží dál. **Pořád to odporuje konvenci
    „vše je součástí repa"** (kvůli ní se 2026-07-27 stahovala do `assets/` i textura
    glóbu); stažení knihovny do repa by závislost odstranilo úplně, zatím je aspoň
    ověřená. Ověřeno v prohlížeči: `THREE.REVISION === "137"`, žádné porušení CSP.

- **2026-09-01 — Textura glóbu je nově 1456×728. Na druhý pokus, a POSTUP OVĚŘENÍ JE TU DŮLEŽITĚJŠÍ NEŽ VÝSLEDEK.**
  Hráč texturu vygeneroval v Gemini podle promptu. **První pokus vypadal krásně a byl
  nepoužitelný** — a poznat to šlo jedině měřením, ne okem.
  - **Selhání č. 1: model svět PŘEKRESLIL ve vlastním měřítku, ne přemaloval na místě.**
    Naměřeno korelací masek souše proti staré (ověřené) textuře: pokrýval **299° délky
    a 161° šířky** místo 360/180. Afinní korekce (měřítko + posun) to nespravila —
    Evropa a Afrika po ní seděly, ale Austrálie zůstala mimo, takže zkreslení není
    rovnoměrné. Podezřelá byla formulace „at the highest resolution you can produce",
    která model svede ke kompozici odznova.
  - **Co zabralo ve druhém promptu:** výslovný zákaz „do not re-compose, re-frame, zoom,
    crop, re-center or rescale" + **kotevní body v procentech**, které si model může sám
    zkontrolovat (rovník na 50 % výšky, Dakar na 45,1 % šířky, Sydney na 92,0 % / 68,8 %,
    Antarktida jako pás dotýkající se spodní hrany po celé šířce…). Druhý pokus vyšel.
  - **JAK SE TO OVĚŘUJE — použij totéž, až se textura bude měnit znovu:**
    1. Položit na obrázek **skutečné obrysy zemí** z `data/country-shapes.json`
       (Natural Earth 110m) přes `x=(lon+180)/360·W`, `y=(90−lat)/180·H`. Na správné
       textuře obrysy padnou na malované pobřeží; na špatné jsou viditelně vedle.
       *(Právě proto ten soubor nemazat, i když ho appka nepoužívá.)*
    2. **Bloková korelace masek souše** proti staré textuře — dá číslo, ne dojem.
       Výsledek: medián odchylky **1,5° délky a 1° šířky**, tj. ~4 px na glóbu, kde
       má značka 13 px a Česko ~14 px. Obě textury proti témuž etalonu vyšly shodně
       (6,9 vs 7,1 — absolutní číslo je zkreslené tím, že etalon má jen 55 zemí, ale
       rozdíl mezi nimi je nula).
    3. **Maska souše se NESMÍ dělat podle jasu.** První verze brala „teplý odstín
       a jas < 235", jenže nová mapa má Saharu skoro bílou, takže půlka Afriky vypadla
       a měření lhalo. Správně je „ne-oceán" (`r > b`), což bere souš i led.
  - **Zisk: 1024 → 1456 px na 360°, tedy 2,84 → 4,04 pixelu na stupeň (+42 %).** Soubor
    113 → 212 kB. Poměr srovnán na přesně 2:1 (Gemini vrátilo 1456×720).
  - **Textura není mocnina dvojky a je to v pořádku** — ověřeno, že prohlížeč dává WebGL2,
    kde NPOT nevadí. Ve WebGL1 by three vypnulo mipmapy a vynutilo clamp.
  - **Zálohu staré textury do `assets/` NEDÁVEJ** — celá složka se kopíruje do nasazení,
    takže by se zbytečně nahrávala na web. Git ji drží stejně dobře.

- **2026-09-01 — Glóbus: kreslicí plocha se přizpůsobí displeji, ale STROP BYLA TEXTURA (1024×512).**
  Hráč hlásil, že glóbus je v malém rozlišení. Má pravdu a hlavní příčinu **nejde spravit
  kódem** — je potřeba přemalovat texturu.
  - **Kolik detailu textura vůbec má:** 1024 px na 360° = **2,84 pixelu na stupeň**.
    Evropa je široká ~35°, takže má v textuře **~100 pixelů** — a v medailonu se zobrazuje
    na ~110 CSS px. Je to tedy zhruba 1:1: obraz není roztažený, prostě **není co roztáhnout**.
    Jediná cesta k ostřejšímu glóbu je textura 2048×1024 (5,7 px/°, Evropa 200 px).
    **Upscale hotového JPEGu je k ničemu** (zamítnuto už 2026-08-30) — musí se přemalovat,
    tj. Gemini s dnešní texturou v příloze, aby zůstala geografie: `spinGlobeTo()` natáčí
    kouli na souřadnice a značka sedí napevno uprostřed rámu, takže posunutá pevnina =
    špatně ukázaná země. Podmínky: equirektangulární 2:1, full-bleed, šev v Pacifiku.
  - **Opraveno zadarmo, ale je to jen okrajové:** canvas měl natvrdo 460×460 se
    `setPixelRatio(1)`, takže na hustém displeji nebo při přiblížení prohlížeče (Chrome
    tím zvedá `devicePixelRatio`) plochu nafukoval prohlížeč. Nově `resizeGlobe()` počítá
    `css × dpr × 1,6` s podlahou 460 a stropem 1024. Přibylo anizotropní filtrování
    (maximum je 16), které pomáhá na okraji koule, kde je textura viděná šikmo.
  - **PAST, na kterou jsem naletěl a odhalilo ji až měření: `css × dpr` je MÁLO.** První
    verze počítala jen tohle a při dpr 1 vyšla 290 px — tedy **míň než dosavadních 460**,
    takže by ostrost zhoršila. Těch 460 nebylo omylem: canvas se kreslil ve větším
    rozlišení, než se zobrazoval, takže se okraje převzorkovaly. Odtud násobek 1,6
    a podlaha. Naměřeno po opravě: medailon 460 (beze změny při dpr 1), glóbus na
    rozcestníku **800** místo 460.

- **2026-09-01 — Pruh kolem ilustrace nese ROZMAZANÁ KOPIE téhož obrázku; oba obdélníky jsou stejně vysoké.**
  Dokončení předchozího bodu. Hráč hlásil, že „jemný pruh" u obrázku je pořád vidět a že
  levý obdélník je větší než pravý — chtěl to souměrné. Obojí opraveno, ale ani jedna cesta
  nevedla tam, kam se nabízela.
  - **Pruh NEJDE vyplnit pevnou barvou a je to změřené, ne odhad.** Nasamploval jsem rohy
    dvanácti namátkových ilustrací: většina má krém kolem `rgb(223,203,170)`, jenže
    `cz-a-trabant-ekologie` má `rgb(69,95,89)` a `cz-k-kromeriz-kvetna-zahrada`
    `rgb(146,142,107)` — scény, které jdou do krajů, nemají s papírem společného nic.
    Krémová pasparta by u nich byla vidět **víc** než dnešní pruh. Nově pruh nese
    **`.qz-picbg`, rozmazaná kopie téhož souboru** (blur 24 px, `inset: -8%` kvůli lemu
    z průhlednosti za hranou). Navazuje vždycky, u 16:9 i u budoucích 4:5.
    `.qz-picbg` **musí mizet a naskakovat s obrázkem** (`wirePic` v [quiz.js](quiz.js)),
    jinak by u chybějící ilustrace zůstal pod razítkem země barevný čtverec.
  - **RÁM NEMÁ PEVNÝ POMĚR. Táhne ho řádek mřížky, a proto oba obdélníky LÍCUJÍ VŽDYCKY.**
    Za jediný den se tu vystřídalo **pět pevných poměrů** (4:5 → 1:1 → 16:9 → 4:3 → 5:4)
    a každý skončil stejně: rám a karta se o pár desítek pixelů míjely. **Nemůže to vyjít
    a nezkoušej to znovu** — karta měří podle počtu řádků otázky jednou 381 px a jindy
    510, takže žádné jedno číslo nesedí na všechny otázky. Řešení je `align-self: stretch`
    místo `start`: rám si výšku bere z řádku, tedy z karty. Naměřeno na šesti otázkách
    v obou stavech: **horní i dolní hrana obou obdélníků sedí na pixel, pokaždé.**
  - **Podmínka, bez které to spadne: rám nesmí mít obsah V TOKU.** `.qz-pic` je proto
    `position: absolute; inset: 0; margin: auto`. Obrázek v toku by do řádku vnesl svou
    přirozenou výšku (686 px) a nafoukl ho — ověřeno, dělo se to.
  - **Pravidlo z 2026-07-31 tím NENÍ porušené.** Říká, že se nesmí hnout snímek. Rám sice
    mění výšku mezi otázkou a odpovědí, jenže u otázky v něm žije glóbus a snímek se
    objeví teprve po odpovědi — takže není co poskočit.
  - **Karta se ZMENŠILA** (výslovné přání „klidně udělej ten první obdélník menší"):
    odpovědi 64 → 52 px, mezera 20 → 12 px, vnitřní okraj karty 18 → 14 px.
    Blok platí až od 900 px, takže mobil se nemění; 52 px je nad 44px minimem pro dotyk.
  - **ŠEV ZMĚKČEN maskou; a `object-fit: contain` kvůli tomu muselo pryč.** Pruh barvou
    seděl, ale hrana mezi ostrým obrázkem a rozmazaným podkladem byla vidět jako linka.
    Maska na `.qz-pic` ale s `object-fit` NEFUNGUJE: element má pořád velikost celého
    rámu a obrázek je jen vykreslený dovnitř, takže by změkčovala okraje prázdna. Obrázek
    je proto absolutně pozicovaný s `max-width/max-height: 100%`, čímž se element
    velikostí kryje s obrázkem a maska (10 px) sedí na jeho hraně.
  - **GENERÁTOR JE NOVĚ ČTVERCOVÝ (1:1) a mění se s rámem — dnes už potřetí.** Za jediný
    den šel 16:9 → 4:5 → 5:4 → 1:1, pokaždé proto, že se pohnul rám, a dvakrát jsem na
    to zapomněl. **Když se hýbe s rámem, MUSÍ se hýbat i generátor**, jinak budou mít
    budoucí obrázky pruhy jen otočené o 90°. Čtverec je změřený, ne odhadnutý: rám je
    široký 376 px a ve stavu, kdy je obrázek vidět (po odpovědi), měl na šesti otázkách
    312–374 px, medián ~360. Ve stejném rámu vychází pruh u 1:1 na **8 px**, u 5:4 na
    42 px a u 16:9 na 84 px. Šířka souboru zůstává 1000 px → 1000×1000.
  - **Přemalovat okraje starých obrázků skriptem NEMÁ SMYSL — a je to spočítané.** Lokální
    dopočet (zrcadlení, roztažení kraje, rozmazání) nevymyslí obsah; dá přesně to, co dnes
    dělá `.qz-picbg`, jen natvrdo v souboru a nevratně. Generativní domalování přes Gemini
    stojí **stejně jako přegenerování celého obrázku** (~$0,034/kus v batchi), takže za
    1 091 starých 16:9 kusů je to ~$37 tak či tak — a přegenerování dá pořádnou kompozici
    ve čtverci, ne dolepené okraje. Až bude kredit: `node scripts/gen-irony-images.js --force`.
  - **AŽ BUDE VĚTŠINA FONDU ČTVERCOVÁ, uprav MOBILNÍ rám.** Ten je dnes 343×196 (široký),
    takže dnešním 16:9 sedí přesně, ale čtverec v něm bude 196×196 s pruhy 73 px po
    stranách. Desktopový rám se měnit nemusí — ten se řídí kartou, ne poměrem.
  - **ROZŠIŘOVÁNÍ HRACÍ PLOCHY ZAMÍTNUTO A VRÁCENO ZPĚT — nezkoušej to znovu.** Během
    dne tu bylo postupně 1460 px a pak 1200 px (práh nejdřív 1300, pak 1150). Hráč to
    ukončil jednou větou: *„rozhodnutí dát to na celou šířku obrazovky nebyl dobrý
    nápad"*. Důvod není jen vkus: při 1200 má rám 464 px a při 1460 skoro 570, jenže
    ilustrace jsou široké 1000 px (nové) a 1200 px (staré) — na retině (DPR 2 chce
    dvojnásobek) se tedy roztahovaly nad svoje rozlišení. A protože rám musí mít
    partnera stejné výšky, tlačilo to zvětšovat i textovou kartu. **Hrací obrazovka
    zůstává v 980 px**, kde má otázka ~65 znaků na řádek. Výběrové obrazovky
    (`.qz-pick`) se rozšiřují dál a to je v pořádku — tam jde o počet dlaždic na řádek,
    ne o čtení textu ani o rozlišení jedné ilustrace.
  - **Čísla platná po návratu na 980 px:** sloupce 556 / 376, rám 5:4 = 302 px, obrázek
    16:9 v něm 370×212 (celý, nic se neořezává). Karta u odpovědi 302–374 px, tedy
    v nejlepším případě přesně tolik co rám. Rovnost sloupců je tu volnější než při
    1200 px — to je cena za užší plochu a hráč ji zvolil vědomě.
  - Ověřeno v prohlížeči na 375, 768, 1100 a 1920 px; `test:offline` 568 kontrol.

- **2026-09-01 — Ilustrace u otázky se už NEOŘEZÁVÁ; generátor jede na výšku (4:5).**
  > **Rám už není 1:1 ani 16:9, ale `5 / 4`** — viz zápis nad tímhle. Zbytek platí.
  Hráč se zeptal, jestli je obrázek celý. Nebyl: rám u odpovědi je 4:5 (na výšku,
  přání 2026-08-14), ilustrace se generovaly 16:9 (na šířku) a `object-fit: cover`
  z nich **ukrajoval 54 % ŠÍŘKY** — u hasičského bálu zůstala mimo záběr celá třetí
  postava. Byl to důsledek dvou rozhodnutí, která se nikdy nepotkala; ani jedno
  samo o sobě špatné nebylo.
  - **`object-fit: contain` místo `cover`** — nic se neořízne nikdy, prázdný pruh nese
    pozadí rámu a čte se jako pasparta.
  - **Generátor nově `4:5`** ([gen-irony-images.js](scripts/gen-irony-images.js)).
    **Šířka zároveň 1200 → 1000**, protože 1200×1500 má 2,2× víc pixelů než dosavadní
    1200×686: přes zbývajících 2 601 obrázků by to bylo skoro **+1 GB v repu** (dnes
    má `img/` 184 MB). 1000×1250 vychází na ~265 kB a na retinu pořád stačí.
  - **Rám na desktopu 4:5 → 1:1 a `align-self: start`.** Bez `align-self` řádek mřížky
    rám ROZTÁHNE na výšku textové karty a `aspect-ratio` se neuplatní — naměřeno
    371×442 místo 371×371. Rovnost sloupců už není potřeba, akce v kartě drží u spodní
    hrany sama. Ověřeno, že rám má **stejnou výšku před i po odpovědi**, takže layout
    mezi otázkou a odpovědí neposkočí (to je pravidlo z 2026-07-31).
  - **1:1 je KOMPROMIS MEZI DVĚMA GENERACEMI, ne cílový stav.** Hotovo je teprve 30 %
    fondu (1 141 z 3 742), takže rám musí slušet starým 16:9 i novým 4:5. Při šířce
    ~371 px: staré → pruh 79 px nahoře a dole, nové → pruh 37 px po stranách.
  - **AŽ BUDE VĚTŠINA FONDU 4:5, uprav OBA rámy** — desktopový v `@media (min-width:900px)`
    zpátky na `4 / 5`, a hlavně **mobilní**: ten je dnes široký (343×196), takže současné
    16:9 vyplní přesně, ale obrázek na výšku by v něm byl malý (240×300 s pruhy 51 px).
    Dnes ho měnit nemá smysl — pro dnešní fond je optimální.

- **2026-09-01 — ČAS ODPOVĚDI SE MĚŘÍ NA SERVERU. Největší nález auditu je zavřený.**
  Do teď se `ms` bralo doslova z těla požadavku a server neměl s čím ho porovnat —
  nikde si nepamatoval, kdy otázku vydal. `ms: 0` proto vždycky dalo 200 bodů
  (maximum) a limit 10 s žil **výhradně v prohlížeči**. Rating, denní žebříček
  i turnajové pořadí šly nastavit curlem.
  - **Nová tabulka `q_served`** drží čas vydání každé otázky (migrace
    [2026-09-01-cas-na-serveru.sql](migrations/2026-09-01-cas-na-serveru.sql)).
    `answer.js` počítá `ms = Date.now() − served_at` a **`ms` z těla ignoruje**
    (zůstává přijímané kvůli starším klientům).
  - **`INSERT OR IGNORE` je tu zásadní, ne kosmetika:** druhé načtení téže otázky čas
    NEPŘEPÍŠE. Bez toho by stačilo požádat o otázku znovu těsně před odesláním
    odpovědi a stopky se resetovaly.
  - **Předstažení otázek se tím obrátilo proti útočníkovi.** `q/[n].js` pořadí pořád
    nehlídá, ale kdo si stáhne všech deset otázek naráz, spustí si tím deset stopek
    zároveň — než dojde na poslední, limit dávno vypršel a dostane nulu.
  - **Odpověď na nevyžádanou otázku se odmítá (409).** Na co ses nepodíval, na to
    nemůžeš odpovědět; zavírá to i cestu „přeskoč načtení a hádej u všech naráz".
  - **Boti se nemění:** `botPlay` skládá řádky do `game_answers` napřímo, bez endpointu,
    takže `q_served` nepotřebuje.
  - **Latence jde k tíži hráče, a je to v pořádku:** měřený úsek zahrnuje jednu cestu
    tam a zpět. Při limitu 10 s a lineárním bonusu stojí stovka milisekund jeden bod
    ze sta — pod rozlišovací schopností hráče.
  - **Ověřeno MUTACÍ:** po návratu ke klientskému `ms` spadly dva testy — `ms: 0` dalo
    přesně 200 bodů a odpověď 10 s po limitu 195 místo nuly.
  - **Test odpovídá SCHVÁLNĚ SPRÁVNĚ**, jinak by nula bodů mohla znamenat prostě
    špatný tip. Správný index bere `test-api.js` z `data/questions/*.json` — a to, že
    to jde, je samo o sobě ten druhý nález (viz níž).

- **2026-09-01 — OTEVŘENÉ nálezy z auditu. Nic z toho není opravené, čti před další prací na online.**
  > **AKTUALIZACE 2026-09-02: tenhle seznam je z velké části VYŘEŠENÝ, jen o tom
  > dřív nebyl zápis přímo tady.** Kdo čte tenhle bod, ať jde rovnou na novější
  > zápisy — je jich šest, každý s vlastním datem a odkazem na commit/soubor.
  - ~~Časová složka online hry neexistuje na serveru~~ — **VYŘEŠENO 2026-09-01**, viz zápis výš.
  - ~~**Souběhy** (`answer.js` absolutní zápis, `settle.js` bez atomického zámku,
    `join.js`/`bot.js` bez unikátnosti slotu)~~ — **VYŘEŠENO 2026-09-01**, „Souběhy
    v online hře opraveny".
  - ~~**Žádná expirace her**~~ — **VYŘEŠENO 2026-09-01**, „Expirace her, odveta
    neubírá otázky…" (`expireStaleGames`, veze se na `/api/me`).
  - ~~**Odveta poškozuje soupeře**~~ — **VYŘEŠENO 2026-09-01**, tentýž zápis
    (`markSeen` se volá až při vyžádání otázky, ne při založení odvety).
  - ~~**Three.js bez `integrity`**~~ — **VYŘEŠENO 2026-09-01**, tentýž zápis.
  - ~~**Žádný `_headers`**~~ — **VYŘEŠENO 2026-09-01**, tentýž zápis.
  - ~~**Bez limitu: registrace, zakládání her a turnajů**~~ — **VYŘEŠENO 2026-09-02**,
    „Rate limit na registraci, zakládání her a turnajů".
  - **Stále otevřené:**
    - **Správné odpovědi jsou veřejně na webu** (`dist/data/questions/*.json`), protože
      je potřebuje offline hra. Není to chyba v kódu, ale **střet dvou režimů nad jedním
      fondem**. Dokud platí, je jakýkoli žebříček spíš ozdoba než měření. Buď to přiznat
      a žebříčky odlehčit, nebo fond rozdělit na offline a serverový.
    - **Odkaz na obnovu PINu se loguje v čistém textu** (`mail.js`) — v logu je
      plnohodnotný převzímací klíč spárovaný s e-mailem.
    - **Drobnosti:** `esc()` v `quiz.js` neescapuje apostrof (v `online.js` ano),
      `flagStamp()` neescapuje `cc`, `avatar` se ukládá bez jakékoli validace, token
      platí 90 dní a nejde odvolat ani změnou PINu, `denní pětka` jde odehrát 3× denně
      přepnutím pásma.

- **2026-09-01 — Produkce nasazena a srovnaná s repem; `account_id` patří do `wrangler.toml`.**
  Produkční D1 byla od 2026-08-25 pozadu o všechno — sjednocení sekcí, 40 nových otázek,
  přejmenovaná id, turnajové tabulky. Protože v ní byl **jediný testovací účet a nula
  odehraných her** (ověřeno dotazem PŘED mazáním), zvolena čistá cesta: `schema.sql` +
  `d1-seed.sql` znovu, ne přírůstková migrace. Odpadly tím obě známé pasti — pořadí
  migrace turnajů i přejmenování pěti id, které při špatném pořadí vyrábí duplicitní otázky.
  - **Stav produkce: 3 742 otázek, 9 sekcí, 18 botů, 0 účtů, 0 her.** Nasazeno 1 390 souborů.
  - **Past, která stála nejvíc času: `database_id` platí jen pro JEDEN účet.** Web běžel,
    ale `wrangler d1 execute --remote` hlásil `database could not be found [code: 7404]`.
    Vypadá to na smazanou databázi; ve skutečnosti byl terminál přihlášený pod jiným
    e-mailem (`eweigl@email.cz`) než ten, pod kterým projekt vznikl (`evzen.weigl@gmail.com`).
    **Přepnutí účtu v prohlížeči na terminál nedosáhne** — ten má vlastní OAuth token.
    A i po přelogování si wrangler bral naposledy použitý účet, takže chyba trvala.
    Proto je v [wrangler.toml](wrangler.toml) nově `account_id`; ověřeno, že bez proměnné
    prostředí projde. Kdyby se to opakovalo: `npx wrangler whoami` ukáže e-mail i účet.
  - **Ověřeno na ostré adrese, ne jen tím, že „deploy proběhl":** obejita cache
    (`?cb=…`, `no-store`), zkontrolován rozcestník i `closed: true` u dětského žebříčku
    a **odehrána otázka proti ostrému API** — payload neobsahoval `answer` ani
    `correct_index` a vyhodnotil ji server. Ověřovací účet pak smazán i s navázanými řádky.
  - **[migrations/2026-08-30-sekce.sql](migrations/2026-08-30-sekce.sql) je PŘEKONANÁ a nesmí
    se spustit** — mapuje do „Zajímavostí", které od 2026-09-01 nejsou, takže by vyrobila
    nedosažitelné otázky. Sekce se dnes do běžící databáze dostávají přes `npm run db:sync`.

- **2026-09-01 — Sekce „Symboly" a „Zajímavosti" zrušeny; 194 otázek rozpuštěno mezi zbylých devět.**
  Byly to nejmenší sekce fondu (104 a 90) a „Zajímavosti" byla přiznaně sběrná škatulka.
  Výběr témat je nově 5+5 a **všechny dlaždice mají ilustraci** — tyhle dvě jako jediné
  padaly na emoji, protože se jim obrázky nikdy nevygenerovaly.
  - **Rozřazeno ručně, otázka po otázce** ([scripts/merge-sections.js](scripts/merge-sections.js)).
    Klíčovými slovy to nejde: „Jaké zvíře je na státním znaku Polska?" je heraldika
    (Kultura & tradice), kdežto „Jaký pták je národním ptákem Indie?" je příroda — obě mají
    v textu zvíře i slovo „národní".
  - **Skript SPADNE, když by nějakou otázku vynechal.** Není to opatrnost pro opatrnost:
    otázka v sekci, kterou `SECTION_ORDER` nenabízí, je dosažitelná jen přes „Vybrat vše"
    — přesně tak se 2026-08-30 ztratilo 536 otázek. Vazba `SECTION_ORDER` na data je nově
    i v komentáři u té konstanty.
  - Rozpad: Kultura & tradice 92, Historie 35, Místa 34, Příroda 17, Jídlo 5, Lidé 4,
    Sport 4, Umění 2, Jazyk & slova 1. Výsledek 545 / 536 / 512 / 510 / 437 / 342 / 300 /
    298 / 262, celkem 3 742.

- **2026-09-01 — CELÝ ZÁPIS NÍŽE JE ZRUŠENÝ. Žádná obrazovka se na širokém monitoru nerozšiřuje.**
  Vzniklo to na přání „chtěl bych takto na šířku vše" a **týž hráč to týž den zrušil** —
  nejdřív u hry („rozhodnutí dát to na celou šířku obrazovky nebyl dobrý nápad"), pak
  i u výběrových obrazovek. Vše drží ve sloupci **980 px**, jak to bylo předtím.
  Prázdné pruhy po stranách jsou menší zlo než obrazovka roztažená přes monitor.
  **Nezkoušej to potřetí.** Původní zápis zůstává jen kvůli tomu, co se cestou zjistilo:
  - ~~**výběr zemí** (56 dlaždic): až 7 sloupců, tam chceme co nejvíc;~~ **zrušeno**
  - ~~**kontinenty (8) a témata (10)**: stejný počet sloupců, jen větší dlaždice — 7+1 nebo
    6+2 vypadá jako chyba sazby, ne jako nabídka;~~ **zrušeno**
  - ~~**hra: strop 1460 px**~~ — **zrušeno**, viz podrobný zápis nahoře (rám 464–570 px
    roztahoval ilustrace široké 1000–1200 px nad jejich rozlišení).
  - **formuláře, výsledky a online se nerozšiřují vůbec** — to platilo tehdy i teď.
  - **Past, která PLATÍ DÁL, kdyby to někdo otevíral znovu: `.qz-tiles:not(.qz-tiles-sec)`
    má strop 940 px a STEJNOU specificitu jako `.qz-tiles-cc`**, takže se přebije jen
    dvojicí tříd `.qz-tiles.qz-tiles-cc`. Samotné rozšíření `#qz-body` tedy nestačí.
    Třída `qz-tiles-cc` v [quiz.js](quiz.js) zůstává, i když k ní dnes není pravidlo.

- **2026-09-01 — Slovník sjednocen na „profil" a všechny texty začínají velkým písmenem.**
  Patička registrace zněla jako formulář na úřadě („Už tu hráče máš?"); nově „Už se známe?
  / Ještě se neznáme?". S tím se zakládá **profil**, ne hráč — včetně obrazovky, která se
  dřív jmenovala „Účet". Slovo „hráč" zůstává tam, kde znamená člověka („Pošli odkaz hráči X").
  - **Dvě hlášky posílá server**, takže se měnily i tam: zpráva po žádosti o obnovu PINu
    ([reset/index.js](functions/api/auth/reset/index.js)) a tělo e-mailu ([mail.js](functions/_lib/mail.js)).
    Bez nich by hráč viděl „profil" v appce a „účet" v mailu.
  - **Velká písmena se nehledala grepem, ale skenem v prohlížeči** přes všechny obrazovky
    (rozcestník, výběry, celá hra včetně odpovědi a výsledků, online auth, lobby, profil,
    žebříček, přátelé, turnaje, denní pětka). Grep by minul texty složené za běhu i ty
    uprostřed řádku za oddělovačem — takhle se našlo mnohem víc než ten jeden placeholder,
    kvůli kterému to začalo: „zpět", „vyber země", „děti/puberťák/dospělí", „vyp/mírný/svižný",
    „připravujeme", „na tahu", „běží/skončil", „otázka 1/10", „rating 1500", „lehká/střední/těžká".
  - **Placeholder e-mailu je „Např. adresa@priklad.cz"** — samotná adresa velkým písmenem
    začínat nemůže, aniž by vypadala jako chyba.

- **2026-09-01 — `pages_build_output_dir` bylo pořád `"."` — tikající past, ne aktivní únik.**
  Oprava z 2026-08-25 řešila jen to, že `npm run deploy` předává `dist` výslovně; hodnota
  v konfiguraci zůstala na `"."` a komentář nad ní tvrdil, že statika se servíruje z kořene.
  **Kdyby se u projektu zapnulo sestavení z GitHubu, Cloudflare by si vzal ji a repo by bylo
  venku** (CLAUDE.md, schema.sql, package.json, 2,8MB d1-seed.sql).
  - Nově je v konfiguraci `dist` a **`npm run dev` si kořen předává sám** (`wrangler pages dev .`).
    Bez toho druhého by lokální vývoj servíroval postavené `dist/` a změny v `quiz.js` by se
    neprojevily, dokud někdo nespustí build. Ověřeno: dev běží ze živých souborů, API odpovídá,
    `npm run build` dá 1 390 souborů a žádný soukromý soubor v `dist/` není.

- **2026-09-01 — `test:api` měl nedeterministickou kontrolu bota.**
  Test si zapamatoval prvního bota a na konci trval na tom, že přijde zase on — jenže bot se
  vybírá podle ratingu hráče a ten se během těch her hýbe, takže výběr občas přeskočil na
  souseda a test spadl, i když kalibrace fungovala správně. **Nedeterminismus jde až k losu
  otázek:** `playAll` odpovídá vždy A, takže skóre (a tím rating) závisí na tom, kde
  v zamíchaném pořadí správná odpověď leží. Kalibrace navíc boty postupně rozjíždí, takže se
  to s počtem spuštění zhoršuje — v lokální D1 měli místo seedovaných 1700 a 1900 už 1738
  a 1946. Nově se síla sleduje **podle konkrétního bota** (klíč je přezdívka) a porovnává se
  první a poslední hodnota téhož bota. Ověřeno třikrát po sobě.

- **2026-08-31 — Rozcestník: mřížka 2×2, Online první a Škola poslední, bot z popisku pryč.**
  Čtyři režimy se ve flexu (`.qz-modes`) lámaly na 3 + 1, takže online vypadal jako přílepek
  přilepený zespoda, ne jako rovnocenný režim. Nově je to natvrdo dvousloupcová mřížka; na
  displeji pod 560 px jeden sloupec, protože 2 × 220 + 16 mezera = 456 px se na telefon nevejde.
  - **Online je první, škola poslední.** Online je jediný režim, kde na hráče někdo čeká; škola
    je nejužší případ užití. Pořadí je v [quiz.js](quiz.js), mřížka v [quiz.css](quiz.css).
  - **„Nebo proti botovi" z popisku pryč.** Bot je náhradní řešení pro prázdnou frontu, ne důvod,
    proč do online jít — a slibovat ho na rozcestníku znamená prodávat režim tím nejslabším,
    co umí. Nově „Proti živým soupeřům. Rating nelže."
  - **Nová `assets/mode-online.jpg`.** Původní ironická holubice se sluchátky byla portrét zvířete
    v detailu, kdežto zbylé tři dlaždice jsou scény s lidmi v prostředí — vypadala jako z jiné
    sady, protože z jiné sady byla (vznikla pro online lobby, ne pro rozcestník). Vygenerováno
    ručně v Gemini, ořezáno `crop-gemini-frame.ps1 -Margin 0.05`. Scéna je zapsaná i do
    `data/ui-irony-prompts.json`, jinak by ji `gen-irony-images.js --ui --force` přepsal zpátky
    na holubici. **Cestou vzniklo poučení o čitelnosti dlaždic ve 100 px — viz sekce Ilustrace.**

- **2026-08-31 — Pásmo je volba FONDU OTÁZEK, ne tvrzení o věku. Zalepené dvě díry, pásmo jde nově změnit, dětský žebříček zrušen.**
  Hráč se ptal, jak online pozná, že hraje dítě, a jestli může dospělý hrát proti dítěti.
  **Ověřeno v kódu, že v běžné hře nemůže** — fronta páruje `WHERE band = ?` a pásmo se bere
  z účtu, ne z požadavku ([match.js](functions/api/match.js)); stejně je hlídaný odkaz, turnaj,
  otázky, boti i rating (`ratings` má `PRIMARY KEY (user_id, band)`). Skutečný problém je jinde:
  **pásmo nikdo neověřuje a ověřit nejde**, takže je to fakticky volba obtížnosti.
  - **ZAMÍTNUTO: sloučit vše do jedné úrovně.** Padl návrh zrušit pásma a losovat ze společného
    fondu. Neřeší to ale nic z toho, proč vzniklo — **víc lidí u jednoho monitoru si pomáhá
    stejně dobře v jednom fondu jako ve třech** — a stálo by to hodně: fondy jsou v D1 oddělené
    (**děti 990, puberťáci 1310, dospělí 1442**, dohromady 3 742), takže by dítě dostávalo
    **74 % otázek psaných pro dospělé**. Tím by padla i práce z téhož dne, kdy se dorovnávala
    podlaha na 10 dětských otázek v každé zemi.
  - **Obojí (lhaní o pásmu i parta u monitoru) řeší rating sám.** Glicko nepotřebuje vědět, PROČ
    je někdo dobrý — vyhraje pár her, rating vyletí a matchmaking ho spáruje se stejně silnými.
    Zbývá jen prvních pár her, než se rating usadí; to je cena každé hry bez ověřování identity
    a projekt má volný anti-cheat vědomě (zápis 2026-08-24).
  - **Díra 1: `body.band` u zakládání hry.** [game/index.js](functions/api/game/index.js) bralo
    `body.band || me.band` a kontrolovalo jen členství v `BANDS`, ne shodu s hráčem. Souboj na
    odkaz je přitom **hodnocený** (`rated=1`) a `ratingRow()` v [settle.js](functions/_lib/settle.js)
    si řádek pro libovolné pásmo prostě založí — dospělý účet se tak ručně sestaveným požadavkem
    dostal do **dětského žebříčku** a dítě proti němu směl `join.js` pustit. Z appky to nešlo
    (`online.js` `band` neposílá), ale díra to byla. Nově se pásmo bere výhradně z účtu.
  - **Díra 2: `?band=` u denní pětky.** Totéž v [daily/index.js](functions/api/daily/index.js) —
    nehodnocená je, ale zapisovala se do denního žebříčku cizího pásma.
  - **Pásmo jde nově změnit** ([auth/band.js](functions/api/auth/band.js), `PUT /api/auth/band`).
    Do teď šlo zvolit jen při registraci, takže kdo se seknul, musel založit nový účet a přijít
    o rating i historii. **Rating se nepřenáší a je to správně** — pásma losují z různých fondů,
    čísla napříč nimi nejsou porovnatelná; v novém se začíná od 1500 a při návratu se najde to
    původní. **PIN se schválně nežádá** (na rozdíl od změny e-mailu): tady se nedá získat nic,
    co ten, kdo drží odemčené zařízení, už nemá.
  - **Past, na kterou by se snadno zapomnělo: přechod DO dětského pásma musí přezdívku
    vygenerovat znovu.** Dětský prostor je schválně bez volného textu (`register.js`) — bez
    tohohle kroku by stačilo přijít s libovolnou přezdívkou z jiného pásma a ta ochrana by
    nebyla k ničemu. Opačným směrem se generovaná přezdívka nechává, je neškodná.
  - **Dětský žebříček ratingu zrušen** ([leaderboard.js](functions/api/leaderboard.js) vrací
    `closed: true`). Je to jediné pásmo, kde na pořadí nezáleží tak, aby za to stálo vystavovat
    tu nejistotu. Dětem zůstávají turnaje, přátelé, odkaz i denní pětka a obrazovka jim to řekne
    místo prázdného seznamu. **Denní žebříček se tím NEZAVŘEL** — je jednodenní a dětské
    přezdívky jsou generované, takže neprozrazují nic; kdyby to vadilo, je to stejný jeden řádek.
  - **`test:api` má 119 kontrol (bylo 109) a nových 10 je ověřeno MUTACÍ**, ne tím, že svítí
    zeleně: po dočasném vrácení všech tří chyb spadly právě tři testy, každý ten svůj.
  - **Past zaplacená cestou: `Set-Content -Encoding utf8` ve Windows PowerShellu píše BOM**,
    takže `test-api.js` přestal jít spustit (`SyntaxError` hned na prvním řádku). Na hromadnou
    úpravu souboru patří `[System.IO.File]::WriteAllText` s `UTF8Encoding($false)`.

- **2026-08-31 — Registrace: dva sloupce na desktopu a e-mail se nabízí HNED, ne až v Účtu.**
  Hráč nahlásil, že obrazovka vypadá „jen pro velikost mobilu". Měl pravdu a příčina byla
  konkrétní: `.zk-wrap` má strop **640 px**, což je správně pro lobby s dlaždicemi, ale
  registrace pak byla na širokém monitoru úzký proužek uprostřed.
  - **Řešeno výhradně CSS.** V HTML jdou prvky za sebou stejně jako dřív (obrázek → nadpis →
    formulář), přibyly jen dva obaly. Od **900 px** — táž hranice, na které se překlápí hrací
    obrazovka — se karta rozloží na obrázek s nadpisem vlevo a formulář vpravo.
    **Na mobilu se nezměnilo nic**, ověřeno na 375 px: jeden sloupec, nic nepřetéká.
  - **Pole formuláře nejsou přes celý sloupec** (`max-width: 420px`). Roztažený PIN přes
    půl monitoru se čte hůř a vypadá jako chyba, ne jako design.
  - **E-mail v registraci ZMĚKČUJE rozhodnutí z 2026-08-25**, které říkalo „registrace se
    nemění, e-mail se doplňuje až potom v Účtu". Zůstává **nepovinný** a slouží pořád jedinému
    účelu — obnově zapomenutého PINu. Důvod změny: kdo si ho doplní až potom, to typicky
    neudělá, a při zapomenutém PINu přijde o účet i s ratingem a historií. Nabídnout ho ve
    chvíli, kdy hráč PIN vymýšlí, je jediný okamžik, kdy to dává smysl.
  - **U dětského pásma se popisek i placeholder přepnou na „e-mail rodiče".** Dítě e-mail
    obvykle nemá a odkaz na obnovu má stejně dojít dospělému. Proto taky `users.email`
    schválně **nemá `UNIQUE`** — rodič musí smět mít tutéž adresu u víc dětí.
  - **Prázdný e-mail musí projít stejně jako chybějící klíč.** Formulář prázdné pole neposílá
    vůbec, ale kdyby ho někdo poslal jako `""`, odmítnutí by z nepovinného pole udělalo
    povinné. Hlídají to tři nové kontroly v `test:api` (**109 místo 104**).
  - **`landing-hero.jpg` je dědictví po `landing.html` a je v původním „hezkém" stylu**, ne
    v ironickém, kterým appka jinak mluví — a na desktopu ho je teď vidět mnohem víc.
    Náhrada má napsaný prompt `auth-hero` v `data/ui-irony-prompts.json` (podání ruky přes
    rovník glóbu) a **cesta k obrázku je v `online.js` jediná konstanta `AUTH_HERO`**, takže
    po vygenerování je to změna na jednom řádku. Nevygenerováno: kredit Gemini je vyčerpaný.

- **2026-08-31 — Obsah jde konečně do běžící databáze BEZ jejího smazání (`npm run db:sync`).**
  Zjištěno cestou: `seed-d1.js` skládá obyčejné `INSERT`, takže projde jedině na prázdné
  tabulce — a jediná cesta, jak ho použít, byl `db:init`, který začíná `DROP TABLE`.
  **Každá nová otázka by tedy na produkci stála smazání účtů, ratingu i rozehraných her.**
  Nikdo si toho nevšiml, protože se dosud nasazovalo jen do prázdné databáze.
  - **[scripts/sync-d1-questions.js](scripts/sync-d1-questions.js) vyrábí `data/d1-sync.sql`
    s `ON CONFLICT(id) DO UPDATE`** — nová otázka se vloží, změněný text se přepíše,
    a **`rating` otázky zůstane**, protože ten patří databázi (počítá se z úspěšnosti hráčů),
    ne datům. Bez DROP, bez DELETE. Ověřeno na lokální D1: 3 702 → 3 742 otázek, přitom
    **207 účtů a 407 her beze změny** a žádný rating nepřepsaný.
  - **`npm run db:sync -- --check`** porovná id v databázi s daty a vypíše, co je navíc.
    Není to úklid pro úklid: po přejmenování pěti id jich v databázi zůstalo pět starých
    vedle pěti nových, takže by **online tutéž otázku losovalo dvakrát**.
  - **Poučení o pořadí, zaplacené hned:** id se musí přejmenovat **nejdřív v databázi**
    (`UPDATE questions SET id=…`) a teprve pak sesynchronizovat data. Obráceně sync nové id
    vloží, staré zůstane, `UPDATE` už neprojde kvůli primárnímu klíči — a zpátky vede jen
    `DELETE`, jenže na starý řádek můžou odkazovat `seen_questions` a `games.question_ids`.
    Lokálně na těch pět ukazovaly dva záznamy o zobrazení a jedna hra.
  - **Guard v SQL napsat nejde** a skript to netvrdí: `games.question_ids` je JSON pole,
    takže na něj `JOIN` neudělám. `--check` proto vypíše dotazy k ručnímu ověření, ne
    „bezpečný" `DELETE`, který by bezpečný nebyl.
  - **Produkční D1 je pozadu** (naplněná 2026-08-25, tedy před sjednocením sekcí i před
    dnešními 40 otázkami). Pořadí při nasazení: `migrations/2026-08-30-sekce.sql`,
    pak `db:sync --remote`, pak `npm run deploy`.

- **2026-08-31 — Id otázky musí být ASCII; pět jich mělo diakritiku, protože slug vznikl z české věty.**
  `id` není jen klíč — je z něj i **název souboru `img/{id}.jpg`** a kus URL. Pět otázek mělo
  v id háčky a čárky (`de-k-preclík`, `pe-q-fútbol`, `it-a-umelecke-hnutí`…), zbylých 3 737 ne.
  - **Nebylo to rozbité a netvrdil jsem, že je.** Ověřeno v prohlížeči: `img/cz-k-stavěni-majky.jpg`
    se načetl v plné velikosti stejně jako ASCII kontrola. Šlo o zbytečné riziko kolem kódování
    názvů souborů na hostingu, kde se to bez nasazení ověřit nedá — proto úklid, ne oprava.
  - Přejmenováno v `data/questions` (5 řádků, nic jiného se nezměnilo) a `git mv` u jediného
    obrázku, který existoval. `data/d1-seed.sql` a `dist/` se generují, takže se srovnají samy;
    v `docs/audit-otazky-kvalita.md` staré jméno zůstává, je to historický záznam.
  - **`validate` má nově tvrdou kontrolu `^[a-z0-9-]+$` a je ověřená mutací** — po vrácení
    diakritiky do jednoho id ji nahlásí jmenovitě.

- **2026-08-31 — Podlaha fondu dorovnána: žádná kombinace země × pásmo nemá pod 10 otázek (+40 ručně psaných).**
  Z nálezu o nevyváženém fondu byla tahle část ta, která hráče opravdu bolela: **17 zemí mělo
  4–9 dětských otázek**, takže dítě dostalo v sólu hru o čtyřech otázkách (Malajsie) a v párty
  se mu při osmi kolech každá otázka zopakovala dvakrát. Po dorovnání je **minimum 10** a fond
  má 990 dětských otázek z 3 742.
  - **Po dětech jsem zkontroloval i zbylá dvě pásma a našel poslední díru:** Japonsko mělo
    u puberťáků 7 otázek (`!kids && difficulty ≤ 2`), takže tam platilo totéž. Dopsány 3.
    **Teď je minimum všech tří pásem 10, tedy nad osmi koly párty — opakování kvůli velikosti
    fondu tím mizí úplně.** Hláška `partyOpakovaniNote` ale dál smysl má: hráč si může zúžit
    výběr na jednu zemi a jednu sekci, kde je otázek pár.
  - **Nezvyšovat `starsi` přeřazením obtížnosti.** Nabízí se to (stačilo by pár japonských
    otázek zlevnit z 3 na 2), ale `difficulty` u dospěláckého fondu znamená věkovou vhodnost —
    2026-08-15 se kvůli tomu přeřazovalo 741 otázek opačným směrem. Přepsat je zpátky by tu
    práci tiše zrušilo.
  - **Psáno ručně v session, ne přes API** — na 37 kusů je to rychlejší a hlavně to nečeká na
    kredit. Generátor by se vyplatil až u řádově většího objemu.
  - **Každá nová otázka má `more_fact`**, takže u nich rovnou funguje i „Více o…". Ověřeno
    `lint-facts`: počet upozornění zůstal na 9, tedy ani jeden ze 37 nových faktů neopakuje
    to, co hráč právě četl.
  - **Rozpětí zůstává nevyvážené a je to v pořádku** (Česko 964, medián zbytku 42). Cílem nebylo
    srovnat fondy, ale zvednout podlahu tam, kde byla hra kvůli velikosti fondu degradovaná.
  - **Past, na kterou tenhle projekt platí potřetí: kontrolní seznam slov „bez diakritiky" musí
    obsahovat jen slova, která diakritiku VYŽADUJÍ.** Můj první seznam měl `hora`, `voda`,
    `rychle` — ta se píšou bez háčků správně, takže kontrola nahlásila 13 zásahů a všechny byly
    plané. Po opravě seznamu 0 nálezů.
  - **Ověřeno v prohlížeči, ne jen testem:** Malajsie/děti nabídne „10 otázek" (dřív 4), hra
    hlásí „otázka 1/10", nová otázka se vykreslí se štítkem „pro děti" a karta „Více o…" se
    otevře s faktem.

- **2026-08-31 — `test:offline` pokrývá i párty logiku (574 kontrol); mutace odhalila, že první verze nejdůležitější chybu NECHYTALA.**
  Test do teď kontroloval jen konstanty a nabídku otázek — párty pořadí a bodování, tedy
  nejkřehčí kus offline logiky, nekontroloval nic. Nově se ověřuje, že fronta má přesně
  `kola × hráči` položek (na násobku stojí zarovnání pásem přes `% S.order.length`), že
  **každá otázka padne hráči z JEHO pásma**, že malý fond frontu domíchá místo zkrácení,
  a že v párty má odpověď stejnou cenu pro všechna pásma.
  - **Mutací ověřeny tři historické chyby a jedna z nich prošla.** Návrat k losování
    z jednoho společného balíku (stav před 2026-08-24, kdy dítě dostávalo ~41 % otázek
    pro dospělé) test „chytil" jen tak, že spadl na `ReferenceError` — `data` nebylo
    v kontextu vytažené funkce. To není detekce, to je náhoda odstínění: hláška by
    o skutečné vadě neřekla nic. Po doplnění `data` do kontextu se chyba hlásí správně
    jako „otázky mimo pásmo hráče na tahu".
  - **Poučení obecně:** když se čistá funkce vytahuje do `vm`, musí mít v kontextu i to,
    co dnes nepoužívá, ale co by použila ta chyba, kterou hlídáme. Jinak test měří,
    jestli kód spadne, ne jestli je správně.

- **2026-08-31 — Dluh „Více o…" má připravenou linku (gen → lint), prahy jsou ZMĚŘENÉ na existujícím fondu.**
  Poslední otevřený nález z průchodu appkou, který je opravou obsahu, ne kódu: **1 525 otázek
  z 3 702 (41 %) nemá ani `source_card`, ani `more_fact`**, takže se u nich tlačítko „Více o…"
  vůbec nevykreslí. To je dnes správné chování (karta by neměla co ukázat) — chybí obsah.
  - **[scripts/gen-more-facts.js](scripts/gen-more-facts.js) (`npm run gen-facts`)** dopisuje
    `more_fact` po deseti. **Modelu se posílá i `explanation` a obě hlášky** — právě proto,
    aby se s nimi fakt nepotkal; standard z 2026-08-10 říká, že každá vrstva nese něco jiného,
    a nejčastější způsob, jak to pokazit, není napsat nesmysl, ale napsat potřetí totéž.
    Model smí vrátit prázdný řetězec, když o tématu nic dalšího neví — vymýšlet si je horší
    než chybějící tlačítko.
  - **[scripts/lint-more-facts.js](scripts/lint-more-facts.js) (`npm run lint-facts`) má prahy
    spočítané z 907 už napsaných faktů, ne odhadnuté:** překryv kmenů s ostatními vrstvami má
    medián 20 %, 99. percentil 55 % → práh je 55 % a označí 7 otázek z 857. Délka: medián
    124 znaků, nejdelší 239 → instrukce pro model říká 110–240, ne původních 150–300.
    **Tohle je přímá lekce z auditu**, kde prahy nastavené od oka (dětská otázka nad 90 znaků)
    trefily medián fondu a vypadaly jako 950 nálezů, ačkoli neměřily nic.
  - **Překryv se počítá jen u faktů s aspoň 8 vlastními kmeny.** Krátkému faktu podíl skáče —
    `cz-t-lide-heyrovsky-polarograf` má 80 % a je v pořádku, jsou to tři slova z osmi.
  - **Kontrola je ověřená MUTACÍ.** Do dat jsem dočasně vnesl doslovnou parafrázi `explanation`
    (chycena, překryv 100 %), useknutý konec (chycen) a uvozovací vatu — **a ta neprošla.**
    Příčina je ta stará past: **`\w` a `\b` jsou v JS jen ASCII**, takže `zajímav\w*\s+je`
    nechytí „Zajímavé je" (`\w*` se zastaví před „é"). Opraveno na `\S*`; ověřeno na pěti
    variantách vaty i na tom, že dobrý fakt dál prochází. Bez mutace by kontrola tiše
    nekontrolovala třetinu toho, co slibuje — přesně jako `lint-irony` u „hranolek bez tvaru".
  - **Zatím NESPUŠTĚNO: kredit Gemini je vyčerpaný** (429 hned na prvním požadavku, ověřeno
    zkušebním během na 10 otázkách — linka doběhne až k API a spadne čistě). Ze stejného důvodu
    čekají i poslední 4 české obrázky a dvě dlaždice sekcí (`section-symboly`,
    `section-zajimavosti`), takže ty dvě dlaždice zatím padají na emoji.

- **2026-08-30 — Prompty se píšou SKRIPTEM přes Gemini, ne ručně. Pilot schválen, jede se Česko.**
  Hráč pilot 30 obrázků schválil („všechny jsou ok") a zadal soustředit se na české otázky.
  Česko má **901 otázek bez obrázku** (z 964), takže ruční psaní promptů odpadá.
  - **Nový [scripts/gen-irony-prompts.js](scripts/gen-irony-prompts.js)** (`--cc cz`) posílá otázky
    po **12** a vrací `{id: scéna}`. Celý recept z CLAUDE.md je v systémové instrukci, včetně
    toho, PROČ každá past vznikla — model pak sám volí náhradní řešení místo doslovného obcházení.
  - **Past: `gemini-2.5-pro` API novým uživatelům nedává** — 404 s odkazem na nástupce.
    Použit `gemini-3.1-pro-preview`. (Obrázkový `gemini-2.5-flash-image` funguje dál.)
  - **`responseMimeType: "application/json"`** je důvod, proč se výstup nemusí parsovat
    heuristikou — model vrátí rovnou objekt.
  - **Pořadí je závazné: prompty → `npm run lint-irony` → teprve obrázky.** Kontrola stojí nic
    a chytá čtyři pasti dřív, než se z promptů stanou peníze. Na první dávce 12/12 bez nálezu.
  - **Kvalita ověřena na vzorku:** Pražské jaro = pás tanku drtící jarní květy a v pozadí další
    čtyři (pět armád Varšavské smlouvy, bez jediného písmene); Jan Hus = sedlák přivazující
    hroty k cepu. Scéna tedy ilustruje ODPOVĚĎ, ne jen téma.
  - **Zápis drží formát** (odsazení 1 mezerou + CRLF), takže diff je jen přidané řádky.
    Kontrolováno: mimo `irony_prompt` se v souboru nezměnilo nic než čárky za předchozím klíčem.

- **2026-08-30 — Offline část má konečně TEST. A dávka 901 českých ilustrací je stažená.**
  Dokončení nálezu 08 z průchodu appkou: `test:api` hlídal server, `validate` data, `sim-online`
  model ratingu — samotná hra 3 400 řádků neměla nic. Není náhoda, že všechna slepá místa
  z auditu byla právě v ní.
  - **[scripts/test-offline.js](scripts/test-offline.js) (`npm run test:offline`) netestuje kopii
    logiky, ale SKUTEČNÝ zdroj.** Celý `quiz.js` načíst nejde (sahá na DOM na 6. řádku), takže
    se konstanty a čisté funkce vytáhnou ze souboru a spustí ve `vm`. Kontrol je 528.
  - **Každá kontrola odpovídá chybě, která se v projektu opravdu stala** — ne vymyšlenému riziku:
    chybějící `COUNTRY_LL` (glóbus mířil do Guinejského zálivu, 2026-08-29), sekce mimo
    `SECTION_ORDER` (536 nedosažitelných otázek), nabídka větší než fond.
  - **Test je ověřený MUTACÍ, ne jen tím, že svítí zeleně.** Do `quiz.js` jsem dočasně vnesl
    všechny tři zmíněné chyby a ověřil, že je test chytí; pak soubor obnovil. Bez tohohle kroku
    by šlo napsat test, který nekontroluje nic — přesně to se dnes stalo u kontroly promptů,
    kde „hranolky bez tvaru" prošly kvůli slovu ve vedlejším gagu.
  - **Past: konstanty v `quiz.js` jsou zarovnané různým počtem mezer** (`const COUNTRY_FLAG  =`),
    takže hledání přes `indexOf("const X =")` je selže. Nutný regulární výraz s `\s*`.
  **Dávka obrázků:**
  - **897 z 901 uloženo, 4 neprošly** (bezpečnostní filtr: dítě nad propastí, popis těla
    u Věstonické venuše). Oba rizikové prompty přeformulovány, projdou při dalším běhu.
    Česko má teď obrázek u **960 z 964 otázek**; `img/` má 1 168 souborů / 184 MB.
  - **Past: výsledek dávky nejde načíst přes `response.text()`.** Pro 901 obrázků má JSONL
    kolem 2,7 GB a Node neumí řetězec delší než ~512 MB — spadne na „Cannot create a string
    longer than 0x1fffffe8". Nutné číst PO ŘÁDCÍCH z proudu; vedlejší přínos je, že se obrázky
    ukládají průběžně a pád nezahodí celé stažení.
  - **Past: API vrací `BATCH_STATE_*`, dokumentace mluví o `JOB_STATE_*`.** Skript psaný podle
    dokumentace by dávku nikdy nepovažoval za hotovou a tiše nestáhl nic.
  - **Kredity došly** hned po dávce, takže dvě nové dlaždice sekcí (`section-symboly`,
    `section-zajimavosti`) zatím padají na emoji. Prompty jsou napsané a zkontrolované.

- **2026-08-30 — Sekce sjednoceny: 536 otázek bylo přes výběr tématu NEDOSAŽITELNÝCH. Plus ovládání klávesnicí.**
  Průchod appkou v roli tvůrce. Nejzávažnější nález se netýkal pádu kódu, ale toho, co appka
  hráči nabídne.
  - **Dlaždice témat se stavěly z pevného `SECTION_ORDER` o devíti položkách, ale v datech bylo
    29 různých názvů sekcí.** Kdo si vybral konkrétní téma, 536 otázek (každou sedmou) nikdy
    neuviděl — šly potkat jen přes „Vybrat vše". Část byla čistá nekonzistence dat: „Kultura"
    vs. „Kultura & tradice", „Jazyk" vs. „Jazyk & slova", „Města"/„Hlavní město"/„Památky"
    vedle „Místa".
  - **Řešeno dvěma kroky:** [scripts/normalize-sections.js](scripts/normalize-sections.js)
    sjednotil 387 otázek podle OBSAHU (hlavní město je typ místa, zvířata jsou příroda, svátky
    jsou tradice; politika/doprava/věda/ekonomika padly do „Zajímavostí"), a do `SECTION_ORDER`
    přibyly **„Symboly" a „Zajímavosti"** jako plnohodnotné sekce. Po opravě je nedosažitelných
    otázek **0 z 3 702**, ověřeno v prohlížeči.
  - **Párty přiznává opakování.** Kola jsou pevné volby 3/5/8 bez ohledu na fond a `buildPartyOrder`
    po vyčerpání pásma domíchá znovu — při 8 kolech a malajsijském dětském fondu o 4 otázkách
    tedy každá padne dvakrát. Nová hláška v nastavení to řekne dopředu; volbu neubírá.
  - **Ovládání klávesnicí (1–4, A–D, Enter) a fokus po překreslení.** Obrazovka se překresluje
    přes `innerHTML`, takže fokus padal na začátek stránky a klávesnicí se hráč u KAŽDÉ otázky
    protaboval znovu. Fokus se teď vrací na první odpověď — **kromě školního režimu**, kde se
    promítá a rámeček fokusu by rušil. Enter posouvá jen po odpovědi, aby mezera omylem
    nepřeskočila otázku.
  **Dva nálezy byly moje chyba — ať je příště nikdo neopravuje znovu:**
  - **Sólo režim NIKDY neslíbil víc, než dal.** Tvrdil jsem opak. `qLimitOptions` nabízí jen
    počty, které se do fondu vejdou (fond 3 → jediná volba „3 otázky"); ověřeno na Symbolech
    pro Česko, hra hlásí „otázka 1/3".
  - **Odečítač obrazovky výsledek ohlašuje odjakživa.** Grepoval jsem `aria-live` jen v `quiz.js`,
    jenže atribut je v `hra.html` — bublina hostitele má `role="status" aria-live="polite"`
    a `answer()` do ní píše „Správně!" / „Tentokrát vedle.".
  **Poučení:** obě chyby vznikly tím, že jsem věřil grepu v jednom souboru místo toho, abych
  si chování ověřil. U appky rozdělené mezi HTML a JS to nestačí.
  **Otevřené (není to oprava kódu, ale práce):** nevyvážený fond (Česko 964, medián zbytku 38),
  41 % otázek bez `more_fact` i `source_card` (tlačítko „Více o…" se u nich nevykreslí — což je
  rozumné, ale rozporuje to zápis z 2026-07-31), a **žádný automatický test offline části**.

- **2026-08-30 — Pilot ilustrací ODEHRÁN: 5 dlaždic + 30 obrázků k otázkám, 0 chyb. Recept z CLAUDE.md drží.**
  Vygenerováno přímo z asistentovy session (viz oprava o síti níž). Výsledek: **35/35 obrázků,
  žádné selhání**, a hlavně — **všechny tři zdokumentované pasti byly obejity**:
  - **Text/čmáranice u jazykových otázek.** Vtip postavený na GESTU nebo abstraktním předmětu
    funguje: sazeč s hromadou vyřezaných háčků (ne písmen), grimasa při vyslovování „ř",
    tři úklony různé hloubky u japonského keigo. Nikde v celé sadě ani jedno písmeno.
  - **Jídlo bez popisu tvaru.** Alfajor popsaný jako „dva ploché kruhové disky spojené
    karamelem" vyšel správně, ne jako zmrzlina. Totéž fazolová polévka a masové koule.
  - **Reálná osoba.** Evita jako anonymní silueta na balkoně — Gemini neodmítlo.
  - **Prázdný svitek u „vyjmenovaných slov" vyšel opravdu prázdný**, protože si to prompt
    výslovně řekl (`completely blank`). Zákaz textu ve stylu a požadavek na text ve scéně
    se tím nepraly.
  **Čísla pro rozhodnutí o zbytku fondu:** průměr **139 kB/obrázek** (ne 176 kB, jak odhadoval
  zápis z 2026-08-28). Zbývá **3 458 otázek** → odhadem **0,46 GB** a **~$118 v batchi**
  (~$235 bez něj). `img/` má po pilotu 271 souborů / 36,8 MB.
  - **Dlaždice online rozcestníku** (`assets/mode-online.jpg`, `zk-live`, `zk-daily`, `zk-link`,
    `zk-tourney`) jsou hotové a v appce se načítají; emoji fallback už nikde nenaskakuje.
    Čtvercový režim generátoru: `node scripts/gen-irony-images.js --ui`.
  - **Klíč** se bere z prostředí nebo z gitignorovaného `.dev.vars` (řádek `GEMINI_API_KEY=…`).

- **2026-08-30 — Online část přestavěna: hierarchie místo sedmi stejných dlaždic + 5 opravených bugů.**
  Hráč hlásil, že online část „není domyšlená" a chce ji intuitivní, hravou a jednoduchou.
  Průchod kódem (`online.js`, 16 obrazovek) potvrdil, že to nebyl jen dojem.
  - **Proč lobby vypadalo jako sloupec obřích rámečků: chyběly 4 pixely.** Element má zároveň
    `.qz-modepick` (padding 24 px) i `.zk-wrap` (max-width 640, border-box), takže obsah měl
    **592 px**, ale dvě dlaždice `.qz-mode` potřebují `290+16+290 = 596`. Každá se proto zalomila
    na vlastní řádek. **Byla to nehoda, ne návrh** — offline rozcestník `.zk-wrap` nemá, a proto
    tam mřížka drží. Lobby má teď **vlastní mřížku `.zk-lobby`**, ne `.qz-modes`.
  - **Tři úrovně místo sedmi rovnocenných dlaždic:** jedna velká akce (Hrát teď), pod ní tři
    způsoby hry (Denní pětka, Souboj na odkaz, Turnaj) a tichý proužek utilit (Žebříček, Přátelé,
    Účet). **Utility mají SVG ikony, ne malované ilustrace** — schválně, aby nesoupeřily s hraním.
    Dřív měl „Účet" stejnou váhu jako „Hrát teď" a žádná dlaždice neměla obrázek, ačkoli obrazovka
    o krok dřív ukazuje čtyři malované karty.
  - **Nový hráč vidí registraci, ne přihlášení.** `renderAuth` měl natvrdo `mode="login"`, takže
    prvním, co člověk bez účtu uviděl, byl formulář pro vracející se, a založení hráče byl tichý
    odkaz v patičce. Rozlišuje to nový klíč `zk_seen` v localStorage (přežije odhlášení).
    **Hostující režim ZAMÍTNUT:** online část stojí na identitě (rating, žebříček, odveta, přátelé),
    takže by host narazil na zeď hned po první hře; účet je navíc schválně minimální (přezdívka
    + PIN, viz zápis 2026-08-25). Překážkou nebyl účet, ale to, že jsme ukazovali špatný formulář.
  - **Konec slepých uliček:** u přítele je tlačítko „Vyzvat" (recykluje souboj na odkaz — API
    přímé vyzvání nemá), v žebříčku se zvýrazní vlastní řádek, a u souboje na odkaz je „Zahrát si
    svoji půlku" povýšeno na hlavní akci — čekání na kamaráda není podmínka.
  - **Čekárna: bot je volba od začátku**, jen tiše; po 15 s (`match.js`) se povýší na hlavní akci.
    Dřív byl `display:none` a hráč patnáct vteřin koukal na statický text. Přibyly tepající tečky.

  **Pět opravených bugů (všechny šlo vidět, ne teoretických):**
  1. **„×" nezastavovalo online časovače.** `close()` v quiz.js nevolalo `stopAll()`, takže po
     odchodu z rozehrané hry běžel časovač i dotazování dál nad odpojeným DOMem a po vypršení
     limitu **přepsaly rozcestník**, který hráč mezitím otevřel. `stopAll` je proto nově
     exportované z `ZKOnline`.
  2. **Odpověď dorazivší po odchodu padala** na `insertAdjacentHTML` nad `null`. Stejná třída
     chyby jako 1 — asynchronní práce přežije obrazovku, na kterou měla kreslit.
  3. **`watchOpponent` interval nikdy nerušil** — při odpojeném elementu jen `return`.
  4. **Hráč viděl vývojářskou hlášku o spuštění dev serveru** při výpadku sítě.
  5. **Jediný neúspěšný request uprostřed hry vyhodil hráče do lobby** a partie byla pryč.
     Odeslání odpovědi se teď při výpadku sítě jednou zopakuje (chyby serveru se neopakují).
  - Drobnost: u `#zk-opp` byl **dvakrát atribut `class`**, takže `.zk-oppbar` se nikdy neuplatnil.
  **Druhá vlna (turnaje a prázdné stavy):**
  - **Ve výsledku turnajového kola je „Další kolo" HLAVNÍ akce**, ne „Zpět do turnaje".
    Bylo to obráceně, takže pokračovat ve hře vypadalo slabší než z turnaje odejít — přesně
    naopak, než o čem aréna je.
  - **Běžící turnaje jsou v seznamu nahoře, zakládání pod nimi.** Přidat se k rozjetému
    turnaji je běžnější než zakládat vlastní; dřív byl formulář první věc na obrazovce.
  - **Oba selecty při zakládání dostaly popisky** („Tempo", „Jak dlouho potrvá"). Byly to
    dva holé `<select>` a nedalo se poznat, co je co.
  - **Odpočet do konce turnaje.** `ends_at` API vracelo odjakživa, klient ho jen nepoužíval,
    takže hráč netušil, kolik času mu na další kola zbývá. Tiká po vteřině v slotu `timer`,
    který `stopAll()` uklidí; v poslední minutě přepne na vteřiny.
  - **Skončený turnaj měl nulovou akci** — jen tabulku a slepý konec. Nabídne založení nového.

  - **Ověřeno:** `npm run test:api` drží 104/104 a celý průchod odehrán v prohlížeči — registrace,
    lobby, čekárna, bot, hra, výzva přítele, žebříček. Scénář z bugů 1 a 2 (odpovědět a hned
    zavřít křížkem) reprodukován: konzole čistá, rozcestník zůstal stát.

- **2026-08-30 — Doladěny hlášky, které opakovaly vysvětlení (28 kusů). Zbytek auditu je prokazatelně šum.**
  Pokračování předchozího zápisu. Ze všech kategorií auditu měla skutečný signál jediná:
  **`quip_paraf_expl`** — hláška po správné odpovědi nesla tytéž fakty jako `explanation`, takže
  hráč četl totéž dvakrát (u Grossglockneru dokonce i s ledovcem Pasterze, u Reinheitsgebotu
  se surovinami i letopočtem). Porušuje to standard z 2026-08-10: **`explanation` nese FAKT navíc,
  hláška nese REAKCI.** Všech 28 přepsáno tak, aby hláška přidala úhel pohledu, ne další údaj.
  Kategorie je teď na nule.
  - **Při přepisu si dávej pozor na `sablona_jako`** — dvě z mých nových hlášek použily „jako by"
    a počet stoupl ze 74 na 76. Přeformulováno zpátky.
  - **Cestou nalezen a opraven překlep v datech:** „**catholická** víra" u `de-a-fuggerove`.
  **Ostatní kategorie jsou prověřený šum — nehoň je znovu:**
  - **`hlaska_mimo` (476)** měří lexikální překryv hlášky s otázkou, jenže **dobrá hláška se slovům
    z otázky schválně vyhýbá** — kontrola tedy měří fakticky opak toho, co chceme. Dva vzorky po
    pěti kusech, ani jeden skutečný nález.
  - **`sablona_jako` (74)** chytá slovo „jako", ale nalezená přirovnání vtip nesou, nenahrazují
    („jako by ho někdo polil jahodovým sirupem“). Standard míří na berličku, ne na přirovnání.
  - **`quip_wrong_opakuje` (138)** — vzorek ukázal hlášky, které správně reagují na konkrétní
    špatnou odpověď a pointu mají.
  - **`kids_dlouha_otazka` (78)** — u dětí bývá délka navíc KULISA, která pomáhá („gaučo tráví dny
    v sedle na pláni zvané pampa. Co si přehazuje přes ramena?“); zkrácení by ubralo oporu.
  - **`kids_abstraktni` (63)** předpokládá, že sekce Historie/Umění = abstraktní. Na vzorku to byli
    Horymír se Šemíkem a didgeridoo — pro dítě naopak velmi konkrétní. U obou je to teď poznamenané
    přímo ve skriptu.
  **Stav po dnešku: `validate` 0 chyb, `audit` 813 nálezů (samý šum), `lint-irony` 30/30,
  `test:api` 104/104, `sim-online` sedí se zdokumentovanými hodnotami.**

- **2026-08-30 — Migrace turnajů je od teď SPUSTITELNÝ soubor, ne popis v dokumentaci.**
  `npm run test:api` padal na „turnaj se založí a rovnou běží" s chybou **`no such table:
  tournaments`**. Příčina nebyla v kódu: lokální D1 byla naplněná před 2026-08-26, kdy turnaje
  přibyly, takže jí chyběly všechny tři tabulky i sloupec `games.tournament_id`.
  - **Neřešeno destruktivním `npm run db:init`**, i když je jen lokální — místo toho vznikla
    přírůstková migrace [migrations/2026-08-26-turnaje.sql](migrations/2026-08-26-turnaje.sql),
    která nic nemaže. Doteď byl tenhle postup popsaný jen slovy v zápisu z 2026-08-26; teď je
    spustitelný a **je to přesně ten soubor, který potřebuje i produkce** (`--remote`).
  - **Pořadí nasazení zůstává: nejdřív migrace, pak `npm run deploy`.** Nový kód je se starým
    schématem zpětně kompatibilní, ale `/api/tournament/*` by bez migrace vracely tuhle chybu.
  - Po migraci **`npm run test:api` → 104 kontrol, vše OK** (souhlasí se zápisem z 2026-08-26)
    a `npm run sim-online` dává hodnoty shodné se zdokumentovanými (93,1 % vs. 90,0 % při +200).
  - **Past do budoucna:** lokální databáze se sama nemigruje. Když test padne na „no such table",
    není to nutně chyba kódu — nejdřív porovnej `sqlite_master` se `schema.sql`.

- **2026-08-30 — Audit otázek měřil zrušené pásmo; opraven. Z 1 822 nálezů zbylo 839 a jedna skutečná vada.**
  Spuštěn `npm run validate` (0 chyb, upozornění jsou jen chybějící fotky) a `npm run audit`.
  Audit hlásil 1 822 otázek s nálezem — po prověření se ukázalo, že **většina byla vada testu,
  ne dat**. Opraveny tři věci v [scripts/audit-questions.js](scripts/audit-questions.js):
  1. **Kontroly `d1_*` visely na `difficulty === 1` a mluvily o pásmu „6–9".** To pásmo bylo
     zrušeno 2026-08-14 a `difficulty` od té doby NEZNAMENÁ věk — dětský fond určuje `q.kids`.
     Kontrola tedy hlásila ~950 nálezů o pásmu, které neexistuje (letopočet v lehké otázce pro
     dospělé je v pořádku), a **skutečný dětský fond přitom míjela**. Překlíčováno na `q.kids`,
     kódy přejmenovány na `kids_*`.
  2. **`kids_letopocet` a `kids_cislo` měřily špatnou věc — po opravě mají obě 0 nálezů.**
     Letopočet se hlídá jen v ODPOVĚDI, ne v celém textu: rok v zadání je kulisa („v roce 1998
     v Naganu… jak se tomu přezdívá?“) a dítě ho znát nemusí. Na celý text se chytaly i „Taipei
     101“ a „přes 350 schodů“. U čísel nestačí číslice kdekoli v odpovědi — chytala „Vokativ
     (5. pád)“ a „Ponte 25 de Abril“; jde o to, jestli je odpovědí číselný ODHAD.
     **Všech 11 původních nálezů byly plané poplachy, ověřeno jeden po druhém.**
  3. **Práh délky dětské otázky 90 → 150 znaků.** Devadesátka byla pro pásmo 6–9 a v dnešním
     fondu 8–11 sedí přesně na MEDIÁNU (91 znaků), takže označovala 51 % fondu. 150 je zhruba
     90. percentil, tedy 78 skutečně odlehlých otázek.
  4. **`hlaska_mimo` porovnává KMENY (5 znaků), ne přesné tvary** — 1 056 → 476. Čeština slova
     ohýbá, takže hláška „hledej v Kierkegaardovi“ nesdílela s odpovědí „Kierkegaard“ ani jeden
     token. **Zbylých 476 je ale pořád převážně šum a dál se to ladit nemá:** kontrola měří
     lexikální překryv, jenže dobrá hláška se slovům z otázky schválně vyhýbá — měří tedy
     fakticky opak toho, co chceme. Na vzorcích (2× 5–6 kusů) nebyl ani jeden skutečný nález.
  **Jediná skutečná vada v datech: `cz-q-jirasek-stare-povesti-ceske` a `cz-t-jirasek-stare-povesti-ceske`
  si navzájem prozrazovaly odpověď.** Obě jsou `!kids`, takže padají do fondu starších i dospělých
  (`starsi` je podmnožina `dospeli`). První měla v zadání „kniha **Aloise Jiráska**“, což je odpověď
  druhé; druhá měla v zadání „o **praotci Čechovi, kněžně Libuši**“, což je odpověď první. Prozrazovaly
  to i hlášky `quip_wrong` a obě měly navíc skoro totožné `explanation` i `more_fact`. Opraveno obojí.
  - **Poučení pro příští audity:** `duplicita` napříč pásmy je v pořádku (dětský fond je oddělený,
    hráč obě verze nikdy neuvidí) — hlídat je potřeba shodu **uvnitř jednoho fondu**, a hlavně
    případ, kdy si dvě otázky navzájem prozrazují odpověď. To dnešní kontrola duplicit neumí;
    našla ten pár jen náhodou přes podobnost vysvětlení.

- **2026-08-30 — Ironické prompty k obrázkům: nové pole `irony_prompt`, pilot 30 kusů, povinná kontrola před generováním.**
  Rozjeta výroba ilustrací pro 3 488 otázek bez obrázku (z 3 702). Klíčové rozhodnutí je
  **pořadí**: nejdřív pilot 30 obrázků, teprve pak dávka na zbytek. Důvod je změřený, ne opatrnický —
  všechny dnešní pasti v tomhle souboru se našly na jediné dávce 54 obrázků pro Česko a byly
  **systematické, ne náhodné** (postihly celou kategorii jazykových otázek). Pilot za ~$1 tedy
  chrání $121 dávku před tím, aby v ní bylo několik set vadných kusů podle jednoho vzoru.
  - **Pilotní sada je schválně PŘETÍŽENÁ rizikovými kategoriemi**, ne náhodná: 10× jazyk
    (past se čmáranicí místo písmen), 8× jídlo (past s tvarem), 4× vlajky a symboly, zbytek spread.
    Náhodný vzorek by tyhle kategorie skoro minul a pilot by nic nedokázal.
  - **Nové pole `irony_prompt` — `image_prompt` se NEPŘEPISUJE.** To staré je psané pro
    fotorealistický snímek (má ho 3 284 otázek) a na ironickou ilustraci se použít nedá, ale
    přepsat ho by byla nevratná ztráta.
  - **Stylový recept nežije v datech, ale v [scripts/gen-irony-images.js](scripts/gen-irony-images.js).**
    V `irony_prompt` je jen SCÉNA; styl, zákaz textu a referenční obrázek přidává skript. Jde to
    tak doladit na jednom místě pro celý fond, místo přepisování tisíců řetězců.
  - **[scripts/lint-irony-prompts.js](scripts/lint-irony-prompts.js) (`npm run lint-irony`) je povinný
    krok, ne ozdoba.** Prompt stojí ~$0,003, obrázek podle něj ~$0,034 — vadný prompt tedy zahodí
    desetinásobek toho, co stál. Kontroluje čtyři zdokumentované pasti: prompt si říká o text
    (`word`/`letter`/`label`… — s výjimkou `blank`/`empty`, což je naopak žádoucí), jídlo bez popisu
    TVARU, podoba konkrétní reálné osoby, a chybějící dominanta.
    **Pozor na falešné poplachy u dominanty:** kontrola hledá fráze typu „fills the frame"; při
    prvním běhu nahlásila 16 z 30, z toho 8 byla jen mezera v regulárním výrazu (`filling`, `fill`,
    `centre-frame`). Vždy ověřit obsah, ne jen počet — stejná lekce jako u kontroly diakritiky.
  - **Prompty pro pilot psal Claude přímo v session, ne přes API.** Na 30 kusů je to rychlejší
    a zadarmo. API a Batch režim mají smysl až na zbylých ~3 460, kde by to v chatu nešlo;
    tam vychází Opus 5 na ~$10, Sonnet 5 na ~$4, Haiku 4.5 na ~$2. **Doporučeno Opus 5** —
    rozdíl je proti $121 za obrázky nula a je to úloha, kde se kvalita modelu pozná (naráz se musí
    udržet vtip i šest zákazů).
  - **Past: `JSON.stringify(arr,null,2)` přeformátuje celé soubory otázek.** Zápis 30 polí udělal
    diff o 36 816 řádcích, protože `data/questions/*.json` má **odsazení 1 mezerou a konce řádků
    CRLF**. Správně je `JSON.stringify(arr,null,1).replace(/\n/g,"\r\n")` — ověřeno round-tripem,
    že je to bajt po bajtu shodné s originálem. Po opravě má diff 60 řádků.

- **2026-08-30 — Zemi na glóbu ukazuje POUZE bodová značka. Zvýrazňování tvaru země bylo postaveno a ZAMÍTNUTO.**
  Hráč nahlásil, že u otázky nepozná, kterou zemi glóbus ukazuje. Následovalo dlouhé kolo pokusů,
  na jehož konci se vrátil původní stav: **na glóbu je jen tečka (`.qz-beacon`) a pod ním holý
  název země**. Zápis tu zůstává proto, aby to příští session nezkoušela znovu — a hlavně kvůli
  změřeným číslům, ze kterých plyne, proč je to slepá ulička.

  **Tvrdá čísla (změřeno, ne odhad):**
  - `.qz-medal` je 225 CSS px, při DPR 1,5 tedy **337 skutečných pixelů**; po zvětšení stropu 290 px.
  - Při zoomu `2.25` pokrývá rám ±31° oblouku, takže **Česko je na glóbu široké ~16–20 px**.
  - `.qz-beacon` má **13 px + 2px prstenec**, tedy zhruba tolik, co celé Česko. Značka tu zemi
    fakticky zakrývá — ale **žádná úprava dvacetipixelového tvaru nemůže být nápadná**, takže to
    není chyba značky, ale důsledek měřítka.
  - `assets/earth.jpg` je **1024×512 a nemá hranice států**. Přiblížení proto nepomůže dvakrát:
    při zoomu `1.55` se přes 337 px roztahovalo 68 texturových pixelů (5× zvětšení, rozmazané)
    a zároveň zmizí okolní pobřeží, podle kterých se poloha jedině dá určit.

  **Co všechno se postavilo a proč to spadlo** (pořadí, v jakém to hráč odmítal):
  1. **Plná korálová výplň s ostrým obrysem 3 px** — „hrana je příliš ostrá"; vektorová čára
     vypadá na akvarelové malbě jako nalepená samolepka.
  2. **Korálová šrafura** — „ta červená tam moc nesedí"; korál je na okrové souši cizí těleso.
  3. **Výplň obrysu ironickou vlajkou `assets/country-{cc}.jpg`** — ve tvaru státu se z ilustrace
     stane nečitelná šmouha a přebije malbu.
  4. **Jemná šrafura v barvě popisku (#4a6b64)** — „to není skoro vidět"; je to fakticky barva
     inkoustových pobřeží mapy, takže s nimi splyne. (Šrafura pokrývala jen ~7 % plochy země.)
  5. **Cihlová šrafura + „reflektor"** (ztlumit celý glóbus a kolem země ztlumení vymaskovat)
     **+ silueta země u popisku** — technicky to fungovalo a bylo to konečně vidět, ale hráč
     to celé zamítl ve prospěch jednoduchosti.

  **Poučení, kdyby to někdo chtěl otevřít znovu:**
  - Zvětšit zemi jde **dvěma nezávislými pákami** a pletou se: **vzdálenost kamery** (kolik světa
    je v rámu) a **velikost medailonu** v `quiz.css` (jak velké je to na obrazovce). „Je to moc
    daleko" řeší obojí, ale „glóbus je moc přiblížený" jen ta první. **Na rozmazání ale doléhají
    stejně**, protože jde o poměr „pixely obrazovky ku pixelům textury" — zvětšení medailonu není zadarmo.
  - **ZAMÍTNUTO: ukládat `earth.jpg` ve 2048×1024.** Lanczos upscale žádnou kresbu nedoplní,
    srovnání dvou náhledů ve skutečném měřítku vyšlo k nerozeznání. Jediná skutečná cesta
    k ostřejší malbě je **přemalovat texturu ve vyšším rozlišení** (Gemini, recept níž).
  - Zoom zůstal na `2.15` a medailon na `290 px` — obojí se cestou vyladilo a hráči to vyhovovalo,
    tak se to nevracelo na původní `2.55` / `220 px`.

  **Co po tom zbylo v repu** (nepoužívané, ale funkční — nemazat bez rozmyslu):
  - [scripts/build-country-shapes.js](scripts/build-country-shapes.js) + `data/country-shapes.json`
    (79 kB): obrysy 55 zemí z **Natural Earth 110m**. **Do `dist/` se už nekopírují** (vyřazeno
    z `JEDNOTLIVE` v [scripts/build-public.js](scripts/build-public.js)).
  - **Past pro případné oživení: klíčovat se MUSÍ přes `ISO_A2_EH`, ne `ISO_A2`.** Ten má
    u **Francie, Norska a Tchaj-wanu** hodnotu `-99` (sporné suverenity), takže by tyhle tři země
    tiše vypadly. Ověřeno taky, že **žádná z 55 zemí nepřekračuje 180. poledník** (Rusko i Fidži
    mají části jako samostatné prstence) a že díry uvnitř zemí (Lesotho v Jihoafrické republice)
    přicházejí jako další prstenec, takže se kreslí přes `fill("evenodd")`.
  - **Ověřeno, že equirektangulární konvence sedí:** obrysy vykreslené vzorcem
    `x=(lon+180)/360·W`, `y=(90−lat)/180·H` padly na malbu `earth.jpg` přesně (Itálie na botu,
    Čukotka přetekla na levý okraj). Kdyby to někdo stavěl znovu, tenhle přepočet je správný.
  - **Zápis z 2026-08-15, že 6 novějších zemí nemá vlajku, je zastaralý** — ověřeno, že
    `assets/country-{cc}.jpg` existuje pro **všech 55 zemí**.

- **2026-08-29 — Oprava: 3D glóbus u otázky mířil úplně mimo zemi (chyba v náklonu podle šířky).**
  Hráč nahlásil, že glóbus u otázky neukazuje správnou zemi. Příčina: `spinGlobeTo()` v
  [quiz.js](quiz.js) natáčel glóbus kolem svislé osy na správnou délku, ale náklon podle
  zeměpisné šířky byl schválně tlumený na 55 % (`* 0.55`, komentář „mírný náklon") —
  zatímco červená značka „tady jsi" (`.qz-beacon`) sedí napevno uprostřed rámu a čeká
  přesný střed glóbu. U rovníkových zemí to nevadilo, ale třeba u Česka (50° s. š.) se
  glóbus natočil jen o ~27,5° místo 50°, takže značka ukazovala na Středomoří/severní
  Afriku misto na Česko — chyba rostla se zeměpisnou šířkou, takže postihla hlavně Evropu.
  **Textura `assets/earth.jpg` sama o sobě je v pořádku** (ověřeno mřížkou souřadnic
  napozicovanou přes obrázek — Praha, Londýn, New York, Rio, Sydney i Tokio padly přesně
  na svá místa), takže se nepřegenerovávala. Oprava: `targetX = ll[1]*Math.PI/180` bez
  tlumení — ověřeno numerickou simulací rotace (Rx∘Ry na testovací vrcholy), že po opravě
  přesně libovolná zadaná zeměpisná šířka/délka skončí v bodě (0,0,1), tedy přesně
  naproti kameře, kde beacon je.
  **Druhá, nezávislá příčina stejného hlášení:** tabulka `COUNTRY_LL` v [quiz.js](quiz.js)
  neměla souřadnice pro 6 zemí přidaných později (`be`, `dk`, `fi`, `ie`, `no`, `pt` — viz
  zápis 2026-08-15 o jejich přidání do appky) — u nich `spinGlobeTo()` padal na fallback
  `[0,20]` (Guinejský záliv u pobřeží Ghany), takže glóbus mířil do Afriky u JAKÉKOLI otázky
  z těchhle šesti zemí, bez ohledu na výše popsanou opravu náklonu. Doplněny přibližné středy.
  **Poučení pro příště:** kdykoli přibude země do `COUNTRY_BY_CC`/`COUNTRY_FLAG`/`COUNTRY_CONT`,
  patří rovnou vedle ní i řádek v `COUNTRY_LL` — jinak glóbus mlčky ukáže špatně a chyba se
  odhalí, až se na tu zemi náhodou dostane otázka.
- **2026-08-28 — Ironické ilustrace se generují přes Gemini API S REFERENČNÍM OBRÁZKEM; pollinations na ně nestačí.**
  Hledala se cesta, jak hromadně doplnit hero fotky k otázkám (**3 568 z 3 702 otázek je nemá**).
  Ověřeno na dávce 10 + 5 zkušebních obrázků. Funguje kombinace tří věcí, každá je nutná:
  1. **Gemini API napřímo** (`generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-image:generateContent`,
     klíč v hlavičce `x-goog-api-key`, `responseModalities: ["IMAGE"]`, `imageConfig.aspectRatio: "16:9"`;
     obrázek se vrací base64 v `candidates[0].content.parts[].inlineData.data`).
  2. **Referenční obrázek přiložený v requestu** jako druhá `part` (`inlineData`, base64) —
     použit `assets/country-ch.jpg`, k tomu textový prefix „use the attached reference ONLY as a
     style guide … but draw a completely different scene". **Tohle je ten rozdíl.** Popsat styl
     slovy (jak to dělá pollinations recept) drží rukopis mnohem hůř; s referencí je sada
     konzistentní napoprvé a bez dolaďování seedů.
  3. **Explicitní vyloučení špatné asociace** u předmětů, které model táhne jinam.
  **Co NEfunguje (ověřeno, neopakovat):** pollinations vygeneruje hezkou scénu, ale **vtip
  z promptu prostě vynechá** — potvrzeno na TŘECH různých modelech (výchozí Flux, `nanobanana`,
  `gpt-image-2`), takže to není volba modelu, ale strop téhle cesty. Navíc `nanobanana` přes
  pollinations vracel vytrvale 500 (sdílená kapacita Vertex AI, zdokumentovaná chyba u nich).
  - **Past: „cone … overflowing with crispy fries" dá ZMRZLINU**, ne hranolky — stalo se dvakrát,
    napříč dvěma modely. Pomohl až popis tvaru + negace: „long thin rectangular sticks (not ice
    cream, not swirled)". Obecně: u jídla popsat TVAR, ne jen název.
  - **Past: prompt, který si řekne o písmena, dostane ČMÁRANICI.** Stylový recept zakazuje
    text (`no text, no words, no letters`), takže když si vtip vyžádá napsané slovo (kartička
    s souhláskami, kniha gramatiky, slovo se sedmi koncovkami), model to nedokáže sladit
    a vyrobí nesmyslná obrácená písmena, navíc vypadající anglicky — v české appce to ruší.
    Ověřeno na dávce Česka: postihlo to jazykové otázky (`cz-q-strc-prst-skrz-krk`,
    `cz-t-cesky-jazyk-obtiznost` a spol.), ~6 z 54. **Řešení: u jazykových otázek stavět vtip
    na GESTU nebo předmětu, ne na napsaném slově** — uzel na jazyku funguje, kartička s textem ne.
  - **Past: vlajka nemá obličej.** „French flag with a pouting expression" model ignoroval;
    funguje až fyzické gesto — jedna vlajka hrdě vztyčená, druhá svěšená.
  - **Past: zdarma tarif Gemini API na obrázkový model nepustí ani první request** (429 hned,
    ne až po vyčerpání). Chce to zapnutý billing na Google Cloud projektu, ke kterému klíč patří.
    **Pozor, to není totéž co předplatné Gemini Advanced v appce `gemini.google.com`** — to je
    spotřebitelská věc a na kvótu API nemá vliv.
  - **Generování musí spustit uživatel u sebe** (PowerShell). Cloudová session Claude Code má
    síťovou politiku, která `image.pollinations.ai`, `generativelanguage.googleapis.com`
    i `ai.google.dev` blokuje (403 od proxy) — ověřeno, neobcházet, nezkoušet znovu.
    > **Opraveno 2026-08-30:** tvrzení o blokaci `generativelanguage.googleapis.com` už
    > NEPLATÍ. Ověřeno přímým requestem na ten samý endpoint, který skript používá —
    > vrátil **400** (neplatný klíč), tedy server odpovídá a síť projde. Generovat tak může
    > i asistent, pokud má klíč; ten se bere z prostředí nebo z gitignorovaného `.dev.vars`.
  - **Past: skript pro uživatele psát bez zpětných apostrofů** (pokračování řádku), bez
    `"$id.$ext"` uvnitř řetězce a bez zpětného lomítka těsně před uvozovkou — při ručním
    kopírování do Poznámkového bloku se to poškodí a PowerShell spadne na chybu syntaxe.
    Název souboru volit krátký a bez pomlček, ty se při psaní do terminálu překlepnou.
  - **Ověřeno na 25 obrázcích (5 + 20): recept funguje a vtip je čitelný i v náhledu.**
    Rozlišení **1344×768 nativně** — nad cílem projektu (~1200 px) i nad tím, co potřebuje
    retina (600–1250 px), takže o rozlišení se u téhle cesty není třeba starat. Gemini vrací
    **PNG** (~2,3 MB/kus), takže převod na JPG je povinný krok, ne volitelný.
  - **ROZHODNUTO: dělá se CELÝ fond, kvalita se neškrtá. Appka smí vyžadovat připojení i v sólu.**
    Výslovné rozhodnutí uživatele („musí to být precizní, když už to děláme"). Padá tím poslední
    zbytek konvence *offline-only* — appka smí být online ve všech režimech, nejen v tom online.
    Velikost: 3 702 ilustrací = **~635 MB** (změřeno na skutečné dávce: JPG 1200 px q84 vychází
    **~176 kB na obrázek**; appka má dnes celkem ~35 MB, takže to bude ~18× víc).
    **Ověřeno, že to Cloudflare Pages unese:**
    - limit free plánu je **20 000 souborů**, `dist/` by mělo ~**3 900** (dnes 357 + 3 702 obrázků
      místo 161) — velká rezerva, a placený plán zvedá strop na 100 000;
    - limit **25 MiB na soubor**, my máme 176 kB;
    - **žádný dokumentovaný strop na celkovou velikost nasazení** neexistuje (ověřeno v oficiální
      dokumentaci i na fóru; tvrzení „100 MB na projekt", které koluje po přeprodejských webech,
      není ničím podložené).
    > **Pozor, dřívější verze tohohle zápisu tvrdila, že to blokuje offline-first — to bylo
    > nepřesné.** Appka **nikdy neměla service worker ani manifest** (ověřeno), takže v prohlížeči
    > offline nefungovala nikdy; konvence „offline-only" od založení znamenala *soběstačnost*
    > (žádná runtime volání AI a externích API, vše v repu), ne běh bez internetu. Obrázky v repu
    > tuhle konvenci naopak splňují. Skutečné omezení je velikost repa a nasazení, ne offline běh.
    - **Co z toho ale zbývá jako reálná nevýhoda:** 635 MB binárek v gitu. GitHub to unese
      (doporučený strop je ~1 GB), ale klonování se zpomalí a každá přegenerovaná verze obrázku
      v historii zůstane navždy. Kdyby to jednou vadilo, cesta ven je **Cloudflare R2** (free
      tarif 10 GB) — obrázky mimo repo, appka na ně odkazuje URL. Zatím se to nedělá, protože
      by to znamenalo druhou nasazovanou věc a nepotřebnou složitost.
    - **WebP** by fond srazil na ~350 MB při stejné kvalitě (u kreslených ilustrací s plochými
      barvami bývá o 30–50 % menší). Nezavádí se hned, ale je to nejlevnější páka, kdyby bylo
      potřeba ubrat.
  - **Hromadná výroba pojede přes BATCH režim (−50 %), protože na ni nespěcháme.** Batch sleva
    platí i na obrázkové modely; výsledky chodí asynchronně (do 24 h). Pro zbylých **3 563**
    otázek: normálně ~$0,068/obrázek = **~$242**, batch ~$0,034/obrázek = **~$121** (úspora
    ~2 800 Kč). **Nejdřív ale ověřit na 5–10 obrázcích, že v batchi jde přiložit referenční
    obrázek** — to je ta věc, která drží styl, a batch má jiný tvar požadavku.
    **Ověřeno 2026-08-28** (dokumentace přes GitHub cookbook, `ai.google.dev` je z téhle session
    blokovaný stejně jako pollinations): multimodální vstup (text + obrázek) v batchi jde,
    request má stejný tvar jako synchronní volání. Dokumentace výslovně zmiňuje kompatibilní
    výjimku — „media gen modely (Imagen, Lyria, Veo) s Batch API nefungují, ale **Nano Banana**
    pro dávkové obrázky jde použít" — a `gemini-2.5-flash-image` je přesně Nano Banana.
    **Jediná změna oproti synchronnímu skriptu:** referenci nahrát JEDNOU přes Files API
    a v každém z ~3 500 requestů se na ni jen odkázat (`file_uri`), ne posílat base64
    (~92 kB) v každém řádku znovu — to by dávkový JSONL soubor zbytečně nafouklo.
    Zbývá taky napsat ironické prompty pro ostatní otázky — pole `image_prompt` v datech
    je psané pro fotorealistický snímek, ne pro ironickou ilustraci, takže se použít nedá.

- **2026-08-26 — Turnaje (krok 9) postavené, ale NENASAZENÉ; produkční D1 potřebuje ruční migraci, ne `schema.sql`.**
  Na výslovné přání (navzdory vlastnímu dřívějšímu „záměrně nepostaveno") implementován
  model aréna-turnaje. Přehled a proč viz [docs/online-rezim.md](docs/online-rezim.md),
  sekce 9, bod 9. Stručně: `tournaments` + `tournament_players` + `tournament_queue`
  (nová, oddělená od `queue` živého duelu) + `games.tournament_id`. Stav turnaje se
  POČÍTÁ z `starts_at`/`duration_min` (`_lib/tournament.js`), nikde neukládá. Kola jsou
  obyčejné hry (`mode='turnaj'`), nehodnocené v Glicku, body se sčítají do
  `tournament_players` (`settle.js` → `creditTournament`). API: `functions/api/tournament/`
  (index = list+create, `[id]/index` = detail+žebříček, `join`, `play` = párování uvnitř
  turnaje POST+GET poll, `bot` = okamžité kolo proti botovi). Frontend recykluje duelové
  obrazovky v [online.js](../online.js) (`beginGame`/`watchOpponent`/`showResult`) přes
  `mode==='turnaj'`, plus nové `renderTournaments`/`renderTournament`/`tournamentPlay`.
  Otestováno lokálně: `npm run test:api` → **104 kontrol, vše OK** (bylo 86).
  **NENASAZENO na `zemekviz.pages.dev` a záměrně:**
  1. **Produkční D1 nejde naplnit přes `npm run db:init:remote`** — ten spouští `schema.sql`,
     který začíná `DROP TABLE`. Na produkci s reálnými (byť zatím nulovými) daty by to
     smazalo účty/rating/otázky. Nasazení téhle funkce vyžaduje RUČNÍ migraci:
     `wrangler d1 execute zemekviz --remote --command "ALTER TABLE games ADD COLUMN tournament_id TEXT"`
     + tři `CREATE TABLE` (tournaments/tournament_players/tournament_queue, definice viz
     [schema.sql](../schema.sql)) — bez `DROP`, jen přírůstek.
  2. **`npm run deploy` (frontend + Functions) nasadit lze samostatně** — nový kód je
     zpětně kompatibilní se starým schématem, jen endpointy `/api/tournament/*` by bez
     migrace vracely chybu „no such table". Pořadí tedy: nejdřív migrace, pak deploy,
     nebo obojí najednou, nikdy deploy sám bez migrace.
  3. Lokálně `npm run db:init` (destruktivní, jen lokální `.wrangler/`) tohle nerozlišuje —
     `schema.sql` už novou verzi má, takže lokální reset rovnou vytvoří všechno správně.

- **2026-08-25 — E-mail je NEPOVINNÝ a slouží jedinému účelu: obnově zapomenutého PINu.**
  Účty stály na přezdívce + PINu bez jakékoli obnovy — kdo PIN zapomněl, přišel o účet
  i s ratingem a historií. To je u účtu, který má vydržet roky, vada, ne minimalismus.
  **Registrace se ale nemění**: pořád chce jen přezdívku a PIN, e-mail se doplňuje až
  potom v „Účet". Vzor je převzatý z dětských platforem (Roblox, Scratch), které z téhož
  důvodu e-mail nevyžadují, ale nabízejí.
  1. **Sloupec `users.email` je schválně BEZ `UNIQUE`** — rodič musí smět mít stejnou
     adresu u víc dětí. U dětského pásma to obrazovka rovnou označuje jako pole pro rodiče.
  2. **Změna i smazání e-mailu chtějí PIN**, i když je hráč přihlášený. Bez toho by stačilo
     zmocnit se odemčeného zařízení, navěsit si vlastní adresu a účet převzít.
  3. **Odpověď na žádost o obnovu je vždy stejná** — pro existující účet, neexistující účet
     i účet bez e-mailu. Jinak by endpoint sloužil ke zjišťování, které přezdívky existují.
     Hlídá to test; kdyby někdo chtěl odpověď „zpřesnit", rozbije tím tuhle vlastnost.
  4. **Token se ukládá jen jako otisk (SHA-256), je jednorázový a platí 30 minut.** Změna
     PINu zneplatní i všechny ostatní nevyužité odkazy téhož účtu.
  5. **Odkaz míří na `/hra?obnova=…`, ne na `/`.** Kořen podává appku jen v nasazení
     (`dist/index.html`); lokální `wrangler pages dev` servíruje kořen repa, kde
     `index.html` není, takže odkaz na `/` by lokálně otevřel prázdnou stránku.
  6. **NEDORUČUJE SE.** [functions/_lib/mail.js](functions/_lib/mail.js) odkaz zatím jen
     zaloguje. Poskytovatelé pustí poštu na cizí adresy až po ověření odesílající domény
     (SPF/DKIM) a projekt žádnou doménu nemá. **Až bude:** `wrangler pages secret put
     RESEND_API_KEY` + proměnná `MAIL_FROM`, kód se přepne sám podle přítomnosti klíče.
     Do té doby je celý tok hotový a otestovaný, jen poslední článek chybí.

- **2026-08-25 — Online režim NASAZEN: https://zemekviz.pages.dev (Cloudflare Pages + D1, region EEUR).**
  Nasazeno kvůli testování na mobilu, ne kvůli spuštění mezi lidi — doména se zatím neřeší,
  `*.pages.dev` stačí. **Adresa je veřejná: kdo ji dostane, může hrát.** Produkční databáze
  po ověření vyčištěna na 0 hráčů / 3 706 otázek / 18 botů.
  1. **Statika se NESMÍ nasazovat z kořene repa.** Původní `pages_build_output_dir = "."`
     nahrálo na web i `CLAUDE.md`, `schema.sql`, `package.json` a 2,8MB `data/d1-seed.sql`.
     **`.assetsignore` Pages IGNORUJE** (je to funkce Workers Assets — ověřeno, vyjmenované
     soubory zůstaly veřejně dostupné). Jediná spolehlivá cesta je nedat je do výstupu vůbec:
     `npm run build` (= [scripts/build-public.js](scripts/build-public.js)) sestaví `dist/`
     jen z toho, co má být venku, a `npm run deploy` nasazuje odtud. **Nová veřejná složka
     nebo soubor musí přibýt do seznamu v tom skriptu**, jinak se na web nedostane.
     `functions/` tam nepatří — Pages je bere z kořene projektu zvlášť.
  2. **Past: `.pages.dev` cachuje i soubory, které už nasazení nemá.** Po opravě výstupu
     vracely staré URL pořád 200; s cache-busterem (`?cb=…`) a na adrese konkrétního
     nasazení už 404. Při ověřování nasazení proto vždy obejít cache, jinak testuješ minulost.
  3. **Past: změna `database_id` ve `wrangler.toml` resetuje LOKÁLNÍ databázi.** Wrangler si
     lokální D1 klíčuje podle id, takže po doplnění skutečného id ukazoval vývoj na prázdnou
     databázi a testy padaly na „no such table: users". Řeší `npm run db:init`.
  4. **`SESSION_SECRET` teď chybí nahlas, ne potichu.** `sessionSecret()` dřív při chybějícím
     tajemství tiše spadl na konstantu `'dev-only-nepouzivat-v-produkci'`, která je veřejně
     na GitHubu — nasazení bez nastaveného tajemství by mělo podpisový klíč veřejně a kdokoli
     by si podepsal token na cizí účet. Nově se bez tajemství odmítne podepsat cokoli.
     **Lokální vývoj proto potřebuje `.dev.vars` s `ALLOW_DEV_SECRET=1`** (negituje se, vzor
     je ve verzovaném `.dev.vars.example`) — bez něj padá registrace na 500.
  5. **`npm run db:init:remote` je destruktivní.** Spouští `schema.sql`, který začíná
     `DROP TABLE` — na běžící produkci by smazal účty, ratingy i rozehrané hry. Jen pro
     první naplnění.

- **2026-08-25 — Pozvánka na souboj musí přistát v souboji, ne na rozcestníku.**
  Ruční test online režimu odhalil, že `?duel=…` fungoval jen náhodou: parametr četl až
  `ZKOnline.open()` ([online.js](online.js)), které volá **jen klik na dlaždici Online**
  ([quiz.js](quiz.js)). Kdo přišel po odkazu od kamaráda, přistál na výběru režimů bez jediné
  zmínky o výzvě a musel uhodnout, že má kliknout na Online. Druhá půlka téže chyby: i po
  přihlášení šel kód rovnou `renderLobby()` a parametr zahodil. Opraveno na třech místech —
  `open()` v quiz.js kontroluje `?duel=` už při načtení stránky, `renderAuth()` nepřihlášenému
  řekne „Někdo tě vyzval na souboj", a po úspěšném přihlášení se propadne do souboje.
  `joinFromLink()` parametr z adresy maže (`history.replaceState`), takže druhý vstup do
  Online už normálně ukáže lobby — na to při případných úpravách pozor, jinak by se hráč
  zacyklil v pořád stejném souboji.
  - **Past: `plur()` v [quiz.js](quiz.js) je uvnitř tamní closure a `online.js` na něj nedosáhne.**
    Lobby proto psalo „(1 HER)"; online.js má teď vlastní kopii se stejným pravidlem. Kdyby
    přibyl třetí soubor, je čas helper vytáhnout ven, ne kopírovat potřetí.
  - **Ověřeno, že žebříček není rozbitý, jen prázdný:** vyžaduje 5+ her **a RD < 150**, ale po
    10 hrách proti stejně nejistým soupeřům je RD ~200. Simulace nad `functions/_lib/glicko.js`:
    proti usazenému soupeři (RD 100) práh padne kolem 6. hry, proti úplně novým kolem 12.
    Prázdný stav to hráči vysvětluje, takže se nemění — jen ať to příště nikdo nehoní jako bug.
  - **Zbývá:** `assets/mode-online.jpg` neexistuje, dlaždice Online jako jediná ze čtyř padá na
    emoji fallback (a dělá 404 v konzoli). Postup výroby viz sekce „Ilustrace" níž.

- **2026-08-24 — Appka přestává být offline-only: schválen online režim ve stylu chess.com.**
  Plný návrh (režimy, rating, boti, API, datový model, pořadí stavby) žije v
  [docs/online-rezim.md](docs/online-rezim.md) — tenhle zápis drží jen rozhodnutí a jejich důvody.
  **Stav: schválený záměr, nezačato. Hosting nerozhodnut.**
  1. **Offline-only → offline-first.** Sólo, párty a škola musí fungovat bez připojení dál;
     online je oddělená čtvrtá větev, ne přepis. Původní konvence „od založení" je proto
     zúžená, ne zrušená (poznámka doplněna přímo k ní dole).
  2. **Zvolen plný rozsah najednou** (účty, párování, rating, žebříčky, turnaje), ne postupné
     ověřování menším krokem. Jediné vážné riziko téhle volby je **prázdný lobby** —
     matchmaking bez hráčské základny nemá koho párovat. Zabudované řešení: v pořadí stavby
     jsou **souboj na odkaz** a **boti** schválně PŘED živým duelem. Bot na kvíz je narozdíl
     od šachového enginu triviální — `p(správně)` z ratingu a obtížnosti + lognormální reakční
     čas, žádná AI, žádné runtime volání (drží to bod 1 pro offline část).
  3. **Rating zvlášť za věkové pásmo, ale NE za časovou kontrolu.** Pásma losují z různých
     fondů, takže výsledky napříč nimi nejsou porovnatelné (odtud tři žebříčky). Blesk vs.
     Klasika ale sdílí jeden rating: chess.com dělí podle času proto, že rychlost je tam
     samostatná dovednost, tady je znalost stejná a dělení by roztříštilo základnu na šestinky.
  4. **Anti-cheat volný, ale odpověď se nikdy neposílá dopředu.** Datová pipeline se NEBUDE
     dělit na veřejný a serverový fond (to bylo vědomě zamítnuto). Server ale musí servírovat
     otázku bez označení správné možnosti a vyhodnocovat sám — jinak stačí devtools a hra
     přestane být hra. Tolerované riziko: kdo si předem stáhne veřejný `data/questions/*.json`,
     má náskok.
  5. **Žádný chat nikde + generované přezdívky pro dětské pásmo.** Emoji reakce z pevné sady
     stačí a shodí to ze stolu celou agendu moderace, která by hobby projekt utopila.
  6. **Model ověřen simulací, ne odhadem — a simulace ho na dvou místech opravila.**
     `scripts/sim-online.js` (`npm run sim-online`, 20 000 zápasů na variantu, seedovaný RNG).
     Potvrdilo se: zápas o 10 otázkách rozlišuje dobře (+200 → 93 % výher silnějšího, vyrovnaný
     49,4 %), rating konverguje (po 20 hrách ±58 b, po 40 ±44 b, korelace 0,99), bot proti stejně
     silnému hráči vyhrává 49,6–50,3 %. Dvě věci se ale ukázaly jinak, než jsem je napsal:
     - **`difficulty` nejde použít jako obtížnost otázky** — uvnitř pásma má nulový rozptyl
       (100 % dětských má 1, 100 % dospěláckých 3), je to fakticky štítek pásma. Bot model se
       o ni původně opíral; nově se opírá o **vlastní rating otázky** počítaný z úspěšnosti
       hráčů (obdoba puzzle ratingu na Lichess). Pro žebříček to naopak **nevadí**: ploché
       obtížnosti rozlišují dokonce o něco líp (93,1 % vs. 90,0 %), protože otázka výrazně nad
       i pod úrovní obou hráčů nenese informaci.
     - **Uzavřený žebříček nemá absolutní kotvu.** Hrubá chyba ratingu zůstala zaseknutá na
       315 b i po 80 hrách — je to ale celé posun fondu, ne nepřesnost. Párování to nevadí,
       ale rozbíjí to bota s natvrdo nastaveným ratingem, takže **rating bota se přepočítává
       z jeho skutečných výsledků**. Startovní rating zároveň narovnán z 1200 na 1500 (konvence
       Glicka; jiná hodnota jen posune stupnici).
  7. **Platforma: Cloudflare Pages + Functions + D1** (rozhodnuto 2026-08-24, limity free plánu
     ověřené v dokumentaci, ne odhadem). Druhý v pořadí byl Supabase — má lepší Realtime
     i prohlížeč dat, ale znamená dvě služby a CORS, lokální vývoj chce Docker a jeho
     přihlašování stojí na e-mailu, který návrh schválně nechce. Pauzování free projektu po
     týdnu nečinnosti se dá obejít cronem, takže samo o sobě důvod nebylo. **Rozhodlo, že
     `wrangler pages dev` běží kompletně lokálně bez účtu, bez Dockeru a bez internetu** —
     vývoj i testy jdou od první minuty a doména není potřeba (Pages dá zdarma `*.pages.dev`).
     Přechod zpět je levný: kontrakt je platformově neutrální, logika v `functions/_lib/game.js`
     čistý JS, schéma skoro standardní SQL, Cloudflare-specifický jen tenký routing.
     - **Otázky se seedují do D1, nebundlují do klienta.** Jinak nejde servírovat možnosti bez
       označení správné odpovědi. `npm run db:init` naplní 3 706 otázek; **dávka INSERTu musí
       zůstat malá (25 řádků)** — při 200 řádcích jeden příkaz přeteče limit D1 na délku SQL
       (`SQLITE_TOOBIG`), protože otázka s hláškami a vysvětlením má 1–2 kB.
     - **Odpověď na už zodpovězenou otázku se odmítá (409).** Bez toho by šlo tipnout, přečíst
       si z odpovědi správný index a zkusit to znovu.
     - `npm run test:api` hlídá právě tyhle vlastnosti (22 kontrol) — hlavně to, že payload
       otázky neobsahuje `answer` ani index správné možnosti.
  8. **Postaveno autonomně: kroky 1–8, krok 9 záměrně ne.** `npm run test:api` = 85 kontrol.
     Frontend dostavěn později ([online.js](online.js)); **režim je hratelný, ale nenasazený**
     — `wrangler.toml` má pořád `database_id = "placeholder-nahrad-po-vytvoreni"`, takže běží
     jen lokálně. Detaily v [docs/online-rezim.md](docs/online-rezim.md), tady jen odchylky od návrhu:
     - **Živý duel běží na dotazování po ~2 s, ne na WebSocketu.** Pages Functions neumí
       definovat Durable Objects ve vlastním kódu (chtěl by to samostatný Worker navíc)
       a u otázky s limitem 10–20 s je dvousekundové zpoždění k nerozeznání. ~50 dotazů
       na hru = ~1 000 her denně ve free limitu. `functions/api/game/[id]/live.js` je
       jediné místo, které by se měnilo, kdyby to přestalo stačit.
     - **Turnaje (krok 9) nepostaveny schválně** — turnaj pro nula hráčů je přesně ta
       předčasná práce, před kterou plán varuje.
     - **Průběžné skóre soupeře jen u živého duelu.** U souboje na odkaz soupeř většinou
       už dohrál, takže by to prozradilo přesnou metu, na kterou stačí dojet.
     - **Pravý průnik neviděných jde jen u živého duelu a odvety**, kde jsou při párování
       známí oba hráči. U souboje na odkaz se otázky fixují při založení, kdy soupeře
       ještě neznáme — losuje se tedy z neviděných zakladatelem.
     - **Past: `schema.sql` má na začátku seznam `DROP TABLE`, který musí zůstat úplný.**
       Přidal jsem `queue` a `friends`, zapomněl je do seznamu doplnit a skript spadl
       v půlce na „table already exists" — databáze pak zůstala rozestavěná, část tabulek
       stará a část nová, což se projevilo až chybou „no column named friend_code".
     - **Past: `.gitignore` neumí komentář za vzorem.** `.wrangler/ # popis` tiše
       neignoruje nic; komentář musí být na vlastním řádku. Ověřit `git check-ignore -v`.
  9. **Fond otázek je konečné palivo a online to zostřuje.** Dospělácké pásmo má 1442 otázek,
     tj. 144 her po deseti bez opakování, reálně ale hráč narazí na opakování po ~30 hrách.
     Navíc musí být zápas férový, takže se losuje z **průniku otázek, které neviděl ani jeden**
     z dvojice (při nedostatku se doplní symetricky). Výroba obsahu se tím stává průběžnou
     povinností, ne jednorázovou akcí.

- **2026-08-24 — Druhé kolo: dalších +450 otázek pro Česko (150/pásmo), stejná struktura jako první kolo.**
  Na žádost „přidej dalších 450 otázek pro Česko ve stejné struktuře" zopakován postup z předchozího
  zápisu (30 agentů, 10 sekcí × 3 pásma) nad už rozšířeným fondem. `data/questions/cz.json`
  **518 → 968 otázek** (děti 170→320, starší 170→320, dospělí 178→328, přesně +150/+150/+150 po
  dořešení kolizí). Kontextové soubory pro agenty (`cz-existing-r2-*.txt`) tentokrát musely obsahovat
  všech 518 už existujících otázek (ne jen původních 68), jinak by nová dávka duplikovala i obsah
  z prvního kola. **Ověřeno:** `npm run validate` → 0 chyb; kontrola diakritiky (rovnou s opraveným
  regexem z minula) → 0 skutečných chyb, 29 nahlášených výskytů, všechny ověřené ručně jako false
  positive stejného typu jako v prvním kole.
  1. **S větším fondem roste i šance na kolizi ID mezi paralelními agenty** — 13 kolizí na 450 nových
     otázek (proti 19 v prvním kole na stejný počet), i když agenti dostali k dispozici o řád větší
     kontext existujících faktů. Rozbor: 12 z 13 bylo kolizí NAPŘÍČ pásmy (často testujících téměř
     identický fakt jinak formulovaný, např. „Praděd je nejvyšší hora Moravy" v starší i dospělí) →
     přejmenováno (zachovány obě), protože `bandPool` drží pásma oddělená a hráč v jednom pásmu tu
     druhou verzi nikdy neuvidí. Jen 1 byla skutečná duplicita VE STEJNÉM pásmu (zvonkohra pražské
     Loreta, 2× v dětském pásmu, jeden v sekci Místa, druhý v Umění) → smazána jedna instance,
     doplněna 1 náhradní dětská otázka (muchomůrka červená) na přesný cíl 150/pásmo.
  2. **I s opraveným diakritickým regexem (z minulého zápisu) zůstávají false positivy** — tentokrát
     29 namísto 261, protože seznam „podezřelých" slov už neobsahuje slova, co diakritiku nepotřebují
     (jak/kdyby/opravdu/naopak). Zbylé false positivy jsou pořád ten samý mechanismus (ASCII `\b`
     uvnitř `nezůstal/nezískal/nezávislost/nezúčastnila`, `dějiny/jinak`, `muzeích/muzeí`) — u
     kontroly na diakritiku u budoucích dávek počítat s tím, že i „opravený" regex bude hlásit desítky
     false positivů, a vždy ověřit obsah ručně, ne jen počet.
- **2026-08-24 — +450 nových otázek pro Česko (150/pásmo); nové pole `more_fact` je od teď povinné pro veškerý nový obsah.**
  Na žádost „alespoň 450 nových otázek, 150 na každou věkovou kategorii, musí u nich být i více o xy"
  vygenerováno přes 30 paralelních agentů (10 sekcí × 3 pásma: Místa, Příroda, Kultura, Jídlo, Sport,
  Lidé, Umění, Jazyk, Historie do 1918/1918–dnes, u dětí navíc Symboly místo druhé historie) —
  `data/questions/cz.json` **68 → 518 otázek** (děti 20→170, starší 20→170, dospělí 28→178, tj.
  přesně +150/+150/+150 po dořešení duplicit, viz níž). Každá nová otázka nese **`more_fact`**
  (nový fakt, ne parafráze `explanation` ani hlášek) a **žádnou** `source_card` — `source_card` je
  vyhrazené pole jen pro obsah reálně importovaný z Hricky/Glóbu; nový AI-psaný obsah musí mít vždy
  `more_fact`, aby tlačítko „Více o…" mělo z čeho postavit náhradní kartu (`openMore()` fallback,
  viz zápis 2026-07-31 níže). **Ověřeno:** `npm run validate` → 0 chyb; ruční kontrola diakritiky
  (viz past níže) → 0 skutečných chyb.
  1. **Tvrdý limit 20 souběžných subagentů v tomhle prostředí.** Dispatch 4. vlny nad už běžících 20
     agentů selže rovnou hláškou „Concurrent subagent limit reached… Do not retry" — u 5 z 10 volání
     v jedné dávce. Řešení: počkat, až se uvolní sloty (dojedou dřívější agenti), pak dodispatchovat
     jen těch 5 nezdařených. Neopakovat okamžitě, nejde o transientní chybu.
  2. **Agent umí nahlásit hotovo, než soubor skutečně existuje na disku.** Jeden z 30 agentů poslal
     věrohodné shrnutí „hotovo" dřív, než `Write` doběhl — `Test-Path` bezprostředně po notifikaci
     ukázal, že soubor chybí. Dodispatchován záložní agent s explicitním „ověř Read před nahlášením
     hotovo"; originál pak sám poslal DRUHOU, mnohem delší notifikaci a soubor už existoval — nešlo
     o selhání, jen o předčasné hlášení. **Pravidlo:** u kritických dávkových výstupů vždy ověřit
     zápis na disk přímo (`Test-Path`/`Read`), nespoléhat na text notifikace samotné.
  3. **Kolize ID mezi pásmy = přejmenovat (zachovat obě), kolize v RÁMCI stejného pásma = smazat jednu.**
     Merge narazil na 18 kolizí ID + 1 proti existujícímu obsahu. Ruční kontrola obsahu (ne jen ID)
     ukázala: 14 kolizí bylo jen shoda slugu mezi RŮZNÝMI pásmy testující JINÝ fakt o stejném místě/
     tématu (běžný a přijatelný vzor v appce — `bandPool` drží pásma oddělená) → přejmenováno příponou
     (např. `-dospeli`); 5 bylo skutečně stejný fakt ve stejném pásmu → smazána jedna instance. Po
     smazání chybělo 450→445, doplněno 5 ručně psaných otázek (3 děti, 2 dospělí) na přesný cíl.
  4. **Past: kontrolní regex na chybějící diakritiku dává masivní falešné poplachy dvěma různými
     způsoby** — (a) seznam „podezřelých" slov omylem obsahoval slova, která v češtině **žádnou
     diakritiku nemají ani mít nemají** (`jak`, `kdyby`, `opravdu`, `naopak`) — u 450 delších otázek
     s běžnou češtinou to samo vygenerovalo drtivou většinu z 261 nahlášených výskytů; (b) i po
     opravě seznamu zůstalo 14 zásahů, všechny false positive z jiného důvodu: **JS `\b` bere jako
     hranici slova jen ASCII znaky**, takže uvnitř správně napsaných slov s diakritikou (`nezávislost`,
     `muzeích`, `dějiny`, `přejímalo`) vznikne „hranice" hned za/před háčkovaným písmenem a regex
     chytí ASCII podřetězec uvnitř (`nez`, `muze`, `jiny`, `malo`) jako by šlo o samostatné okleštěné
     slovo. **Skutečný výsledek: 0 chyb diakritiky.** Příště: kontrolní seznam omezit jen na slova,
     co diakritiku opravdu vyžadují, a match ověřit ručně na kontext, ne věřit součtu.

- **2026-08-24 — Pásma narovnána: dospělí bez dětských otázek, v párty hraje každý ve svém fondu za rovné body, dětské otázky mají místo hvězdičky štítek.**
  Balík oprav, které všechny plynou z jedné příčiny: **hvězdičková škála platí jen pro obecný fond
  psaný pro dospělé, ne pro dětský** — a appka to na několika místech míchala dohromady. Aktuální
  velikosti fondů: **děti 837 / puberťáci 827 / dospělí 1969** (celkem 2806). Ověřená fakta, ze
  kterých to vychází: `difficulty` nikdy nepřekročí 3 a **všech 837 dětských otázek má
  `difficulty: 1`**.
  1. **`bandPool("dospeli")` už nevrací „vše", ale `!q.kids`** (1969 místo 2806). „Dospělí = vše"
     dávalo smysl, dokud byly dětské otázky pilotní dávka o dvanácti kusech; po dorovnání dětské
     kategorie jich je 837 z 2806, takže dospělému vycházela skoro **každá třetí otázka psaná pro
     osmileté**. Větev je záměrně catch-all (ne `band==="dospeli"`) — i při neznámé hodnotě pásma je
     správnější dětské otázky vynechat než přidat.
  2. **Párty: `buildPartyOrder()` předskládá otázky podle pásma hráče na tahu.** Dřív se losovalo
     z jednoho společného balíku (`shuffle(data.questions)`) a pásmo ovlivňovalo jen tón hlášky,
     takže dítě u stolu dostávalo ~41 % otázek pro dospělé. Předskládá se schválně (místo filtrování
     až při podání), aby `qCurrent()` i ukládání rozehrané hry (`orderIds` + `qServed`) zůstaly beze
     změny; **délka pole musí zůstat násobkem počtu hráčů**, jinak zarovnání pásem nepřežije
     přetečení přes `% S.order.length`.
  3. **V párty má správná odpověď pevných 100 bodů** (`qPoints()`), bonus za sérii zůstává; v sólu
     a škole se dál boduje `difficulty × 100`. Bez tohohle by bod 2 byl **horší než původní stav**:
     dětské otázky mají všechny `difficulty 1` a dospělácké 3, takže dítě by mělo strop 100 bodů
     proti 300 u dospělého a nemohlo by vyhrát nikdy. Ověřeno: stůl dítě + dospělý, oba všechno
     správně → 375:375 (se starým bodováním by to bylo 875:375).
  4. **`diffHtml()` u otázek s `kids:true` vykreslí štítek „pro děti" místo hvězdiček.** Hvězdička
     u nich byla vždycky jedna a stejná — nenesla žádnou informaci a přitom budila dojem známky na
     společné škále („★ lehká" u otázky, která není lehká otázka pro dospělé, ale otázka z jiného
     fondu). V párty navíc rovnou vysvětlí, proč je otázka jednodušší.
  5. **Tlačítko „Jdeme na to" v sólu je `disabled`, dokud hráč nevybere pásmo.** `S.band` má skrytou
     výchozí hodnotu `"dospeli"`, ale dlaždice se kvůli `S.bandTouched` tváří jako nevybrané — klik
     rovnou na start tedy tiše rozjel hru za dospělé. Stejný vzor už appka měla u výběru kontinentu
     a zemí. K tomu `.qz-go:disabled` v [quiz.css](quiz.css), jinak zablokované tlačítko vypadá aktivně.
  6. **Popisek fondu říká „Losujeme {N} otázek z {fond}"** místo holého „2806 otázek", což znělo,
     jako by hráč měl odehrát všechny. Číslo navíc bralo `data.questions.length`, takže se neměnilo
     podle pásma — u dětí hlásilo 2806 místo 837. Teď bere `bandPool()`.
  7. **Z dlaždic pásem zmizel věk** („Děti (8–11)" → „Děti"), protože třetí dlaždice ho nikdy neměla
     a párty režim popisky bez věku používá odjakživa. Rozpětí zůstávají zapsaná tady jako
     specifikace, pro koho se otázky píšou.

  **Co se tím NEvyřešilo:** pásmo „puberťáci" je pořád definované výhradně obtížností
  (`!q.kids && difficulty ≤ 2`), takže hvězdičky u něj dál fungují jako věková brána — vědomá
  zkratka, ne čistý model. Kdyby to někdy vadilo, čistá cesta je zavést explicitní `q.level`
  (`deti`/`starsi`/`dospeli`); převod z dnešních dat je **čistě mechanický, bez přehodnocování
  obsahu**, protože ta tři pásma jsou dnes přesný rozklad fondu bez překryvů.
- **2026-08-15 — +214 nových otázek (hlavně Evropa) + 6 nových zemí bez vlajky zatím.**
  Na žádost „vytvoř 200 nových otázek zejména z Evropy, nešetři ironií" vygenerováno přes
  Workflow (12 sekvenčních skupin párů zemí, kvůli limitům) 214 otázek — 1790 → 2004 celkem.
  Rozpočet cílil hlavně na nejslabší fondy (BG/PL/RO/UA/GR po 10, dřív jen 31 otázek/zemi) a na
  **6 zbrusu nových zemí**: Portugalsko (`pt`), Belgie (`be`), Dánsko (`dk`), Norsko (`no`),
  Finsko (`fi`), Irsko (`ie`) — přidány do `COUNTRY_BY_CC`/`COUNTRY_FLAG`/`COUNTRY_CONT` v
  [quiz.js](quiz.js), ale **zatím BEZ vlajkové ilustrace** (`assets/country-{cc}.jpg` chybí →
  emoji fallback). Appka to zvládá gracefully i bez `data/questions/{cc}.json` (loader:
  `r.ok?r.json():[]`), takže přidat zemi do appky a dodat jí obsah/vlajku můžou být dva oddělené
  kroky. Ironie záměrně ostřejší než dřívější standard (explicitní požadavek), ale ne urážlivá
  vůči národům. **Past:** jedna skupina (SE+SK) spadla na přechodnou chybu API uprostřed běhu;
  resume workflow (`resumeFromRunId`) doběhl zbytek a dedup logika v apply kroku správně
  přeskočila 138 už jednou zapsaných otázek z prvního (částečně úspěšného) běhu — ověřeno na
  0 duplicitních ID přes celou databázi. Vlajky pro nové země zatím k dodělání (postup viz
  sekce „Ilustrace" níže).
- **2026-08-15 — Reklasifikace 741 otázek z „puberťáci" do „dospělí"; klíč je VĚK, ne obtížnost.**
  Audit ukázal, že `difficulty` a věková vhodnost jsou dvě různé věci — spousta otázek s
  `difficulty ≤ 2` (lingvistika, ekonomické paradoxy, obscurní historické detaily malých zemí)
  vyžaduje dospělý rozhled, i když nejsou „těžké" v akademickém smyslu. Nový klíč: **teenager
  (12–16) zná/tuší jen to, co se učí ve škole nebo vstřebá z běžného života** (slavné osobnosti,
  sport, populární kultura, základní zeměpis a historie) — ne etymologie, jazykové rodiny,
  detailní politická/ekonomická historie, věda nad středoškolskou úroveň. Provedeno ve dvou
  průchodech agentem (druhý s referenčním bodem „průměrný 14letý ZŠ", ne gymnaziální premiant) —
  první konzervativní průchod (+78) byl málo přísný, druhý (+663) sedí. Výsledek: děti 280 /
  teenageři 552 / dospělí 958 (dřív teen 1293 / dospělí 217). Reklasifikace mění jen `difficulty`,
  obsah otázek se nemění.
- **2026-08-15 — Hlášky `quip_correct` a `quip_wrong` přepsány u všech 1790 otázek, tón podle věku.**
  Audit odhalil, že 1430/1790 (80 %) `quip_correct` začínalo doslova „Přesně!" — nulová variace.
  Nový standard, aplikovaný přes Workflow (paralelní/sekvenční agenti po zemích, kvůli limitům
  nakonec sekvenčně po 2–3 zemích): **děti** = opener „Tys to věděl!" + mírná ironie, nikdy
  sarkasmus; **teenageři** = cool, podpichující, žádné „Přesně!" („Překvapuješ. Čajkovskij by
  kýval."); **dospělí** = sarkasmus a absurdní kontrast („Dvě tisíciletí přežil každou armádu.
  Pak ho zničil sklad střeliva."). `quip_wrong` navíc musí reagovat na KONKRÉTNÍ špatnou odpověď
  (mrknout po zbylých distraktorech), nikdy jen „Správně je X" — to řeší `explanation`. **Past:**
  po prvním přepisu (quip_correct) mělo 147 otázek poškozenou českou diakritiku — agent psal bez
  háčků/čárek u části výstupu; nutný druhý opravný průchod. U quip_wrong se to podruhé nestalo
  (stejný prompt-pattern, ale bez problému) — nejspíš náhoda dávkování, ne systémová příčina;
  při dalším hromadném přepisu vždy zkontrolovat regexem na běžná bezháčková slova.
  Skript pro budoucí podobné operace: `scripts/apply-quip-wrong.js`.
- **2026-08-15 — Nové ilustrace `assets/band-starsi.jpg` a `assets/band-dospeli.jpg`; princip pro budoucí produkci.**
  Doplněny chybějící obrázky věkových dlaždic (teenager se zkříženýma rukama a sluchátky,
  tealové pozadí; dva nadšení přeexponovaní turisté s kloboukem/dalekohledem/mapou, okrové
  pozadí — barvy pozadí záměrně odlišné od modré u dětí). Postup: Gemini vygeneruje čtvercový
  portrét (vyšlo 1024×1024) → PowerShell/System.Drawing zmenší na 512×512 JPG q88 → přímo do
  `assets/`. **Poznatky z testování hromadné produkce (2 ilustrace v 1 obrázku, pro budoucí
  fotky k otázkám):** Gemini v chatu ignoruje přesná čísla pixelů, ale poměr stran („each panel
  exactly 1:1" nebo „4:5") respektuje spolehlivě. Grid se dvěma ilustracemi vedle sebe ale vždy
  vyjde jen ~1300–1500 px na šířku celkem bez ohledu na prompt — po rozříznutí ~650–730 px na
  panel, což NESTAČÍ pro hero obrázek otázky na retina displejích (potřeba 600–1250 px podle
  hustoty displeje), i když na malé výběrové dlaždice (92–132 px display) to má obrovskou
  rezervu. **Pro finální produkci hero fotek k otázkám proto generovat JEDNOTLIVĚ, ne v gridu.**
  Gemini navíc odmítá kreslit reálné veřejné osoby (např. Peter Sagan) — opsat na obecnou
  postavu; a scény s cedulemi/transparenty do obrázku votiskne text i přes zákaz v promptu —
  vyhýbat se motivům, které si o text říkají. Zvažováno placené Google AI Studio/Vertex API
  (Imagen 3) pro spolehlivou kontrolu rozlišení a automatizaci hromadné produkce — odloženo,
  princip zatím jen odsouhlasen.
- **2026-08-14 — Zpět na TŘI pásma: „děti" (8–11, vlastní fond), „puberťáci" (12–16), „dospělí" (vše).**
  Částečně otáčí předchozí rozhodnutí ze stejného dne (dvě pásma) — ukázalo se, že sloučení „děti"
  a `difficulty ≤ 2` bylo špatně: i ta „lehčí" trivia (Wiener Schnitzel, rok rozpadu SSSR, Mozart)
  jsou psaná pro dospělé, jen jednodušší. Klíčový nápad: **`difficulty` už neznamená věk** — je to jen
  hvězdičkové hodnocení uvnitř obecného fondu. Věk teď hlídá nové pole `q.kids` (`true` u otázek
  napsaných přímo pro 8–11 — konkrétní, obrazová fakta, žádné letopočty/procenta/politika). Filtr
  v `startGame`: **„děti" = jen `q.kids`** (zatím 12 otázek, 4 země — pilotní dávka, k rozšíření),
  **„puberťáci" = `!q.kids && difficulty ≤ 2`** (1190, beze změny obsahu — starý fond se vlastně skoro
  přesně trefuje do 12–16), **„dospělí" = vše** (1291). Past, na kterou jsem dřív doplatil: filtr
  puberťáků musí vylučovat `q.kids` výslovně — nové otázky mají taky `difficulty:1`, takže by se bez
  téhle podmínky duplicitně objevily i v puberťáckém fondu (ověřeno: 1202 místo 1190, dokud jsem to
  neopravil). UI: `renderStart` má 3 dlaždice (`assets/band-starsi.jpg` zatím neexistuje → emoji
  fallback), párty `.qz-bandbtn` má 3. `admin.html` dostal filtr „Fond: jen 8–11 / bez kids" a otázky
  s `kids:true` mají v seznamu zelený štítek „děti 8–11" místo štítku obtížnosti.
  > **Opraveno 2026-08-24 — tenhle zápis je na třech místech nepravdivý, čti ho s tímhle vědomím:**
  > (1) **„dospělí = vše" už neplatí** — dospělí dostávají `!q.kids`, viz zápis z 2026-08-24 nahoře.
  > (2) **Čísla jsou dávno zastaralá** (12 dětských / 1190 puberťáckých / 1291 celkem); dnes je to
  > 837 / 827 / 1969 z 2806. (3) **OPRAVA 2026-09-03: `admin.html` V REPU JE** (verzovaný, 333 řádků,
  > přibyl commitem `b6e4bb9`, odkazuje na něj `scripts/audit-questions.js`). Předchozí verze téhle
  > poznámky tvrdila opak — mýlila se, nejspíš kvůli grepu ve špatné chvíli. Popsaný filtr a zelený
  > štítek v `admin.html` tedy existují; štítek „pro děti" v HRACÍ obrazovce má `quiz.js` od 2026-08-24.
  > `admin.html` se NENASAZUJE (není v `build-public.js`), je to jen vývojářský revizní nástroj.
- **2026-08-14 — Pásmo „6–9 let" zrušeno; appka má jen pásma „děti" a „dospělí".** *(nahrazeno výše)*
  Věkové dlaždice 6–9 / 10–14 (`data-kmax`, `S.kidsMax`) jsou pryč z `renderStart` i ze stavu.
  Důvod: audit odhalil, že „difficulty 1" nikdy nebyl obsah psaný pro šestileté — jsou to všeobecné
  znalosti s letopočty, procenty, válkami a abstraktními pojmy (viz „V kterém roce se rozpadl SSSR?"),
  takže hra pro 6–9 fakticky nebyla. Nové mapování v `startGame`: **„děti" = difficulty ≤ 2** (dřív to
  bylo pásmo 10–14), **„dospělí" = vše** (jen ti navíc dostávají 89 otázek difficulty 3). Párty hra už
  odjakživa měla jen děti/dospělí (jen tón hlášek), tak se neměnila. Assety `assets/age-6-9.jpg` a
  `age-10-14.jpg` jsou teď osiřelé (nikde se nenačítají) — ke smazání, až se to bude uklízet.
- **2026-08-14 — Admin nástroj + audit kvality otázek (dev-only, offline).**
  `admin.html` = samostatný revizní prohlížeč (ne pro hráče): všech 1279 otázek s filtry
  (obtížnost/země/sekce/audit/text/stav), u každé odpovědi + správná + vysvětlení + „Více o…", plus
  třístavové **označování** (k opravě / OK / neřešeno) s poznámkou; localStorage `kviz_admin_marks`,
  export „k opravě" do JSON, který dostanu a podle něj přeformuluju otázky. Odznaky u otázek jdou ze
  dvou zdrojů: **mechanický audit** (`scripts/audit-questions.js` → `data/audit.json`, `npm run audit`;
  žluté/červené — hláška přepisuje odpověď, mimo téma, červené vlajky pro nejmenší…) a **můj plošný
  úsudkový průchod** (Workflow → dílčí soubory `data/_jpart/part-*.json` → `scripts/merge-judgment.js`
  → `data/judgment.json`; fialové — nevtipné hlášky, opakující se vrstvy, sporné odpovědi…). Jaccard na
  ohýbané češtině je slabý detektor parafráze/duplicit — proto ty kontroly hlásí málo; skutečná kvalita
  se pozná až úsudkovým průchodem a ruční revizí.
- **2026-08-13 — Kompletní sada ironických vlajek (49/49 zemí) + `split-flag-grid.ps1` rozšířen na 1–4 kódy.**
  Všech 49 zemí z `COUNTRY_BY_CC` má teď vlastní ironickou vlajku v `assets/country-{cc}.jpg`.
  Skript zvládá kromě mřížky 2×2 (4 kódy) i **1 kód** (jeden samostatný obrázek — `-Codes "sa"`) a
  **2 nebo 3 vedle sebe** (`-Exact`, pás Nx1) pro kontinenty s méně zeměmi. Pozor na past s 1 kódem:
  pipeline s jediným výsledkem se v PowerShellu „rozbalí" na holý řetězec a `$cc4[0]` by pak indexoval
  ZNAKY řetězce (`"all"[0]` = `'a'`), ne prvky pole — řeší `@(...)` kolem celé pipeline při stavbě `$cc4`.
  Když Gemini nechá kolem panelů krémový okraj (běžné), použij `-Fill` (vycentrovaný čtverec) nebo
  `-Inset` (ořízne N px ze všech stran) — `-Exact` bez ničeho počítej jen s opravdu full-bleed mřížkou.
- **2026-08-13 — „Více o…" karta je BEZ fotky; tlačítko se zobrazuje jen u otázek s `source_card`.**
  `cardOverlay()` už nevykresluje `<img>` (smazané i CSS `.qz-cardimg`) — hráč viděl krátké „poskočení"
  velikosti karty, protože fotka měla vlastní výšku 170px a u chybějící fotky (většina otázek nemá
  `img/{id}.jpg`) padala na `onerror` a box se zmenšil. `frowHtml()` teď tlačítko vůbec nevykreslí,
  když otázka nemá `source_card` (~9 z 1279) — bez fotky by ta karta neměla vůbec nic k zobrazení
  (dřív fungovala jako "pohlednice" jen s fotkou, bez textu, aby se nekryla s `explanation`).
- **2026-08-13 — Dlaždice „vše" (Celý svět / Všechny země / Vybrat vše) jsou exkluzivní a klik rovnou pokračuje dál.**
  Na rozdíl od ostatních dlaždic (multi-select, čeká na tlačítko Pokračuj/Hrát) tahle jde vždy sama —
  nejde ji kombinovat s ničím jiným, takže klik je kompletní rozhodnutí a netřeba čekat na potvrzení.
  Platí pro `renderContinentPick`, `renderCountryPick` i `renderSectionPick` (sdílí stejný `goNext()` vzor).
- **2026-08-13 — `hra.html` je domovská stránka appky; `landing.html` jen přesměruje pryč.**
  `landing.html` zůstává v repu (pro pozdější použití), ale hned na začátku `<head>` má
  `location.replace("hra.html")` — i tlačítko „zpět" v prohlížeči jde po historii okna, ne po odkazech
  appky, takže bez přesměrování šlo na starou stránku dojít i po smazání všech in-app odkazů na ni.
  `location.replace` (ne `.href`) záměrně nepřidává novou položku do historie.
- **2026-08-12 — Dlaždice zemí = ironická VLAJKA, ne ilustrace země; ilustrace zemí se přesouvají k otázkám.**
  `assets/country-{cc}.jpg` (dlaždice výběru země + malé razítko `flagStamp()` u nadpisů) teď nese
  vtipně upravenou **vlajku** — Itálie caprese trikolóra, Švýcarsko kříž z bílé čokolády, Česko pěna
  valící se z modrého klínu, Německo currywurst atd. Důvod: razítko u nadpisu má říkat „která země",
  a to vlajka zvládne na první pohled líp než malovaná scéna; ironické scény zemí (Karlův most, Pisa…)
  se tím uvolnily pro velké obrázky u otázek, kde je na ně místo.
  **Postup:** Gemini vygeneruje **mřížku 2×2 se čtyřmi vlajkami**, ta se rozřeže
  [scripts/split-flag-grid.ps1](scripts/split-flag-grid.ps1). Mřížka **musí být full-bleed** — v promptu
  vynutit „each flag fills its quarter entirely, no gaps, no margin, no borders between panels" a
  **„every gag stays inside the flag's rectangle"** (jinak čáp nebo vodováha přečuhuje ven a nejde
  to čistě rozříznout). Pak stačí `-Exact` = řez přesně na čtvrtiny. Když Gemini přesto nechá kolem
  vlajek papír, je tu záložní režim bez `-Exact` (najde vlajku projekčním profilem a vyřízne kolem
  jejího středu) — je ale vratký a stálo to spoustu kol dolaďování, proto **preferuj full-bleed prompt**.
  Pozn.: `-Codes` bere **jeden řetězec oddělený čárkou** (`"it,ch,es,at"`), protože `powershell -File`
  nepředá pole spolehlivě.
- **2026-08-12 — Dlaždice kontinentů = ironická scéna s JEDNÍM velkým hrdinou; generují se po dvou v pásu 2:1.**
  `assets/cont-{id}.jpg` má stejný recept jako ironické ilustrace zemí (dominanta → vtip na ní →
  max 3 podřízené gagy): Afrika = lev v brýlích, Austrálie = klokan se surfem a koalou v kapse,
  Severní Amerika = obří kelímek, Asie = slon jako přetížená dodávka, Celý svět = glóbus zalepený
  nálepkami. **Ověřená past:** první Asie byla hustý dav lidí, kde vtip (kráva ležící na přechodu)
  ve zmenšené dlaždici zanikl — v promptu proto explicitně žádat „ONE single dominant subject, drawn
  LARGE and close to the viewer… everything else small, faint and subordinate", jinak model udělá
  přeplácanou scénu bez středu. Dva čtverce vedle sebe se vygenerují jako **jeden pás 2:1** a rozříznou
  `split-flag-grid.ps1 -Codes "asia,world" -Exact -Prefix "cont-"`. Když Gemini nechá kolem panelů
  krémový okraj (dělá to často), použij `-Fill 0.93` = z každého panelu vyřízne vycentrovaný čtverec,
  takže scéna vyplní dlaždici a je konzistentní se zbytkem sady.
- **2026-08-12 — 3D glóbus má malovanou akvarelovou texturu a plochý nasvícení.**
  `assets/earth.jpg` už není blue-marble fotomapa, ale akvarelová mapa světa (Gemini dostal původní
  texturu jako přílohu a jen ji **přemaloval** — geografie tím zůstala přesná, což je nutné, protože
  `spinGlobeTo()` natáčí glóbus na souřadnice země a značka „tady jsi" by jinak ukazovala mimo).
  Textura musí zůstat **equirektangulární 2:1** a **vyplňovat celý rám** (levý a pravý okraj = šev
  v Pacifiku; krémový okraj by udělal světlý pruh přes celý glóbus). V [quiz.js](quiz.js) je k tomu
  `shininess: 0`, ambient 0.7 a směrové světlo 0.0 — žádný lesk ani terminátor den/noc, aby glóbus
  vypadal jako namalovaný papírový míč. Původní fotomapa je zazálohovaná jako `assets/earth-bluemarble.jpg`.
- **2026-08-12 — ZAVRŽENO: malovaný „skin" celého UI z Gemini assetů (papírové pozadí + `border-image` rámečky).**
  Zkusilo se nechat Gemini namalovat UI kusy (pozadí, tlačítka, rámečky karet) a naroubovat je do CSS
  přes `border-image`. Výsledek nestál za to a vrátil se zpět; appka drží původní CSS vzhled.
  Předtím padl i pokus nechat Gemini navrhnout celou obrazovku jako mockup — ten jen opatrně obkreslil
  referenci (přidal papír a rožky), protože **Gemini je dobrý na ilustrace a textury, ne na návrh UI**.
  Nevyrobené assety zůstaly ležet v `assets/ui/` a `assets/paper-bg.jpg`; než to zkusíš
  znovu, věz, že tudy cesta nevedla.
  > **Doplněno 2026-08-31:** ty assety už **commitnuté jsou** (hráč přecházel na jiný počítač
  > a chtěl mít u sebe všechno). Nic se tím nemění na tom, že se **nepoužívají** — v žádném
  > CSS ani HTML na ně nevede odkaz a `build-public.js` je do `dist/` nekopíruje. Leží v repu
  > jako materiál k zavrženému pokusu, ne jako součást appky.
- **2026-08-10 — Standard kvality pro `explanation` / `quip_correct` / `quip_wrong`: každá vrstva musí nést jinou informaci, ne opakovat tu samou.**
  Audit všech 1279 otázek ([docs/audit-otazky-kvalita.md](docs/audit-otazky-kvalita.md)) odhalil dva
  provázané problémy: (1) `quip_wrong` je u ~90 % otázek jen suchý přepis odpovědi bez vtipu, ačkoli
  `quip_wrong` mívá naopak nadhled; (2) i tam, kde `quip_correct` vtipné je, často jen jinak napsaně
  opakuje `explanation` — hráč tak čte tu samou myšlenku dvakrát nebo třikrát (odpověď → hláška →
  vysvětlení) místo aby každá vrstva přidala něco nového. Konkrétní příklad z hraní: otázka o italských
  hudebních termínech měla `explanation` = „termíny pocházejí z italštiny, protože skladatelé renesance
  a baroka byli Italové" a `quip_correct` = „orchestr v Japonsku se řídí stejnou italštinou" — jen
  rozvinutí téhož faktu, žádná nová informace ani opravdový vtip.
  **Pravidlo pro KAŽDOU novou i upravovanou otázku:**
  1. `quip_wrong` musí mít nadsázku/ironii/pointu — nikdy jen „Je to X — [fakt navíc]".
  2. `quip_correct`, `quip_wrong` i `explanation` se nesmí navzájem parafrázovat. `explanation` nese
     **fakt navíc**, který není v otázce ani v hlášce; hláška nese **reakci/vtip**, ne další fakt.
  3. Vyhýbat se šabloně „X je jako Y" jako berličce za vtip (appka ji už teď nadužívá).
  4. Hláška se musí vztahovat ke skutečně testovanému faktu otázky, ne k obecnému tématu země
     (audit našel 6 hlášek, co mluvily o něčem jiném, než na co se otázka ptala).
  5. Před uložením zkontrolovat, že appka nemá u stejné země jinou otázku na stejný fakt (audit
     našel duplicity, nejvíc u Kanady — 3× stejný fakt o dvojjazyčnosti).
- **2026-08-09 — Dlaždice „Celý svět" na výběru kontinentu (první dlaždice), vybere rovnou všechny země.**
  `renderContinentPick` v [quiz.js](quiz.js) má novou dlaždici, chová se exkluzivně stejně jako vzor „Vše"
  u výběru témat: klik na ni zruší výběr jednotlivých kontinentů a naopak. Po „Pokračuj" jde rovnou na
  výběr ze všech ~49 zemí najednou, bez nutnosti proklikat kontinenty jeden po druhém — nutné, jakmile appka
  pokryla desítky zemí a proklikávání po jedné přestalo dávat smysl. **Vedlejší bug opraven 2026-08-13
  (commit `0fa9438`):** obdobná dlaždice „Vše" u výběru témat (`renderSectionPick`, proměnná `allTile`)
  se dřív v kódu spočítala, ale nikdy nevložila do `body.innerHTML` — teď je vložená (`${allTile}${secTiles}`)
  a klik na ni funguje stejně exkluzivně jako u kontinentů.
- **2026-08-09 — Dopsány otázky pro všech 49 zemí z Hricka; zbývá doplnit fotky u drtivé většiny otázek.**
  `data/questions/{cc}.json` teď pokrývá každou zemi z `Hricka/data/cards/` (typicky 27 otázek na zemi,
  Rusko 113, hrstka starších zemí jen 9) — celkem 1279 otázek, `npm run validate` hlásí 0 chyb. **Hlavní
  zbývající úkol:** naprostá většina otázek nemá vlastní hero fotku `img/{otázka.id}.jpg` (jen `image_prompt`
  jako zadání pro budoucí generování) — appka bez ní spadne na fallback s razítkem země (`.qz-pic-broken`).
  Skript [scripts/copy-question-photos.js](scripts/copy-question-photos.js) zatím doplnil 132 fotek jen pro
  6 zemí (ca, es, kp, pl, ru, sk), kde Hricka měla u `source_card` reálnou fotku ke zkopírování; pro zbytek
  zemí je potřeba fotky buď nechat vygenerovat (jinak než postup pro dlaždice v sekci Ilustrace níže — ten je
  pro malované ilustrace, ne fotorealistické karty), nebo je dohledat/importovat odjinud.
- **2026-08-01 — U hráčů v párty hře se pásmo (děti/dospělí) volí přímo, věk se nezadává.**
  Číselný vstup věku (`.qz-page-in`, funkce `ageBand()`) je pryč — appka věk stejně nikde
  nepoužívala k ničemu jinému než k odvození binárního pásma pro tón hlášek (`quip_wrong.deti`
  vs. `.dospeli`), takže to bylo zbytečné klikání navíc, hlavně pro dospělé. Nahradily to dvě
  přepínací dlaždice `.qz-bandbtn` (děti/dospělí) v řádku hráče — stejný vzor, jaký má odjakživa
  sólo hra (`renderStart`, `.qz-chip[data-band]`). Nikdy věk nevracej, jen sjednoť s tímhle vzorem.
  Řádek hráče dřív nesl i výběr strany stolu (šipky pro natočení obrazovky) — ten byl odstraněný
  úplně (nešlo pochopit, co dělá, bez najetí myší); natočení k hráči teď funguje jen z výchozího
  střídavého přiřazení stran (`SIDES[i%SIDES.length]`) a z ručního poklepu na avatara za hry.

- **2026-07-31 — Jediný typ otázky je `"choice"` (výběr ze 4); `"estimate"` (číselný odhad) je zrušený.**
  Odhadovací UI (`.qz-est`, vstupní pole, `submitEstimate()`) je z appky pryč — nikdy do appky nepatřilo
  z rozhodnutí, ne z lenosti, takže ho nevracej. Poslední otázka, co ho používala (`ru-q-bajkal-hloubka`),
  je teď `choice` se 3 číselnými distraktory. `scripts/validate-data.js` typ `"choice"` vynucuje.
- **2026-07-31 — Tlačítko „Více o…" musí být u KAŽDÉ odpovědi, s tématem v 6. pádu.**
  Popisek se skládá z pole **`about`** u otázky (6. pád, např. `"Bajkalu"`, `"časových pásmech Ruska"`) —
  česky se pád odvodit nedá (`Volha → o Volze`, `Elbrus → o Elbrusu`), proto je v datech, ne v kódu.
  **Každá nová otázka musí `about` mít**; bez něj naskočí neurčité „Více o tom".
  Tlačítko se zobrazuje vždy, i když otázka nemá `source_card` — pak se karta složí z otázky samotné
  (`openMore()`: fotka `img/{id}.jpg` + odpověď jako nadpis, **bez textu**). Nikdy ho neschovávej podle
  dostupnosti karty. **Nikdy do téhle náhradní karty nedávej `q.explanation`** — to vysvětlení je vidět
  hned pod odpovědí (`.qz-expl`), takže by se jen zdvojilo; karty z Glóbu naproti tomu nesou vlastní
  `fact`, jiný text než `explanation`, a ten se zobrazit má.
  Obě tlačítka v patičce (`.qz-fbtns`) jsou stejně široká — proto má i `.qz-next` průhledný rámeček
  1,5 px a obě mají `min-width: 0`, jinak by se lišila o šířku rámečku a delšího textu.
  > **Opraveno 2026-08-31 — věta „tlačítko se zobrazuje vždy, nikdy ho neschovávej" už NEPLATÍ
  > a nevracej ji.** Tehdejší náhradní karta byla fotka + odpověď bez textu, takže u otázky bez
  > fotky (tenkrát skoro všechny) otevřela **prázdný rámeček**. Od 2026-08-13 karta fotku nemá
  > vůbec a od zavedení `more_fact` (2026-08-24) se tlačítko vykreslí tehdy, když je z čeho kartu
  > postavit: `q.source_card || q.more_fact` ([quiz.js](quiz.js), `frowHtml`). **41 % otázek nemá
  > ani jedno, takže u nich tlačítko chybí — to je dnes správně, ne chyba.** Otevřený dluh není
  > v kódu, ale v obsahu: dopsat těm otázkám `more_fact`. Zbytek zápisu (pole `about`, zákaz
  > `explanation` v náhradní kartě, stejná šířka tlačítek) platí beze změny.
- **2026-07-31 — Hrací obrazovka je od 900 px dvousloupcová: text vlevo, okno (glóbus → fotka) vpravo.**
  Každá otázka má mít vlastní fotku `img/{id}.jpg` (16:9, fotorealistická, ~1200 px na šířku, JPG q84;
  zadání je v poli `image_prompt` u otázky). Fotky **nejsou ve vysokém rozlišení**, proto dostávají jen
  ~polovinu šířky — na celou šířku byly měkké. Rám `.qz-picframe` drží `aspect-ratio: 16/9` (= poměr fotek),
  takže se nic neořezává; `object-position: 50% 38%` je jen pojistka pro fotku, co 16:9 není.
  Rám je **jedno okno**: u otázky v něm žije glóbus (fotka schovaná — spoiler), u odpovědi se fotka
  odhalí (`.revealed`), dojede zblízka a glóbus se vyfadeuje — layout se přitom ani nehne.
  **Fotka nemá žádný popisek** — zemi a téma říká řádek `.qz-meta` nad otázkou, takže cokoli
  v rohu snímku je jen duplicita (dřív se tam překrývaly „obrázek k otázce · Rusko" a rohový
  glóbus se stejným textem; pak i štítek `.qz-piccap`, taky odstraněn). Nedávej to tam znovu.
  V užším sloupci jsou odpovědi 2×2 a `<small>` v dlaždici je u odpovědi štítek nad textem
  („SPRÁVNĚ", „TVŮJ TIP") — do kolečka pro písmeno A–D se celé slovo nevejde.
  Pod 900 px se vše vrací do jednoho sloupce (fotka pod textem).
  Dokud otázka fotku nemá, naskočí fallback s razítkem země (`.qz-pic-broken`).
- **2026-07-27 — Textura 3D glóbu je bundlovaná lokálně (`assets/earth.jpg`), ne z CDN.**
  Konstanta `EARTH_TEX` v [quiz.js](quiz.js) míří na `assets/earth.jpg` (blue-marble z three-globe,
  zmenšeno na 1024×512, ~88 kB). Důvod: appka je offline-only, glóbus je u otázky velký „hrdina" —
  s CDN texturou by offline zůstal prázdný. **Nevracej CDN URL.** Přegenerování: stáhni originál
  (`cdn.jsdelivr.net/npm/three-globe/example/img/earth-blue-marble.jpg`) a zmenši (System.Drawing).
- **2026-07-23 — Žádná emoji v UI hry; místo nich vlastní SVG ikony + razítka.**
  Emoji v HUDu/obrazovkách jsou nahrazena malými SVG ikonami v paletě (konstanty `ICO_*` v [quiz.js](quiz.js)).
  Vlajky zemí = malé „razítko" z ilustrace země (`flagStamp()`, obrázek `assets/country-{cc}.jpg`) —
  vlajková emoji se na Windows zobrazovala jako „RU". Výběrové dlaždice = velké ilustrace (viz níže).
  **Záměrně ponecháno:** hvězdičky obtížnosti `★` (hodnocení, ne emoji) a typografické ovládací
  glyfy `×` / `✕` / `→` / `←`. Nová ikona → přidej `ICO_*` konstantu, ne emoji.
- **2026-07-23 — Ilustrace přes pollinations.ai, bez `model` parametru.**
  Malované ilustrace (dlaždice, loga, ikony) se generují přes pollinations.ai a bakají do `assets/`.
  Postup a časté pasti viz sekce **Ilustrace** níže. Důvod: appka běží offline, žádná runtime AI.
- **2026-07-23 — Výběrové dlaždice = ilustrace, ne emoji.**
  Kontinenty/země/sekce v kvízu zobrazují ilustraci ve stylu rozcestníku; emoji je jen fallback.
- **(konvence od založení) — Appka je soběstačná: žádná runtime volání AI ani externích API.**
  Vše (obrázky, data) je součástí repa. **Tohle je jádro konvence a platí beze změny.**
  > **Historie a upřesnění, ať se to nepřečte špatně:** konvence se roky psala jako
  > „appka je offline-only", což svádělo k dojmu, že běží bez internetu. **Nikdy neběžela** —
  > appka nemá service worker ani manifest (ověřeno 2026-08-28), takže v prohlížeči vždycky
  > potřebovala server. „Offline" tu odjakživa znamenalo *soběstačná*, ne *bez připojení*.
  > **Zúženo 2026-08-24:** přibyl online režim, který připojení vyžaduje otevřeně.
  > **Doplněno 2026-08-28:** appka smí vyžadovat připojení i v sólu — padlo kvůli ilustracím
  > k otázkám, kde se nechtěla škrtat kvalita (viz zápis nahoře). Soběstačnost tím netrpí:
  > obrázky pořád leží v repu, jen se stahují z nasazení místo z disku.
- **(konvence od založení) — Karty jsou read-only kopie z Glóbu.**
  `data/cards/{cc}.json` je kopie z projektu Glóbus (repo `Hricka`); kanonická verze žije tam,
  sem se kopíruje ručně. Kvíz karty jen čte.

---

## Ilustrace (dlaždice, loga, ikony) — JAK SE TVOŘÍ

Všechny malované ilustrace v `assets/` se generují jednorázově přes **pollinations.ai**
a ukládají do `assets/` jako `.jpg`. Žádný API klíč, žádné přihlášení, žádné runtime volání.

### Nejdůležitější pravidlo (jinak se to znovu luští)
- URL **NESMÍ obsahovat `model=...`**. Parametr `model=sana` (starý default) dnes vrací
  **pevný placeholder** (pořád stejná „elfka") a prompt ignoruje. `model=flux/turbo` prompt taky ignoruje.
  **Bez parametru `model`** se prompt ctí a vyjde tlumený „cestovní deník" styl, který sedí k appce.
- Recept URL: `https://image.pollinations.ai/prompt/{urlencoded_prompt}?width=512&height=512&nologo=true&seed=N`
- `seed` zamyká výsledek (stejný seed = stejný obrázek → dá se opakovat/porovnávat varianty).

### Styl (paleta „cestovního deníku" celé appky)
Za motiv se připojuje styl-suffix:
```
, painterly textured watercolor gouache illustration, aged vintage travel journal,
muted desaturated ochre cream and soft teal palette, weathered plaster texture background,
warm cozy, single centered subject, minimal simple, no text, no words, no letters, no border
```
Zásady: **jeden jednoduchý vycentrovaný motiv** (ne přeplácaná scéna), tlumené/vybledlé barvy,
`no text, no words, no letters` (modely rády vpisují nesmyslná písmena), krémovo-petrolejová paleta.
Původní recept každé staré ilustrace je zapsaný v jejím **EXIF** (pole `prompt`) — dá se přečíst a použít jako vzor.

### Generátor
[scripts/gen-illustrations.ps1](scripts/gen-illustrations.ps1) — mapa `soubor → {motiv, seed}` pro dlaždice
kontinentů/zemí/sekcí. Spuštění:
```powershell
powershell -File scripts/gen-illustrations.ps1                       # jen chybějící
powershell -File scripts/gen-illustrations.ps1 -Only cont-asia -Force # přegenerovat jednu (uprav seed v souboru)
powershell -File scripts/gen-illustrations.ps1 -Force                 # přegenerovat vše
```
Po vygenerování obrázek **vždy zkontroluj** (Read tool ho zobrazí); když nesedí, změň `seed` a přegeneruj.

### Hledání seedu, který drží styl (ověřeno 2026-08-09)
Styl **není dán jen promptem** — pipeline je plně deterministická (stejný prompt+seed = bajt po bajtu
stejný obrázek, ověřeno na `cont-europe` seed 6), takže vzhled určuje **dvojice (motiv, seed)**.
Většina seedů vrátí malbu s bílým lemem/vinětou; správný „cestovní deník" je **full-bleed** —
zvětralý papír vyplňuje celý čtverec bez okrajů.
- **Nefunguje:** `image=<url>` (reference na hotovou ilustraci) — jediný dostupný model je `sana`
  (`https://image.pollinations.ai/models` vrací `["sana"]`) a parametr `image` ignoruje; výsledek
  je identický jako bez něj. Img2img/style-transfer tedy není k dispozici.
- **Nefunguje:** dopisovat do motivu stylové pokyny („flat storybook", „full bleed, no white margin“) —
  perou se se styl-suffixem a výsledek je horší. Motiv nechej krátký a generický
  („a single X…“), styl řeší výhradně suffix.
- **Funguje:** projet víc seedů a vybrat podle **statistiky okrajů** — vzorkuj vnější rámeček pixelů
  a spočítej průměrný jas a rozptyl. Referenční ilustrace: jas ~180–205, rozptyl ~16–36
  (`country-pl` 182/34, `country-sk` 180/36, `cont-europe` 193/21). Kandidát s jasem >210 má bílý lem,
  s rozptylem <15 hladkou vinětu — oba zahoď. Ušetří to prohlížení každé varianty zvlášť.
- Pozor na motiv: slovo **„palace" dává interiéry**, konkrétní pojmenovaná památka („st stephens cathedral“)
  svádí model k fotorealistické scéně s perspektivou. Držet se vzoru ostatních dlaždic: `castle`, `temple`,
  `tree` apod.

### Dorovnání stylu po generování — [scripts/age-illustration.ps1](scripts/age-illustration.ps1)
**Pollinations dnes maluje jinak než v době vzniku původní sady** (`cont-*`, `country-pl`, `country-sk`):
nové kresby jsou čistší a airbrushové, chybí jim zvětralý papír a tlumená paleta. Ověřeno tak, že
i **přesný prompt `cont-europe` s jinými seedy** (11, 14, 21) vyšel v novém stylu — kdyby šlo jen o seed,
rukopis by držel a měnila by se pouze kompozice. Staré obrázky se reprodukují bajt po bajtu jen proto,
že identická žádost vrátí identický (nacachovaný) výsledek. **Původní rukopis už z téhle služby nevytáhneš.**

Řešení: novou ilustraci po vygenerování „zestárnout" podle referenční dlaždice —
skript přenese barevnou statistiku (průměr + rozptyl po kanálech), podklad (skvrny, vinětaci)
a zrno papíru. Referenci nejdřív rozmaže, takže z ní neprosvítají tvary budov.
```powershell
powershell -File scripts/gen-illustrations.ps1 -Only country-at -Force   # 1) vygeneruj
powershell -File scripts/age-illustration.ps1 -In assets/country-at.jpg  # 2) dorovnej styl
```
Parametry: `-Ref` (výchozí `assets/country-pl.jpg`), `-Texture` (síla podkladu, 0.45),
`-Grain` (síla zrna, 0.60), `-GrainClip` (strop zrna, 8.0 — **vyšší hodnota = z reference prosvítají
cizí tvary**, protože zrno pak nese i hrany budov). Kontrola: celkový jas má vyjít ~160–166
jako u `country-pl` (166) a `country-sk` (160).

**Past PowerShellu, na kterou skript doplatil:** proměnná pro načtené kanály se **nesmí** jmenovat `$ref` —
koliduje s parametrem `[string]$Ref` a PowerShell pole tiše zkonvertuje na řetězec (pak se indexuje
po znacích, ne po pixelech, a výsledkem je jednolitá barevná plocha). Stejně tak `@(pole, pole)`
pole rozbalí a `return $pole` je rozbalí při návratu — plnit po indexech a vracet `,$pole`.

### Ilustrace z Gemini (dnes preferovaná cesta)
Dorovnání stylu skriptem výše se k původní sadě blíží, ale rukopis úplně netrefí. **Lepší výsledek
dává vygenerovat ilustraci v Gemini** a jen ji doformátovat — tak vzniklo `country-ch.jpg` (Švýcarsko).
Uživatel obrázek vygeneruje a stáhne (`D:\weigle\stažené soubory\Gemini_Generated_Image_*.png`,
typicky 1024×1024 PNG); převod na formát dlaždic:
```powershell
# 1024x1024 PNG -> 512x512 JPG q88 do assets/country-{cc}.jpg  (System.Drawing, HighQualityBicubic)
```
Pozn.: uživatelské složky jsou přesměrované na disk **D:** (`D:\weigle\stažené soubory`, `D:\weigle\plocha`),
`$env:USERPROFILE\Downloads` neexistuje — cesty se dají zjistit z
`HKCU:\Software\Microsoft\Windows\CurrentVersion\Explorer\Shell Folders`.

**Gemini i přes zákaz v promptu často přidá tenký lem/rámeček kolem scény** — řeší
[scripts/crop-gemini-frame.ps1](scripts/crop-gemini-frame.ps1) (rovnou volitelně místo ručního System.Drawing
kroku výše):
```powershell
powershell -File scripts/crop-gemini-frame.ps1 -In "D:\weigle\stažené soubory\Gemini_....png" -Out assets/country-cz.jpg
```
Ořezává **rovnoměrně** o pevné procento (`-Margin`, default 3 %) ze všech čtyř stran — ne hledáním
„nejtmavší linky" u kraje. To se totiž vyzkoušelo první a selhalo na Praze: nejtmavší řádek v horním
pásu obrázku byla silueta hradu na kopci, ne skutečný rámeček, takže se uřízla i katedrála. Rovnoměrný
ořez je hloupější, ale spolehlivý. Když lem po 3 % pořád zbývá, zvyš `-Margin` (např. 0.05) a spusť znovu.

### Recept na ironickou ilustraci země (ověřeno na USA, Německu, Česku)
Zadání znělo „vtipný až ironický" obrázek. **Osvědčená struktura promptu — dodržet všechny čtyři body:**

1. **Jedna ikonická dominanta** země (nezaměnitelná stavba/symbol) — dá obrázku střed a rozpoznatelnost.
2. **Hlavní vtip sedí PŘÍMO na té dominantě** — je čitelný na první pohled i ve zmenšené dlaždici.
   USA: socha Svobody drží místo pochodně kelímek s brčkem. Německo: kvadriga na Braniborské bráně
   zastavila v poklusu a čeká na červeného panáčka. Česko: barokní sochy na Karlově mostě odložily
   kříže a všechny si připíjejí půllitry.
3. **Max. 3 vedlejší gagy**, výslovně označené jako „smaller and subordinate" — dokreslí atmosféru,
   ale nesmí konkurovat hrdinovi.
4. **Jedna scéna, jedna perspektiva** — v promptu napsat „one single continuous scene with one clear
   focal point", plus stylový odstavec o papíru (viz výše) a `Warm, affectionate irony, not cynical.`

**Proč to takhle:** první pokus o Německo měl šest rovnocenných gagů (chodec, popelnice, korbel,
posuvné měřítko, hodinky, židle) bez hlavního motivu — model z toho udělal koláž oddělených vinětek,
kde nic nevyniklo. Přidání věty „jedna scéna, ne vinětky" to slepilo dohromady, ale skutečná příčina
byla jinde: **chyběl střed**. Jakmile dominanta dostala vtip na sebe a zbytek se explicitně podřídil,
vyšlo to napoprvé. Nikdy tedy nedávej víc rovnocenných vtipů vedle sebe.

### Dlaždice se kreslí na 96–132 px. Rozdělená kompozice tam nefunguje. (2026-08-31)
Zaplaceno třemi pokusy o novou dlaždici `mode-online.jpg`. Obě zamítnuté varianty byly samy
o sobě v pořádku a v plné velikosti hezké — v dlaždici ale nečitelné, protože **rozdělovaly
pozornost mezi dvě stejně důležitá místa**:
- **dva pokoje vedle sebe** (hráč u nás × soupeř na druhé straně světa, den vs. noc) — dva středy,
  ve zmenšenině šmouha;
- **glóbus s hráčem nahoře a druhým vzhůru nohama pod ním** — hráč to shrnul „z toho bolí hlava";
  převrácená půlka nutí mozek obrázek luštit, což je u dlaždice, na kterou se kouká půl vteřiny,
  ta nejhorší možná vlastnost.

**Pravidlo:** dlaždice musí jít popsat jednou větou, která má JEDEN podmět („člověk u stolu
a kolem něj parta lidí"). Bod 4 receptu výš („one single continuous scene with one clear focal
point") to říká taky, ale nestačí ho napsat do promptu — musí platit i o nápadu samotném.
Symetrie (dva pokoje, dva póly, dvě půlky) tenhle test neprojde nikdy, ať je prompt jakkoli
poctivý. Před generováním se zeptej: **co z toho zbude ve 100 px?**

**Nálada patří do promptu stejně výslovně jako kompozice.** Verze se dvěma pokoji vyšla
melancholicky — dva shrbení lidé ve studeném modrém světle — protože prompt říkal „hunched",
„deep night", „ve dvě ráno v pyžamu". Model náladu bere doslova. Když má být dlaždice veselá,
musí tam stát `cheerful and playful`, teplé světlo v celé scéně a velká gesta; a i poražený
se musí smát, jinak appka vypadá, že se v ní prohrává smutně.

### Napojení v kódu
Dlaždice ([quiz.js](quiz.js), fce `tileHtml`) načítají `assets/{cont|country|section}-*.jpg`
s **emoji fallbackem** (`onerror`). Chybějící obrázek tedy hru nerozbije — spadne zpět na emoji.
Názvy: kontinenty `cont-{id}.jpg`, země `country-{cc}.jpg`, sekce `section-{slug}.jpg`
(slugy v `SECTION_SLUG`), „Vše" = `section-vse.jpg`.

### Pozn.
Fotky ke kartám v `img/` (Polsko/Slovensko) vznikly jinak — přes **Gemini**, pak ořez bílých okrajů
a import přes [scripts/import-images.js](scripts/import-images.js).
