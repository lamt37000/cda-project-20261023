import { inject, Service } from '@angular/core';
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

const GROUP_USERS = 'GROUP BY p.id, u.id';

@Service()
export class UserSqlService implements UserService {
  delete(id: number): Promise<void> {
    throw new Error('Method not implemented.');
  }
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
