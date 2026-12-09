# Recenze němčiny (de) – 300 otázek, d1–d6

Recenzent: rodilý mluvčí (spisovná němčina, Du-Form, „…“). Opravy jsou přímo
v `data/i18n/_casti/de-d1…d6.json` (formát zachován, 50/50/50/50/50/50).
Dotčeno 169 otázek, 251 polí.

## Počty

- **Přepsané vtipy: ~215 hlášek** (121× `quip_correct`, 112× `quip_wrong`, část z nich
  zároveň jazyková oprava). Dvě systematické vady:
  1. **Doslovně přeložené české úvody** – „Punkt für dich, und fair erkämpft“, „Wer hätte
     das gedacht – und doch“, „Mitten ins Schwarze“, „Hut ab, das sitzt“, „Ohne Zögern
     getroffen“, „Wer, wenn nicht du“, „Volltreffer, gönn ihn dir“. Němec takhle nemluví;
     zní to jako stroj. Nahrazeno prostým „Richtig.“ / „Genau.“ a pointa nechána pracovat.
  2. **`quip_wrong` bez reakce na možnosti** – „Diesmal daneben, versuch’s noch mal“,
     „Knapp am Teller vorbei“, „Logischer Grund, aber…“. Přepsáno tak, aby hláška
     pojmenovala skutečné distraktory a měla pointu.
- **Jazykové: ~14** (gramatika, kalky, styl: „wegen dem“, „Hunderten Bronzezwerge“,
  „unglückliches Missgeschick“, „lieber UNESCO-Welterbe, statt dass…“, „ist ein
  Schriftsteller“ u zesnulého Borgese, Q „dürfen legal verkaufen“ u coffeeshopů…).
- **Faktické: 14** (viz níže).
- **Kvízové: 5** – `gr-t-sparta-300` (film „300“ v zadání), `it-a-pesto` („alla Genovese“
  prozrazovalo Ligurii), `ke-t-madaraka` (závorka „(Madaraka Day)“ dělala odpověď nejdelší),
  `cz-q-mahler-kaliste-rodiste` (zadání „Dorf“, distraktory jsou města), `at-q-jezdecka-skola`
  (distraktor „Gar keine, nie“ → „Nie, bis heute keine“).

## Faktické opravy

- `at-s-polarni-vyprava-1873`: „Ein Land ohne Meer“ – Rakousko-Uhersko 1873 moře mělo (Terst, Pula).
- `cz-q-josef-…`: Toleranční patent „o rok dřív“ → oba 1781, o pár týdnů dřív.
- `sk-t-tokaj`: na seznamu UNESCO je jen maďarská tokajská oblast.
- `fr-q-cannes`: festival se zakládal už 1939, válka odsunula 1. ročník na 1946.
- `ro-t-dacia`: jméno nedal Renault, značka vznikla v Rumunsku 1966.
- `pk-q-vznik`: „o měsíc později“ než 4. červenec – hláška přepsána bez toho.
- `dk-a-niels-bohr`: radioaktivita = Becquerel a Curieovi.
- `es-q-cervantes`: ruku neztratil, jen hybnost („der Einarmige von Lepanto“).
- `ru-q-sssr` („größter Staat der Geschichte“), `hu-a-tokaj-botrytis` („süßester Wein der
  Welt“), `il-q-eliezer-ben-jehuda` („erstes Kind der Welt“), `it-q-pompeje` (1500 → 1700 let),
  `de-a-prikaz-fridricha` (Fridrich nic nezakázal, nechal pole hlídat),
  `at-s-…`/`more_fact` Payer = vedoucí saňových výprav.

## Příklady před → po

1. `ch-a-tiskar-a-zwingli` QC: „Würste! Eine Wurst, und die Kirche zerbricht… So wirkt das
   stärkste Gewürz.“ → „Richtig – das Zürcher Wurstessen. Der Kirche war das ganz und gar
   nicht Wurst.“
2. `at-q-schnitzel` QC/QW: „Punkt für dich, und fair erkämpft…“ → „Richtig – Kalb und nur
   Kalb. Alles andere darf höchstens „Schnitzel Wiener Art“ heißen.“
3. `au-q-vegemite` QW: „Deine Logik ist woandershin abgebogen…“ → „Honig, Kakao, Gemüse?
   Vegemite ist das Gegenteil von Nutella: salzig, bitter und für Nicht-Australier ein kleiner Schock.“
