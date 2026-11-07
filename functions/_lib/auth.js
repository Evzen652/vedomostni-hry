/**
 * Účty na přezdívku + PIN (docs/online-rezim.md, sekce 5). E-mail je NEPOVINNÝ
 * a slouží jedinému účelu — obnově zapomenutého PINu. Registrace ho nechce.
 *
 * Poznámka k síle PINu: čtyřmístný PIN je z podstaty slabý a žádné hashování to
 * nespraví. Skutečná ochrana je v tom, že za účtem není nic cenného — žádný e-mail,
 * platba ani osobní údaj — a že se přihlašování omezuje počtem pokusů.
 * Free plán Workers má strop na CPU, takže počet iterací PBKDF2 je kompromis:
 * dost na to, aby databáze nebyla čitelná jako plaintext, ne tolik, aby request spadl.
 */

const ITER = 15000;
const enc = new TextEncoder();

const b64 = buf => btoa(String.fromCharCode(...new Uint8Array(buf)));
const unb64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));

export async function hashPin(pin, saltB64) {
  const salt = saltB64 ? unb64(saltB64) : crypto.getRandomValues(new Uint8Array(16));
  const key = await crypto.subtle.importKey('raw', enc.encode(pin), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt, iterations: ITER, hash: 'SHA-256' }, key, 256);
  return b64(salt) + ':' + b64(bits);
}

// Účet založený přes Google nebo odkaz e-mailem (2026-11-06) PIN nemá. Tahle hodnota
// není platný tvar `sůl:otisk`, takže na ni nesedne žádný PIN (stejně jako u botů).
export const BEZ_PINU = '!';

export async function verifyPin(pin, stored) {
  // Bez dvojtečky to není otisk PINu (BEZ_PINU, bot). Dřív by `atob('!')` vyhodilo
  // výjimku a přihlášení přezdívkou na takový účet by skončilo chybou 500.
  if (!stored || !String(stored).includes(':')) return false;
  const [saltB64] = String(stored).split(':');
  if (!saltB64) return false;
  const again = await hashPin(pin, saltB64);
  // porovnání v konstantním čase
  if (again.length !== stored.length) return false;
  let diff = 0;
  for (let i = 0; i < again.length; i++) diff |= again.charCodeAt(i) ^ stored.charCodeAt(i);
  return diff === 0;
}

// ---------------------------------------------------------------- session token
// Bezstavový podepsaný token: uid.expiry.hmac — nepotřebuje tabulku relací.

const secretKey = async secret =>
  crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' },
                          false, ['sign', 'verify']);

const urlB64 = s => s.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unUrlB64 = s => s.replace(/-/g, '+').replace(/_/g, '/');

// Token nese od 2026-09-06 i `epoch` — čítač z účtu (`users.token_epoch`). Do té doby
// se přihlášení nedalo zneplatnit NIJAK: token platil 90 dní a změna PINu na něj neměla
// vliv, takže kdo někomu jednou půjčil odemčený telefon, neměl jak ho vypnout.
// Tvar je tedy `uid.exp.epoch.mac`; starší tokeny `uid.exp.mac` se berou jako epoch 0,
// což je i výchozí hodnota sloupce — migrace tedy nikoho neodhlásí.
// (Id nikdy neobsahuje tečku, viz `newId()` v game.js, takže dělení podle teček sedí.)
export async function signToken(userId, secret, days = 90, epoch = 0) {
  const exp = Date.now() + days * 86400000;
  const payload = userId + '.' + exp + '.' + (Number(epoch) || 0);
  const mac = await crypto.subtle.sign('HMAC', await secretKey(secret), enc.encode(payload));
  return payload + '.' + urlB64(b64(mac));
}

/** Vrací `{ uid, epoch }`, nebo null. Podpis se ověřuje VŽDY, i u starého tvaru. */
export async function verifyToken(token, secret) {
  if (!token) return null;
  const casti = String(token).split('.');
  if (casti.length < 3 || casti.length > 4) return null;
  const mac = casti.pop();
  const payload = casti.join('.');
  let ok = false;
  try {
    ok = await crypto.subtle.verify('HMAC', await secretKey(secret),
                                    unb64(unUrlB64(mac)), enc.encode(payload));
  } catch (e) {
    return null;                       // poškozený base64 v podpisu není chyba serveru
  }
  if (!ok) return null;
  const uid = casti[0];
  const exp = Number(casti[1]);
  const epoch = casti.length === 3 ? Number(casti[2]) : 0;
  if (!uid || !Number.isFinite(exp) || exp < Date.now()) return null;
  if (!Number.isFinite(epoch)) return null;
  return { uid, epoch };
}

