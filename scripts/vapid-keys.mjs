// Prints a new key pair for Web Push. The public half goes into wrangler.jsonc (VAPID_PUBLIC_KEY), the
// private half is a secret: `wrangler secret put VAPID_PRIVATE_KEY`, locally in .dev.vars.
// Changing the pair ends all existing subscriptions.
const pair = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
const pub = Buffer.from(await crypto.subtle.exportKey('raw', pair.publicKey)).toString('base64url');
const { d } = await crypto.subtle.exportKey('jwk', pair.privateKey);
console.log(`VAPID_PUBLIC_KEY=${pub}\nVAPID_PRIVATE_KEY=${d}`);
