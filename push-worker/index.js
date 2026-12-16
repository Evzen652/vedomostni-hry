// Služba s budíkem Cestokvízu (2026-12-09).
//
// Cloudflare Pages neumí nic spouštět podle času, proto je to samostatný Worker s cronem
// „každou minutu“. Sdílí databázi D1 se zbytkem appky a logiku má ve functions/_lib/,
// tady je jen budík. Dělá dvě věci:
//  - oznámení ze serveru (web push) k živým večerům: functions/_lib/push-rozesilka.js,
//    nasazení docs/oznameni.md;
//  - vítěze dne na facebookové stránce a Instagramu (2026-12-16): functions/_lib/fb-vitez.js,
//    nastavení docs/facebook-vitez.md.
// Každá část se zapne sama, až má své klíče; jedna nesmí shodit druhou.
import { rozesli } from '../functions/_lib/push-rozesilka.js';
import { zverejniVitezeDne } from '../functions/_lib/fb-vitez.js';

export default {
  async scheduled(event, env, ctx) {
    const now = event.scheduledTime || Date.now();
    ctx.waitUntil(rozesli(env, now).then(v => {
      if (v.kvizu) console.log('rozesílka', JSON.stringify(v));
    }).catch(e => console.log('rozesílka spadla', String(e))));
    ctx.waitUntil(zverejniVitezeDne(env, now).then(v => {
      if (v.stav === 'zverejneno' || v.stav === 'chyba') console.log('vítěz na Facebooku', JSON.stringify(v));
    }).catch(e => console.log('vítěz na Facebooku spadl', String(e))));
  },
};
