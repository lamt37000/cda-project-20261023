import { AccessRole } from './menu.models';

export interface User {
  firstName: string;
  lastName: string;
  role: AccessRole;
}

/** French label of each role, shown to the user. */
export const ROLE_LABELS: Record<AccessRole, string> = {
  OWNER: 'Patron',
  MANAGER: 'Manager',
  ADMIN: 'Administrateur',
  COACH: 'Coach',
  MEMBER: 'Adhérent',
};
