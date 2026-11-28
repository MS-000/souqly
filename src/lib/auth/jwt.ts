import { SignJWT, jwtVerify } from "jose";

/** Edge-safe session token helpers (used by middleware and server code). */
export const SESSION_COOKIE = "sq_session";
export const SESSION_MAX_AGE = 60 * 60 * 24 * 30;

export type SessionPayload = { uid: string; role: string; tv: number };

let derived: Promise<Uint8Array> | null = null;

/**
 * Signing key: AUTH_SECRET when set. Otherwise a key derived (HMAC-SHA256) from the database
 * connection string, which is already a server-only secret, so a deployment works without a
 * separately managed secret. Setting AUTH_SECRET later rotates the key and signs everyone out.
 */
function key(): Promise<Uint8Array> {
  const secret = process.env.AUTH_SECRET;
  if (secret) {
    if (secret.length < 32) throw new Error("AUTH_SECRET must be at least 32 characters");
    return Promise.resolve(new TextEncoder().encode(secret));
  }
  const base = process.env.MONGODB_URI;
  if (!base) throw new Error("AUTH_SECRET (or MONGODB_URI) must be set");
  return (derived ??= (async () => {
    const enc = new TextEncoder();
    const hmacKey = await crypto.subtle.importKey("raw", enc.encode(base), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
    return new Uint8Array(await crypto.subtle.sign("HMAC", hmacKey, enc.encode("souqly:session-signing:v1")));
  })());
}

export async function signSession(payload: SessionPayload) {
  return new SignJWT(payload)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${SESSION_MAX_AGE}s`)
    .sign(await key());
}

export async function verifySession(token: string | undefined): Promise<SessionPayload | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, await key(), { algorithms: ["HS256"] });
    if (typeof payload.uid !== "string" || typeof payload.tv !== "number") return null;
    return { uid: payload.uid, role: String(payload.role), tv: payload.tv };
  } catch {
    return null;
  }
}
