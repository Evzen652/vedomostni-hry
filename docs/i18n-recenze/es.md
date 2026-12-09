# Recenze španělského překladu (es), 2026-12-09

Rozsah: všech 300 otázek (`data/i18n/_casti/es-d1` až `es-d6`), každé pole proti českému zdroji.
Opravy jsou přímo v souborech (formát zachovaný: odsazení 1 mezera, UTF-8 bez BOM, 50 klíčů na dávku).

## Čísla

- **Opraveno 56 polí u 56 otázek.**
- **Přepsané vtipy: ~40.** Hlavně doslovné kalky z češtiny, které ve španělštině jako vtip
  nefungují. Nejčastější byl „Trefa přesně doprostřed“ přeložený jako „¡Justo en el centro!“
  (11×). Dál „Sin dudarlo“, „Acierto honrado“, „Fuera de función“, „Fallo de uso“,
  „pero desviado“ a „Otro guion“.
- **Jazykové a regionální opravy: ~12.** Výrazy, které fungují jen ve Španělsku, jsem nahradil
  neutrálními: „Matrícula de honor“ → „¡De diez!“, „Chapó“ → „¡Bravo!“, „sin chuleta“,
  „sacarse el carné“, „gominolas“, „patatas chips“, „nata“ v peruánské otázce, „arriates“
  a leísmus „le invitará“ → „lo invitará“. Dál dvě strnulé věty: zadání otázky
  o Schrödingerovi („¿Qué debe cumplirse para el animal…“) a odpověď u pad thai, která neměla
  podmět.
- **Kvízové: 3.** U `ca-q-indigenous-art` byla odpověď delší než distraktory (zkráceno na stejný
  vzor „Los costeros…“). U `th-q-pad-thai` jsem srovnal tvar odpovědi s distraktory. U
  `de-a-metalova-vesnice` bylo `about` vágní („el festival metalero del pueblo“), teď je to
  „el festival Wacken Open Air“. Pořadí distraktorů jsem nikde neměnil.
- **Faktické: 0 nových.** Překladatel už sám opravil chyby zdroje zapsané v
  `docs/vicejazycnost.md`: 333 let u Filipín, Becquerel u Bohra, „el uso de la mano izquierda“
  u Cervanta, „Cómo terminó“ u apartheidu, balón de playa u Sputniku, „o měsíc později“ u
  Pákistánu, Mahler a quip_wrong s možnostmi mimo nabídku. Ověřil jsem, že všechny tyto opravy
  v překladu jsou.

## Příklady (před → po)

1. Vegemite: „¡Justo en el centro! Una capa fina como papel, eso lo saben los australianos.“ →
   „¡Exacto! Y un consejo australiano gratis: úntalo fino como el papel. Los extranjeros lo
   aprenden siempre por las malas.“
2. Zwingli: „Así actúa el condimento más poderoso.“ → „Un embutido a destiempo y la Iglesia
   partida en dos. Nunca subestimes el poder de una salchicha.“
3. Korejská válka, quip_wrong: „No llegó: la paz formal nunca llegó a firmarse.“ → „Nada de
   eso: sobre el papel, las dos Coreas siguen técnicamente en guerra hasta hoy.“
4. Majapahit: „Sonaba creíble y fue creíblemente erróneo.“ → „Sonaba convincente y falló con
   mucha convicción.“
5. Belgické pivo (UNESCO), quip_wrong: „No exactamente: esto sí que se sirve en un vaso.“
   (smysl byl obráceně) → „No exactamente: lo que buscamos se sirve en vaso, y con espuma.“
6. Merkelová: „…tuvo tiempo de sacarse el carné de conducir.“ → „Un niño que empezaba primaria
   cuando ella llegó ya conducía cuando se fue.“
7. Vyšyvanka: „Fallo de uso: es un textil, sí…“ → „Caliente, caliente: es un textil, sí, pero
   se lleva de una forma muy distinta.“
8. Nanaimo bars: „Matrícula de honor: tres capas…“ → „¡De diez! Tres capas, cero horno…“
9. Tchaj-wan za Japonců: „Inesperadamente preciso, pero vale.“ → „Pues sí, y con una precisión
   sospechosa.“
10. Fika: „No, pero tranquilidad: …“ → „No, pero sin estrés: la fika es algo mucho más
    relajado.“
11. Britská známka: „…con una primicia que nadie puede superar“ („primicia“ znamená novinářskou
    exkluzivitu) → „…por llegar la primera, y eso ya nadie se lo quita.“

## Hodnocení

- **Kvalita jazyka: 9/10.** Překlad je plynulý, gramaticky čistý a typograficky správný
  (« », EE. UU., 3400 a 60 000 podle RAE). Zbylé slabiny jsou spíš kosmetické: drobné míchání
  regionálních slov („zumo“ i „jugo“, „patata“ vedle peruánské „papa“, „tarta“). U otázek
  o konkrétní zemi (Argentina, Peru, Ekvádor) jsem místní výrazy nechal schválně, protože tam
  patří.
- **Funny: 7/10.** Vtipy, které stojí na ironii situace, fungují dobře. Příklady: válka kvůli
  zákuskům, kočka, která v neko kavárně rozhoduje o pohlazení, „la fiesta la salva una olla“, Finsko, které „roste bez války“,
  a hot pot jako „modelo de negocio genial“. Slabší jsou úvodní formule zděděné z češtiny
  („Punto para ti, merecido“, „Acierto, y no por casualidad“). Opakují se desítkykrát a čtou
  se spíš jako šablona než jako vtip. Odstranil jsem jen ty nejtvrdší kalky; formule jako
  celek by si zasloužila plošné promíchání.

## K lidské kontrole

- `pt-t-vinho-porto` (Oporto → oporto) a `gr-t-sparta-300` (film „300“): odpověď prozrazená
  zadáním. Platí to už ve zdroji a ve španělštině ještě víc.
- `ua-t-kyjevsky-rizek` („pollo a la Kiev“ → „de la capital de Ucrania“) a `es-t-tapas`
  („tapas“ → „tapaba“): ve španělštině je odpověď zjevná z etymologie. U tapas to zmírňuje
  distraktor „tapices“.
- `ke-t-madaraka` a `nz-a-zeme-valky`: závorka v odpovědi ji prozrazuje. Platí to i ve zdroji.
- `ar-a-hrnec-na-narodni-svatek` („porotos“, „zapallo“) a `ec-t-velikonocni-polevka`
  („fréjol“, „choclo“, „chocho“): jde o místní koloritní slova, Španěl je nemusí znát.
- `eg-t-preruseni-pustu` (distraktor „Hach“): pravopis přejatého slova kolísá
  („hach“ i „hajj“).
- Fakta, která jsou sporná už ve zdroji: Cannes (1946 vs. 1939), býk a barvy (`es-a-korida`)
  a zápis Tokaje do UNESCO (`sk-t-tokaj`).

## Chyby v českém zdroji

Nové jsem nenašel. Vše, co se v překladu muselo obejít, už je zapsané v
`docs/vicejazycnost.md`, oddíl „Chyby v ČESKÉM zdroji“.
