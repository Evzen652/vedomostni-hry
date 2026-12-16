-- Schéma D1 pro online režim. Viz docs/online-rezim.md.
-- Aplikace:  npm run db:init        (lokálně, smaže a postaví znovu)

-- POZOR: každá nová tabulka musí přibýt i sem. Když se na to zapomene, skript
-- spadne v půlce na „table X already exists" a databáze zůstane rozestavěná —
-- s částí tabulek starých a částí nových.
-- Živý kvíz (2026-11-05), viz migrations/2026-11-05-kviz.sql.
DROP TABLE IF EXISTS question_i18n;
DROP TABLE IF EXISTS login_links;
DROP TABLE IF EXISTS user_identities;
DROP TABLE IF EXISTS push_odeslano;
DROP TABLE IF EXISTS fb_prispevky;
DROP TABLE IF EXISTS push_odbery;
DROP TABLE IF EXISTS denni_stat;
DROP TABLE IF EXISTS denni_odpovedi;
DROP TABLE IF EXISTS denni_hraci;
DROP TABLE IF EXISTS denni;
DROP TABLE IF EXISTS kviz_otevreno;
DROP TABLE IF EXISTS kviz_pouzite;
DROP TABLE IF EXISTS kviz_odpovedi;
DROP TABLE IF EXISTS kviz_hraci;
DROP TABLE IF EXISTS kvizy;
DROP TABLE IF EXISTS party_players;
DROP TABLE IF EXISTS parties;
DROP TABLE IF EXISTS reg_attempts;
DROP TABLE IF EXISTS pin_resets;
-- q_served a replay_answers sem přibyly 2026-09-04, o dost později než tabulky samy:
-- do té doby `db:init` nad existující databází spadl přesně tím způsobem, před kterým
-- varuje odstavec výš. Hlídá to `test:offline` (sekce „schema.sql").
DROP TABLE IF EXISTS q_served;
DROP TABLE IF EXISTS replay_answers;
DROP TABLE IF EXISTS game_answers;
DROP TABLE IF EXISTS game_players;
DROP TABLE IF EXISTS games;
DROP TABLE IF EXISTS seen_questions;
DROP TABLE IF EXISTS ratings;
DROP TABLE IF EXISTS challenges;
DROP TABLE IF EXISTS friends;
DROP TABLE IF EXISTS queue;
DROP TABLE IF EXISTS tournament_queue;
DROP TABLE IF EXISTS tournament_players;
DROP TABLE IF EXISTS tournaments;
DROP TABLE IF EXISTS users;
DROP TABLE IF EXISTS bots;
DROP TABLE IF EXISTS daily;
DROP TABLE IF EXISTS questions;

-- ---------------------------------------------------------------- otázky
-- Sloupec `answer` je jediné místo, kde správná odpověď žije, a NIKDY neopouští
-- server před odesláním tipu (docs/online-rezim.md, Anti-cheat).
CREATE TABLE questions (
  id           TEXT PRIMARY KEY,
  cc           TEXT NOT NULL,
  country      TEXT NOT NULL,
  band         TEXT NOT NULL,          -- deti | starsi | dospeli
  section      TEXT NOT NULL,
  question     TEXT NOT NULL,
  answer       TEXT NOT NULL,
  distractors  TEXT NOT NULL,          -- JSON pole tří řetězců
  quip_correct TEXT,
  quip_wrong   TEXT,
  explanation  TEXT,
  more_fact    TEXT,
  about        TEXT,
  -- Obtížnost ★–★★★ ze zdrojových dat. Není to totéž co `band`: ten se z ní jen odvozuje
  -- (kids → deti, ≤2 → starsi, jinak dospeli), takže zpětně z pásma nejde zjistit —
  -- „starsi" míchá 1 a 2 dohromady. Online hra ji potřebuje na štítek u otázky.
  -- `kids` se neukládá, je to totéž co band='deti'.
  difficulty   INTEGER NOT NULL DEFAULT 1,
  -- Rating otázky se dopočítá z úspěšnosti hráčů; `difficulty` k tomu použít nejde,
  -- uvnitř pásma má nulový rozptyl. Do prvního sběru dat sedí na středu.
  rating       REAL    NOT NULL DEFAULT 1500,
  served       INTEGER NOT NULL DEFAULT 0,
  hit          INTEGER NOT NULL DEFAULT 0,
  -- SERVEROVÁ OTÁZKA: do veřejného webu se nekopíruje (build-public.js ji z
  -- `dist/data/questions/*.json` vyhodí), takže její správná odpověď nikde venku není.
  -- Offline hra ji tím pádem nikdy nedostane — hraje se jen online. Řeší to jediný
  -- otevřený problém integrity: fond je společný, ale odpovědi musí být v prohlížeči,
  -- takže si je dosud mohl kdokoli dohledat i pro hodnocenou hru. `pickQuestions`
  -- serverové otázky preferuje a zbytek dobírá z veřejných, dokud jich není dost.
  online_only  INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX idx_questions_band ON questions(band);
CREATE INDEX idx_questions_online ON questions(band, online_only);

-- ---------------------------------------------------------------- hráči
-- Bez e-mailu: přezdívka + PIN. Dětské pásmo dostává generovanou přezdívku,
-- aby nešlo schovat vzkaz do jména a odpadla moderace.
-- `token_epoch` (níž) je jediná cesta, jak zneplatnit vydané přihlášení: token je
-- bezstavový a platí 90 dní, takže bez čítače v účtu by ho nešlo odvolat vůbec.
CREATE TABLE users (
  id           TEXT PRIMARY KEY,
  nick         TEXT NOT NULL UNIQUE,
  nick_lower   TEXT NOT NULL UNIQUE,
  avatar       TEXT NOT NULL DEFAULT '1',
  pin_hash     TEXT NOT NULL,
  band         TEXT NOT NULL,
  is_bot       INTEGER NOT NULL DEFAULT 0,
  created_at   INTEGER NOT NULL,
  -- Kód pro přidání do přátel. Přátelství jde navázat JEN přes něj, ne vyhledáním
  -- přezdívky — díky tomu nemůže cizí člověk oslovit dítě, aniž by mu ho někdo dal.
  friend_code  TEXT UNIQUE,
  -- Skutečná ochrana slabého PINu není hashování, ale omezení počtu pokusů.
  login_fails  INTEGER NOT NULL DEFAULT 0,
  locked_until INTEGER NOT NULL DEFAULT 0,
  -- Čítač, který se propisuje do podepsaného tokenu. Zvýšení ODHLÁSÍ všechna zařízení
  -- (dnes se to děje při obnově PINu). Bez něj se vydaný token nedal zneplatnit nijak
  -- a platil 90 dní bez ohledu na to, co majitel udělal. (2026-09-06)
  token_epoch  INTEGER NOT NULL DEFAULT 0,
  -- Smazaný profil se z tabulky NEMAŽE: `game_players` na něj odkazuje, takže by se tím
  -- cizím hráčům rozpadla jejich vlastní historie. Místo toho se přepíše na náhrobek
  -- (jméno „Smazaný hráč", bez e-mailu, bez kódu, nepoužitelný PIN) a tenhle sloupec
  -- říká, že se na něj nedá přihlásit ani ho použít. (2026-09-07)
  deleted_at   INTEGER NOT NULL DEFAULT 0,
  -- Totéž pro hádání cizího friend_code. Kód je JEDINÁ ochrana dětí před oslovením
  -- cizím člověkem, ale prostor 31^6 nechrání sám o sobě: útočník nehledá konkrétní
  -- dítě, stačí mu JAKÉKOLI, takže očekávaný počet pokusů klesá s počtem účtů.
  -- Klouzavé okno (ne zámek jako u loginu — ten se při zamčení resetuje na nulu,
  -- takže útočníka nezpomalí víc než prvních 10 minut). (2026-09-01)
  friend_tries    INTEGER NOT NULL DEFAULT 0,
  friend_tries_at INTEGER NOT NULL DEFAULT 0,
  -- Klouzavé okno na zakládání her a turnajů (2026-09-02) — bez limitu šlo skriptem
  -- zaplavit tabulky games/tournaments donekonečna. Odděleně od friend_tries: založení
  -- hry není „neúspěch", počítá se KAŽDÝ pokus, ne jen ty co selžou.
  game_tries      INTEGER NOT NULL DEFAULT 0,
  game_tries_at   INTEGER NOT NULL DEFAULT 0,
  tourney_tries    INTEGER NOT NULL DEFAULT 0,
  tourney_tries_at INTEGER NOT NULL DEFAULT 0,
  -- Klouzavé okno na výzvy podle přezdívky (2026-09-26). Bez něj by šlo kohokoli
  -- zasypat výzvami — přezdívka je veřejná (žebříček), takže cíl najde každý.
  challenge_tries    INTEGER NOT NULL DEFAULT 0,
  challenge_tries_at INTEGER NOT NULL DEFAULT 0,
  -- NEPOVINNÝ e-mail, jediné k čemu slouží je obnova zapomenutého PINu.
  -- Schválně BEZ UNIQUE: rodič musí smět mít stejný e-mail u víc dětí.
  -- U dětského pásma ho má vyplnit rodič (viz docs/online-rezim.md, sekce 5).
  email        TEXT,
  -- Host z turnaje pro partu (2026-10-05): hraje jen tam, bez profilu a ratingu.
  -- currentUser() ho bez výslovného povolení nikam jinam nepustí.
  is_guest       INTEGER NOT NULL DEFAULT 0,
  party_tries    INTEGER NOT NULL DEFAULT 0,
  party_tries_at INTEGER NOT NULL DEFAULT 0
);

-- Přátelství je oboustranné: ukládají se oba směry, ať se dá číst jedním dotazem.
-- PŘÁTELÉ SE OD 2026-09-26 NEPOUŽÍVAJÍ — nahradily je výzvy podle přezdívky (níž).
-- Tabulka i `users.friend_code` v schématu ZŮSTÁVAJÍ: na produkci v nich můžou být
-- řádky a jejich smazání by byla destruktivní migrace bez jakéhokoli přínosu. Nikdo
-- do nich nepíše ani z nich nečte; úklid při smazání profilu (me.js) je neškodný.
CREATE TABLE friends (
  user_id    TEXT NOT NULL,
  friend_id  TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  PRIMARY KEY (user_id, friend_id)
);

-- Výzvy podle přezdívky (2026-09-26). Proč vlastní tabulka a ne stav ve `games`:
-- nepřijatá výzva NESMÍ být hrou. Jako řádek v `games` by ji potkal `expireStaleGames`
-- a po 48 h vyrovnal — soupeři by naskočila hodnocená prohra za partii, kterou nikdy
-- neviděl (otevřený nález u odvety). Hra tu vzniká teprve PŘIJETÍM.
-- UNIQUE(from_user, to_user): jedna čekající výzva na dvojici.
-- Turnaj pro partu (2026-10-05) — viz migrations/2026-10-05-parta.sql.
CREATE TABLE parties (
  id           TEXT PRIMARY KEY,
  name         TEXT NOT NULL,
  owner_id     TEXT NOT NULL,
  band         TEXT NOT NULL,
  limit_s      INTEGER NOT NULL,
  question_ids TEXT NOT NULL,
  orders       TEXT NOT NULL,
  starts_at    INTEGER NOT NULL,
  ends_at      INTEGER NOT NULL,
  created_at   INTEGER NOT NULL
);
CREATE INDEX idx_parties_end ON parties(ends_at);
CREATE TABLE party_players (
  party_id   TEXT NOT NULL,
  user_id    TEXT NOT NULL,
  name       TEXT NOT NULL,
  name_lower TEXT NOT NULL,
  game_id    TEXT,
  joined_at  INTEGER NOT NULL,
  PRIMARY KEY (party_id, user_id),
  UNIQUE (party_id, name_lower)
);

CREATE TABLE challenges (
  id          TEXT PRIMARY KEY,
  from_user   TEXT NOT NULL,
  to_user     TEXT NOT NULL,
  band        TEXT NOT NULL,
  created_at  INTEGER NOT NULL,
  UNIQUE (from_user, to_user)
);
CREATE INDEX idx_challenges_to ON challenges(to_user, created_at);

-- Rating zvlášť za pásmo (různé fondy = neporovnatelné). Časová kontrola se nedělí.
CREATE TABLE ratings (
  user_id  TEXT NOT NULL,
  band     TEXT NOT NULL,
  rating   REAL NOT NULL DEFAULT 1500,
  rd       REAL NOT NULL DEFAULT 350,
  sigma    REAL NOT NULL DEFAULT 0.06,
  games    INTEGER NOT NULL DEFAULT 0,
  wins     INTEGER NOT NULL DEFAULT 0,
  draws    INTEGER NOT NULL DEFAULT 0,
  losses   INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (user_id, band)
);

-- Boti mají řádek v users (is_bot=1) a navíc svou sílu.
CREATE TABLE bots (
  user_id  TEXT PRIMARY KEY,
  strength REAL NOT NULL          -- rating, na který se bot tváří; kalibruje se z výsledků
);

-- Co hráč viděl. Duel losuje z průniku neviděných obou hráčů (férovost, sekce 4).
CREATE TABLE seen_questions (
  user_id     TEXT NOT NULL,
  question_id TEXT NOT NULL,
  seen_at     INTEGER NOT NULL,
  PRIMARY KEY (user_id, question_id)
);

-- ---------------------------------------------------------------- hry
-- Hra = pevný seznam otázek včetně pořadí odpovědí, zafixovaný při založení.
-- Bez toho nejde férové porovnání ani rozbor „ty jsi klikl B, on A".
CREATE TABLE games (
  id           TEXT PRIMARY KEY,
  mode         TEXT NOT NULL,          -- solo | odkaz | duel | daily
  band         TEXT NOT NULL,
  limit_s      INTEGER NOT NULL,
  question_ids TEXT NOT NULL,          -- JSON pole ID otázek
  orders       TEXT NOT NULL,          -- JSON: pro každou otázku pořadí zdrojů (0 = answer)
  created_at   INTEGER NOT NULL,
  status       TEXT NOT NULL DEFAULT 'open',   -- open | done
  rated        INTEGER NOT NULL DEFAULT 0,
  daily_date   TEXT,                             -- u režimu daily
  tournament_id TEXT,                            -- u režimu turnaj
  party_id     TEXT                              -- u režimu parta (turnaj pro partu)
);

-- Jeden řádek na účastníka. Sólo hra má jednoho, souboj dva.
CREATE TABLE game_players (
  game_id     TEXT NOT NULL,
  user_id     TEXT NOT NULL,
  slot        INTEGER NOT NULL,        -- 0 = zakladatel, 1 = vyzvaný
  score       INTEGER NOT NULL DEFAULT 0,
  answered    INTEGER NOT NULL DEFAULT 0,
  finished_at INTEGER,
  PRIMARY KEY (game_id, user_id)
);
CREATE INDEX idx_gp_user ON game_players(user_id);
-- Jeden hráč na slot, vynucené databází. PK je (game_id, user_id), takže na slot
-- žádná unikátnost nebyla a `SELECT počet → INSERT` v join.js/bot.js měl mezi sebou
-- mezeru: dva lidé s přeposlaným odkazem (nebo join současně s /bot) se vložili oba
-- jako slot 1. Souboj pro dva pak měl tři hráče a settle.js ho na `players.length !== 2`
-- tiše uzavřel BEZ ratingu a bez určení vítěze. (2026-09-01)
CREATE UNIQUE INDEX idx_gp_slot ON game_players(game_id, slot);

-- Kdy server vydal kterou otázku. Bez tohohle byl ČAS ODPOVĚDI čistě klientský údaj:
-- `ms` se posílalo v těle požadavku a server neměl s čím ho porovnat, takže `ms: 0`
-- dalo vždycky maximum bodů a limit 10 s žil jen v prohlížeči. Rating, denní žebříček
-- i turnajové pořadí se tím daly nastavit curlem. (2026-09-01)
--
-- Zapisuje se `INSERT OR IGNORE`, takže opakované načtení otázky NERESETUJE stopky —
-- jinak by stačilo požádat o otázku znovu těsně před odesláním odpovědi.
-- Boti sem nezapisují: `botPlay` skládá řádky do game_answers napřímo, bez endpointu.
CREATE TABLE q_served (
  game_id   TEXT    NOT NULL,
  user_id   TEXT    NOT NULL,
  q_index   INTEGER NOT NULL,
  served_at INTEGER NOT NULL,
  PRIMARY KEY (game_id, user_id, q_index)
);

CREATE TABLE game_answers (
  game_id  TEXT    NOT NULL,
  user_id  TEXT    NOT NULL,
  q_index  INTEGER NOT NULL,
  pick     INTEGER NOT NULL,           -- index v zobrazeném pořadí, -1 = vypršel čas
  ms       INTEGER NOT NULL,
  correct  INTEGER NOT NULL,
  points   INTEGER NOT NULL,
  PRIMARY KEY (game_id, user_id, q_index)
);

-- Banka SKUTEČNÝCH lidských odpovědí po otázkách — palivo pro „ghost" soupeře.
-- Soupeř v online hře nemusí být syntetický bot: `botPlay` z týhle banky přehraje
-- reálnou lidskou odpověď na tutéž otázku (její `correct` + `ms`), takže má lidské
-- načasování i chyby a nedá se prokouknout jako skript. Chybí-li otázka v bance,
-- spadne na pravděpodobnostní model bota (bot.js) — otázku po otázce.
--   * Plní se v `settleIfDone` z odpovědí LIDSKÝCH hráčů (daily/duel/odkaz). Boti ani
--     ghost sem nepřispívají (píšou pod účet s `is_bot=1`), takže žádná zpětná smyčka.
--   * Anonymní SCHVÁLNĚ: bez user_id a bez přezdívky. Nese jen chování (trefa + čas),
--     ne identitu — kvůli soukromí a aby to nebyla impersonace konkrétního účtu.
--   * `question_id` (ne q_index): q_index je pozice v `games.question_ids`, jiná hra od
--     hry; banka se klíčuje otázkou, aby šla dohledat napříč hrami.
CREATE TABLE replay_answers (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  question_id TEXT    NOT NULL,
  band        TEXT    NOT NULL,        -- filtr pásma: děti přehrávají jen z dětských her
  correct     INTEGER NOT NULL,
  ms          INTEGER NOT NULL
);
CREATE INDEX idx_replay_q ON replay_answers(question_id, band);

-- Fronta na živý duel. Spárování zapíše oběma game_id, takže druhý hráč se to
-- dozví při dalším dotazu. Místo WebSocketu se dotazuje po dvou sekundách —
-- pro otázku s limitem 10–20 s je to k nerozeznání a nepotřebuje to Durable Objects.
CREATE TABLE queue (
  user_id      TEXT PRIMARY KEY,
  band         TEXT NOT NULL,
  time_control TEXT NOT NULL,
  rating       REAL NOT NULL,
  joined_at    INTEGER NOT NULL,
  game_id      TEXT
);
CREATE INDEX idx_queue_lookup ON queue(band, time_control, game_id);

-- Denní pětka: pro všechny na světě stejná, jeden pokus.
CREATE TABLE daily (
  date         TEXT NOT NULL,
  band         TEXT NOT NULL,
  question_ids TEXT NOT NULL,
  orders       TEXT NOT NULL,
  PRIMARY KEY (date, band)
);

-- ---------------------------------------------------------------- turnaje (aréna)
-- Časové okno, kdy hráči odehrají co nejvíc kol proti sobě (nebo botovi, když
-- zrovna nikdo nečeká) a body z jednotlivých her se sčítají do žebříčku turnaje.
-- Kola samotná jsou obyčejné hry (games.mode='turnaj', tournament_id vyplněný),
-- nehodnocené v Glicku — sčítají se jen sem (docs/online-rezim.md, sekce 9).
CREATE TABLE tournaments (
  id           TEXT PRIMARY KEY,
  band         TEXT NOT NULL,
  time_control TEXT NOT NULL,
  name         TEXT NOT NULL,
  starts_at    INTEGER NOT NULL,
  duration_min INTEGER NOT NULL,
  created_by   TEXT NOT NULL,
  created_at   INTEGER NOT NULL
);
CREATE INDEX idx_tournaments_band ON tournaments(band, starts_at);

CREATE TABLE tournament_players (
  tournament_id TEXT    NOT NULL,
  user_id       TEXT    NOT NULL,
  score         INTEGER NOT NULL DEFAULT 0,
  games_played  INTEGER NOT NULL DEFAULT 0,
  joined_at     INTEGER NOT NULL,
  PRIMARY KEY (tournament_id, user_id)
);
CREATE INDEX idx_tp_user ON tournament_players(user_id);

-- Fronta na spárování UVNITŘ jednoho turnaje. Samostatná od `queue` (živý duel),
-- protože klíč jen podle user_id by hráči bránil čekat ve dvou frontách najednou
-- (na ranked duel i na kolo turnaje).
CREATE TABLE tournament_queue (
  tournament_id TEXT NOT NULL,
  user_id       TEXT NOT NULL,
  joined_at     INTEGER NOT NULL,
  game_id       TEXT,
  PRIMARY KEY (tournament_id, user_id)
);
CREATE INDEX idx_tq_lookup ON tournament_queue(tournament_id, game_id);

-- Klouzavé okno na registraci, klíčované IP adresou (2026-09-02) — v době založení
-- účet ještě neexistuje, takže limit nejde pověsit na `users` jako u friend_tries.
-- Bez tohohle šlo skriptem navyrábět libovolný počet účtů (sybil farming ratingu
-- i denního žebříčku). Klíč je syrová IP, ne hash — tabulka nedrží nic citlivějšího,
-- co by stálo za maskování, a hash by jen znemožnil ruční kontrolu při ladění.
CREATE TABLE reg_attempts (
  ip       TEXT PRIMARY KEY,
  tries    INTEGER NOT NULL DEFAULT 0,
  tries_at INTEGER NOT NULL DEFAULT 0
);

-- ---------------------------------------------------------------- obnova PINu
-- Token se ukládá jen jako otisk: kdo by se dostal k databázi, nesmí z ní
-- vyčíst platné odkazy na reset. Jednorázový a s krátkou platností.
CREATE TABLE pin_resets (
  token_hash TEXT PRIMARY KEY,
  user_id    TEXT NOT NULL REFERENCES users(id),
  expires_at INTEGER NOT NULL,
  used_at    INTEGER,
  created_at INTEGER NOT NULL
);
CREATE INDEX idx_pin_resets_user ON pin_resets(user_id, created_at);

-- ---------------------------------------------------------------- živý kvíz
-- (2026-11-05) Totéž co migrations/2026-11-05-kviz.sql — při změně uprav oboje.
-- Jeden večer. Průběh je čistá funkce `starts_at` a čtyř délek (kviz.js → casy()),
-- takže se nikde neukládá „aktuální otázka". `konec_at` je odvozený, uložený kvůli dotazu.
CREATE TABLE kvizy (
  id           TEXT PRIMARY KEY,
  starts_at    INTEGER NOT NULL,
  konec_at     INTEGER NOT NULL,
  kol          INTEGER NOT NULL,
  na_kolo      INTEGER NOT NULL,
  limit_s      INTEGER NOT NULL,
  odhaleni_s   INTEGER NOT NULL,
  prestavka_s  INTEGER NOT NULL,
  question_ids TEXT NOT NULL,
  orders       TEXT NOT NULL,
  -- Sbírka do přestávek („pro dobrou věc"): JSON {nazev, text, url}, jinak NULL.
  charita      TEXT,
  created_at   INTEGER NOT NULL
);
CREATE INDEX idx_kvizy_konec ON kvizy(konec_at);

-- Kdo se do večera přihlásil. `score` a `spravne` se navyšují s každou odpovědí.
-- `zdroj` = odkud hráč přišel (`?zdroj=fb-streda` v odkazu z reklamy) — bez sledovacího pixelu.
CREATE TABLE kviz_hraci (
  kviz_id      TEXT NOT NULL,
  user_id      TEXT NOT NULL,
  score        INTEGER NOT NULL DEFAULT 0,
  spravne      INTEGER NOT NULL DEFAULT 0,
  zdroj        TEXT,
  prihlasen_at INTEGER NOT NULL,
  PRIMARY KEY (kviz_id, user_id)
);
CREATE INDEX idx_kviz_hraci_score ON kviz_hraci(kviz_id, score);

-- Odpovědi. PK zaručuje jednu odpověď na otázku i při dvojkliku nebo opakování po výpadku sítě.
CREATE TABLE kviz_odpovedi (
  kviz_id  TEXT NOT NULL,
  user_id  TEXT NOT NULL,
  q_index  INTEGER NOT NULL,
  pick     INTEGER NOT NULL,
  ms       INTEGER NOT NULL,
  correct  INTEGER NOT NULL,
  points   INTEGER NOT NULL,
  PRIMARY KEY (kviz_id, user_id, q_index)
);
CREATE INDEX idx_kviz_odp_q ON kviz_odpovedi(kviz_id, q_index);

-- Kolo vlastním tempem (2026-12-09, migrations/2026-12-09-vlastni-tempo.sql): kdy si hráč
-- otázku otevřel. Stopky běží od tohohle okamžiku; INSERT OR IGNORE = opakované načtení
-- čas nevynuluje.
CREATE TABLE kviz_otevreno (
  kviz_id     TEXT NOT NULL,
  user_id     TEXT NOT NULL,
  q_index     INTEGER NOT NULL,
  otevreno_at INTEGER NOT NULL,
  PRIMARY KEY (kviz_id, user_id, q_index)
);

-- Otázka, která jednou padla v kvízu, se do dalšího nevrací (a později se uvolní do archivu).
CREATE TABLE kviz_pouzite (
  question_id TEXT PRIMARY KEY,
  kviz_id     TEXT NOT NULL,
  pouzito_at  INTEGER NOT NULL
);

-- Přihlášení přes Google a odkazem e-mailem (2026-11-06). JEN PŘIDÁVÁ, nic nemaže
-- (CLAUDE.md: návrat k původní verzi musí zůstat možný, databáze jen přírůstkově).

-- Kdo se přihlásil čím. provider = 'google' | 'email' (později 'facebook'),
-- subject = neměnné ID účtu u poskytovatele (u e-mailu sama adresa malými písmeny).
-- Jméno ani fotku od poskytovatele NEUKLÁDÁME — v pořadí se ukazuje jen přezdívka.
CREATE TABLE user_identities (
  provider   TEXT NOT NULL,
  subject    TEXT NOT NULL,
  user_id    TEXT NOT NULL,
  email      TEXT,
  created_at INTEGER NOT NULL,
  PRIMARY KEY (provider, subject)
);
CREATE INDEX IF NOT EXISTS idx_identities_user ON user_identities(user_id);

-- Jednorázové přihlašovací odkazy poslané e-mailem. Ukládá se jen otisk tokenu.
CREATE TABLE login_links (
  token_hash TEXT PRIMARY KEY,
  email      TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  expires_at INTEGER NOT NULL,
  used_at    INTEGER
);
CREATE INDEX IF NOT EXISTS idx_login_links_email ON login_links(email, created_at);

-- Překlady otázek do dalších jazyků (2026-12-09, docs/vicejazycnost.md).
-- Jen přírůstek: nová tabulka, nic se nemaže ani nemění. Bez proměnné KVIZ_JAZYKY ji
-- appka nečte vůbec, takže migrace je bezpečná i v produkci.
CREATE TABLE question_i18n (
  id           TEXT NOT NULL,          -- questions.id
  lang         TEXT NOT NULL,          -- sk | pl | de | en | es
  question     TEXT NOT NULL,
  answer       TEXT NOT NULL,
  distractors  TEXT NOT NULL,          -- JSON pole tří řetězců, STEJNÉ POŘADÍ jako v questions
  quip_correct TEXT,
  quip_wrong   TEXT,
  explanation  TEXT,
  more_fact    TEXT,
  about        TEXT,
  PRIMARY KEY (id, lang)
);

-- Oznámení ze serveru, tzv. web push (2026-12-09). JEN PŘIDÁVÁ, nic nemaže.
-- Hráč povolí oznámení → prohlížeč dá adresu zařízení (endpoint) a dva klíče; server na ni
-- 15 minut před večerem a při startu pošle zašifrované oznámení (functions/_lib/webpush.js).
--

-- Odběry. Endpoint je adresa u push služby prohlížeče (Google, Mozilla, Apple) a je jedinečná
-- pro zařízení. `lang` = jazyk appky, ve kterém se oznámení napíše.
CREATE TABLE IF NOT EXISTS push_odbery (
  endpoint   TEXT PRIMARY KEY,
  user_id    TEXT NOT NULL,
  p256dh     TEXT NOT NULL,
  auth       TEXT NOT NULL,
  lang       TEXT NOT NULL DEFAULT 'cs',
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_push_user ON push_odbery(user_id);

-- Co už odešlo. Řádek se zapíše PŘED odesláním (INSERT OR IGNORE = zámek), takže dvě
-- souběžná spuštění budíku nepošlou totéž dvakrát a rozesílka po dávkách ví, kde pokračovat.
CREATE TABLE IF NOT EXISTS push_odeslano (
  kviz_id     TEXT NOT NULL,
  druh        TEXT NOT NULL,
  endpoint    TEXT NOT NULL,
  odeslano_at INTEGER NOT NULL,
  PRIMARY KEY (kviz_id, druh, endpoint)
);

-- (2026-12-16) Totéž co migrations/2026-12-16-fb-vitez.sql. Vítěz dne na facebookové stránce a na Instagramu: co už se zveřejnilo. Jen CREATE.
-- Řádek se zapisuje PŘED odesláním (zámek proti dvojímu příspěvku), viz functions/_lib/fb-vitez.js.
-- Každý kanál (fb, ig) má vlastní řádek, takže výpadek jednoho neblokuje druhý.
CREATE TABLE IF NOT EXISTS fb_prispevky (
  den     TEXT NOT NULL,             -- 'RRRR-MM-DD', den, jehož vítěz se zveřejňuje
  kanal   TEXT NOT NULL,             -- fb | ig
  stav    TEXT NOT NULL,             -- odesilam | ok | chyba
  pokusy  INTEGER NOT NULL DEFAULT 1,
  post_id TEXT,
  chyba   TEXT,
  at      INTEGER NOT NULL,
  PRIMARY KEY (den, kanal)
);

-- (2026-12-13) Totéž co migrations/2026-12-14-denni.sql — při změně uprav oboje.
-- Sada jednoho dne (pražského). Zakládá se sama při prvním dotazu toho dne.
CREATE TABLE IF NOT EXISTS denni (
  den          TEXT PRIMARY KEY,      -- 'RRRR-MM-DD'
  question_ids TEXT NOT NULL,
  orders       TEXT NOT NULL,
  created_at   INTEGER NOT NULL
);

-- Kdo ten den hraje. `hrac` = id profilu, nebo 'h:' + náhodné číslo prohlížeče (host bez
-- profilu). Po přihlášení se řádky hosta přepíšou na profil (denni.js → prevezmi).
CREATE TABLE IF NOT EXISTS denni_hraci (
  den          TEXT NOT NULL,
  hrac         TEXT NOT NULL,
  user_id      TEXT,                  -- NULL = host, do pořadí se jménem nepatří
  score        INTEGER NOT NULL DEFAULT 0,
  spravne      INTEGER NOT NULL DEFAULT 0,
  zdroj        TEXT,
  zacatek_at   INTEGER NOT NULL,
  dokonceno_at INTEGER,
  cas_ms       INTEGER NOT NULL DEFAULT 300000,   -- viz 2026-12-15-vitez-dne.sql
  soutez       INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (den, hrac)
);
CREATE INDEX IF NOT EXISTS idx_denni_hraci_hrac ON denni_hraci(hrac, den);

-- Otevření otázky (od něj běží stopky) a odpověď v jednom řádku. pick NULL = bez tipu.
CREATE TABLE IF NOT EXISTS denni_odpovedi (
  den         TEXT NOT NULL,
  hrac        TEXT NOT NULL,
  q_index     INTEGER NOT NULL,
  otevreno_at INTEGER NOT NULL,
  pick        INTEGER,
  ms          INTEGER,
  correct     INTEGER NOT NULL DEFAULT 0,
  points      INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (den, hrac, q_index)
);

-- Úspěšnost otázek dne jako počítadlo. Počítat ji z odpovědí by při tisíci hráčích přečetlo
-- deset tisíc řádků na KAŽDÉHO, kdo dohraje, a to by vyčerpalo denní limit D1.
CREATE TABLE IF NOT EXISTS denni_stat (
  den        TEXT NOT NULL,
  q_index    INTEGER NOT NULL,
  odpovedelo INTEGER NOT NULL DEFAULT 0,
  trefilo    INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (den, q_index)
);