/**
 * Vytáhne přihlášeného hráče z hlavičky Authorization nebo cookie.
 *
 * HOST Z TURNAJE PRO PARTU (`is_guest`, 2026-10-05) se vrací JEN s `{ host: true }`.
 * Výchozí je odmítnutí, takže každý endpoint, který na hosta nemyslí (fronta, výzvy,
 * žebříček, profil…), ho bere jako nepřihlášeného. Povoleno je to jen tam, kudy host
 * hraje: turnaj pro partu a otázky/odpovědi/rozbor jeho vlastní hry.
 */
export async function currentUser(request, env, opts) {
  const auth = request.headers.get('authorization') || '';
  let token = auth.startsWith('Bearer ') ? auth.slice(7) : null;
  if (!token) {
    const cookie = request.headers.get('cookie') || '';
    const m = cookie.match(/(?:^|;\s*)zk_session=([^;]+)/);
    if (m) token = decodeURIComponent(m[1]);
  }
  const overeny = await verifyToken(token, sessionSecret(env));
  if (!overeny) return null;
  const user = await env.DB.prepare(
    'SELECT id, nick, avatar, band, is_bot, is_guest, email, token_epoch, deleted_at FROM users WHERE id = ?')
    .bind(overeny.uid).first();
  if (!user) return null;
  // Smazaný profil je náhrobek kvůli cizí historii (viz DELETE /api/me), ne účet.
  // Stejně jako u login.js je tahle podmínka NEDOSAŽITELNÁ: mazání zvyšuje
  // `token_epoch`, takže každý dřív vydaný token padne o řádek níž. Žádný test na ni
  // nesáhne (ověřeno mutací) — je tu pro případ, že by epocha jednou přestala stačit.
  if (user.deleted_at) return null;
  // Účet mezitím zneplatnil starší přihlášení (dnes se to děje při obnově PINu).
  if ((user.token_epoch || 0) !== overeny.epoch) return null;
  if (user.is_guest && !(opts && opts.host)) return null;
  return user;
}

/**
 * Jak dávno byl token v hlavičce vydaný (ms), nebo Infinity. Profil bez PINu
 * (Google, odkaz e-mailem) potvrzuje citlivé akce ČERSTVÝM přihlášením místo PINu
 * (2026-11-06). Vydání se dopočítá z platnosti: tokeny se podepisují na 90 dní.
 * Podpis tu NEOVĚŘUJEME — volající to dělá přes currentUser/verifyToken.
 */
export const CERSTVE_MS = 15 * 60 * 1000;
export function vekPrihlaseni(request) {
  const auth = request.headers.get('authorization') || '';
  const t = auth.startsWith('Bearer ') ? auth.slice(7) : '';
  const exp = Number(String(t).split('.')[1]);
  if (!Number.isFinite(exp)) return Infinity;
  return Date.now() - (exp - 90 * 86400000);
}

export function sessionSecret(env) {
  // Lokálně: ALLOW_DEV_SECRET=1 v .dev.vars (viz .dev.vars.example, negituje se).
  if (env.SESSION_SECRET) return env.SESSION_SECRET;
  // Bez tajemství se smí běžet jen lokálně. Nasazená appka s touhle konstantou by
  // měla podpisový klíč veřejně na GitHubu — kdokoli by si podepsal token na cizí účet.
  if (env.ALLOW_DEV_SECRET) return 'dev-only-nepouzivat-v-produkci';
  throw new Error('SESSION_SECRET není nastavený. V produkci: wrangler pages secret put SESSION_SECRET');
}

// ---------------------------------------------------------------- přezdívky
const ADJ = ['Rychlý', 'Statečný', 'Chytrý', 'Veselý', 'Tichý', 'Zvědavý', 'Bystrý',
             'Odvážný', 'Šikovný', 'Mrštný', 'Pozorný', 'Neúnavný'];
const ADJ_F = ['Rychlá', 'Statečná', 'Chytrá', 'Veselá', 'Tichá', 'Zvědavá', 'Bystrá',
               'Odvážná', 'Šikovná', 'Mrštná', 'Pozorná', 'Neúnavná'];
