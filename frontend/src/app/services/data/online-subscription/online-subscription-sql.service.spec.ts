import { readFileSync } from 'node:fs';
import { TestBed } from '@angular/core/testing';
import { SimulatedEmail } from '../../../models/online-subscription.models';
import { Auth } from '../../auth/auth';
import { SqlDatabase, SQL_DATABASE_CONFIG } from '../sql/sql-database';
import { OnlineSubscriptionSqlService } from './online-subscription-sql.service';
import { ActivationError } from './online-subscription.service';

const NEW_EMAIL = 'Nouveau.Client@mail.fr ';
const MEMBER_EMAIL = 'jean.dupont@mail.fr';
const PROFILE = { lastName: 'Durand', firstName: 'Léa', dateOfBirth: '1995-03-20' };
const PASSWORD = 'motdepasse-de-test';

function tokenOf(email: SimulatedEmail | null): string {
  if (email?.kind !== 'ACTIVATION') {
    throw new Error('An activation e-mail was expected');
  }
  return new URL(email.link, 'http://localhost').searchParams.get('token') ?? '';
}

describe('OnlineSubscriptionSqlService', () => {
  let service: OnlineSubscriptionSqlService;
  let database: SqlDatabase;

  beforeEach(() => {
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
    service = TestBed.inject(OnlineSubscriptionSqlService);
    database = TestBed.inject(SqlDatabase);
  });

  afterEach(() => vi.unstubAllGlobals());

  it('records a paid card payment and a pending subscription for a new e-mail', async () => {
    const result = await service.checkout({ subscriptionId: 1, email: NEW_EMAIL });

    expect(result.email).toBe('nouveau.client@mail.fr');
    expect(result.paymentReference).toMatch(/^SIM-/);
    const [row] = await database.query<Record<string, unknown>>(
      `SELECT p.is_active AS personActive, ps.status, ps.applied_price AS price,
              pay.status AS paymentStatus, pm.code AS method
         FROM persons p
         JOIN person_subscriptions ps ON ps.person_id = p.id
         JOIN payments pay ON pay.person_subscription_id = ps.id
         JOIN payment_methods pm ON pm.id = pay.payment_method_id
        WHERE p.email = 'nouveau.client@mail.fr'`,
    );
    expect(row).toEqual({
      personActive: 0,
      status: 'PENDING',
      price: 30,
      paymentStatus: 'PAID',
      method: 'CB',
    });
  });

  it('stores only the hash of the activation token', async () => {
    const result = await service.checkout({ subscriptionId: 1, email: NEW_EMAIL });
    const token = tokenOf(result.simulatedEmail);

    expect(token.length).toBeGreaterThanOrEqual(43);
    const rows = await database.query<{ token_hash: string }>(
      `SELECT t.token_hash FROM user_tokens t JOIN persons p ON p.id = t.person_id
        WHERE p.email = 'nouveau.client@mail.fr'`,
    );
    expect(rows).toHaveLength(1);
    expect(rows[0].token_hash).toMatch(/^[0-9a-f]{64}$/);
    expect(rows[0].token_hash).not.toContain(token);
  });

  it('invites an existing member to sign in and activates the subscription at once', async () => {
    const result = await service.checkout({ subscriptionId: 2, email: MEMBER_EMAIL });

    expect(result.simulatedEmail).toEqual({ kind: 'SIGN_IN' });
    const [row] = await database.query<{ status: string }>(
      `SELECT ps.status FROM person_subscriptions ps JOIN persons p ON p.id = ps.person_id
        WHERE p.email = ? ORDER BY ps.id DESC LIMIT 1`,
      [MEMBER_EMAIL],
    );
    expect(row.status).toBe('ACTIVE');
    const [{ unused }] = await database.query<{ unused: number }>(
      'SELECT COUNT(*) AS unused FROM user_tokens WHERE used_at IS NULL',
    );
    expect(unused).toBe(0);
  });

  it('refuses an inactive or unknown subscription', async () => {
    await database.run('UPDATE subscriptions SET is_active = 0 WHERE id = 1');

    await expect(service.checkout({ subscriptionId: 1, email: NEW_EMAIL })).rejects.toThrow();
    await expect(service.checkout({ subscriptionId: 999, email: NEW_EMAIL })).rejects.toThrow();
  });

  it('creates the member account from the link, then the member can sign in', async () => {
    const { simulatedEmail } = await service.checkout({ subscriptionId: 1, email: NEW_EMAIL });
    const token = tokenOf(simulatedEmail);

    expect(await service.getActivation(token)).toEqual({
      email: 'nouveau.client@mail.fr',
      subscriptionName: 'Mensuel',
    });
    await service.activate({ token, ...PROFILE, password: PASSWORD });

    const [row] = await database.query<Record<string, unknown>>(
      `SELECT p.last_name AS lastName, p.is_active AS personActive, u.email_verified AS verified,
              sr.code AS role, ps.status
         FROM persons p
         JOIN users u ON u.person_id = p.id
         JOIN user_security_roles usr ON usr.user_id = u.id
         JOIN security_roles sr ON sr.id = usr.security_role_id
         JOIN person_subscriptions ps ON ps.person_id = p.id
        WHERE p.email = 'nouveau.client@mail.fr'`,
    );
    expect(row).toEqual({
      lastName: 'Durand',
      personActive: 1,
      verified: 1,
      role: 'MEMBER',
      status: 'ACTIVE',
    });
    const signIn = await TestBed.inject(Auth).signIn('nouveau.client@mail.fr', PASSWORD);
    expect(signIn.ok).toBe(true);
  });

  it('accepts a link only once', async () => {
    const { simulatedEmail } = await service.checkout({ subscriptionId: 1, email: NEW_EMAIL });
    const token = tokenOf(simulatedEmail);
    await service.activate({ token, ...PROFILE, password: PASSWORD });

    expect(await service.getActivation(token)).toBeUndefined();
    await expect(service.activate({ token, ...PROFILE, password: PASSWORD })).rejects.toEqual(
      new ActivationError('INVALID_TOKEN'),
    );
  });

  it('refuses an expired link', async () => {
    const { simulatedEmail } = await service.checkout({ subscriptionId: 1, email: NEW_EMAIL });
    await database.run("UPDATE user_tokens SET expires_at = '2000-01-01 00:00:00'");

    expect(await service.getActivation(tokenOf(simulatedEmail))).toBeUndefined();
  });

  it('invalidates the previous link when a new one is sent', async () => {
    const first = await service.checkout({ subscriptionId: 1, email: NEW_EMAIL });
    const second = await service.resendActivation(NEW_EMAIL);

    expect(await service.getActivation(tokenOf(first.simulatedEmail))).toBeUndefined();
    expect(await service.getActivation(tokenOf(second))).toBeDefined();
  });

  it('sends no link to an unknown e-mail or to a member', async () => {
    expect(await service.resendActivation('inconnu@mail.fr')).toBeNull();
    expect(await service.resendActivation(MEMBER_EMAIL)).toBeNull();
  });

  it('refuses a person under 16 and keeps the link usable', async () => {
    const { simulatedEmail } = await service.checkout({ subscriptionId: 1, email: NEW_EMAIL });
    const token = tokenOf(simulatedEmail);
    const tooYoung = `${new Date().getUTCFullYear() - 15}-01-01`;

    await expect(
      service.activate({ token, ...PROFILE, dateOfBirth: tooYoung, password: PASSWORD }),
    ).rejects.toEqual(new ActivationError('UNDER_MINIMUM_AGE'));
    expect(await service.getActivation(token)).toBeDefined();
  });
});
