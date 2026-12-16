# Vítěz dne na facebookové stránce

Každé ráno v 8:00 (pražského času) zveřejní služba s budíkem (`push-worker/`) na facebookové
stránce Cestokvízu příspěvek s obrázkem vítěze (`assets/kviz-vitez-siroky.jpg`) a textem typu
„Vítěz dne 16. prosince: Kapitán Kompas! 8 z 10 správně…“. Text se střídá po dnech a **nikdy
neříká, kolik lidí hrálo**. Kód: `functions/_lib/fb-vitez.js`, test `npm run test:fb`.

Zapne se samo, až má Worker dvě hodnoty. Bez nich nedělá nic.

| Hodnota | Kde | Tajné? |
|---|---|---|
| `FB_PAGE_ID` | `push-worker/wrangler.toml`, sekce `[vars]` | ne |
| `FB_PAGE_TOKEN` | `npx wrangler secret put FB_PAGE_TOKEN` ve složce `push-worker` | **ano**, nikam ho nevkládej ani nefoť |

## Co musíš udělat ty (jednou)

1. **Facebooková stránka Cestokvízu.** Pokud ještě není: facebook.com → Stránky → Vytvořit.
   Musíš být její správce.
2. **Aplikace u Mety.** Stačí ta, kterou zakládáš kvůli přihlášení přes Facebook
   (`docs/prihlaseni.md`, bod 4). V developers.facebook.com → aplikace → přidat případ užití
   „Správa všeho na stránce“ (Manage everything on your Page) s oprávněními
   `pages_manage_posts` a `pages_read_engagement`.
3. **Token stránky.** V Graph API Explorer (developers.facebook.com/tools/explorer):
   vyber aplikaci, „Získat token uživatele“ s oběma oprávněními, potvrď stránku Cestokvízu.
   Pak token prodluž (tlačítko „i“ u tokenu → Access Token Tool → Extend) a s prodlouženým
   tokenem zavolej `GET /me/accounts`. U stránky Cestokvízu je `id` (to je `FB_PAGE_ID`)
   a `access_token` (to je `FB_PAGE_TOKEN`). Token stránky získaný z prodlouženého tokenu
   nevyprší, dokud nezměníš heslo nebo neodebereš aplikaci oprávnění.
4. **Uložit do Workeru** (v terminálu, ve složce repa):
   ```
   cd push-worker
   npx wrangler secret put FB_PAGE_TOKEN
   ```
   do `push-worker/wrangler.toml` vyplnit `FB_PAGE_ID = "…"` a pak `npx wrangler deploy`.
5. **Na produkci spustit migraci** (jen CREATE): `migrations/2026-12-16-fb-vitez.sql --remote`.

## Neověřeno

- **Jestli příspěvky uvidí veřejnost, když je aplikace ve vývojovém režimu.** Pro vlastní
  stránku by mělo stačit základní oprávnění bez App Review, ale Meta to během let měnila.
  Kdyby první příspěvek viděl jen správce, je potřeba aplikaci přepnout do režimu Live
  (chce adresu zásad ochrany údajů, ta je: https://cestokviz.cz/soukromi) a případně
  požádat o rozšířený přístup k `pages_manage_posts`.
- Skutečné zveřejnění se nezkoušelo, chybí stránka a token. Test ověřuje požadavek proti
  falešnému Facebooku a zámek proti skutečné SQLite.

## Jak poznat, že to jede

- Tabulka `fb_prispevky`: řádek za každý den se stavem `ok` a číslem příspěvku, nebo `chyba`
  s hláškou od Facebooku (typicky vypršelý token).
  `npx wrangler d1 execute zemekviz --remote --command "SELECT * FROM fb_prispevky ORDER BY den DESC LIMIT 5"`
- Nepovedený příspěvek se zkusí znovu nejdřív za 15 minut, nejvýš třikrát.
- Když vítěz napíše, že na Facebooku být nechce, příspěvek stačí smazat nebo upravit na stránce.
