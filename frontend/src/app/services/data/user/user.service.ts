import { UserListItem } from '../../../models/user-list.models';
import { CrudService } from '../crud.service';

type UserOperations = Pick<CrudService<UserListItem>, 'getAll' | 'getById' | 'create' | 'update'>;

/**
 * Users data access. Components inject this class; `provideSqlData()` / `provideApiData()`
 * choose the implementation (`UserSqlService` or `UserApiService`).
 */
export abstract class UserService implements UserOperations {
  abstract getAll(): Promise<UserListItem[]>;
  abstract getById(id: number): Promise<UserListItem | undefined>;
  abstract create(data: Omit<UserListItem, 'id'>): Promise<UserListItem>;
  abstract update(id: number, changes: Partial<Omit<UserListItem, 'id'>>): Promise<UserListItem>;
}
