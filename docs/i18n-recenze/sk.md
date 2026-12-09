# Recenze slovenského překladu (sk) – 300 otázek

Opravy jsou přímo v `data/i18n/_casti/sk-d1.json` … `sk-d6.json` (formát zachován: odsazení
1 mezera, u d1/d2 distraktory na jednom řádku, LF, UTF-8 bez BOM). Každá dávka má dál 50 otázek.

## Počty

- **Jazykové opravy: 26 polí** (kalky, vazby, pády, interpunkce) **+ 123× typografie** – v d3 a d4
  byla dlouhá pomlčka „—“, sjednoceno na slovenskou „–“ jako ve zbytku souborů.
- **Přepsané vtipy: 14** (doslovné nebo nesrozumitelné hlášky).
- **Faktické opravy: 7.**
- **Kvízové opravy (prozrazení): 2.**

Celkově byl překlad velmi dobrý: překladatel sám opravil většinu vad zdroje (quip_wrong
mimo možnosti, hlášky s rodem, Pittsburgh, `about` bez diakritiky). Rod hráče v minulém čase
nenalezen nikde (ověřeno i skriptem).

## Příklady před → po

1. `cn-a-kulturni-revoluce` QC: „Muž z plagátov nad všetkými vyhlásil vojnu…“ → „Muž, ktorý visel
   na každom plagáte, vyhlásil vojnu aj vlastnej minulosti krajiny.“
2. `kp-q-valka` QW: „Nedorazilo to – mier formálne nikdy nedorazil.“ → „Vedľa – mierová zmluva sa
   niekde po ceste stratila. Od roku 1953 platí len prímerie.“
3. `au-q-vegemite` QC: „…jedna vrstva tenká ako papier, Austrálčania to vedia. Cudzinci sa to vždy
   naučia sami.“ → „…a natiera sa tenučko ako papier. Austrálčania to vedia, cudzinci sa to naučia
   na vlastnom jazyku.“
4. `ro-t-dacia` QC: „…história a rozpočtové motoristické riešenia sa napokon výborne zniesli.“ →
   „…História a lacné autá si napokon výborne rozumejú.“
5. `dk-t-wienerbrod` QC: „Celý svet ho volá dánske, Dáni rakúske.“ → „Celý svet mu hovorí dánske,
   Dáni viedenské.“
6. `ro-q-mamaliga` QW: „Chuťou blízko juhu Európy, len nie tej krajine.“ → „Vedľa – mămăligă s touto
   kuchyňou nemá nič spoločné, jej dvojča žije v Taliansku.“
7. `tw-q-smradlave-tofu` QC: „Nájde si človeka nosom už z diaľky.“ → „Zacítiš ho už z diaľky.“
8. `my-t-vlajka` QW: „Tri, sedem, dvadsaťjeden? Inam – …“ → „…? Ani jedno – pruhov je presne štrnásť…“
9. `ua-q-holodomor` QW: „Mimo – odhad sa minul o rády, nie o pár čísel.“ → „Mimo – a nie o pár čísel,
   ale o celé rády.“
10. `ph-q-spanelsko` QC (fakt): „tristotrinásť rokov“ → „tristotridsaťtri rokov“ (1565–1898).
11. `gr-t-sparta-300` (prozrazení): „…preslávených aj filmom 300…“ → „…podľa tradície…“; zmínka
    o filmu zůstala jen v hlášce po odpovědi.
12. `cz-q-josef-druhy-zruseni-nevolnictvi`: „bez zvolenia pána“ → „bez povolenia pána“ (kalk).

## Faktické a kvízové opravy (všechny)

- `ph-q-spanelsko` 313 → 333 let; `cz-q-josef…` Toleranční patent „o rok predtým“ → „v tom istom roku“.
- `sk-t-tokaj` vysvětlení: do UNESCO je zapsaná jen maďarská oblast (dřív „spolu s maďarskou“).
- `es-a-korida` QC: „býk vidí čiernobielo“ → červenou nerozliší od zelené.
- `fr-q-cannes`: festival založen 1939, první ročník 1946 (otázka i vysvětlení upraveny).
- `dk-a-niels-bohr` QW: radioaktivita = Becquerel a Curieovi.
- `es-q-cervantes`: odpověď „O hybnosť ľavej ruky“ (nepřišel o ruku, ochrnula), hláška i vysvětlení.
- Prozrazení: `gr-t-sparta-300` (viz výš), `pt-t-vinho-porto` – otázka přeformulována na „Z ktorého
  portugalského prístavu sa odjakživa vyváža… víno z údolia rieky Douro?“

## Další jazykové opravy (výběr)

„na kre“ → „na kri“, „v Kuala Lumpur“ → „v Kuala Lumpure“ (2×), „čílsky“ → „čilský“ (2×),
„Inská ríša“ → „Incká ríša“, „Akou farbou… → Načerveno“ → „Na akú farbu…“, „najzraniteľnejšie
morovými epidémiami“ → „voči“, „zákaz v Biblii nestojí“ → „Biblia taký zákaz nepozná“, „zdravotné
chyby“ → „poruchy“, „férovo“ → „poctivo“, „Fleming si všimol pleseň“ → „plesne“, „Nobelova cena
mieru“ → „za mier“, „žiaľ vedľa“ → „žiaľ, vedľa“ (4×).

## Hodnocení

- **Kvalita jazyka: 9/10.** Spisovná slovenčina, správné skloňování cizích jmen, slovenské reálie
  (Uhorsko, Taiwan, Džingischán, Čoson, „opica“, „vodičák“). Kalky byly ojedinělé.
- **Funny: 7/10.** Většina hlášek funguje i slovensky (fúrik bankoviek, „Vojna pre zákusky“,
  pečiatka na Makebě, Desatoro Jante). Zbývající slabší kusy nejsou chyba překladu, ale zdroje:
  generické quip_wrong typu „Pekná teória, ale…“, „Odvážna domnienka, no vedľa“ se opakují desítkykrát
  a nesou nulovou pointu.

## Ať vidí člověk

- `fr-q-cannes` – přeformulovaná otázka „…ktorého prvý ročník sa konal v roku 1946“; hláška o porotcích
  odcházejících z Benátek popisuje rok 1938, nikoli 1946.
- `es-q-cervantes` – odpověď „O hybnosť ľavej ruky“ je delší než distraktory a stylově jiná.
- `pt-t-vinho-porto` – nová otázka; Coimbra jako distraktor není přístav (mírně snazší).
- `cl-k-minga-na-chiloe`, `de-a-bavorsky-zakaz-poledne` – drobné idiomy, ověřit tón.

## Chyby v českém zdroji (nové, nad seznam v docs/vicejazycnost.md)

- `cz-q-mahler-kaliste-rodiste`: odpověď „V Kalištích“ – obec je Kaliště, správně „V Kališti“.
- `es-q-cervantes`, `fr-q-cannes`, `es-a-korida`, `sk-t-tokaj`, `dk-a-niels-bohr` – fakta viz výš
  (část už v seznamu je).
- `gr-t-sparta-300`, `pt-t-vinho-porto` – odpověď prozrazená zadáním (už v seznamu).
