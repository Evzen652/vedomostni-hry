# Zadání: 8 nových TĚŽŠÍCH otázek na zemi (denní desítka, prosinec 2026)

Platí celé [ZADANI.md](ZADANI.md) (tvar, tvrdá pravidla, `irony_prompt`), **kromě počtů a pásem**.
Tady je, co se liší a co má přednost.

## Kolik a jakých

- **8 otázek na každou zemi. Žádná dětská:** pole `kids` vůbec nepiš.
- **6 s `"difficulty": 3`, 2 s `"difficulty": 2`.**
- **Každá z jiné sekce.** Kterou z devíti sekcí u země vynechat, stojí na prvním řádku jejího
  kontextového souboru.
- `id` ve tvaru `<cc>-x-<slug>` (písmeno `x` odliší tuhle dávku). Slug ať nevyzradí odpověď.

## Co znamená „těžší“

Hraje je dospělý v denním kvízu o deseti otázkách, 30 vteřin na jednu. Těžká otázka je taková,
na kterou se dá **přijít úvahou nebo z ní mít radost, když se odpověď dozvíš**:

- překvapivý fakt s příběhem, paradox, důvod („Proč…“), nečekaná souvislost dvou známých věcí;
- distraktory, které zní stejně pravděpodobně jako odpověď.

Těžká NEZNAMENÁ: přesný letopočet, počet obyvatel, jméno třetiřadého ministra, „kolikátý“.
Odpověď číslem použij nejvýš u jedné otázky z osmi, a jen když je to číslo samo pointou.
Obecně známou věc (hlavní město, nejslavnější památka) nepiš vůbec.

## Ověřování

Otázka se špatnou odpovědí je horší než žádná. **Každou odpověď si ověř na webu** (WebSearch
v režimu „standard“, případně WebFetch) ještě před zápisem, a u distraktorů si ověř, že žádný
není taky pravda. Stejně tak `explanation` a `more_fact`. Co ověřit nejde, nahraď jiným faktem,
nepiš to „prý“. Žijící osoby jen neutrálně a jen doložené věci. Nepiš údaje, které do roka
zastarají (rekord, „současný“ trenér, aktuální žebříček).

Texty jsou tvoje vlastní formulace. Ze zdrojů si ber fakta, nikdy věty.

## Délka

Otázka do 160 znaků. Možnosti ideálně do 45 znaků, všechny čtyři podobně dlouhé; **aspoň jeden
distraktor musí být stejně dlouhý jako odpověď nebo delší**. Hlášky do 160 znaků,
`explanation` do 220, `more_fact` 110–240. Uvozovky jen české „…“, pomlčka –, výpustka ….

## Výstup

Pro každou svou zemi zapiš `.obsah/nove/<cc>.json` = pole PŘESNĚ 8 objektů, odsazení 1 mezera.
Zapisuj **po jedné zemi** (jeden Write na zemi), ať se nic neztratí. Pomocné soubory si nedělej;
kdyby přece, tak jen do `.obsah/prace-<tvoje první cc>/` a po sobě je smaž. Na nic jiného v repu nesahej
a nic necommituj. Nespouštěj `npm run build-index` ani `prijmi.js --zapis`.

Po všech zemích spusť kontrolu a oprav, co vypíše (chyby i varování):

```
node scripts/obsah/prijmi.js --pocet=8 --bez-deti --vse --jen=<tvoje země oddělené čárkou>
```

(`--jen` omezuje jen zápis, výpis ukáže i země ostatních; těch si nevšímej.)

Na závěr odpověz krátce: kolik otázek na zemi a seznam faktů, které se ověřit nepodařilo úplně
(id + co). Otázky do odpovědi nevypisuj.
