# Přihlášení přes Google, Facebook a e-mailem — co nastavit

Kód je hotový (2026-11-06). Aby přihlášení fungovalo na `cestokviz.cz`, musí se na
straně Googlu a pošty založit pár věcí. **Účty u Googlu a Resendu zakládá hráč sám**,
asistent to udělat nesmí. Dokud nic z toho není, appka tlačítka prostě neukáže
a zůstane přihlášení přezdívkou a PINem.

Tajné klíče **nikdy do gitu ani do chatu**. Do Cloudflare je zadáváš sám.

---

## 1. Google (asi 10 minut)

1. Otevři <https://console.cloud.google.com/> a přihlas se účtem, pod kterým má appka běžet.
2. Nahoře vyber nebo založ projekt (třeba „Cestokvíz“).
3. **APIs & Services → OAuth consent screen** (Souhlasová obrazovka):
   - Typ uživatele: **External**.
   - Název aplikace: `Cestokvíz`, e-mail podpory: tvůj.
   - Doména aplikace: domovská stránka `https://cestokviz.cz`,
     zásady `https://cestokviz.cz/soukromi`, podmínky `https://cestokviz.cz/podminky`.
   - Autorizované domény: `cestokviz.cz`.
   - Rozsahy (scopes): jen `openid` a `.../auth/userinfo.email`. Nic dalšího nepřidávej.
   - Pak **Publish app** (přepnout z testovacího režimu do produkce). U těchto dvou
     rozsahů Google žádné schvalování nechce.
4. **APIs & Services → Credentials → Create credentials → OAuth client ID**:
   - Typ: **Web application**, název třeba `Cestokvíz web`.
   - **Authorized redirect URIs** přidej obě:
     - `https://cestokviz.cz/api/auth/google/zpet`
     - `http://localhost:8788/api/auth/google/zpet` (lokální zkoušení)
   - Ulož. Zobrazí se **Client ID** a **Client secret**.
5. Do Cloudflare (v terminálu ve složce projektu):
   ```bash
   npx wrangler pages secret put GOOGLE_CLIENT_ID --project-name zemekviz
   ```
   ```bash
   npx wrangler pages secret put GOOGLE_CLIENT_SECRET --project-name zemekviz
   ```
   Příkaz se na hodnotu zeptá, vložíš ji tam.
6. Lokálně: do `.dev.vars` (negituje se) přidej dva řádky `GOOGLE_CLIENT_ID=…`
   a `GOOGLE_CLIENT_SECRET=…` a restartuj `npm run dev`.

Client ID mi poslat můžeš (není tajné), Client secret ne.

## 2. E-mail přes Resend (asi 15 minut + čekání na DNS)

Bez toho přihlašovací odkaz nikomu nedojde. Doménu už máme, DNS je v Cloudflare.

1. Založ účet na <https://resend.com/>.
2. **Domains → Add domain**: `cestokviz.cz` (region EU).
3. Resend ukáže 2–3 DNS záznamy (SPF/DKIM, případně MX pro `send.`). V Cloudflare:
   **cestokviz.cz → DNS → Add record** a přepiš je přesně. Stávající MX záznam
   (`thinline.cz`, příjem pošty) **nemaž** — Resend posílá ze subdomény a s příjmem
   se neperou.
4. V Resendu počkej, až doména ukáže **Verified** (minuty až hodiny).
5. **API Keys → Create**: oprávnění jen *Sending access*, doména `cestokviz.cz`.
6. Do Cloudflare:
   ```bash
   npx wrangler pages secret put RESEND_API_KEY --project-name zemekviz
   ```
   ```bash
   npx wrangler pages secret put MAIL_FROM --project-name zemekviz
   ```
   Hodnota `MAIL_FROM`: `Cestokvíz <kviz@cestokviz.cz>`.

Tímhle se zároveň rozjede **obnova zapomenutého PINu**, která na poštu čeká od srpna.

## 3. Nasazení

Pořadí: migrace → klíče → kód.

```bash
npx wrangler d1 execute zemekviz --remote --file=migrations/2026-11-06-prihlaseni.sql
```

Pak běžné nasazení (viz `docs/nasazeni.md`). Tlačítka se v appce objeví sama, jakmile
server klíče vidí (`GET /api/kviz` → `prihlaseni: { google, facebook, email }`).

## 4. Facebook (asi 20 minut, kód hotový 2026-12-13)

Proč ho chceme: odkaz z reklamy se na telefonu otevře ve vestavěném prohlížeči Facebooku
a tam Google přihlášení odmítá. Appka proto v tom prohlížeči Google neukáže a nabídne
Facebook (až budou klíče) a e-mail.

