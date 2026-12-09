# Recenze polského překladu (pl) – 300 otázek, d1–d6

Recenzent: rodilý mluvčí / redaktor (agent), 2026-12-09. Opravy přímo v `data/i18n/_casti/pl-d1…d6.json`.

## Čísla

- **97 upravených polí** ve ~80 otázkách, k tomu **238 typografických oprav** pomlček
  (` — ` a ` - ` → polská půlpauza ` – `; překladatel střídal tři různé znaky).
- jazykové (kalky, „ani…ani“, nepřirozené obraty, pády, `about`): **~42**
- přepsané vtipy (quip_correct / quip_wrong): **~32**
- faktické: **4**
- kvízové (prozrazení, tvar/délka distraktorů): **6**
- Rod hráče v hláškách: kontrolováno skriptem, **0 nálezů** (překladatel důsledně neosobní tvary).

## Příklady před → po

1. `pe-q-shiningpath` −: „**Kreatywny szacunek**, niestety błędny“ (szacunek = úcta!) → „Odważne szacowanie, niestety chybione“.
2. `kp-q-valka` +: „Traktat pokojowy od tamtej pory nigdy nie nadszedł.“ → „**Na traktat pokojowy czeka się do dziś.**“
3. `pt-a-karafiatova-revoluce` +: „Rewolucja, która prawie nie wystrzeliła.“ → „Rewolucja, w której prawie nie padł strzał.“
4. `au-q-vegemite` +: „Obcokrajowcy za każdym razem uczą się tego sami.“ → „Smaruje się to warstwą cienką jak papier… **turyści uczą się tego na własnym języku**.“
5. `bg-q-osvobozeni` +: „…odeszło w przeszłość. **Efektywnie.**“ → „…przeszło do historii. Sprawna robota.“; −: „Blisko myślą“ → „Kierunek niezły, ale…“
6. `ga-q-obchod-s-otroky` +: „wybrzeże … niosło zupełnie inny **ciężar**“ (kalk) → „rozgrywała się dużo mroczniejsza historia“; −: „Odważny krok obok“ → „Odważnie, ale pudło.“
7. `at-t-vlajka-povest` +: „…z **czystością pod pasem**“ (v polštině dvojsmysl) → „Zakrwawiony płaszcz i jedna czysta smuga pod pasem – krwawy początek…“
8. `es-a-cizinci` +: „Berlin dawno zniknął z tamtej mapy polityki“ → „Franco przestawił zegarki pod Berlin. **Tamtych Niemiec dawno nie ma**, a Hiszpanie żyją z tą godziną do dziś.“
9. `it-q-pompeje` +: „Pompeje wystarczyło zasypać, a o konserwację zadbały **same**“ (nelogické) → „…o konserwację na 1500 lat **popiół** zadbał już sam.“
10. `th-q-sukhothajske-kralovstvi` −: „Ciekawy **typ**“ (= zajímavý chlápek) → „Ciekawe typowanie“.
11. `cz-q-modrotisk-unesco`: „Druk modry (czes. modrotisk)“ → zavedený polský termín **modrodruk** (otázka, hláška, more_fact, about).
12. `fr-q-napoleon` about: „Więcej o Napoleonie **Bonapartem**“ (instrumentál) → „Napoleonie Bonaparte“.

## Faktické opravy

- `cz-q-josef-druhy-zruseni-nevolnictvi` more_fact: „Rok wcześniej … patent tolerancyjny“ → „Kilka tygodni wcześniej, również w 1781 roku“ (oba patenty 1781).
- `sk-t-tokaj` explanation: slovenská část „wraz z węgierską jest na liście UNESCO“ → na seznamu je jen maďarská část.
- `fr-q-cannes`: festival byl založen už na září 1939, válka posunula 1. ročník na 1946 – upravena otázka i vysvětlení.
- `dk-a-niels-bohr` quip_wrong: radioaktivita = „Becquerel i małżonkowie Curie“.
- (Překladatel sám správně opravil `es-q-cervantes` – „władza w lewej ręce“, `ph-q-spanelsko`, `pk-q-vznik`, `dk-a-panenske-ostrovy`, `ie-t-newfoundland`, `za-q-apartheid`, `pt-t-vinho-porto`.)

