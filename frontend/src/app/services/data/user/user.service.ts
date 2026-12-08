import { InjectionToken } from '@angular/core';
import { UserListItem } from '../../../models/user-list.models';
import { CrudService } from '../crud.service';

export type UserService = Pick<CrudService<UserListItem>, 'getAll' | 'getById' | 'delete'>;

export const USER_SERVICE = new InjectionToken<UserService>('USER_SERVICE');
