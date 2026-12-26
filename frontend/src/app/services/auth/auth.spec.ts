import { readFileSync } from 'node:fs';
import { TestBed } from '@angular/core/testing';
import { EMPTY_REGISTER_FORM } from '../../features/auth/models/register.models';
import { SQL_DATABASE_CONFIG, SqlDatabase } from '../data/sql/sql-database';
import { UserMock } from '../user-mock';
import { Auth, MAX_FAILED_LOGIN_ATTEMPTS } from './auth';

/** Test password of every account seeded in public/db/dump.sql. */
const PASSWORD = 'Kinetik2026!';

type UserRow = {
  last_login_at: string | null;
  failed_login_attempts: number;
  locked_until: string | null;
};

describe('Auth', () => {
  let auth: Auth;
  let db: SqlDatabase;

  const userRow = async (id: number) =>
    (
      await db.query<UserRow>(
        'SELECT last_login_at, failed_login_attempts, locked_until FROM users WHERE id = ?',
        [id],
      )
    )[0];

  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response(readFileSync('public/db/dump.sql', 'utf8'))),
    );
    TestBed.configureTestingModule({
      providers: [
        {
          provide: SQL_DATABASE_CONFIG,
          useValue: { wasmUrl: 'node_modules/sql.js/dist/sql-wasm.wasm', dumpUrl: 'dump.sql' },
        },
      ],
    });
    auth = TestBed.inject(Auth);
    db = TestBed.inject(SqlDatabase);
  });

  afterEach(() => vi.unstubAllGlobals());

  it('registers a member and opens the session', async () => {
    const form = { ...EMPTY_REGISTER_FORM, firstName: 'Lea', lastName: 'Martin' };
    const data = {
      ...form,
      email: 'lea@example.test',
      dateOfBirth: '1990-05-14',
      password: PASSWORD,
    };

    expect(await auth.register(data)).toBe(true);
    expect(auth.user()?.roles).toEqual(['MEMBER']);
    expect(await auth.register(data)).toBe(false);
  });

  it('opens the session of a valid account with its roles', async () => {
    const result = await auth.signIn(' Thomas.Petit@mail.fr ', PASSWORD);

    expect(result).toEqual({
      ok: true,
      user: {
        id: 3,
        personId: 3,
        firstName: 'Thomas',
        lastName: 'Petit',
        email: 'thomas.petit@mail.fr',
        roles: ['MANAGER'],
      },
    });
    expect(auth.user()?.id).toBe(3);
    expect(auth.hasAnyRole(['MANAGER', 'OWNER'])).toBe(true);
    expect(auth.hasAnyRole(['MEMBER'])).toBe(false);
    expect(TestBed.inject(UserMock).user()).toEqual({
      firstName: 'Thomas',
      lastName: 'Petit',
      role: 'MANAGER',
    });
  });

  it('sets last_login_at and resets failed_login_attempts on success', async () => {
    await db.run('UPDATE users SET failed_login_attempts = 2 WHERE id = 1');

    await auth.signIn('jean.dupont@mail.fr', PASSWORD);

    const row = await userRow(1);
    expect(row.last_login_at).not.toBeNull();
    expect(row.failed_login_attempts).toBe(0);
  });

  it('refuses a wrong password and counts the attempt', async () => {
    const result = await auth.signIn('jean.dupont@mail.fr', 'wrong');

    expect(result).toEqual({ ok: false, reason: 'INVALID_CREDENTIALS' });
    expect(auth.user()).toBeNull();
    const row = await userRow(1);
    expect(row.failed_login_attempts).toBe(1);
    expect(row.last_login_at).toBeNull();
  });

  it('gives the same answer for an unknown e-mail', async () => {
    expect(await auth.signIn('nobody@mail.fr', PASSWORD)).toEqual({
      ok: false,
      reason: 'INVALID_CREDENTIALS',
    });
  });

  it('locks the account after too many failed attempts', async () => {
    for (let i = 0; i < MAX_FAILED_LOGIN_ATTEMPTS; i++) {
      await auth.signIn('jean.dupont@mail.fr', 'wrong');
    }

    expect((await userRow(1)).locked_until).not.toBeNull();
    expect(await auth.signIn('jean.dupont@mail.fr', PASSWORD)).toEqual({
      ok: false,
      reason: 'LOCKED',
    });
    expect((await userRow(1)).last_login_at).toBeNull();
  });

  it('refuses an inactive account without updating last_login_at', async () => {
    expect(await auth.signIn('paul.leroy@mail.fr', PASSWORD)).toEqual({
      ok: false,
      reason: 'INACTIVE',
    });
    expect((await userRow(5)).last_login_at).toBeNull();
  });

  it('opens a locked account again once locked_until is past', async () => {
    await db.run("UPDATE users SET locked_until = '2000-01-01 00:00:00' WHERE id = 1");

    expect((await auth.signIn('jean.dupont@mail.fr', PASSWORD)).ok).toBe(true);
  });

  it('reports a technical error without updating the account', async () => {
    vi.spyOn(db, 'query').mockRejectedValueOnce(new Error('disk'));
    vi.spyOn(console, 'error').mockImplementation(() => undefined);

    expect(await auth.signIn('jean.dupont@mail.fr', PASSWORD)).toEqual({
      ok: false,
      reason: 'TECHNICAL',
    });
    expect(console.error).not.toHaveBeenCalledWith(expect.stringContaining(PASSWORD));
  });

  it('keeps the session in sessionStorage, or localStorage when asked to remember', async () => {
    await auth.signIn('jean.dupont@mail.fr', PASSWORD);
    expect(sessionStorage.getItem('kinetik.session')).toContain('"id":1');
    expect(localStorage.getItem('kinetik.session')).toBeNull();

    auth.signOut();
    await auth.signIn('jean.dupont@mail.fr', PASSWORD, true);
    expect(localStorage.getItem('kinetik.session')).toContain('"id":1');
    expect(localStorage.getItem('kinetik.session')).not.toContain(PASSWORD);
  });

  it('signs out', async () => {
    await auth.signIn('jean.dupont@mail.fr', PASSWORD, true);

    auth.signOut();

    expect(auth.user()).toBeNull();
    expect(localStorage.getItem('kinetik.session')).toBeNull();
  });

  describe('saved session', () => {
    const SAVED = {
      id: 1,
      personId: 1,
      firstName: 'Jean',
      lastName: 'Dupont',
      email: 'jean.dupont@mail.fr',
      roles: ['MEMBER'],
    };
    const restore = (saved: object) => {
      sessionStorage.setItem('kinetik.session', JSON.stringify(saved));
      return TestBed.runInInjectionContext(() => new Auth());
    };

    it('ignores a session without personId', () => {
      expect(restore({ ...SAVED, personId: undefined }).user()).toBeNull();
    });

    it('keeps a session whose person is the one of its account', async () => {
      const restored = restore(SAVED);
      await db.query('SELECT 1');
      await new Promise((resolve) => setTimeout(resolve));
      expect(restored.user()?.personId).toBe(1);
    });

    it('closes a session edited to give itself another role', async () => {
      const restored = restore({ ...SAVED, roles: ['MANAGER'] });
      await restored.ready;
      expect(restored.user()).toBeNull();
      expect(sessionStorage.getItem('kinetik.session')).toBeNull();
    });

    it('closes a session edited to point to another person', async () => {
      const restored = restore({ ...SAVED, personId: 2 });
      await vi.waitFor(() => expect(restored.user()).toBeNull());
      expect(sessionStorage.getItem('kinetik.session')).toBeNull();
    });
  });

  it('updates the name and e-mail of the session', async () => {
    await auth.signIn('jean.dupont@mail.fr', PASSWORD, true);

    auth.updateProfile({ firstName: 'Jeanne', lastName: 'Dupond', email: 'jeanne@mail.fr' });

    expect(auth.user()).toEqual(expect.objectContaining({ firstName: 'Jeanne', personId: 1 }));
    expect(localStorage.getItem('kinetik.session')).toContain('Jeanne');
  });
});
