import { json, fail, newId } from '../../_lib/game.js';
import { signToken, sessionSecret, validateNick, BEZ_PINU } from '../../_lib/auth.js';
import { over } from '../../_lib/prihlaseni.js';

/**
 * POST /api/auth/dokoncit  { pruchod, nick, age13 } — založí profil po přihlášení
 * přes Google nebo odkazem e-mailem (2026-11-06).
 *
 * `pruchod` vydal server (prihlaseni.js → prihlasIdentitu) a nese ověřenou identitu;
 * klient ji podvrhnout nemůže, je podepsaná a platí 30 minut. Stejně jako u registrace
 * přezdívkou se bez `age13: true` profil nezaloží.
 *
 * Profil nemá PIN (BEZ_PINU) — přihlašuje se jen tím, čím vznikl. Pásmo je Dospělí
 * jako u každého nového profilu (rozhodnutí 2026-09-15).
 */
export async function onRequestPost({ request, env }) {
  let body;
  try { body = await request.json(); } catch (e) { return fail('nečitelné tělo požadavku'); }

  const p = await over(env, body.pruchod, 'pruchod');
  if (!p) return fail('přihlášení vypršelo, zkus to prosím znovu', 410);
  if (body.age13 !== true) return fail('potvrď, že ti je aspoň 13 let a souhlasíš s podmínkami použití');

  const check = validateNick(body.nick);
  if (check.error) return fail(check.error);
  const nick = check.nick;
  const clash = await env.DB.prepare('SELECT 1 FROM users WHERE nick_lower = ?').bind(nick.toLowerCase()).first();
  if (clash) return fail('tuhle přezdívku už někdo má', 409);

  const id = 'u' + newId().slice(1);
  const now = Date.now();
  try {
    // Jedna dávka = jedna transakce. Když mezitím profil k téže identitě vznikl
    // (dvojklik, dva panely), PRIMARY KEY identity dávku shodí celou — nevznikne
    // osiřelý účet bez identity.
    await env.DB.batch([
      env.DB.prepare(`INSERT INTO users (id, nick, nick_lower, avatar, pin_hash, band, created_at, email)
                      VALUES (?, ?, ?, '1', ?, 'dospeli', ?, ?)`)
        .bind(id, nick, nick.toLowerCase(), BEZ_PINU, now, p.e || null),
      env.DB.prepare('INSERT INTO ratings (user_id, band) VALUES (?, ?)').bind(id, 'dospeli'),
      env.DB.prepare('INSERT INTO user_identities (provider, subject, user_id, email, created_at) VALUES (?, ?, ?, ?, ?)')
        .bind(p.p, p.s, id, p.e || null, now),
    ]);
  } catch (e) {
    if (/UNIQUE|PRIMARY/i.test(String(e && e.message))) {
      return fail('profil už existuje nebo je přezdívka zabraná — zkus to prosím znovu', 409);
    }
    throw e;
  }

  const token = await signToken(id, sessionSecret(env));
  return json({ id, nick, token }, 201);
}