## Kvízové opravy

- `gr-t-sparta-300`: „rozsławionych też filmem „300”“ prozrazovalo odpověď → „rozsławionych później także przez Hollywood“.
- `il-q-zalozeni-tel-avivu`: odpověď „Losowali je…“ × distraktor „Losując…“ – sjednocen tvar („W losowaniu…“).
- `cz-q-mahler-kaliste-rodiste`: odpověď „W Kaliszczach (Kaliště)“ – vymyšlený exonym a závorka prozrazovala délkou → otázka „Która miejscowość…“, odpovědi v 1. pádě (Kaliště / Pelhřimov / Humpolec / Chotěboř).
- `ga-q-obchod-s-otroky`: distraktor „przez rafy“ → „z powodu raf“; `in-q-republika`: „Bollywood“ → „Bollywoodu“.
- `at-t-vlajka-povest`: odpověď „pod pasem został biały pas“ (opakování) → „biała smuga“.
- Otázky přeformulované, aby seděly na odpovědi „Że…“ (`cz-q-josef…`), „Czym wyróżnia się…“ (`pl-s-…1791`, `cn-a-wu-ce-tchien`, `jp-q-ainu`), „Indianie z Otavalo“ (`ec-q-otavalo`), „irlandzkie“ místo „irskie“ (`ie-t-patrik`), „wyborca w Indiach“ místo „Hindus“ (`in-s-den-voleb`).

## Hodnocení

- **Kvalita jazyka: 8/10.** Překlad je čistý, přirozený, skloňování jmen většinou správně, žádný rod hráče.
  Slabiny byly opakované kalky z češtiny („obok“ na každém kroku, „Blisko X-em, ale obok Y-em“,
  „ciężar“, „efektywnie“), konstrukce „X, Y ani Z“ bez úvodního „ani“ a tři druhy pomlček. Po opravách 9/10.
- **Funny: 7/10 (po opravách).** Velmi dobře fungují polské lokalizace, které překladatel sám přidal
  („polskie piekiełko“, „rosyjski Toruń“, Rej „Polacy nie gęsi“, gołąbki, poprawiny, ostatki se śledzikiem,
  „sypana“ kawa, szóstka jako známka). Slabší zůstávají generické úvody quip_wrong („Tym razem obok“,
  „Trafienie w sam środek“), které se opakují desítkykrát – to je ale dědictví českého zdroje.

## K lidské kontrole

- `cz-q-mahler-kaliste-rodiste` – zda nechat česká jména obcí bez polských tvarů (zvoleno 1. pád).
- `ar-q-borges` about „Jorge Luisie Borgesie“ a `it-t-dante-jazyk` „Dantem Alighierim“ – kolísavá polská norma.
- `my-q-merdeka` „niepodległości Malajów“ (Malaje vs. Malajowie – dvojznačné).
- `gr-t-sparta-300` – zda je „Hollywood“ ještě příliš silná nápověda.

## Chyby v českém zdroji (nové, nad seznam v docs/vicejazycnost.md)

- `at-t-vlajka-povest` quip_correct „čistota pod páskem“ – nechtěný dvojsmysl.
- `cz-q-mahler-kaliste-rodiste` quip_wrong „Tam později dirigoval slavné orchestry“ – Mahler v Pelhřimově ani Humpolci nedirigoval (už zapsáno).
- `ar-q-borges` hláška „Slepý ředitel největší knihovny“ – Národní knihovna Argentiny není „největší“ (knihovna je v textu přehnaná).
- `pl-q-gorale` quip_wrong „Správný kraj hor, špatné povolání“ – mezi distraktory jsou i pobřeží a obchodníci, hláška sedí jen na horníky.
