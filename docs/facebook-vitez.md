# Vítěz dne na Facebooku a Instagramu

Každé ráno v 8:00 (pražského času) zveřejní služba s budíkem (`push-worker/`) vítěze včerejší
desítky na facebookové stránce i na Instagramu Cestokvízu: obrázek `assets/vitez-dne.jpg`
(vítěz v autě) a text typu „Zlatý kufr za 16. prosince si odnáší Kapitán Kompas (8 z 10)…“.
Pět textů se střídá po dnech, na Instagramu je k nim „Odkaz… je v profilu“ a štítky.
**Text nikdy neříká, kolik lidí hrálo.** Kód: `functions/_lib/fb-vitez.js`, test `npm run test:fb`.

Proč to děláme my a ne hráč: hráč 16. 12. — „lidi se nechtějí chlubit… uděláme to za ně“.
Sekce „Pochlub se“ s kartou ke sdílení proto z výsledku dne zmizela.

Každá síť se zapne sama, až má budík její klíče. Bez nich nedělá nic.

| Hodnota | K čemu | Kde | Tajné? |
|---|---|---|---|
| `FB_PAGE_ID` | Facebook | `push-worker/wrangler.toml`, `[vars]` | ne |
| `IG_USER_ID` | Instagram | `push-worker/wrangler.toml`, `[vars]` | ne |
| `FB_PAGE_TOKEN` | obojí | `npx wrangler secret put FB_PAGE_TOKEN` ve složce `push-worker` | **ano**, nikam ho nevkládej ani nefoť |

## Co musíš udělat ty (jednou)

1. **Facebooková stránka Cestokvízu**, ve které jsi správce.
2. **Instagram pro firmy (nebo autory) propojený s touhle stránkou.** V aplikaci Instagram →
   Nastavení → Typ účtu → Přepnout na profesionální účet, pak ve stránce na Facebooku →
   Nastavení → Propojené účty → Instagram. Osobní instagramový účet publikovat přes API neumí.
3. **Aplikace u Mety.** Už existuje: „Cestokvíz“, ID 1804794373969998, připojená k firemnímu
   portfoliu „Cestokvíz“ (CLAUDE.md 2026-12-14). **Čeká na ověření firmy DATALAB** (odesláno 15. 12.);
   bez něj Meta zveřejňování nejspíš nepustí, takže tenhle krok má smysl až po schválení.
   V developers.facebook.com → aplikace → přidat oprávnění `pages_manage_posts`,
   `pages_read_engagement`, `pages_show_list`, `instagram_basic` a `instagram_content_publish`.
4. **Token stránky a čísla účtů.** V Graph API Explorer (developers.facebook.com/tools/explorer):
   vyber aplikaci, „Získat token uživatele“ se všemi oprávněními z bodu 3 a potvrď stránku
   i Instagram. Token prodluž (tlačítko „i“ → Access Token Tool → Extend) a s prodlouženým
   tokenem zavolej `GET /me/accounts`: u stránky je `id` (= `FB_PAGE_ID`) a `access_token`
   (= `FB_PAGE_TOKEN`). Pak `GET /{FB_PAGE_ID}?fields=instagram_business_account` vrátí
   `id` instagramového účtu (= `IG_USER_ID`). Token stránky z prodlouženého tokenu
   nevyprší, dokud nezměníš heslo nebo neodebereš aplikaci oprávnění.
5. **Uložit do budíku** (v terminálu, ve složce repa):
   ```
   cd push-worker
   npx wrangler secret put FB_PAGE_TOKEN
   ```
   do `push-worker/wrangler.toml` vyplnit `FB_PAGE_ID` a `IG_USER_ID` a pak `npx wrangler deploy`.
6. **Na produkci spustit migraci** (jen CREATE): `migrations/2026-12-16-fb-vitez.sql --remote`.

## Neověřeno

- **Jestli příspěvky uvidí veřejnost, když je aplikace ve vývojovém režimu**, a jestli Meta pro
  publikování na vlastní stránku a Instagram nebude chtít App Review. Kdyby první příspěvek viděl
  jen správce, je potřeba aplikaci přepnout do režimu Live (adresa zásad:
  https://cestokviz.cz/soukromi) a případně požádat o rozšířený přístup.
- Skutečné zveřejnění se nezkoušelo, chybí stránka, Instagram a token. Test ověřuje požadavky
  proti falešnému Graph API a zámek proti skutečné SQLite.

## Jak poznat, že to jede

- Tabulka `fb_prispevky`: řádek za každý den a síť (`fb`, `ig`) se stavem `ok` a číslem příspěvku,
  nebo `chyba` s hláškou od Mety (typicky vypršelý token nebo neprofesionální instagramový účet).
  `npx wrangler d1 execute zemekviz --remote --command "SELECT * FROM fb_prispevky ORDER BY den DESC LIMIT 6"`
- Nepovedený příspěvek se zkusí znovu nejdřív za 15 minut, nejvýš třikrát. Výpadek jedné sítě
  druhou neblokuje.
- Když vítěz napíše, že zveřejněný být nechce, příspěvek stačí smazat nebo upravit přímo na síti.
