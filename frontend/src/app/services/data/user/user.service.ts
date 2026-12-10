import { Page } from '../../../models/page.models';
import {
  UserDetails,
  UserInput,
  UserListItem,
  UserSearch,
  UserSubscription,
  UserTitle,
} from '../../../models/user-list.models';

/**
 * Users data access. Components inject this class; `provideSqlData()` / `provideApiData()`
 * choose the implementation (`UserSqlService` or `UserApiService`).
 */
export abstract class UserService {
  abstract getAll(): Promise<UserListItem[]>;
  /** One page of the users matching `criteria`, sorted by name, with the total count. */
  abstract search(criteria: UserSearch): Promise<Page<UserListItem>>;
  /** Names of the roles a user can have. */
  abstract getRoles(): Promise<string[]>;
  /** Titles (civilités) a person can have. */
  abstract getTitles(): Promise<UserTitle[]>;
  abstract getById(id: number): Promise<UserDetails | undefined>;
  abstract create(data: UserInput): Promise<UserDetails>;
  /** Only the given fields change. */
  abstract update(id: number, changes: Partial<UserInput>): Promise<UserDetails>;
  abstract getSubscriptions(personId: number): Promise<UserSubscription[]>;
  /** Ends the subscription of the person (status and end date); payments are kept. */
  abstract terminateSubscription(
    personId: number,
    subscriptionId: number,
    endDate: string,
  ): Promise<void>;
}
