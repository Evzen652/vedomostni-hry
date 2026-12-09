KONTEXT: Repo D:\weigle\dokumenty\GitHub\vedomostni-hry — Cestokvíz, živý vědomostní kvíz (statická appka + Cloudflare Pages Functions). Připravujeme vícejazyčnost: cs (zdroj), sk, pl, de, en, es. Přečti si:
  - D:\weigle\dokumenty\GitHub\vedomostni-hry\i18n.js  (API: T(cs, params), N(n, a, b, c, params), ZKJazyk.zeme(cc, cesky), ZKJazyk.locale(), ZKJazyk.pasmo(), ZKJazyk.jazyk(), ZKJazyk.dostupne(), ZKJazyk.zvol(l), ZKJazyk.nastavDostupne(seznam), ZKJazyk.nazev(l))
  - docs/vicejazycnost.md (návrh)
  - CLAUDE.md jen sekce nahoře (konvence: žádný text nezačíná malým písmenem; malované šipky handArrowSvg; nesahat na vzhled).
KLÍČEM PŘEKLADU JE ČESKÝ TEXT. V češtině se NESMÍ změnit nic viditelného — T() česky vrací vstup beze změny.

PRAVIDLA OBALOVÁNÍ:
1. Každý text, který uvidí hráč (HTML šablony, textContent, title, aria-label, placeholder, alt, hlášky say(), texty na canvasu karty), obal do T("…"). Komentáře, console, klíče localStorage, CSS třídy, URL NEOBALOVAT.
2. Obaluj CELÉ VĚTY/FRÁZE, ne útržky. Věta skládaná z kusů a proměnných → jedna šablona s {pojmenovanými} parametry: "Za " + d + " dní" → N(d, "Za {n} den", "Za {n} dny", "Za {n} dní"); "Ahoj, " + jmeno + "!" → T("Ahoj, {jmeno}!", {jmeno: esc(jmeno)}). Překladatel musí v jiném jazyce smět slova přeházet.
3. plur(n, a, b, c) → N(n, …) se zahrnutou okolní frází tam, kde to jde (s {n} uvnitř).
4. HTML uvnitř T je dovolené, ale co nejméně (<b>{n}</b> uvnitř šablony je OK). Nikdy do T nedávej proměnné hodnoty přímo (jen přes {param}).
5. Datum/čas: Intl formátovače se musí tvořit PŘI VOLÁNÍ s ZKJazyk.locale() a timeZone: ZKJazyk.pasmo() (undefined = místní čas hráče) — ne jednou při načtení. Čeština zůstává beze změny (vCas „ve/v“ jen pro cs; pro ostatní T("ve {cas}", {cas})). Názvy dnů v češtině (DNY v 4. pádě atd.) jen pro cs; pro ostatní jazyky odvoď z Intl (weekday:"long") nebo celé fráze přes T.
6. Čísla: toLocaleString("cs-CZ") → toLocaleString(ZKJazyk.locale()).
7. Názvy zemí z dat (q.country, country) zobrazuj přes ZKJazyk.zeme(cc, cesky). Názvy sekcí (section) přes T(section).
8. Když ZKJazyk chybí (nemělo by), kód nesmí spadnout: na začátku souboru si definuj lokální `var T = window.T || function(s,p){…}` a `N` obdobně — NEBO prostě spoléhej, že i18n.js je v hra.html načtený dřív (je). Zvol druhé, ale v testu (scripts/test-offline.js) může být potřeba T/N do vm kontextu doplnit — když test vytahuje funkce z tvého souboru do vm, doplň mu tam T/N z i18n.js.
9. Po úpravě: `node --check <soubor>`, `npm run test:offline` musí projít. Test kontroluje mnoho doslovných řetězců v kódu (např. hlášky, pravidla). Když kontrola padá jen proto, že se text změnil na šablonu ({n}), uprav KONTROLU tak, aby hlídala totéž (záměr testu zachovat, ne smazat). Nesmíš oslabit kontrolu, která hlídá něco jiného.
10. NEPŘEKLÁDEJ do jiných jazyků — jen obalíš. Slovníky dělá někdo jiný.
11. Soubor má CRLF konce řádků? Zachovej, jaké tam jsou (ověř `grep -c $'\r' soubor` před a po).
12. Nedělej git commit.
Na konci odpověz stručně (max 15 řádků): co je obaleno, co VĚDOMĚ ne (a proč), kolik volání T/N, výsledek test:offline.
