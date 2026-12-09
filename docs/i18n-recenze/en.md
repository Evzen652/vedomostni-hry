# Recenze angličtiny (en) – 300 otázek, d1–d6

Recenzent: rodilý mluvčí, britská angličtina, „pub-quiz voice“. Opravy jsou přímo
v `data/i18n/_casti/en-d1…d6.json` (formát zachován, 50/50/50/50/50/50).

## Počty

- **Jazykové opravy: ~88.** Skoro všechny jsou stejného druhu: doslovně přeložené české
  úvody hlášek („Přesně do středu“, „Bod pro tebe“, „Klobouk dolů“, „Kdo by to řekl“,
  „Žádná náhoda“), které v angličtině zněly jako stroj („Right in the middle“, „Point to you“,
  „A point fairly won“, „Dead centre“, „Your logic wandered off“). Nahrazeno idiomaticky:
  „Correct.“, „Spot on.“, „Bang on.“. Dál typografie „86 %“ → „86%“, „Fried in oil into
  crispy crisps“ → „into crisps“, „Stitched up perfectly“ (britsky = „podvedený“!) → „Neatly done“.
- **Přepsané vtipy: ~88** (hlavně `quip_wrong`). Typická vada: obecná věta, která na
  skutečné špatné možnosti vůbec nereaguje („Not this time – the answer is elsewhere“).
  Přepsáno tak, aby hláška distraktory pojmenovala a měla pointu.
- **Faktické: 6.** Viz níže.
- **Kvízové (prozrazení): 2.** `gr-t-sparta-300` (název filmu „300“ v zadání) a
  `it-a-pesto` („Pesto alla Genovese“ v zadání prozrazovalo Ligurii).

## Příklady před → po

1. `ru-q-balalajka` QW: „Not this time – the balalaika has a string more or fewer than you
   guessed.“ → „Four is a mandolin’s habit, six a guitar’s and two simply not enough – the
   balalaika keeps to three, one per corner.“
2. `se-t-vasa` QW: „That’s not how it went down – Vasa’s fate was more dramatic…“ →
   „That’s not how it went down – though she certainly did go down, and in rather less time
   than this guess suggests.“
3. `nz-a-marlborough-wine` QW: „that region does grow wine, but it’s famous for a different
   variety“ → „Central Otago is famous for Pinot Noir, Hawke’s Bay for reds and Auckland
   mostly for traffic…“
4. `ch-s-inzenyr-a-pes` QC: „…and the dog didn’t even get a cut“ → „…and the dog never saw
   a penny in royalties.“
5. `us-a-area51` QW: „Area 51, not the UFO base from the films…“ → „No Roswell wreckage, no
   faked Moon landings, no weather machine – … The aliens remain unconfirmed.“
6. `fr-q-napoleon` QC: „Correct, no hesitation. From an islet on the edge of the map…“ →
   „Corsica had become French barely a year before he was born – and he certainly made the
   most of it.“
7. `kp-q-valka` QW: „It never arrived – formal peace simply never turned up.“ → „No treaty,
   no reunification, no outright winner – just a ceasefire line that has held, nervously,
   for over seventy years.“
8. `ar-q-tango` QC: „Who else would have guessed it?“ → „…the tango never did explain how
   it got so posh.“
9. `gr-q-feta` QW: „The protected name feta is stricter than you think.“ → „EU-wide,
   Balkan-wide or any old sheep – all far too generous. Feta is Greek, full stop.“
10. `ro-q-sapanta` QW: „Close, but not close enough…“ → „Glowing glass, blank stones or
    upside-down graves? The Merry Cemetery is far cheekier – its crosses tell jokes about the dead.“
11. `ch-q-fondue` QC: „Correct, delivered with perfect calm…“ → „…a national symbol.
    Marketing, Swiss-made.“
12. `il-q-zalozeni-tel-avivu` QC: „seashells instead of a lottery machine“ → „seashells
    instead of a tombola“.

## Faktické opravy

- `at-s-polarni-vyprava-1873` QC: „země bez moře“ – Rakousko-Uhersko moře mělo (Terst, Pula);
  přepsáno na „a country that today hasn’t got a single beach“.
- `cz-q-josef-druhy-zruseni-nevolnictvi` MF: toleranční patent je ze stejného roku 1781, ne „o rok dřív“.
- `sk-t-tokaj` EX: na seznam UNESCO je zapsaná jen maďarská část Tokaje.
- `fr-q-cannes`: festival založen 1939 (zrušen válkou), poprvé 1946 – otázka přeformulována.
- `il-q-eliezer-ben-jehuda` QC: „first child in the world with Hebrew as mother tongue“ → „in modern times“.
- `pt-t-bacalhau` QW: tvrdil, že krevety a chobotnice se v Portugalsku skoro nejedí.

## Hodnocení

- **Kvalita jazyka: 9/10.** Překlad byl gramaticky čistý a britský (chips, lorry, pop,
  „in the post“, „banger“); jedinou systematickou vadou byly kalky úvodních citoslovcí.
- **Funny: 7/10** (před recenzí ~5). Nejlepší kusy (Einspänner, Pastry War, Hillary
  na bankovce, Fiji whale tooth, sýrová fondue) fungují jako opravdový pub quiz. Slabé
  místo zůstává struktura zdroje: mnoho `quip_correct` jen opakuje fakt s přívlastkem
  a nemá pointu – to už je spíš o obsahu než o překladu.

## Pro člověka (nejistota)

- `pt-t-vinho-porto`: „port“ → „Porto“ odpověď prozrazuje už z podstaty (v češtině i angličtině);
  buď nechat jako lehkou otázku, nebo přeformulovat celou otázku.
- `cz-q-mahler-kaliste-rodiste`: „village“ v zadání, distraktory jsou města – kdo to ví, vyřadí je.
- `gb-a-tikka-masala` EX: „more Indian restaurants than most Indian cities“ – neověřené tvrzení.
- `es-a-korida` EX: skot rozlišuje modrou a žlutou – formulace v pořádku, ale citlivé téma.
- `bg-q-shopska`: vlajka je bílo-zeleno-červená; odpověď zmiňuje jen rajčata a sýr (zelenou
  okurku vynechává) – nejde o chybu, jen o neúplnost.

## Chyby v ČESKÉM zdroji (nově)

- `at-s-polarni-vyprava-1873` quip_correct: „Země bez moře“ – Rakousko-Uhersko k moři přístup mělo.
- `gr-t-sparta-300` a `it-a-pesto`: odpověď prozrazená zadáním (film „300“, „alla Genovese“).
- `fr-q-cannes`: „Proč vznikl v roce 1946“ – založen 1939, poprvé konán 1946.
- `il-q-eliezer-ben-jehuda` quip_correct: „první dítě na světě s hebrejštinou jako mateřštinou“ – v moderní době.
- Ostatní nálezy (Tokaj, toleranční patent) už jsou v `docs/vicejazycnost.md`.
