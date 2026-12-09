/**
 * Password hashing with PBKDF2-SHA256 (Web Crypto API).
 * Stored format: `pbkdf2-sha256$<iterations>$<salt base64>$<hash base64>`.
 *
 * Hashing in the browser is temporary: it moves to the backend when there is one.
 */
const ALGORITHM = 'pbkdf2-sha256';
const ITERATIONS = 100_000;
const SALT_BYTES = 16;
const HASH_BITS = 256;

export async function hashPassword(password: string): Promise<string> {
  const salt = crypto.getRandomValues(new Uint8Array(SALT_BYTES));
  const hash = await derive(password, salt, ITERATIONS);
  return [ALGORITHM, ITERATIONS, toBase64(salt), toBase64(hash)].join('$');
}

/** Returns false for a wrong password and for a malformed hash (e.g. a disabled account '!'). */
export async function verifyPassword(password: string, storedHash: string): Promise<boolean> {
  const [algorithm, iterations, salt, hash] = storedHash.split('$');
  const rounds = Number(iterations);
  if (algorithm !== ALGORITHM || !Number.isInteger(rounds) || rounds <= 0 || !salt || !hash) {
    return false;
  }
  const expected = fromBase64(hash);
  const actual = await derive(password, fromBase64(salt), rounds);
  return constantTimeEqual(actual, expected);
}

async function derive(
  password: string,
  salt: Uint8Array<ArrayBuffer>,
  iterations: number,
): Promise<Uint8Array<ArrayBuffer>> {
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(password),
    'PBKDF2',
    false,
    ['deriveBits'],
  );
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', hash: 'SHA-256', salt, iterations },
    key,
    HASH_BITS,
  );
  return new Uint8Array(bits);
}

function constantTimeEqual(a: Uint8Array, b: Uint8Array): boolean {
  let diff = a.length ^ b.length;
  for (let i = 0; i < a.length; i++) {
    diff |= a[i] ^ (b[i] ?? 0);
  }
  return diff === 0;
}

function toBase64(bytes: Uint8Array): string {
  return btoa(String.fromCharCode(...bytes));
}

function fromBase64(value: string): Uint8Array<ArrayBuffer> {
  return Uint8Array.from(atob(value), (char) => char.charCodeAt(0));
}
