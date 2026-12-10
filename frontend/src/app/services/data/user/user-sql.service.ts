import { inject, Service } from '@angular/core';
import { SqlValue } from 'sql.js';
import { Page } from '../../../models/page.models';
import {
  Address,
  AddressType,
  UserDetails,
  UserInput,
  UserListItem,
  UserSearch,
  UserSubscription,
  UserTitle,
  CANCELLED_STATUS,
  EMAIL_TAKEN,
} from '../../../models/user-list.models';
import { SqlDatabase } from '../sql/sql-database';
import { UserService } from './user.service';

type UserRow = {
  id: number;
  lastName: string;
  firstName: string;
  email: string;
  roles: string | null;
  personActive: number;
  userActive: number | null;
};

type AddressRow = {
  type: AddressType;
  line2: string | null;
  line3: string | null;
  line4: string | null;
  line5: string | null;
  postalCode: string | null;
  city: string | null;
  country: string | null;
};

const FROM_USERS = `FROM persons p
  LEFT JOIN users u ON u.person_id = p.id
  LEFT JOIN user_security_roles usr ON usr.user_id = u.id
  LEFT JOIN security_roles sr ON sr.id = usr.security_role_id`;

const SELECT_USERS = `
  SELECT p.id AS id,
         p.last_name AS lastName,
         p.first_name AS firstName,
         p.email AS email,
         p.is_active AS personActive,
         u.is_active AS userActive,
         GROUP_CONCAT(sr.name, ', ') AS roles
  ${FROM_USERS}`;

/** Never matches any real hash: the account cannot log in until a password is set. */
const UNUSABLE_PASSWORD_HASH = '!';

const GROUP_USERS = 'GROUP BY p.id, u.id';

@Service()
export class UserSqlService extends UserService {
  private readonly database = inject(SqlDatabase);

  async getAll(): Promise<UserListItem[]> {
    const rows = await this.database.query<UserRow>(
      `${SELECT_USERS} ${GROUP_USERS} ORDER BY p.last_name, p.first_name`,
    );
    return rows.map(toUserListItem);
  }

  async search({ query, role, page, pageSize }: UserSearch): Promise<Page<UserListItem>> {
    const { where, params } = buildFilter(query, role);
    const limit = Math.max(1, Math.floor(pageSize));
    const offset = (Math.max(1, Math.floor(page)) - 1) * limit;
    const [count] = await this.database.query<{ total: number }>(
      `SELECT COUNT(DISTINCT p.id) AS total ${FROM_USERS} ${where}`,
      params,
    );
    const rows = await this.database.query<UserRow>(
      `${SELECT_USERS} ${where} ${GROUP_USERS}
       ORDER BY p.last_name, p.first_name, p.id LIMIT ? OFFSET ?`,
      [...params, limit, offset],
    );
    return { items: rows.map(toUserListItem), total: count.total };
  }

  async getRoles(): Promise<string[]> {
    const rows = await this.database.query<{ name: string }>(
      'SELECT name FROM security_roles WHERE is_active = 1 ORDER BY id',
    );
    return rows.map((row) => row.name);
  }

  async getTitles(): Promise<UserTitle[]> {
    return this.database.query<UserTitle>('SELECT id, label FROM titles ORDER BY id');
  }

  async getById(id: number): Promise<UserDetails | undefined> {
    const rows = await this.database.query<
      UserRow & { titleId: number | null; birthDate: string | null; phone: string | null }
    >(
      `SELECT p.id AS id, p.last_name AS lastName, p.first_name AS firstName, p.email AS email,
              p.is_active AS personActive, u.is_active AS userActive,
              p.title_id AS titleId, p.date_of_birth AS birthDate, p.phone AS phone,
              (SELECT GROUP_CONCAT(sr.name, ', ')
                 FROM user_security_roles usr
                 JOIN security_roles sr ON sr.id = usr.security_role_id
                WHERE usr.user_id = u.id) AS roles
         FROM persons p
         LEFT JOIN users u ON u.person_id = p.id
        WHERE p.id = ?`,
      [id],
    );
    if (rows.length === 0) {
      return undefined;
    }
    const addresses = await this.database.query<AddressRow>(
      `SELECT t.code AS type, a.address_line_2 AS line2, a.address_line_3 AS line3,
              a.address_line_4 AS line4, a.address_line_5 AS line5,
              a.postal_code AS postalCode, a.city AS city, a.country AS country
         FROM addresses a
         JOIN address_types t ON t.id = a.address_type_id
        WHERE a.person_id = ?
        ORDER BY t.id`,
      [id],
    );
    return {
      ...toUserListItem(rows[0]),
      titleId: rows[0].titleId,
      birthDate: rows[0].birthDate,
      phone: rows[0].phone,
      addresses: addresses.map(toAddress),
    };
  }

