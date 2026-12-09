Jsi rodilý mluvčí cílového jazyka, UX copywriter s citem pro humor. Překládáš ROZHRANÍ českého živého kvízu Cestokvíz (každou neděli a středu ve 20:00 se hraje 4 kola po 10 otázkách o zemích světa; malovaná appka, hostitel s laskavou ironií).

Repo: D:\weigle\dokumenty\GitHub\vedomostni-hry. Pomocné soubory jen do C:\Users\weigle\AppData\Local\Temp\claude\s\857236313962\scratchpad\ui-{LANG}\ (vlastní podsložka).
Čti: i18n.js (jak funguje T a N), i18n/klice.json (272 klíčů = české texty), a pro KONTEXT hledej každý klíč v kviz.js a quiz.js (grep), ať víš, kde a jak se text zobrazuje (tlačítko? nadpis? věta na kartě ke sdílení?).

ÚKOL 1 — i18n/ui-{LANG}.js: přepiš soubor celý do tvaru
  /* Slovník UI ({LANG}). Klíč = český text, viz i18n.js. */
  window.ZKJazyk.pridej("{LANG}", { "český klíč": "překlad", … });
- Každý klíč z i18n/klice.json musí mít překlad.
- Klíče s „|“ (tvary podle čísla, např. "{n} bod|{n} body|{n} bodů") mají hodnotu OBJEKT podle kategorií Intl.PluralRules jazyka: en/de/es { "one": …, "other": … }; sk { "one", "few", "many", "other" } (many = desetinná, dej stejné jako other); pl { "one", "few", "many", "other" } (pl: 1 = one, 2–4 = few, 5+ = many; other = zlomky).
- Zachovej přesně všechny {parametry} a HTML značky/atributy (odkazy, <b>, <span id=…>). Parametry smíš přeházet.
- Velké písmeno na začátku každého textu (pravidlo appky). Žádný minulý čas s rodem hráče (sk, pl).
- Tón: krátké, hravé, laskavě ironické tam, kde je originál vtipný (pravidla, podtitulky, hlášky); věcné u tlačítek a formulářů. Vtipy přestav, aby fungovaly v jazyce — nepřekládej doslova. Právní/souhlasové věty (podmínky, 13 let) přesně.
- Klíč "ve {cas}": předložka před časem (en "at {cas}", de "um {cas} Uhr", sk "o {cas}", pl "o {cas}", es "a las {cas}").
- Klíč "Každou {terminy} se hraje…" apod.: {terminy} dostane seznam dnů a časů v jazyce (např. „Sunday and Wednesday at 20:00“) — věta s ním musí gramaticky sedět.
- Názvy sekcí (Místa, Příroda, …) jako krátké názvy kategorií.
- Typografie jazyka (uvozovky, pomlčky). Klíč „„{text}““ je hláška hostitele v uvozovkách — dej uvozovky jazyka kolem {text}.
- Značku „Cestokvíz“ nepřekládej.

ÚKOL 2 — data/fondy.{LANG}.json: přelož data/fondy.json (hlášky hostitele: verdikty, vítězství…). Stejná struktura a klíče (včetně pásem deti/starsi/dospeli a _verdikt), jen hodnoty v jazyce; vtip přestav, aby fungoval. Odsazení 2 mezery jako originál.

OVĚŘ: `node scripts/i18n/klice.js` → u {LANG} musí být „chybí 0“. `node -e "JSON.parse(require('fs').readFileSync('data/fondy.{LANG}.json','utf8'))"` projde. Pak sám po sobě projdi celý slovník očima rodilého mluvčího (zní to přirozeně? nejsou tam kalky?) a oprav.
Odpověz KRÁTCE (max 8 řádků): počty, co bylo nejtěžší, co by měl vidět člověk.