Bereme si **jen číslo účtu** (`public_profile`, pole `id`). Jméno, fotku ani e-mail ne,
takže Meta nechce schvalování aplikace (App Review). Na web nejde žádný skript Mety.

1. Otevři <https://developers.facebook.com/> a přihlas se svým Facebookem. Poprvé se
   zaregistruješ jako vývojář (potvrzení telefonu nebo karty).
2. **My Apps → Create App**. Jako účel (use case) vyber ověřování a přihlašování přes
   Facebook (*Authenticate and request data from users with Facebook Login*).
   Název: `Cestokvíz` (slova Facebook ani FB v názvu být nesmí), kontaktní e-mail tvůj.
3. **App settings → Basic**:
   - App domains: `cestokviz.cz`
   - Privacy Policy URL: `https://cestokviz.cz/soukromi`
   - Terms of Service URL: `https://cestokviz.cz/podminky`
   - User data deletion: **Data deletion instructions URL** `https://cestokviz.cz/smazani-uctu`
   - App icon: `assets/icon-512.png` z projektu (pokud chce 1024 px, řekni asistentovi)
   - Category: hry / zábava
4. **Facebook Login → Settings**:
   - Client OAuth login a Web OAuth login: zapnuto
   - Enforce HTTPS a Strict Mode: zapnuto
   - Valid OAuth Redirect URIs: `https://cestokviz.cz/api/auth/facebook/zpet`
   - Když se Meta ptá na rozsahy, stačí `public_profile`. E-mail nepřidávej.
5. Z **App settings → Basic** si vezmi App ID a App secret a dej je do Cloudflaru
   (v terminálu ve složce projektu, příkaz se na hodnotu zeptá):
   ```powershell
   npx wrangler pages secret put FACEBOOK_APP_ID --project-name zemekviz
   ```
   ```powershell
   npx wrangler pages secret put FACEBOOK_APP_SECRET --project-name zemekviz
   ```
   Platí až od dalšího nasazení. App ID není tajné, **App secret nikdy do chatu ani na snímek**.
6. Vyzkoušej přihlášení **svým účtem**: dokud je aplikace ve vývojovém režimu, pustí jen tebe
   a lidi s rolí v aplikaci.
7. Přepni aplikaci do živého režimu (**Live / Publish**) a u `public_profile` zkontroluj
   v *App Review → Permissions and Features*, že má **Advanced Access**.
   **Nejisté místo:** dokumentace Mety si odporuje. Jednou píše, že ho nové spotřebitelské
   aplikace dostanou samy, jinde že chce ověření firmy (Business Verification). Uvidíš to až
   v administraci. Bez něj se ostatní hráči nepřihlásí, takže **před reklamou vyzkoušej
   přihlášení cizím účtem**, který v aplikaci nemá žádnou roli.

Dokud krok 7 nevyjde, klíče do Cloudflaru nedávej, nebo je zase smaž: tlačítko by hráčům
svítilo, ale přihlásit by se nemohli.

Verze Graph API (`FB_VERZE` ve `functions/_lib/facebook.js`) časem doslouží, Meta to hlásí
e-mailem. Zdroj pravidel: developers.facebook.com, *Facebook Login → Manually Build a Login
Flow*, *Access Levels*, *App Review* (čteno 13. 12. 2026).

## Jak to funguje (pro vývoj)

- `GET /api/auth/google` → Google → `GET /api/auth/google/zpet` → `/hra#prihlasen=TOKEN`
  nebo `/hra#novy=PRŮCHOD`.
- Facebook stejně: `GET /api/auth/facebook` → `…/facebook/zpet`, ověření v `_lib/facebook.js`,
  test bez sítě `npm run test:facebook` (20 kontrol, v `predeploy`).
- `POST /api/auth/odkaz {email}` → e-mail s `/hra#odkaz=TOKEN` → appka pošle
  `POST /api/auth/odkaz/over {token}`.
- Nový hráč: `POST /api/auth/dokoncit {pruchod, nick, age13}` → profil bez PINu.
- Lokálně bez pošty vrací `/auth/odkaz` odkaz rovnou v odpovědi (`dev_odkaz`).
- Test: `npm run test:prihlaseni` (22 kontrol).
- Profil bez PINu se maže čerstvým přihlášením (token mladší 15 minut) místo PINu.
  V appce: přezdívka vpravo nahoře → Můj profil; nečerstvému nabídne přihlásit se znovu
  (`POST /api/auth/odkaz {sobe:true}` pošle odkaz na adresu z identity).
