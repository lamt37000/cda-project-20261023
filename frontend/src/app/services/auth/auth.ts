import { inject, Service, signal } from '@angular/core';
import { ROLE_PRIORITY, SignedInUser, SignInResult } from '../../models/auth.models';
import { AccessRole } from '../../models/menu.models';
import { SqlDatabase } from '../data/sql/sql-database';
import { UserMock } from '../user-mock';
import { RegisterForm } from '../../features/auth/models/register.models';
import { hashPassword, verifyPassword } from './password-hasher';

export const MAX_FAILED_LOGIN_ATTEMPTS = 5;
export const LOCK_DURATION_MS = 15 * 60 * 1000;

const SESSION_KEY = 'kinetik.session';

const DUMMY_HASH =
  'pbkdf2-sha256$100000$AAAAAAAAAAAAAAAAAAAAAA==$AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=';

type AccountRow = {
  id: number;
  person_id: number;
  password_hash: string;
  is_active: number;
  failed_login_attempts: number;
  locked_until: string | null;
  first_name: string;
  last_name: string;
  email: string;
};

/**
 * Signs a USERS account in, with its PERSONS e-mail and its password,
 * and keeps the signed-in user for the session.
 */
@Service()
export class Auth {
  private readonly db = inject(SqlDatabase);
  private readonly userMock = inject(UserMock);
  private readonly _user = signal<SignedInUser | null>(null);

  /** Signed-in user, or null without a session. */
  readonly user = this._user.asReadonly();

  /** Resolves once a saved session has been checked against the database (guards wait for it). */
  readonly ready: Promise<void>;

  constructor() {
    const saved = readSavedSession();
    if (saved) {
      this.open(saved);
    }
    this.ready = saved ? this.checkSavedSession(saved) : Promise.resolve();
  }

  /** Keeps the session in step after the person changed its name or e-mail. */
  updateProfile(changes: Pick<SignedInUser, 'firstName' | 'lastName' | 'email'>): void {
    const user = this._user();
    if (!user) {
      return;
    }
    const updated = { ...user, ...changes };
    const remember = localStorage.getItem(SESSION_KEY) !== null;
    saveSession(updated, remember);
    this.open(updated);
  }

  /**
   * Checks the credentials and opens the session.
   * @param remember keep the session after the browser is closed (localStorage instead of sessionStorage)
   */
  async signIn(email: string, password: string, remember = false): Promise<SignInResult> {
    try {
      const [account] = await this.db.query<AccountRow>(
        `SELECT u.id, u.person_id, u.password_hash, u.is_active, u.failed_login_attempts, u.locked_until,
                p.first_name, p.last_name, p.email
         FROM users u JOIN persons p ON p.id = u.person_id
         WHERE LOWER(p.email) = LOWER(?)`,
        [email.trim()],
      );

      if (!account) {
        await verifyPassword(password, DUMMY_HASH);
        return { ok: false, reason: 'INVALID_CREDENTIALS' };
      }

      const now = new Date();
      if (!(await verifyPassword(password, account.password_hash))) {
        await this.recordFailure(account, now);
        return { ok: false, reason: 'INVALID_CREDENTIALS' };
      }
      if (!account.is_active) {
        return { ok: false, reason: 'INACTIVE' };
      }
      if (account.locked_until && fromSqlDate(account.locked_until) > now) {
        return { ok: false, reason: 'LOCKED' };
      }

      const roles = await this.loadRoles(account.id);
      if (roles.length === 0) {
        return { ok: false, reason: 'NO_ROLE' };
      }

      await this.db.run(
        'UPDATE users SET last_login_at = ?, failed_login_attempts = 0 WHERE id = ?',
        [toSqlDate(now), account.id],
      );

      const user: SignedInUser = {
        id: account.id,
        personId: account.person_id,
        firstName: account.first_name,
        lastName: account.last_name,
        email: account.email,
        roles,
      };
      saveSession(user, remember);
      this.open(user);
      return { ok: true, user };
    } catch (error) {
      // Never log the password: only the error is reported.
      console.error('Sign-in failed', error);
      return { ok: false, reason: 'TECHNICAL' };
    }
  }

