Jsi RODILÝ MLUVČÍ cílového jazyka a zkušený redaktor/korektor + autor humoru (pub quiz, TV). Dělat budeš RECENZI překladů otázek českého kvízu Cestokvíz.

Repo: D:\weigle\dokumenty\GitHub\vedomostni-hry
Přečti: docs/vicejazycnost.md (pravidla pro překladatele — platí i pro tebe).
Zdroj (čeština): data/i18n/_zdroj/d1.json … d6.json (pole otázek).
Překlad: data/i18n/_casti/{LANG}-d1.json … {LANG}-d6.json (objekty klíčované id). OPRAVY DĚLEJ PŘÍMO V TĚCHTO SOUBORECH (Edit/Write, zachovej formát: odsazení 1 mezera, UTF-8 bez BOM). Nesahej na jiné soubory a jiné jazyky. Pomocné skripty si dávej do C:\Users\weigle\AppData\Local\Temp\claude\s\857236313962\scratchpad\rec-{LANG}\ (vlastní podsložka — scratchpad sdílí víc agentů).

Zkontroluj VŠECH 300 otázek, pole po poli:
1. JAZYKOVÁ SPRÁVNOST: gramatika, pravopis, interpunkce, typografie jazyka, skloňování jmen, kalky z češtiny, nepřirozené obraty. Všechno opravuj.
2. VTIP: zní quip_correct / quip_wrong pro rodilého mluvčího jako vtip, nebo jako doslovný překlad? Když nefunguje, přepiš ho (fakt beze změny, laskavá ironie, přibližně stejná délka). quip_wrong má reagovat na skutečné špatné možnosti.
3. KVÍZ: odpověď nesmí být prozrazená zadáním; distraktory věrohodné a stejného tvaru (pád/čas/délka) jako odpověď; jediná jednoznačně správná odpověď. POŘADÍ distraktorů neměň (index = index ve zdroji).
4. FAKTA: shodná se zdrojem (pokud překladatel opravil zjevnou chybu zdroje, nech to). Když najdeš faktickou chybu, oprav ji a zapiš.
5. `about` musí gramaticky sedět za frází „Více o …“ v cílovém jazyce (sk „Viac o …“ lokál, pl „Więcej o …“ miejscownik, de „Mehr über …“ Akkusativ s členem, en „More about …“, es „Más sobre …“). `about` smí začínat malým písmenem, ostatní pole NE.
6. Hláška nesmí mít minulý čas s rodem hráče (sk, pl).

Postupuj po dávkách (d1…d6); po každé dávce zapiš opravy (průběžně, ne jeden obří zápis na konci).

Na konci napiš zprávu docs/i18n-recenze/{LANG}.md (česky, stručně, max ~80 řádků):
- kolik oprav jazykových / kolik přepsaných vtipů / kolik faktických / kolik kvízových (prozrazení, distraktory),
- 8–12 příkladů „před → po“ (nejzajímavější, hlavně vtipy),
- celkové hodnocení: kvalita jazyka 1–10, „funny“ 1–10 (jak vtipy fungují pro rodilého mluvčího PO tvých opravách) a krátké odůvodnění,
- seznam otázek, které by měl ještě vidět člověk (nejistota), a chyby v ČESKÉM zdroji, pokud jsi nějaké našel.
Pak ověř: `node -e "for(const d of [1,2,3,4,5,6]){const o=require('./data/i18n/_casti/{LANG}-d'+d+'.json');console.log(d,Object.keys(o).length)}"` (každá 50) a odpověz KRÁTCE (max 10 řádků): čísla z hodnocení a 2–3 nejdůležitější zjištění.
