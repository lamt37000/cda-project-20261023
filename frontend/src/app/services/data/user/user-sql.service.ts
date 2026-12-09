import { inject, Service } from '@angular/core';
import { SqlValue } from 'sql.js';
import { Page } from '../../../models/page.models';
import { UserListItem, UserSearch } from '../../../models/user-list.models';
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

  async getById(id: number): Promise<UserListItem | undefined> {
    const rows = await this.database.query<UserRow>(
      `${SELECT_USERS} WHERE p.id = ? ${GROUP_USERS}`,
      [id],
    );
    return rows.length > 0 ? toUserListItem(rows[0]) : undefined;
  }

  /** Adds the person, its account and its role. The account has no usable password. */
  create(data: Omit<UserListItem, 'id'>): Promise<UserListItem> {
    return this.database.transaction(async () => {
      const now = new Date().toISOString();
      await this.database.run(
        `INSERT INTO persons (last_name, first_name, email, is_active, created_at)
         VALUES (?, ?, ?, ?, ?)`,
        [data.lastName, data.firstName, data.email, data.personActive ? 1 : 0, now],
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
      return this.getExisting(id);
    });
  }

  /** Only the given fields change. */
  update(id: number, changes: Partial<Omit<UserListItem, 'id'>>): Promise<UserListItem> {
    return this.database.transaction(async () => {
      const now = new Date().toISOString();
      await this.database.run(
        `UPDATE persons
         SET last_name = COALESCE(?, last_name),
             first_name = COALESCE(?, first_name),
             email = COALESCE(?, email),
             is_active = COALESCE(?, is_active),
             updated_at = ?
         WHERE id = ?`,
        [
          changes.lastName ?? null,
          changes.firstName ?? null,
          changes.email ?? null,
          changes.personActive === undefined ? null : changes.personActive ? 1 : 0,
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
      return this.getExisting(id);
    });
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

  private async getExisting(id: number): Promise<UserListItem> {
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
