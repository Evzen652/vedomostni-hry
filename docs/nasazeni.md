# Nasazení na produkci — postup a pasti

Krátký runbook. Všechno v něm je zaplacená zkušenost z předchozích nasazení, ne
teorie; podrobnosti u každého bodu jsou v CLAUDE.md pod odpovídajícím datem.

Produkce: **https://zemekviz.pages.dev**, projekt `zemekviz`, databáze D1 `zemekviz`,
účet `evzen.weigl@gmail.com` (`3005fa92056c05be6e87ea85a5df5ab9`).

---

## Pořadí je závazné: migrace → obsah → kód

Opačně to nejde. Nový kód umí pracovat se starým schématem jen výjimečně, kdežto
stará databáze s novým kódem spadne na „no such column".

### 1. Ověř, pod jakým účtem mluvíš

```
npx wrangler whoami
```

Když `wrangler d1 execute --remote` hlásí **„database could not be found [code: 7404]"**
nebo **7403**, není smazaná databáze — jen se sáhlo po cizím účtu. Řeší se proměnnou
prostředí pro ten jeden příkaz:

```
$env:CLOUDFLARE_ACCOUNT_ID='3005fa92056c05be6e87ea85a5df5ab9'
```

### 2. Migrace, jednu po druhé

Soubory v `migrations/` jsou **přírůstkové a bez `DROP`/`DELETE`**. Spouští se ručně
a jen ty, které na produkci ještě neproběhly:

```
npx wrangler d1 execute zemekviz --remote --file=migrations/2026-09-06-online-only.sql
```

- **NIKDY nepouštěj `npm run db:init:remote`.** Spouští `schema.sql`, který začíná
  `DROP TABLE` — na produkci s reálnými účty to smaže hráče, rating i rozehrané hry.
- Když migrace přes `--file` lokálně tiše selže (exit 255), zastav dev server: drží
  zámek nad lokální databází. Na produkci se to nestává.

### 3. Obsah otázek

```
npm run db:sync
npm run db:nahraj -- zemekviz-test data/d1-sync.sql     (po schválení hráčem zemekviz)
```

`ON CONFLICT(id) DO UPDATE`, tedy bez mazání: nová otázka se vloží, změněný text
přepíše, `rating` otázky zůstane (patří databázi, ne datům). Předtím se hodí
`npm run db:sync -- --check`, který vypíše, co má databáze navíc proti datům —
po přejmenování id tam jinak zůstane stará i nová verze a online losuje obě.

**Bezplatný D1 má limit 100 000 zápisů denně za celý účet** (obnoví se v 1:00, v létě ve 2:00). Když se vyčerpá,
otázky se načítají, ale tipy se neuloží (500). Od 18. 12. 2026 sync zapisuje jen změněné řádky.
**Naše hranice je 70 000, zbytek patří hráčům.** Na web se nahrává VÝHRADNĚ přes `npm run db:nahraj`: jede po dávkách
a před hranicí zastaví (zbytek dokončí týž příkaz po resetu). `npm run limit` ukáže dnešní stav celého účtu;
`wrangler d1 info` ukazuje klouzavých 24 hodin, takže po resetu straší včerejškem.

Upozornění: `.github/workflows/limit-d1.yml` kontroluje stav každých 15 minut a od 70 000 skončí chybou, na což
GitHub pošle e-mail (jednou denně). Běží jen z `master` a potřebuje secret `CF_ANALYTIKA` (zakládá hráč): Cloudflare →
My Profile → API Tokens → Create Custom Token → Account · Account Analytics · Read; token vložit v GitHubu do
Settings → Secrets and variables → Actions → New repository secret.

### 4. Nasazení kódu: nejdřív zkouška, pak ostrý web

```
npm run zkouska
```

Pustí testy, sestaví web a nasadí ho na **https://cestokviz-test.pages.dev** (vlastní databáze `zemekviz-test`,
zamčeno heslem `ZKOUSKA_HESLO` z `.dev.vars`, v rohu štítek „Zkušební verze"). Chce commitnuté změny.
Hráč si to projde a **teprve na jeho výslovné „nasaď"**:

