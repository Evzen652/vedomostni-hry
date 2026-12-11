# Cestokvíz ve více jazycích (2026-12-09)

Zadání hráče: *„připrav kvíz tak, aby byl hratelný i ve slovenštině, polštině, němčině,
angličtině a španělštině. Nenasazuj ho zatím na ostrý web. Udělej kontrolu jazykové správnosti
i to, že vtipy zůstávají funny. Vymysli, jak to udělat i pro cizí země, abysme hráli všichni.“*

Jazyky: `cs` (zdroj), `sk`, `pl`, `de`, `en`, `es`.

## Stav práce

> Tuhle sekci aktualizuj po každém kroku — podle ní se pokračuje po přerušení.

1. [x] Pilotní výběr otázek: `data/i18n/pilot.json` (200 kvíz + 100 rychlá hra), skript
   `scripts/i18n/vyber-pilot.js`.
2. [x] Zdrojové dávky pro překladatele: `data/i18n/_zdroj/d1–d6.json` (`scripts/i18n/zdroj.js`).
3. [x] Překlad otázek (agenti, 15 kusů: jazyk × 2 dávky): `data/i18n/_casti/{lang}-{davka}.json`.
   Zadání překladatele: `scripts/i18n/zadani-prekladatele.md`. Chybějící část = pustit znovu.
   Paralelně: obalení textů v `kviz.js` a v rychlé hře v `quiz.js` do `T()`/`N()` (`i18n.js`).
   Hotovo bez agentů: `functions/_lib/jazyky.js`, migrace, `npm run test:jazyky`,
   skripty `sluc.js`, `sync-d1.js`, `rychla.js`, `klice.js`.
4. [ ] Sloučení do `data/i18n/{lang}.json` (`scripts/i18n/sluc.js`) + kontrola struktury.
5. [ ] Recenze rodilým mluvčím (agenti): gramatika + jestli vtip funguje; opravy rovnou do
   `data/i18n/{lang}.json`, zpráva do `docs/i18n-recenze/{lang}.md`.
6. [ ] Server: tabulka `question_i18n`, `?lang=` u otázky/odhalení/karty, výběr otázek
   mezinárodního večera, přepínač `KVIZ_JAZYKY`.
7. [ ] Klient: `i18n.js` (slovníky UI), přepínač jazyka, časy a data podle jazyka.
8. [ ] Rychlá hra v cizím jazyce (`data/rychla-hra.{lang}.json`).
9. [ ] Ověření v prohlížeči (zkušební večer v každém jazyce), testy, zápis do CLAUDE.md.

**NENASAZOVAT.** Produkce bez proměnné `KVIZ_JAZYKY` běží česky přesně jako dnes.

## Návrh: jeden večer pro všechny

- **Jeden společný večer, jedno pořadí.** Každý hráč vidí TYTÉŽ otázky ve stejném pořadí
  a se stejným zamícháním odpovědí, jen ve svém jazyce. Server vyhodnocuje index odpovědi,
  takže jazyk na body vliv nemá. Pořadí, přestávky i vyhlášení jsou společné — Slovák
  může porazit Španěla.
- **Otázky mezinárodního večera musí existovat ve VŠECH zapnutých jazycích.** Výběr
  (`vyberOtazky`) bere při zapnuté vícejazyčnosti jen plně přeložené otázky. Jinak by
  jeden hráč dostal otázku v jiném jazyce než ostatní.
- **Jazyk si volí hráč** (vlajky nahoře na úvodu), výchozí podle `navigator.language`,
  pamatuje se v `localStorage` (`kz_jazyk`). Odkaz může nést `?lang=de` (reklama v Německu).
- **Čas večera je jeden: 20:00 pražského času.** Zobrazuje se v místním čase hráče
  (Londýn 19:00, Lisabon 19:00). Pro Evropu sedí; pro Ameriku ne — kdyby přišli hráči
  z Latinské Ameriky, je to důvod pro druhý, „atlantický“ termín (např. sobota 20:00 v Madridu
  = 15:00 v Buenos Aires). Do té doby jeden termín, ať se lidé nerozptýlí.
