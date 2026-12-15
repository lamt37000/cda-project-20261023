import { inject, Service } from '@angular/core';
import {
  ACTIVATION_LINK_DAYS,
  ActivationDetails,
  ActivationRequest,
  ageOn,
  CheckoutRequest,
  CheckoutResult,
  MINIMUM_AGE,
  SimulatedEmail,
} from '../../../models/online-subscription.models';
import { hashPassword } from '../../auth/password-hasher';
import { createToken, hashToken } from '../../auth/user-token';
import { SqlDatabase } from '../sql/sql-database';
import { ActivationError, OnlineSubscriptionService } from './online-subscription.service';

const CARD_PAYMENT_METHOD = 'CB';
const MEMBER_ROLE = 'MEMBER';

/**
 * Simulation in the browser database (sql.js): the payment is accepted at once and the e-mail is
 * returned instead of being sent. The backend will replace it with the payment provider's webhook
 * and a real mail server.
 */
@Service()
export class OnlineSubscriptionSqlService extends OnlineSubscriptionService {
  private readonly database = inject(SqlDatabase);

  async checkout({ subscriptionId, email }: CheckoutRequest): Promise<CheckoutResult> {
    const address = normalizeEmail(email);
    return this.database.transaction(async () => {
      const [plan] = await this.database.query<{ duration: number; price: number }>(
        'SELECT duration, price FROM subscriptions WHERE id = ? AND is_active = 1',
        [subscriptionId],
      );
      if (!plan) {
        throw new Error(`Subscription ${subscriptionId} cannot be bought online`);
      }
      const now = new Date();
      const [person] = await this.database.query<{ id: number; userId: number | null }>(
        `SELECT p.id, u.id AS userId FROM persons p LEFT JOIN users u ON u.person_id = p.id
          WHERE lower(p.email) = ?`,
        [address],
      );
      // The names stay empty until the person finishes the registration.
      const personId =
        person?.id ??
        (await this.insert(
          `INSERT INTO persons (last_name, first_name, email, is_active, created_at)
           VALUES ('', '', ?, 0, ?)`,
          [address, sqlDateTime(now)],
        ));
      const isMember = person?.userId != null;
      // The subscription starts on the payment date (to be confirmed by the gym).
      const personSubscriptionId = await this.insert(
        `INSERT INTO person_subscriptions
           (person_id, subscription_id, start_date, end_date, applied_price, status, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [
          personId,
          subscriptionId,
          sqlDate(now),
          sqlDate(addDays(now, plan.duration)),
          plan.price,
          isMember ? 'ACTIVE' : 'PENDING',
          sqlDateTime(now),
        ],
      );
      const paymentReference = `SIM-${crypto.randomUUID()}`;
      await this.database.run(
        `INSERT INTO payments (person_id, person_subscription_id, amount, device, payment_method_id,
           payment_date, status, external_reference, created_at, idempotency_key)
         SELECT ?, ?, ?, 'EUR', id, ?, 'PAID', ?, ?, ? FROM payment_methods WHERE code = ?`,
        [
          personId,
          personSubscriptionId,
          plan.price,
          sqlDate(now),
          paymentReference,
          sqlDateTime(now),
          crypto.randomUUID(),
          CARD_PAYMENT_METHOD,
        ],
      );
      const simulatedEmail: SimulatedEmail = isMember
        ? { kind: 'SIGN_IN' }
        : await this.newActivationLink(personId, now);
      return { email: address, paymentReference, simulatedEmail };
    });
  }

  async resendActivation(email: string): Promise<SimulatedEmail | null> {
    return this.database.transaction(async () => {
      const [person] = await this.database.query<{ id: number }>(
        `SELECT p.id FROM persons p
          WHERE lower(p.email) = ?
            AND NOT EXISTS (SELECT 1 FROM users u WHERE u.person_id = p.id)
            AND EXISTS (SELECT 1 FROM person_subscriptions ps
                         WHERE ps.person_id = p.id AND ps.status = 'PENDING')`,
        [normalizeEmail(email)],
      );
      return person ? this.newActivationLink(person.id, new Date()) : null;
    });
  }

  async getActivation(token: string): Promise<ActivationDetails | undefined> {
    const [row] = await this.database.query<{ email: string; subscriptionName: string | null }>(
      `SELECT p.email,
              (SELECT s.name FROM person_subscriptions ps
                 JOIN subscriptions s ON s.id = ps.subscription_id
                WHERE ps.person_id = p.id AND ps.status = 'PENDING'
                ORDER BY ps.id DESC LIMIT 1) AS subscriptionName
         FROM user_tokens t JOIN persons p ON p.id = t.person_id
        WHERE t.token_hash = ? AND t.purpose = 'ACTIVATION' AND t.used_at IS NULL
          AND t.expires_at > ?
          AND NOT EXISTS (SELECT 1 FROM users u WHERE u.person_id = p.id)`,
      [await hashToken(token), sqlDateTime(new Date())],
    );
    return row;
  }

  async activate(request: ActivationRequest): Promise<void> {
    const now = new Date();
    if (ageOn(request.dateOfBirth, sqlDate(now)) < MINIMUM_AGE) {
      throw new ActivationError('UNDER_MINIMUM_AGE');
    }
    const [tokenHash, passwordHash] = await Promise.all([
      hashToken(request.token),
      hashPassword(request.password),
    ]);
    await this.database.transaction(async () => {
      const [token] = await this.database.query<{ id: number; personId: number }>(
        `SELECT t.id, t.person_id AS personId FROM user_tokens t
          WHERE t.token_hash = ? AND t.purpose = 'ACTIVATION' AND t.used_at IS NULL
            AND t.expires_at > ?
            AND NOT EXISTS (SELECT 1 FROM users u WHERE u.person_id = t.person_id)`,
        [tokenHash, sqlDateTime(now)],
      );
      if (!token) {
        throw new ActivationError('INVALID_TOKEN');
      }
      const stamp = sqlDateTime(now);
      await this.database.run(
        `UPDATE persons SET last_name = ?, first_name = ?, date_of_birth = ?, is_active = 1,
                updated_at = ?
          WHERE id = ?`,
        [
          request.lastName.trim(),
          request.firstName.trim(),
          request.dateOfBirth,
          stamp,
          token.personId,
        ],
      );
      // Following the link proves the e-mail address.
      const userId = await this.insert(
        `INSERT INTO users (person_id, password_hash, is_active, email_verified,
           password_changed_at, gdpr_accepted_at, created_at)
         VALUES (?, ?, 1, 1, ?, ?, ?)`,
        [token.personId, passwordHash, stamp, stamp, stamp],
      );
      await this.database.run(
        `INSERT INTO user_security_roles (user_id, security_role_id, assigned_at)
         SELECT ?, id, ? FROM security_roles WHERE code = ?`,
        [userId, stamp, MEMBER_ROLE],
      );
      await this.database.run(
        `UPDATE person_subscriptions SET status = 'ACTIVE' WHERE person_id = ? AND status = 'PENDING'`,
        [token.personId],
      );
      await this.database.run('UPDATE user_tokens SET used_at = ? WHERE id = ?', [stamp, token.id]);
    });
  }

  /** Invalidates the unused activation links of the person, then creates a new one. */
  private async newActivationLink(personId: number, now: Date): Promise<SimulatedEmail> {
    await this.database.run(
      `UPDATE user_tokens SET used_at = ?
        WHERE person_id = ? AND purpose = 'ACTIVATION' AND used_at IS NULL`,
      [sqlDateTime(now), personId],
    );
    const token = createToken();
    await this.database.run(
      `INSERT INTO user_tokens (person_id, purpose, token_hash, expires_at, created_at)
       VALUES (?, 'ACTIVATION', ?, ?, ?)`,
      [
        personId,
        await hashToken(token),
        sqlDateTime(addDays(now, ACTIVATION_LINK_DAYS)),
        sqlDateTime(now),
      ],
    );
    return { kind: 'ACTIVATION', link: `/activation?token=${token}` };
  }

  private async insert(sql: string, params: (string | number | null)[]): Promise<number> {
    await this.database.run(sql, params);
    const [{ id }] = await this.database.query<{ id: number }>('SELECT last_insert_rowid() AS id');
    return id;
  }
}

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

function addDays(date: Date, days: number): Date {
  return new Date(date.getTime() + days * 86_400_000);
}

/** `YYYY-MM-DD HH:MM:SS` (UTC), the DATETIME format of the dump. */
function sqlDateTime(date: Date): string {
  return date.toISOString().slice(0, 19).replace('T', ' ');
}

/** `YYYY-MM-DD` (UTC). */
function sqlDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}