```
git fetch . <větev>:master
git push origin master
npm run deploy
```

`deploy` nic nesestavuje: pošle přesně balíček ze zkoušky (`.zkouska/`). Odmítne se, když je na zkušebním webu
jiná verze, `master` na GitHubu není na vyzkoušeném commitu, ostrý web má něco, co verze neobsahuje, ostré
databázi chybí sloupec, nebo by zmizely ilustrace. Nakonec pošle tři skutečné tipy a přečte je zpátky. Jen tu kontrolu pustí `npm run kontrola`.

- **Migrace a obsah nejdřív do zkušební databáze**, stejné příkazy s `zemekviz-test` místo `zemekviz`
  (`npm run db:nahraj -- zemekviz-test migrations/…sql`). Na ostrou až po schválení.
- **Limit zápisů D1 je společný pro celý účet**, zkušební databáze ho ubírá i hráčům.
- Na zkušebním webu jde přihlášení PINem a e-mailem; Google a Facebook tam klíče nemají.

- **Posuň `master` dřív, než nasadíš**, ať produkce neběží na kódu, který ve větvi
  není. Fast-forward: `git -C <repo> merge --ff-only <vetev>`.
- **Po nasazení se hned přepni zpátky na pracovní větev** (`git checkout <vetev>`).
  Posunutí masteru tě na něm nechá, a další commity pak vznikají rovnou na `master` —
  stalo se to 2026-09-10: právní stránky a změna na 13+ skončily na masteru a běžný
  `git push` je poslal na `origin/master`. Produkci to nezměnilo (nasazuje se ručně,
  ne z GitHubu), ale master pak obsahoval práci, která se nasadit ještě nesměla.
  Před každým commitem proto `git branch --show-current`.

### 5. Ověření na ostré adrese

Cache obejdi (`?cb=…`), jinak testuješ minulost — `.pages.dev` servíruje i soubory,
které už nasazení nemá.

**Kontrolovat OBSAH odpovědi, ne stavový kód.** Appka má SPA fallback, takže každá
neznámá cesta vrátí `index.html` s kódem **200** — `CLAUDE.md`, `schema.sql` i
`wrangler.toml` proto vypadají jako veřejně dostupné, i když v `dist/` vůbec nejsou.
Ověř to vymyšlenou cestou (`/tohle-neexistuje`): vrátí totéž.

Minimum, co po nasazení projít:
- rozcestník se vykreslí a dlaždice mají obrázky,
- „Světová liga" → přihlášení → „Hrát teď" → odehrát otázku,
- `/api/leaderboard` bez přihlášení vrací 401,
- konzole prohlížeče je čistá.

---

## Tajemství a proměnné

| Co | Kde | Bez toho |
|---|---|---|
| `SESSION_SECRET` | `wrangler pages secret put SESSION_SECRET` | appka odmítne podepsat token a registrace padá na 500 |
| `RESEND_API_KEY` + `MAIL_FROM` | totéž, až bude doména | obnova PINu se nedokončí — token se ani nevygeneruje |
| `ALLOW_DEV_SECRET` | **jen lokálně** v `.dev.vars` | na produkci nesmí být nikdy: vypíná limit registrací a povoluje veřejně známé podpisové tajemství |

---

## Když se to pokazí

- **Kód:** `npx wrangler pages deployment list --project-name zemekviz` ukáže historii;
  v Cloudflare panelu jde starší nasazení vrátit jedním kliknutím (Rollback).
- **Data:** D1 má Time Travel — obnovu do libovolného bodu za posledních 30 dní.
  Není to náhrada za zálohu obsahu: otázky žijí v repu, takže se dají nasypat znovu
  přes `db:sync`. Nenahraditelné jsou účty, rating a odehrané hry.
- **Migrace, která už proběhla,** se nedá spustit podruhé (`duplicate column name`).
  To je v pořádku — znamená to, že tam ta změna je.