  /** Adds the person, its account, its role and its addresses. The account has no usable password. */
  create(data: UserInput): Promise<UserDetails> {
    return this.database.transaction(async () => {
      const now = new Date().toISOString();
      await this.database.run(
        `INSERT INTO persons (title_id, last_name, first_name, date_of_birth, email, phone, is_active, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          data.titleId,
          data.lastName,
          data.firstName,
          data.birthDate || null,
          data.email,
          data.phone || null,
          data.personActive ? 1 : 0,
          now,
        ],
      );
      const [{ id }] = await this.database.query<{ id: number }>(
        'SELECT last_insert_rowid() AS id',
      );
      await this.database.run(
        `INSERT INTO users (person_id, password_hash, is_active, created_at)
         VALUES (?, ?, ?, ?)`,
        [id, UNUSABLE_PASSWORD_HASH, data.userActive === false ? 0 : 1, now],
      );
      if (data.role) {
        await this.setRole(id, data.role, now);
      }
      await this.setAddresses(id, data.addresses);
      return this.getExisting(id);
    });
  }

  /** Only the given fields change. A null title or birth date clears it. */
  update(id: number, changes: Partial<UserInput>): Promise<UserDetails> {
    return this.database.transaction(async () => {
      if (changes.email) {
        await this.checkEmailFree(changes.email, id);
      }
      const now = new Date().toISOString();
      await this.database.run(
        `UPDATE persons
         SET last_name = COALESCE(?, last_name),
             first_name = COALESCE(?, first_name),
             email = COALESCE(?, email),
             is_active = COALESCE(?, is_active),
             title_id = CASE WHEN ? THEN ? ELSE title_id END,
             date_of_birth = CASE WHEN ? THEN ? ELSE date_of_birth END,
             phone = CASE WHEN ? THEN ? ELSE phone END,
             updated_at = ?
         WHERE id = ?`,
        [
          changes.lastName ?? null,
          changes.firstName ?? null,
          changes.email ?? null,
          changes.personActive === undefined ? null : changes.personActive ? 1 : 0,
          changes.titleId === undefined ? 0 : 1,
          changes.titleId ?? null,
          changes.birthDate === undefined ? 0 : 1,
          changes.birthDate || null,
          changes.phone === undefined ? 0 : 1,
          changes.phone || null,
          now,
          id,
        ],
      );
      if (changes.userActive !== undefined && changes.userActive !== null) {
        await this.database.run(
          'UPDATE users SET is_active = ?, updated_at = ? WHERE person_id = ?',
          [changes.userActive ? 1 : 0, now, id],
        );
      }
      if (changes.role) {
        await this.database.run(
          'DELETE FROM user_security_roles WHERE user_id = (SELECT id FROM users WHERE person_id = ?)',
          [id],
        );
        await this.setRole(id, changes.role, now);
      }
      if (changes.addresses) {
        await this.setAddresses(id, changes.addresses);
      }
      return this.getExisting(id);
    });
  }

  /** The e-mail is the sign-in identifier: it must be unique whatever its case. */
  private async checkEmailFree(email: string, personId: number): Promise<void> {
    const taken = await this.database.query<{ id: number }>(
      'SELECT id FROM persons WHERE LOWER(email) = LOWER(?) AND id <> ?',
      [email.trim(), personId],
    );
    if (taken.length > 0) {
      throw new Error(EMAIL_TAKEN);
    }
  }

  /** Replaces the addresses of the person. An address with no field filled in is not saved. */
  private async setAddresses(personId: number, addresses: Address[]): Promise<void> {
    await this.database.run('DELETE FROM addresses WHERE person_id = ?', [personId]);
    for (const a of addresses) {
      if (
        ![a.line2, a.line3, a.line4, a.line5, a.postalCode, a.city, a.country].some((value) =>
          (value ?? '').trim(),
        )
      ) {
        continue;
      }
      await this.database.run(
        `INSERT INTO addresses (person_id, address_type_id, address_line_2, address_line_3,
                                address_line_4, address_line_5, postal_code, city, country)
         VALUES (?, (SELECT id FROM address_types WHERE code = ?), ?, ?, ?, ?, ?, ?, ?)`,
        [
          personId,
          a.type,
          a.line2,
          a.line3,
          a.line4,
          a.line5,
          a.postalCode,
          a.city,
          a.country ?? '',
        ],
      );
    }
  }

  private setRole(personId: number, roleName: string, now: string): Promise<number> {
    return this.database.run(
      `INSERT INTO user_security_roles (user_id, security_role_id, assigned_at)
       VALUES (
         (SELECT id FROM users WHERE person_id = ?),
         (SELECT id FROM security_roles WHERE name = ?),
         ?)`,
      [personId, roleName, now],
    );
  }

  async getSubscriptions(personId: number): Promise<UserSubscription[]> {
    return this.database.query<UserSubscription>(
      `SELECT ps.id AS id, s.name AS name, ps.start_date AS startDate,
              ps.end_date AS endDate, ps.status AS status
         FROM person_subscriptions ps
         JOIN subscriptions s ON s.id = ps.subscription_id
        WHERE ps.person_id = ?
        ORDER BY ps.start_date DESC, ps.id DESC`,
      [personId],
    );
  }

  /**
   * Payments are kept: only the status and the end date change. Only an active or pending
   * subscription can end, on a date between its start and its planned end.
   */
  async terminateSubscription(
    personId: number,
    subscriptionId: number,
    endDate: string,
  ): Promise<void> {
    const changed = await this.database.run(
      `UPDATE person_subscriptions SET status = ?, end_date = ?
        WHERE id = ? AND person_id = ? AND status IN ('ACTIVE', 'PENDING')
          AND ? BETWEEN start_date AND end_date`,
      [CANCELLED_STATUS, endDate, subscriptionId, personId, endDate],
    );
    if (changed === 0) {
      throw new Error(`Subscription ${subscriptionId} not found for person ${personId}`);
    }
  }

  private async getExisting(id: number): Promise<UserDetails> {
    const user = await this.getById(id);
    if (!user) {
      throw new Error(`User ${id} not found`);
    }
    return user;
  }
}

function buildFilter(
  query: string | undefined,
  role: string | null | undefined,
): { where: string; params: SqlValue[] } {
  const conditions: string[] = [];
  const params: SqlValue[] = [];
  const text = query?.trim();
  if (text) {
    conditions.push('(p.last_name LIKE ? OR p.first_name LIKE ? OR p.email LIKE ?)');
    params.push(`%${text}%`, `%${text}%`, `%${text}%`);
  }
  if (role) {
    conditions.push('sr.name = ?');
    params.push(role);
  }
  return { where: conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '', params };
}

function toUserListItem(row: UserRow): UserListItem {
  return {
    id: row.id,
    lastName: row.lastName,
    firstName: row.firstName,
    email: row.email,
    role: row.roles,
    personActive: row.personActive === 1,
    userActive: row.userActive === null ? null : row.userActive === 1,
  };
}

function toAddress(row: AddressRow): Address {
  return {
    type: row.type,
    line2: row.line2 ?? '',
    line3: row.line3 ?? '',
    line4: row.line4 ?? '',
    line5: row.line5 ?? '',
    postalCode: row.postalCode ?? '',
    city: row.city ?? '',
    country: row.country ?? '',
  };
}