  async register(data: RegisterForm): Promise<boolean> {
    const passwordHash = await hashPassword(data.password);
    const now = toSqlDate(new Date());
    const email = data.email.trim();
    const created = await this.db.transaction(async () => {
      const taken = await this.db.query('SELECT id FROM persons WHERE LOWER(email) = LOWER(?)', [
        email,
      ]);
      if (taken.length > 0) {
        return false;
      }
      await this.db.run(
        `INSERT INTO persons (title_id, last_name, first_name, date_of_birth, email, phone, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [
          Number(data.titleId) || null,
          data.lastName.trim(),
          data.firstName.trim(),
          data.dateOfBirth,
          email,
          data.phone || null,
          now,
        ],
      );
      const personId = await this.lastId();
      const { line2, line4, postalCode, city, country } = data.address;
      if (line2 || line4 || postalCode || city) {
        await this.db.run(
          `INSERT INTO addresses (person_id, address_type_id, address_line_2, address_line_4,
             postal_code, city, country)
           VALUES (?, (SELECT id FROM address_types WHERE code = 'MAIN'), ?, ?, ?, ?, ?)`,
          [personId, line2, line4, postalCode, city, country],
        );
      }
      await this.db.run(
        'INSERT INTO users (person_id, password_hash, gdpr_accepted_at, created_at) VALUES (?, ?, ?, ?)',
        [personId, passwordHash, now, now],
      );
      await this.db.run(
        `INSERT INTO user_security_roles (user_id, security_role_id, assigned_at)
         SELECT ?, id, ? FROM security_roles WHERE code = 'MEMBER'`,
        [await this.lastId(), now],
      );
      return true;
    });
    if (created) {
      await this.signIn(email, data.password);
    }
    return created;
  }

  signOut(): void {
    localStorage.removeItem(SESSION_KEY);
    sessionStorage.removeItem(SESSION_KEY);
    this._user.set(null);
  }

  hasAnyRole(roles: readonly AccessRole[]): boolean {
    return this._user()?.roles.some((role) => roles.includes(role)) ?? false;
  }

  private async lastId(): Promise<number> {
    const [{ id }] = await this.db.query<{ id: number }>('SELECT last_insert_rowid() AS id');
    return id;
  }

  private open(user: SignedInUser): void {
    this._user.set(user);
    // The layouts (top bar, sidebar) still read the mocked user: keep it in step.
    this.userMock.setUser({
      firstName: user.firstName,
      lastName: user.lastName,
      role: ROLE_PRIORITY.find((role) => user.roles.includes(role)) ?? user.roles[0],
    });
  }

  /**
   * A saved session can be edited in the browser: it is closed when its person or its roles are
   * not the ones of its account any more, or when the account is disabled.
   */
  private async checkSavedSession(saved: SignedInUser): Promise<void> {
    try {
      const [account] = await this.db.query<{ person_id: number }>(
        'SELECT person_id FROM users WHERE id = ? AND is_active = 1',
        [saved.id],
      );
      const roles = account ? await this.loadRoles(saved.id) : [];
      if (account?.person_id !== saved.personId || !sameRoles(roles, saved.roles)) {
        this.signOut();
      }
    } catch (error) {
      console.error('Session check failed', error);
    }
  }

  private async recordFailure(account: AccountRow, now: Date): Promise<void> {
    const attempts = account.failed_login_attempts + 1;
    const lockedUntil =
      attempts >= MAX_FAILED_LOGIN_ATTEMPTS
        ? toSqlDate(new Date(now.getTime() + LOCK_DURATION_MS))
        : account.locked_until;
    await this.db.run('UPDATE users SET failed_login_attempts = ?, locked_until = ? WHERE id = ?', [
      attempts,
      lockedUntil,
      account.id,
    ]);
  }

  private async loadRoles(userId: number): Promise<AccessRole[]> {
    const rows = await this.db.query<{ code: string }>(
      `SELECT sr.code FROM user_security_roles usr
       JOIN security_roles sr ON sr.id = usr.security_role_id
       WHERE usr.user_id = ? AND sr.is_active = 1`,
      [userId],
    );
    return rows.map((row) => row.code).filter(isAccessRole);
  }
}

function isAccessRole(code: string): code is AccessRole {
  return (ROLE_PRIORITY as readonly string[]).includes(code);
}

/** Dates are stored in UTC as 'YYYY-MM-DD HH:MM:SS', like the SQL dump. */
function toSqlDate(date: Date): string {
  return date.toISOString().slice(0, 19).replace('T', ' ');
}

function fromSqlDate(value: string): Date {
  return new Date(`${value.replace(' ', 'T')}Z`);
}

function saveSession(user: SignedInUser, remember: boolean): void {
  (remember ? localStorage : sessionStorage).setItem(SESSION_KEY, JSON.stringify(user));
}

function readSavedSession(): SignedInUser | null {
  const saved = sessionStorage.getItem(SESSION_KEY) ?? localStorage.getItem(SESSION_KEY);
  if (!saved) {
    return null;
  }
  try {
    const user = JSON.parse(saved) as Partial<SignedInUser>;
    return typeof user.id === 'number' &&
      typeof user.personId === 'number' &&
      Array.isArray(user.roles) &&
      user.roles.every(isAccessRole)
      ? (user as SignedInUser)
      : null;
  } catch {
    return null;
  }
}

function sameRoles(a: readonly AccessRole[], b: readonly AccessRole[]): boolean {
  return [...a].sort().join() === [...b].sort().join();
}
