import { posli, pushZapnuty } from './webpush.js';

/**
 * ROZESÍLKA OZNÁMENÍ K VEČERU (2026-12-09). Volá ji služba s budíkem (push-worker/, každou
 * minutu) a lokálně POST /api/push/dev.
 *
 * Dva druhy, oba jen hráčům PŘIHLÁŠENÝM do večera (kviz_hraci), komparz nikdy:
 *   pred15 — 15 až 5 minut před začátkem („Za 15 minut začíná Cestokvíz“),
 *   start  — prvních 5 minut večera („Kvíz začíná!“).
 * Okna jsou delší než minuta schválně: bezplatný Cloudflare dovolí jednomu spuštění jen
 * 50 požadavků ven, takže se posílá po DAVKA a zbytek pošle další spuštění o minutu později.
 * Co odešlo, drží push_odeslano; řádek se zapisuje PŘED odesláním (INSERT OR IGNORE = zámek),
 * takže dvě souběžná spuštění nepošlou totéž dvakrát.
 *
 * Odběr, který push služba odmítne jako neplatný (404/410), se smaže.
 */
export const DAVKA = 30;

const TEXTY = {
  cs: { pred15: ['Za 15 minut začíná Cestokvíz', 'Pojď do čekárny, ať ti neuteče první otázka.'],
        start: ['Kvíz začíná!', '1. kolo právě začalo. Hodně štěstí!'] },
  sk: { pred15: ['O 15 minút začína Cestokvíz', 'Poď do čakárne, nech ti neujde prvá otázka.'],
        start: ['Kvíz začína!', '1. kolo práve začalo. Veľa šťastia!'] },
  pl: { pred15: ['Za 15 minut startuje Cestokvíz', 'Wpadaj do poczekalni, żeby nie przegapić pierwszego pytania.'],
        start: ['Quiz się zaczyna!', 'Runda 1 właśnie się zaczęła. Powodzenia!'] },
  de: { pred15: ['In 15 Minuten startet Cestokvíz', 'Ab in den Wartesaal, damit dir die erste Frage nicht entgeht.'],
        start: ['Das Quiz beginnt!', 'Runde 1 hat gerade begonnen. Viel Glück!'] },
  en: { pred15: ['Cestokvíz starts in 15 minutes', 'Head to the waiting room so you don’t miss the first question.'],
        start: ['The quiz is starting!', 'Round 1 has just started. Good luck!'] },
  es: { pred15: ['Cestokvíz empieza en 15 minutos', 'Pasa a la sala de espera para no perderte la primera pregunta.'],
        start: ['¡Empieza el quiz!', 'La ronda 1 acaba de empezar. ¡Suerte!'] },
};

/** Který druh oznámení je pro kvíz v čase `now` na řadě (nebo null). */
export function druhOznameni(k, now) {
  const do_ = k.starts_at - now;
  if (do_ <= 15 * 60000 && do_ > 5 * 60000) return 'pred15';
  if (do_ <= 0 && do_ > -5 * 60000) return 'start';
  return null;
}

export async function rozesli(env, now = Date.now()) {
  const vysledek = { kvizu: 0, odeslano: 0, smazano: 0, chyb: 0 };
  if (!pushZapnuty(env)) return vysledek;
  const kvizy = (await env.DB.prepare(
    'SELECT id, starts_at FROM kvizy WHERE starts_at BETWEEN ? AND ?').bind(now - 5 * 60000, now + 15 * 60000).all()).results;
  for (const k of kvizy) {
    const druh = druhOznameni({ starts_at: +k.starts_at }, now);
    if (!druh) continue;
    vysledek.kvizu++;
    const odbery = (await env.DB.prepare(
      `SELECT o.endpoint, o.p256dh, o.auth, o.lang FROM push_odbery o
         JOIN kviz_hraci h ON h.user_id = o.user_id AND h.kviz_id = ?
        WHERE NOT EXISTS (SELECT 1 FROM push_odeslano s WHERE s.kviz_id = ? AND s.druh = ? AND s.endpoint = o.endpoint)
        LIMIT ?`).bind(k.id, k.id, druh, DAVKA).all()).results;
    for (const o of odbery) {
      const zamek = await env.DB.prepare(
        'INSERT OR IGNORE INTO push_odeslano (kviz_id, druh, endpoint, odeslano_at) VALUES (?, ?, ?, ?)')
        .bind(k.id, druh, o.endpoint, now).run();
      if (!zamek.meta.changes) continue;
      const [title, body] = (TEXTY[o.lang] || TEXTY.cs)[druh];
      let stav = 0;
      try { stav = await posli(env, o, { title, body, url: '/hra', tag: 'cestokviz-' + k.id }); } catch (e) { stav = 0; }
      if (stav === 404 || stav === 410) {
        await env.DB.prepare('DELETE FROM push_odbery WHERE endpoint = ?').bind(o.endpoint).run();
        vysledek.smazano++;
      } else if (stav >= 200 && stav < 300) vysledek.odeslano++;
      else vysledek.chyb++;
    }
  }
  return vysledek;
}
