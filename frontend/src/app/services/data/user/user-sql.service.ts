import { inject, Service } from '@angular/core';
import { SqlValue } from 'sql.js';
import { UserListItem } from '../../../models/user-list.models';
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

const SELECT_USERS = `
  SELECT p.id AS id,
         p.last_name AS lastName,
         p.first_name AS firstName,
         p.email AS email,
         p.is_active AS personActive,
         u.is_active AS userActive,
         GROUP_CONCAT(sr.name, ', ') AS roles
  FROM persons p
  LEFT JOIN users u ON u.person_id = p.id
  LEFT JOIN user_security_roles usr ON usr.user_id = u.id
  LEFT JOIN security_roles sr ON sr.id = usr.security_role_id`;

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

  async getById(id: number): Promise<UserListItem | undefined> {
    const rows = await this.database.query<UserRow>(
      `${SELECT_USERS} WHERE p.id = ? ${GROUP_USERS}`,
      [id],
    );
    return rows.length > 0 ? toUserListItem(rows[0]) : undefined;
  }

  /**
   * Inserts the person. An account (`users` row) is added when `userActive` or `role` is set;
   * its password hash is an unusable placeholder, the password must be set separately.
   */
  create(data: Omit<UserListItem, 'id'>): Promise<UserListItem> {
    return this.database.transaction(async () => {
      const now = new Date().toISOString();
      await this.database.run(
        `INSERT INTO persons (last_name, first_name, email, is_active, created_at)
         VALUES (?, ?, ?, ?, ?)`,
        [data.lastName, data.firstName, data.email, data.personActive ? 1 : 0, now],
      );
      const personId = await this.lastInsertId();
      if (data.userActive !== null || data.role !== null) {
        await this.database.run(
          `INSERT INTO users (person_id, password_hash, is_active, created_at)
           VALUES (?, ?, ?, ?)`,
          [personId, UNUSABLE_PASSWORD_HASH, (data.userActive ?? true) ? 1 : 0, now],
        );
        await this.assignRole(await this.lastInsertId(), data.role, now);
      }
      return this.loadOne(personId);
    });
  }

  update(id: number, changes: Partial<Omit<UserListItem, 'id'>>): Promise<UserListItem> {
    return this.database.transaction(async () => {
      const now = new Date().toISOString();
      const personColumns: [string, SqlValue | undefined][] = [
        ['last_name', changes.lastName],
        ['first_name', changes.firstName],
        ['email', changes.email],
        [
          'is_active',
          changes.personActive === undefined ? undefined : changes.personActive ? 1 : 0,
        ],
      ];
      const set = personColumns.filter(([, value]) => value !== undefined);
      const modified = await this.database.run(
        `UPDATE persons SET ${[...set.map(([column]) => `${column} = ?`), 'updated_at = ?'].join(', ')}
         WHERE id = ?`,
        [...set.map(([, value]) => value as SqlValue), now, id],
      );
      if (modified === 0) {
        throw new Error(`User ${id} not found`);
      }

      if (changes.userActive !== undefined || changes.role !== undefined) {
        const accounts = await this.database.query<{ id: number }>(
          'SELECT id FROM users WHERE person_id = ?',
          [id],
        );
        if (accounts.length === 0) {
          throw new Error(`User ${id} has no account`);
        }
        const userId = accounts[0].id;
        if (changes.userActive !== null && changes.userActive !== undefined) {
          await this.database.run('UPDATE users SET is_active = ?, updated_at = ? WHERE id = ?', [
            changes.userActive ? 1 : 0,
            now,
            userId,
          ]);
        }
        if (changes.role !== undefined) {
          await this.database.run('DELETE FROM user_security_roles WHERE user_id = ?', [userId]);
          await this.assignRole(userId, changes.role, now);
        }
      }
      return this.loadOne(id);
    });
  }

  private async assignRole(userId: number, roleName: string | null, now: string): Promise<void> {
    if (roleName === null) {
      return;
    }
    const roles = await this.database.query<{ id: number }>(
      'SELECT id FROM security_roles WHERE name = ?',
      [roleName],
    );
    if (roles.length === 0) {
      throw new Error(`Unknown role "${roleName}"`);
    }
    await this.database.run(
      `INSERT INTO user_security_roles (user_id, security_role_id, assigned_at) VALUES (?, ?, ?)`,
      [userId, roles[0].id, now],
    );
  }

  private async lastInsertId(): Promise<number> {
    const rows = await this.database.query<{ id: number }>('SELECT last_insert_rowid() AS id');
    return rows[0].id;
  }

  private async loadOne(id: number): Promise<UserListItem> {
    const user = await this.getById(id);
    if (!user) {
      throw new Error(`User ${id} not found`);
    }
    return user;
  }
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