const ANIMAL_M = ['rys', 'sokol', 'jelen', 'bobr', 'ježek', 'čáp', 'los', 'vlk', 'krtek'];
const ANIMAL_F = ['veverka', 'liška', 'vydra', 'sova', 'srna', 'kuna', 'lasička'];

/** Generovaná přezdívka pro dětské pásmo — nula moderace, nula skrytých vzkazů. */
export function generateNick() {
  const pick = a => a[Math.floor(Math.random() * a.length)];
  const female = Math.random() < 0.5;
  const adj = female ? pick(ADJ_F) : pick(ADJ);
  const animal = female ? pick(ANIMAL_F) : pick(ANIMAL_M);
  return adj + ' ' + animal + ' ' + (10 + Math.floor(Math.random() * 90));
}

/** Přezdívka pro starší pásma: povolí jen neškodné znaky. */
export function validateNick(nick) {
  const n = String(nick || '').trim().replace(/\s+/g, ' ');
  if (n.length < 3) return { error: 'přezdívka musí mít aspoň 3 znaky' };
  if (n.length > 20) return { error: 'přezdívka smí mít nejvýš 20 znaků' };
  if (!/^[\p{L}\p{N} _-]+$/u.test(n)) return { error: 'přezdívka smí mít jen písmena, číslice, mezeru, _ a -' };
  return { nick: n };
}

/**
 * Název turnaje. Je to jediné volné textové pole v celé appce, které vidí CIZÍ lidé —
 * a do 2026-09-06 se nekontrolovalo vůbec (jen `trim().slice(0,40)`), takže se do něj
 * dal napsat vzkaz komukoli v pásmu, HTML i cokoli jiného. Escapování na výstupu z toho
 * dělá neškodný text, ne neškodný KANÁL: dětské přezdívky jsou generované právě proto,
 * aby se do nich nedal schovat vzkaz, a tohle to obcházelo jinými dveřmi.
 * Proto stejná znaková sada jako u přezdívek — a v dětském pásmu se název nebere vůbec
 * (viz tournament/index.js).
 */
export function validateTournamentName(name) {
  const n = String(name || '').trim().replace(/\s+/g, ' ');
  if (n.length < 3) return { error: 'název turnaje musí mít aspoň 3 znaky' };
  if (n.length > 40) return { error: 'název turnaje smí mít nejvýš 40 znaků' };
  if (!/^[\p{L}\p{N} _-]+$/u.test(n)) {
    return { error: 'název turnaje smí mít jen písmena, číslice, mezeru, _ a -' };
  }
  return { name: n };
}

/**
 * Avatar je index do sady obrázků, ne text. Do 2026-09-06 se bral jak přišel
 * (`String(body.avatar || '1')`), takže se registrací dal uložit řetězec libovolné
 * délky — ověřeno 10 000 znaků. Klient ho neposílá vůbec, takže se tím nic neomezuje.
 */
export function validateAvatar(avatar) {
  const a = String(avatar == null ? '' : avatar).trim();
  return /^[1-9][0-9]?$/.test(a) ? a : '1';
}

export function validatePin(pin) {
  const p = String(pin || '');
  if (!/^\d{4,8}$/.test(p)) return { error: 'PIN musí být 4 až 8 číslic' };
  return { pin: p };
}

// ---------------------------------------------------------------- e-mail (nepovinný)
export function validateEmail(email) {
  const e = String(email || '').trim().toLowerCase();
  if (!e) return { error: 'e-mail je prázdný' };
  if (e.length > 254) return { error: 'e-mail je moc dlouhý' };
  // Schválně volná kontrola: přísné regulární výrazy na e-maily odmítají platné adresy.
  // Skutečné ověření dělá až to, že na adresu dorazí odkaz.
  if (!/^[^\s@]+@[^\s@.]+\.[^\s@]{2,}$/.test(e)) return { error: 'tohle nevypadá jako e-mail' };
  return { email: e };
}

// ---------------------------------------------------------------- obnova PINu
/** Token pro reset. Vrací dvojici: co jde do odkazu a co se uloží do databáze. */
export async function newResetToken() {
  const raw = urlB64(b64(crypto.getRandomValues(new Uint8Array(32))));
  return { token: raw, hash: await sha256hex(raw) };
}

export async function sha256hex(text) {
  const bits = await crypto.subtle.digest('SHA-256', enc.encode(text));
  return [...new Uint8Array(bits)].map(b => b.toString(16).padStart(2, '0')).join('');
}
