import { computed, Service, signal } from '@angular/core';
import { ROLE_LABELS, User } from '../models/user.models';

/**
 * Signed-in user, mocked until the backend provides authentication.
 * Components read it with `inject(UserMock)`.
 */
@Service()
export class UserMock {
  private readonly _user = signal<User>({ firstName: 'Ludovic', lastName: 'FORESTIER', role: 'MANAGER' });

  readonly user = this._user.asReadonly();
  readonly roleLabel = computed(() => ROLE_LABELS[this._user().role]);

  /** Switch the mocked user (e.g. to test another role). */
  setUser(user: User): void {
    this._user.set(user);
  }
}
