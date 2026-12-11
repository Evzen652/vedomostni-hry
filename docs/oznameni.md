# Oznámení ze serveru (web push) — jak to funguje a jak to nasadit

Postaveno 2026-12-09. Hráč přihlášený do večera dostane oznámení **15 minut před začátkem**
a **při startu**, i když má appku zavřenou a telefon zamčený.

## Co kde je

| Část | Soubor |
|---|---|
| Šifrování a podpis (RFC 8291 + VAPID), bez knihovny | `functions/_lib/webpush.js` |
| Kdy a komu poslat, texty v 6 jazycích | `functions/_lib/push-rozesilka.js` |
| Odběr / zrušení odběru | `functions/api/push/odber.js` |
| Ruční spuštění rozesílky (jen lokálně) | `functions/api/push/dev.js` |
| Služba s budíkem (Worker, cron každou minutu) | `push-worker/` |
| Přihlášení k odběru v appce | `kviz.js` → `prihlasOdber()` |
| Zobrazení oznámení | `sw.js` → `push`, `notificationclick` |
| Tabulky | `migrations/2026-12-09-push.sql` |
| Test (šifrování rozšifruje nezávislá implementace, falešná push služba) | `npm run test:push` |

## Nasazení (jednou)

Pořadí je důležité: bez klíčů appka odběr nenabízí, bez Workeru se nic neodešle.

1. **Migrace na produkci** (jen CREATE):
   ```powershell
   npx wrangler d1 execute zemekviz --remote --file=migrations/2026-12-09-push.sql
   ```
2. **Klíče** — vyrobit JEDEN pár a nikdy ho neměnit, dokud existují odběry:
   ```powershell
   npm run push:klice
   ```
   Výstup se **nekopíruje do chatu** (soukromý klíč je tajemství).
3. **Klíče do Pages** (appka a API):
   ```powershell
   npx wrangler pages secret put VAPID_PUBLIC --project-name zemekviz
   ```
   ```powershell
   npx wrangler pages secret put VAPID_PRIVATE --project-name zemekviz
   ```
   (`VAPID_SUBJECT` je nepovinný, výchozí `mailto:ahoj@cestokviz.cz`.)
4. **Worker s budíkem**: do `push-worker/wrangler.toml` doplnit `VAPID_PUBLIC` (veřejný, smí
   do repa), pak
   ```powershell
   cd push-worker; npx wrangler deploy
   ```
   ```powershell
   npx wrangler secret put VAPID_PRIVATE
   ```
5. **Kód appky** běžně přes `npm run deploy` (s migrací `2026-12-09-vlastni-tempo.sql` z téhož dne).

## Ověření na ostré adrese

Na lokálním serveru se service worker schválně neregistruje, takže skutečný odběr
u Googlu/Apple jde vyzkoušet až na `cestokviz.cz`:

1. Na telefonu (Android Chrome, nebo iPhone s appkou na ploše) se přihlásit do večera
   a v přihlášce klepnout „Upozornit mě, až to začne“ → povolit.
2. Ve Workeru (`npx wrangler tail` ve složce `push-worker`) je v okně 15–5 min před
   večerem vidět řádek `rozesílka {"kvizu":1,"odeslano":…}`.

## Limity a pasti

- **Bezplatný Cloudflare: 50 požadavků ven na jedno spuštění.** Rozesílka posílá po
  `DAVKA = 30` a zbytek pošle další minuta; okna jsou 10 a 5 minut, takže to stačí zhruba
  na 300 (před) a 150 (start) odběrů. Víc = zvětšit okno, nebo placený plán (1000 požadavků).
- **iPhone**: push jen u appky přidané na plochu (iOS 16.4+). Appka to na iPhonu bez plochy
  napíše pod tlačítko.
- **Odběr, který push služba odmítne (404/410), se smaže** — typicky po vypnutí oznámení
  nebo odinstalaci.
- **Chyba při odeslání se neopakuje** (řádek v `push_odeslano` už je zapsaný) — radši jedno
  oznámení méně než dvakrát.
- Kdo oznámení povolí, dostane je jen k večerům, **do kterých je přihlášený**.
