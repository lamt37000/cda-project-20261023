/**
 * Single-use tokens sent by e-mail (table USER_TOKENS): account activation, password reset...
 * Only the SHA-256 hash is stored, so a database leak does not expose usable links.
 *
 * Token creation in the browser is temporary: it moves to the backend when there is one.
 */
const TOKEN_BYTES = 32;

/** Random token of 256 bits, URL-safe (base64url, no padding). */
export function createToken(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(TOKEN_BYTES));
  return btoa(String.fromCharCode(...bytes))
    .replaceAll('+', '-')
    .replaceAll('/', '_')
    .replace(/=+$/, '');
}

/** SHA-256 of the token, in lowercase hexadecimal (64 characters): the value stored in the database. */
export async function hashToken(token: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(token));
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('');
}