4. `fi-t-linux` QW: „…auch wenn sich der Mann aus deinem Tipp für diese Antwort wohl nicht
   schämen würde.“ → „Ollila machte Nokia groß, Aalto baute Häuser, Häkkinen fuhr Formel 1 –
   Linux schrieb ein Student namens Linus. Der Name verrät’s eigentlich.“
5. `my-q-merdeka` QW: „Ein einziger Ruf hätte… nicht gereicht, es waren mehr.“ → „Einmal wäre
   zu bescheiden, zwanzigmal zu heiser – Tunku Abdul Rahman rief es genau siebenmal ins Stadion.“
6. `ru-q-sssr` QW: „…ein paar Jahre Unterschied reichen in der Geschichte für eine ganz andere
   Geschichte.“ → „1979 marschierte man noch in Afghanistan ein, 1985 kam Gorbatschow erst ans
   Ruder, und 1998 gab es die Sowjetunion längst nicht mehr.“
7. `hu-a-tokaj-botrytis` QC: „Punkt für dich, präzise erkämpft – ein Pilz…“ → „…einen der
   berühmtesten Süßweine der Welt – Fäulnis mit Adelstitel.“
8. `nl-q-market-garden` QC: „Verdienter Punkt, kein Glück.“ → „…am Ende war Arnheim, wie der
   Filmtitel sagt, „eine Brücke zu weit“.“
9. `ie-t-guinness` QC: „Direkt ins Ziel, kein Rätselraten…“ → „Dunkel wie die Nacht, Schaum wie
   Schnee – und genau genommen gar nicht schwarz, sondern tief rubinrot.“
10. `fr-q-bageta` QW: „Das war's nicht, auch wenn du dir sicher warst…“ → „Kein EU-Siegel, kein
    Staatsschatz – das Baguette steht seit 2022 auf der UNESCO-Liste, in einer Reihe mit Flamenco und Yoga.“
11. `us-q-mlk` QW: „Deine Logik ist falsch abgebogen…“ → „Kein Aufstand, keine Klagen in Den Haag,
    keine Auswanderung – Kings stärkste Waffe war, keine zu benutzen.“

## Hodnocení

- **Kvalita jazyka: 9/10** (před recenzí ~7). Gramatika byla od začátku solidní, slabinou
  byly kalky a šablonovité obraty. Vysvětlení a `more_fact` jsou dobré a téměř beze změn.
- **Funny: 7/10** (před recenzí ~4). Nejvíc pomohlo zrušit české úvodní formule a dát
  `quip_wrong` konkrétní pointu. Slabší zůstávají věcné/vážné otázky (Holodomor, apartheid),
  kde je vtip záměrně utlumený – tak je to správně.

## K vidění člověkem

- `pt-t-vinho-porto`: „Nach welcher Stadt ist der Portwein benannt?“ – odpověď Porto je
  prozrazená už v češtině; bez přestavby otázky neřešitelné.
- `bg-q-shopska`: zadání tvrdí „zufällig“, dva distraktory tvrdí opak; salát podle některých
  zdrojů vznikl v 50. letech pro Balkantourist (tedy skoro „na objednávku“). Ověřit.
- `at-q-schnitzel`: „laut österreichischem Gesetz“ – jde spíš o Codex Alimentarius Austriacus.
- `it-a-karantena`: vysvětlení zmiňuje Ragusu (1377) jako první, zadání říká „Venedig als Erstes“.
- `gb-a-tikka-masala` E: „mehr indische Restaurants als in den meisten indischen Städten“ – sporné.
- `sk-a-valka-usa`, `ro-a-rosia-montana`: dlouhé zadání, ok, ale stálo by za přečtení.

## Chyby v českém zdroji (nové, nad rámec seznamu v docs/vicejazycnost.md)

- `at-s-polarni-vyprava-1873`: Rakousko-Uhersko nebylo vnitrozemské.
- `ro-t-dacia`: značku nepojmenoval Renault.
- `sk-t-tokaj` (už v seznamu), `fr-q-cannes` (už v seznamu), `cz-q-josef` (už v seznamu).
- `ru-q-sssr`: „největší stát dějin“ (Britské impérium / Mongolská říše byly větší).
- `it-q-pompeje`: „1500 let“ – Pompeje objeveny 1748, tedy ~1700 let.
- `de-a-prikaz-fridricha`: hláška „nejdřív zakázat“ – Fridrich brambory nezakazoval.
- `il-q-eliezer-ben-jehuda`: syn „první dítě na světě s hebrejštinou jako mateřštinou“ – přehnané.