- **Férovost obsahu:** fond je o 55 zemích, ne o Česku — pilot má Česka jen 4 z 200 a vyřazuje
  „Jazyk & slova“. Otázky o vlastní zemi hráče jsou pro něj snazší; to platí pro všechny stejně
  a do 40 otázek padne na jednu zemi průměrně necelá jedna.
- **Překlad je transkreace, ne doslovný převod.** Fakta se nemění nikdy; vtip se smí
  přestavět, když doslovný překlad nefunguje (slovní hříčka, česká reálie).

## Pravidla pro překladatele (platí pro agenty i lidi)

1. **Fakta beze změny.** Čísla, jména, letopočty, co je správně a co špatně.
2. **`distractors` drží POŘADÍ.** Index 0 v překladu = index 0 v originále. Server míchá
   podle indexů, jiné pořadí = jiná správná odpověď u různých jazyků.
3. **Odpověď nesmí být prozrazená zadáním** ani v novém jazyce (např. „Which German city…“
   s odpovědí, která je jediné německé město v nabídce).
4. **Délky:** správná odpověď nesmí výrazně vyčnívat délkou nad distraktory (pravidlo fondu).
5. **Vtip musí fungovat v cílovém jazyce.** Česká slovní hříčka, česká reálie („jako na
   úřadě v Horní Dolní“) → nahradit ekvivalentem, který zná rodilý mluvčí. Tón zůstává:
   laskavá ironie, ne cynismus.
6. **Hlášky jsou bez rodu hráče** tam, kde to jazyk rozlišuje (sk, pl: žádné „uhádol si /
   zgadłeś“; použít neosobní tvary nebo přítomný čas). Němčina, angličtina, španělština:
   tykání (`du`, `you`, `tú`). Španělština neutrální (srozumitelná ve Španělsku i Latinské
   Americe), bez lokálního slangu; hráč je vždy jeden, takže `tú`, ne `vosotros`.
7. **`about`** = to, co se doplní za „Více o…“ v daném jazyce, ve správném tvaru:
   sk „Viac o **Bajkale**“ (lokál), pl „Więcej o **Bajkale**“ (miejscownik),
   de „Mehr über **den Baikalsee**“ (Akkusativ, se členem), en „More about **Lake Baikal**“,
   es „Más sobre **el lago Baikal**“.
8. **Typografie jazyka:** de „…“ (dolní a horní), pl „…”, sk „…“, en “…”, es «…» nebo “…”.
   Pomlčka –, výpustka ….
9. **Nepřeložitelné vyřadit**, ne ohýbat: `{"vyrazeno": "důvod"}`.
10. **Žádný text nezačíná malým písmenem** (pravidlo appky).

## Chyby v ČESKÉM zdroji, které našli překladatelé — OPRAVENO 9. 12.

Opraveno v `data/questions` (43 otázek, včetně nálezů ze zpráv recenzí). U Dacie se upravila i otázka
v překladech. Na produkci to dorazí s `db:sync --remote`. Seznam zůstává jako záznam:

- `ph-q-spanelsko`: hláška říká 313 let španělské vlády, 1565–1898 je 333.
- `dk-a-panenske-ostrovy`: quip_wrong jmenuje Bahamy a Kajmany, které mezi možnostmi nejsou
  (možnosti: Portoriko, Havaj, Aleuty).
- `ru-q-sssr`: quip_wrong je zmatený, přepsat.
- `sk-a-valka-usa`: vysvětlení „Pittsburgh podepsal“ — dohodu podepsali v Pittsburghu.
- `gb-q-scones`: quip_wrong zmiňuje Wiltshire mimo kontext možností.
- `ru-q-balalajka`: quip_wrong je zmatený.
- `de-a-bismarck`: quip_wrong zmiňuje školní docházku, která mezi možnostmi není.
- `ie-t-newfoundland`: quip_wrong jmenuje Québec a Ontario místo skutečných možností
  (Britská Kolumbie, Severozápadní teritoria, Saskatchewan).
