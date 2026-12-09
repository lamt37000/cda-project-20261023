import { Page } from '../../../models/page.models';
import { UserListItem, UserSearch } from '../../../models/user-list.models';
import { CrudService } from '../crud.service';

type UserOperations = Pick<CrudService<UserListItem>, 'getAll' | 'getById' | 'create' | 'update'>;

/**
 * Users data access. Components inject this class; `provideSqlData()` / `provideApiData()`
 * choose the implementation (`UserSqlService` or `UserApiService`).
 */
export abstract class UserService implements UserOperations {
  abstract getAll(): Promise<UserListItem[]>;
  /** One page of the users matching `criteria`, sorted by name, with the total count. */
  abstract search(criteria: UserSearch): Promise<Page<UserListItem>>;
  /** Names of the roles a user can have. */
  abstract getRoles(): Promise<string[]>;
  abstract getById(id: number): Promise<UserListItem | undefined>;
  abstract create(data: Omit<UserListItem, 'id'>): Promise<UserListItem>;
  abstract update(id: number, changes: Partial<Omit<UserListItem, 'id'>>): Promise<UserListItem>;
}
