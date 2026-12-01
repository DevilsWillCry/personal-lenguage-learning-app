export const DEFAULT_ITERATIONS = 100_000;
/** Lowest count `pnpm hash-password` accepts, for logins that hit the Workers free-plan CPU limit. */
export const MIN_ITERATIONS = 10_000;

/**
 * Iteration count for a new hash from `PBKDF2_ITERATIONS` (default 100000); null when it is not an integer
 * >= MIN_ITERATIONS. Only hashing reads it: verification takes the count stored in the hash.
 */
export function parseIterations(raw: string | undefined): number | null {
  if (raw === undefined) return DEFAULT_ITERATIONS;
  if (!/^\d+$/.test(raw)) return null;
  const n = Number(raw);
  return n >= MIN_ITERATIONS ? n : null;
}

const enc = new TextEncoder();

function toB64(bytes: Uint8Array): string {
  let s = "";
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s);
}

function fromB64(b64: string): Uint8Array {
  const s = atob(b64);
  const out = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) out[i] = s.charCodeAt(i);
  return out;
}

async function derive(pw: string, salt: Uint8Array, iterations: number): Promise<Uint8Array> {
  const key = await crypto.subtle.importKey("raw", enc.encode(pw), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", hash: "SHA-256", salt, iterations },
    key,
    256,
  );
  return new Uint8Array(bits);
}

/** Constant-time comparison of two byte arrays. */
export function timingSafeEqual(a: Uint8Array, b: Uint8Array): boolean {
  let diff = a.length ^ b.length;
  const n = Math.max(a.length, b.length);
  for (let i = 0; i < n; i++) diff |= (a[i] ?? 0) ^ (b[i] ?? 0);
  return diff === 0;
}

/** Format: pbkdf2$sha256$<iter>$<saltB64>$<hashB64> */
export async function hashPassword(pw: string, iterations = DEFAULT_ITERATIONS): Promise<string> {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const hash = await derive(pw, salt, iterations);
  return `pbkdf2$sha256$${iterations}$${toB64(salt)}$${toB64(hash)}`;
}

export async function verifyPassword(pw: string, stored: string): Promise<boolean> {
  const parts = stored.split("$");
  if (parts.length !== 5 || parts[0] !== "pbkdf2" || parts[1] !== "sha256") return false;
  const iterations = Number(parts[2]);
  if (!Number.isInteger(iterations) || iterations < 1) return false;
  try {
    const salt = fromB64(parts[3]!);
    const expected = fromB64(parts[4]!);
    const actual = await derive(pw, salt, iterations);
    return timingSafeEqual(actual, expected);
  } catch {
    return false;
  }
}
