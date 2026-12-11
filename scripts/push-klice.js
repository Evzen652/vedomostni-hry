// Vyrobí pár klíčů VAPID pro oznámení ze serveru (web push, 2026-12-09).
//   npm run push:klice
// Veřejný klíč není tajemství (jde i do appky), soukromý ano: na produkci se ukládá přes
//   npx wrangler pages secret put VAPID_PRIVATE --project-name zemekviz
// a stejný pár musí mít i služba s budíkem (push-worker/), jinak oznámení neprojdou.
// Klíče se NESMÍ měnit, dokud existují odběry: prohlížeč je váže na veřejný klíč.
(async () => {
  const b64u = b => Buffer.from(b).toString('base64url');
  const k = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
  const pub = new Uint8Array(await crypto.subtle.exportKey('raw', k.publicKey));
  const jwk = await crypto.subtle.exportKey('jwk', k.privateKey);
  console.log('VAPID_PUBLIC=' + b64u(pub));
  console.log('VAPID_PRIVATE=' + jwk.d);
})();
