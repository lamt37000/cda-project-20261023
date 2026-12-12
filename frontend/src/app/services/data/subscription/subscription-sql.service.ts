import { inject, Service } from '@angular/core';
import { Page } from '../../../models/page.models';
import {
  Subscription,
  SubscriptionInput,
  SubscriptionSearch,
} from '../../../models/subscription.models';
import { SqlDatabase } from '../sql/sql-database';
import { DuplicateSubscriptionCodeError, SubscriptionService } from './subscription.service';

type SubscriptionRow = {
  id: number;
  code: string;
  name: string;
  description: string | null;
  durationDays: number;
  price: number;
  isActive: number;
};

const SELECT_SUBSCRIPTIONS = `
  SELECT id, code, name, description, duration AS durationDays, price, is_active AS isActive
    FROM subscriptions`;

@Service()
export class SubscriptionSqlService extends SubscriptionService {
  private readonly database = inject(SqlDatabase);

  async search({ page, pageSize, activeOnly }: SubscriptionSearch): Promise<Page<Subscription>> {
    const limit = Math.max(1, Math.floor(pageSize));
    const offset = (Math.max(1, Math.floor(page)) - 1) * limit;
    const where = activeOnly ? ' WHERE is_active = 1' : '';
    const [count] = await this.database.query<{ total: number }>(
      `SELECT COUNT(*) AS total FROM subscriptions${where}`,
    );
    const rows = await this.database.query<SubscriptionRow>(
      `${SELECT_SUBSCRIPTIONS}${where} ORDER BY duration, id LIMIT ? OFFSET ?`,
      [limit, offset],
    );
    return { items: rows.map(toSubscription), total: count.total };
  }

  async getById(id: number): Promise<Subscription | undefined> {
    const [row] = await this.database.query<SubscriptionRow>(
      `${SELECT_SUBSCRIPTIONS} WHERE id = ?`,
      [id],
    );
    return row && toSubscription(row);
  }

  create(data: SubscriptionInput): Promise<Subscription> {
    return this.database.transaction(async () => {
      await this.assertCodeAvailable(data.code);
      await this.database.run(
        `INSERT INTO subscriptions (code, name, description, duration, price, is_active, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [
          data.code,
          data.name,
          data.description || null,
          data.durationDays,
          data.price,
          data.isActive ? 1 : 0,
          new Date().toISOString(),
        ],
      );
      const [{ id }] = await this.database.query<{ id: number }>(
        'SELECT last_insert_rowid() AS id',
      );
      return this.getExisting(id);
    });
  }

  /** Only the given fields change. An empty description clears it. */
  update(id: number, changes: Partial<SubscriptionInput>): Promise<Subscription> {
    return this.database.transaction(async () => {
      if (changes.code !== undefined) {
        await this.assertCodeAvailable(changes.code, id);
      }
      await this.database.run(
        `UPDATE subscriptions
         SET code = COALESCE(?, code),
             name = COALESCE(?, name),
             description = CASE WHEN ? THEN ? ELSE description END,
             duration = COALESCE(?, duration),
             price = COALESCE(?, price),
             is_active = COALESCE(?, is_active)
         WHERE id = ?`,
        [
          changes.code ?? null,
          changes.name ?? null,
          changes.description === undefined ? 0 : 1,
          changes.description || null,
          changes.durationDays ?? null,
          changes.price ?? null,
          changes.isActive === undefined ? null : changes.isActive ? 1 : 0,
          id,
        ],
      );
      return this.getExisting(id);
    });
  }

  /** The unique constraint is case sensitive: `abo-3m` must not coexist with `ABO-3M`. */
  private async assertCodeAvailable(code: string, exceptId: number | null = null): Promise<void> {
    const [used] = await this.database.query<{ id: number }>(
      'SELECT id FROM subscriptions WHERE code = ? COLLATE NOCASE AND id IS NOT ? LIMIT 1',
      [code, exceptId],
    );
    if (used) {
      throw new DuplicateSubscriptionCodeError(code);
    }
  }

  private async getExisting(id: number): Promise<Subscription> {
    const subscription = await this.getById(id);
    if (!subscription) {
      throw new Error(`Subscription ${id} not found`);
    }
    return subscription;
  }
}

function toSubscription(row: SubscriptionRow): Subscription {
  return {
    id: row.id,
    code: row.code,
    name: row.name,
    description: row.description ?? '',
    durationDays: row.durationDays,
    price: row.price,
    isActive: row.isActive === 1,
  };
}
