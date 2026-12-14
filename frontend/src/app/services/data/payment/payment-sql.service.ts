import { inject, Service } from '@angular/core';
import { SqlValue } from 'sql.js';
import { Page } from '../../../models/page.models';
import { PaymentListItem, PaymentSearch } from '../../../models/payment.models';
import { SqlDatabase } from '../sql/sql-database';
import { PaymentService } from './payment.service';

/** Payments with their member and subscription, without the WHERE part. */
const FROM_PAYMENTS = `
  FROM payments p
  JOIN persons pe ON pe.id = p.person_id
  JOIN person_subscriptions ps ON ps.id = p.person_subscription_id
  JOIN subscriptions s ON s.id = ps.subscription_id`;

@Service()
export class PaymentSqlService extends PaymentService {
  private readonly database = inject(SqlDatabase);

  async search(criteria: PaymentSearch): Promise<Page<PaymentListItem>> {
    const { where, params } = buildFilter(criteria);
    const limit = Math.max(1, Math.floor(criteria.pageSize));
    const offset = (Math.max(1, Math.floor(criteria.page)) - 1) * limit;
    // Only one of two fixed texts goes in the SQL: never a value typed by the user.
    const direction = criteria.order === 'oldest' ? 'ASC' : 'DESC';

    const [count] = await this.database.query<{ total: number }>(
      `SELECT COUNT(*) AS total ${FROM_PAYMENTS} ${where}`,
      params,
    );
    const items = await this.database.query<PaymentListItem>(
      `SELECT p.id,
              p.payment_date AS paymentDate,
              s.code AS subscriptionCode,
              p.person_id AS personId,
              pe.first_name || ' ' || pe.last_name AS memberName,
              p.amount,
              p.status
         ${FROM_PAYMENTS}
         ${where}
        ORDER BY p.payment_date ${direction}, p.id ${direction}
        LIMIT ? OFFSET ?`,
      [...params, limit, offset],
    );
    return { items, total: count.total };
  }
}

/** The WHERE part of the filters that are set, and the values of its `?`. */
function buildFilter({ status, date, member }: PaymentSearch): {
  where: string;
  params: SqlValue[];
} {
  const conditions: string[] = [];
  const params: SqlValue[] = [];
  if (status) {
    conditions.push('p.status = ?');
    params.push(status);
  }
  if (date) {
    conditions.push('p.payment_date = ?');
    params.push(date);
  }
  const name = member?.trim();
  if (name) {
    // "Alice Doe" and "Doe Alice" both find Alice Doe.
    conditions.push(
      "(pe.first_name || ' ' || pe.last_name LIKE ? OR pe.last_name || ' ' || pe.first_name LIKE ?)",
    );
    params.push(`%${name}%`, `%${name}%`);
  }
  return { where: conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '', params };
}
