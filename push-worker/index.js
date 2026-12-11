// Služba s budíkem pro oznámení ze serveru (web push, 2026-12-09).
//
// Cloudflare Pages neumí nic spouštět podle času, proto je to samostatný Worker s cronem
// „každou minutu“. Sdílí databázi D1 se zbytkem appky a logiku rozesílky
// (functions/_lib/push-rozesilka.js) — tady je jen budík. Nasazení: docs/oznameni.md.
import { rozesli } from '../functions/_lib/push-rozesilka.js';

export default {
  async scheduled(event, env, ctx) {
    ctx.waitUntil(rozesli(env, event.scheduledTime || Date.now()).then(v => {
      if (v.kvizu) console.log('rozesílka', JSON.stringify(v));
    }));
  },
};
