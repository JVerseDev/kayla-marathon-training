/**
 * Web Push with nothing but Web Crypto: message encryption (RFC 8291, aes128gcm) and
 * the VAPID sign-in header (RFC 8292). Checked against the RFC's own example in scripts/test-pet.mjs.
 */
type Bytes = Uint8Array<ArrayBuffer>;
const enc = new TextEncoder();
export const b64 = (b: ArrayBuffer | Bytes): string =>
  btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
export const unb64 = (s: string): Bytes => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
const join = (...parts: Bytes[]): Bytes => {
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let i = 0;
  for (const p of parts) {
    out.set(p, i);
    i += p.length;
  }
  return out;
};
const text = (s: string): Bytes => enc.encode(s) as Bytes;

async function hkdf(salt: Bytes, ikm: Bytes, info: Bytes, length: number): Promise<Bytes> {
  const key = await crypto.subtle.importKey("raw", ikm, "HKDF", false, ["deriveBits"]);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: "HKDF", hash: "SHA-256", salt, info }, key, length * 8));
}

export interface Target {
  endpoint: string;
  p256dh: string;
  auth: string;
}

/** Encrypts a message so only the target browser can read it. `fixed` is for tests. */
export async function encrypt(message: string, to: Pick<Target, "p256dh" | "auth">, fixed?: { salt: Bytes; keys: CryptoKeyPair }): Promise<Bytes> {
  const curve = { name: "ECDH", namedCurve: "P-256" };
  const salt = fixed?.salt ?? crypto.getRandomValues(new Uint8Array(16));
  const keys = fixed?.keys ?? ((await crypto.subtle.generateKey(curve, true, ["deriveBits"])) as CryptoKeyPair);
  const theirs = unb64(to.p256dh);
  const mine = new Uint8Array(await crypto.subtle.exportKey("raw", keys.publicKey));
  const theirKey = await crypto.subtle.importKey("raw", theirs, curve, false, []);
  const shared = new Uint8Array(await crypto.subtle.deriveBits({ name: "ECDH", public: theirKey }, keys.privateKey, 256));
  const ikm = await hkdf(unb64(to.auth), shared, join(text("WebPush: info\0"), theirs, mine), 32);
  const cek = await hkdf(salt, ikm, text("Content-Encoding: aes128gcm\0"), 16);
  const nonce = await hkdf(salt, ikm, text("Content-Encoding: nonce\0"), 12);
  const key = await crypto.subtle.importKey("raw", cek, "AES-GCM", false, ["encrypt"]);
  // 0x02 marks the last (only) record.
  const body = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv: nonce }, key, join(text(message), new Uint8Array([2]))));
  const size = new Uint8Array([0, 0, 16, 0]); // record size 4096
  return join(salt, size, new Uint8Array([mine.length]), mine, body);
}

export interface Vapid {
  publicKey: string;
  privateKey: string;
  /** An https: or mailto: address the push service could contact. */
  subject: string;
}
export async function vapidHeader(endpoint: string, v: Vapid, now = Date.now()): Promise<string> {
  const pub = unb64(v.publicKey);
  const jwk = { kty: "EC", crv: "P-256", x: b64(pub.slice(1, 33)), y: b64(pub.slice(33, 65)), d: v.privateKey };
  const key = await crypto.subtle.importKey("jwk", jwk, { name: "ECDSA", namedCurve: "P-256" }, false, ["sign"]);
  const part = (o: unknown) => b64(text(JSON.stringify(o)));
  const claims = `${part({ typ: "JWT", alg: "ES256" })}.${part({ aud: new URL(endpoint).origin, exp: Math.floor(now / 1000) + 12 * 3600, sub: v.subject })}`;
  const sig = await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, key, text(claims));
  return `vapid t=${claims}.${b64(sig)}, k=${v.publicKey}`;
}

/** Sends one notification. `gone` means the browser dropped this address: delete it. */
export async function send(to: Target, message: string, v: Vapid): Promise<{ ok: boolean; gone: boolean; status: number }> {
  const r = await fetch(to.endpoint, {
    method: "POST",
    headers: { Authorization: await vapidHeader(to.endpoint, v), "Content-Encoding": "aes128gcm", "Content-Type": "application/octet-stream", TTL: "14400", Urgency: "normal" },
    body: await encrypt(message, to),
  });
  await r.body?.cancel();
  return { ok: r.ok, gone: r.status === 404 || r.status === 410, status: r.status };
}
