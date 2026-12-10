import { inject } from '@angular/core';
import { CanMatchFn, Router } from '@angular/router';
import { AccessRole } from '../models/menu.models';
import { UserMock } from '../services/user-mock';
import { Auth } from '../services/auth/auth';

/** Users of the back-office layout (ManagersCoach). */
export const STAFF_ROLES: readonly AccessRole[] = ['OWNER', 'MANAGER', 'ADMIN', 'COACH'];
/** Users of the member layout. */
export const MEMBER_ROLES: readonly AccessRole[] = ['MEMBER'];
/** Gym management pages (dashboard, users, finances…). */
export const MANAGEMENT_ROLES: readonly AccessRole[] = ['MANAGER', 'OWNER'];

/** The route matches only when the signed-in user has one of these roles. */
export function roleGuard(roles: readonly AccessRole[]): CanMatchFn {
  return () => roles.includes(inject(UserMock).user().role);
}

/** Pages without a session (sign-in…): a signed-in user is sent to their space. */
export const guestGuard: CanMatchFn = () =>
  inject(Auth).user() ? inject(Router).parseUrl('/') : true;