- `cz-q-mahler-kaliste-rodiste`: quip_wrong tvrdí, že Mahler v těch městečkách později dirigoval.
- `dk-a-niels-bohr`: radioaktivitu objevil Becquerel (a Curieovi), ne jen Curieovi.
- `es-q-cervantes`: Cervantes nepřišel o levou ruku, ale o její hybnost.
- `za-q-apartheid`: otázka „Kdy skončil…“, ale odpovědi popisují JAK (přeformulovat na „Jak skončil…“).
- `nz-a-zeme-valky`: závorka „(Land Wars)“ v odpovědi ji délkou prozrazuje.
- `es-a-cizinci`, `es-t-siesta`: pole `about` bez diakritiky („spanelske historii“).
- `in-q-republika`: hláška s rodem („cos zvolil“).
- `fj-t-rotuma`: quip_wrong zmiňuje Atlantik, který mezi možnostmi není.
- `pk-q-vznik`: hláška „o měsíc dřív“ — 14. srpen je o měsíc PO 4. červenci. Hlášky s rodem („sis věřil“).
- Sputnik (`ru.json`): hláška přirovnává družici k „pláži“ — mělo být „plážový míč“.
- `vn-q-pho`: quip_wrong zmiňuje koloniální úřady, které mezi možnostmi nejsou.
- Sporná fakta k ověření: `es-a-korida` (býk „vidí černobíle“ — skot rozlišuje některé barvy,
  jen ne červenou), `sk-t-tokaj` (zápis Tokaje do UNESCO se slovenskou částí — UNESCO zapsalo
  jen maďarskou Tokajskou vinařskou oblast).
- mehendi (`in-…`): quip_wrong zmiňuje jízdu na koni, která mezi možnostmi není.
- Cannes: zdroj tvrdí vznik 1946 jako reakce na Benátky — festival se zakládal už 1939.
- Madaraka Day (`ke-…`): quip_wrong zmiňuje podpis ústavy mimo možnosti.
- Odpověď prozrazená zadáním už v češtině: Termopyly („filmem 300“), portské (`pt-t-vinho-porto`).
- `cz-q-josef`: more_fact „Toleranční patent o rok dřív“ — oba patenty jsou z roku 1781.
- `it-a-karantena`: „jako první na světě“, ale vysvětlení samo uvádí dřívější Ragusu (Dubrovník).

## STAV K 9. 12. — HOTOVO (lokálně, NENASAZENO)

- 300 otázek přeložených do sk/pl/de/en/es, zrecenzovaných rodilými mluvčími (zprávy v `docs/i18n-recenze/`:
  jazyk 9/10 všude, vtipy 7/10), sloučených (`npm run i18n:sluc`, odstraní i zdvojený verdikt — 269 hlášek
  začínalo „Correct.“/„Richtig.“ hned za verdiktem „Correct!“), v lokální D1 (`npm run db:preklady`).
- UI: 273 klíčů ve všech pěti jazycích (`npm run i18n:klice` = 0 chybí), hlášky hostitele `data/fondy.{lang}.json`,
  rychlá hra `data/rychla-hra.{lang}.json` (100 otázek).
- Ověřeno v prohlížeči: zkušební večer (2 kola × 3) v angličtině a němčině — úvod, čekárna, otázka, odhalení,
  vyhlášení, karta; rychlá hra ve španělštině; čeština beze změny. Testy: test:offline 1086, test:jazyky 13.
- ZBÝVÁ před nasazením: rozhodnutí hráče, lidská kontrola sporných míst
  ze zpráv recenzí, přeložit víc otázek (200 kvízových = 5 večerů), chybové hlášky serveru jsou česky,
  úvodní bublina „Vítej, cestovateli! Chystám ti mapu…“ je při načítání krátce česky.
  Při nasazení: migrace `2026-12-09-preklady.sql` --remote, nahrát `data/d1-preklady.sql` --remote,
  nastavit `KVIZ_JAZYKY` v Cloudflare, teprve pak `npm run deploy`. Večer založený před zapnutím jazyků je česky.
- **164 českých hlášek `quip_correct` začíná „Správně“** hned za tučným verdiktem „Správně!“ (zdvojení, stejné jako u en/de).
