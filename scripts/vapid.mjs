// Makes the key pair that lets the reminder service send notifications. Run once: node scripts/vapid.mjs
// The public key goes in .env.local and Netlify; the private key only in Supabase's secrets.
const { publicKey, privateKey } = await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign", "verify"]);
const pub = Buffer.from(await crypto.subtle.exportKey("raw", publicKey)).toString("base64url");
const { d } = await crypto.subtle.exportKey("jwk", privateKey);
const secret = Buffer.from(crypto.getRandomValues(new Uint8Array(24))).toString("base64url");
console.log(`# .env.local and Netlify (public)
VITE_VAPID_PUBLIC_KEY=${pub}

# Supabase → Edge Functions → Secrets (private: don't commit or share)
VAPID_PUBLIC_KEY=${pub}
VAPID_PRIVATE_KEY=${d}
NUDGE_SECRET=${secret}`);
