import { hashPassword, verifyPassword } from './password-hasher';

describe('password-hasher', () => {
  it('verifies the password a hash was made from, and only that one', async () => {
    const hash = await hashPassword('Secret123!');

    expect(hash).toMatch(/^pbkdf2-sha256\$100000\$[^$]+\$[^$]+$/);
    expect(hash).not.toContain('Secret123!');
    expect(await verifyPassword('Secret123!', hash)).toBe(true);
    expect(await verifyPassword('secret123!', hash)).toBe(false);
  });

  it('salts every hash', async () => {
    expect(await hashPassword('same')).not.toBe(await hashPassword('same'));
  });

  it('rejects malformed hashes such as a disabled password', async () => {
    expect(await verifyPassword('anything', '!')).toBe(false);
    expect(await verifyPassword('anything', 'md5$1$a$b')).toBe(false);
  });
});
