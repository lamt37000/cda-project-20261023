import { AccessRole } from './menu.models';

/** Account opened by a successful sign-in (never contains the password or its hash). */
export type SignedInUser = {
  /** USERS.id */
  id: number;
  /** PERSONS.id of the account: the only person the personal space may read or change. */
  personId: number;
  firstName: string;
  lastName: string;
  email: string;
  /** SECURITY_ROLES.code of the account, read from USER_SECURITY_ROLES. */
  roles: AccessRole[];
};

export type SignInFailure =
  /** Unknown e-mail or wrong password: the message must not reveal which one. */
  'INVALID_CREDENTIALS' | 'INACTIVE' | 'LOCKED' | 'NO_ROLE' | 'TECHNICAL';

export type SignInResult = { ok: true; user: SignedInUser } | { ok: false; reason: SignInFailure };

export const SIGN_IN_ERROR_MESSAGES: Record<SignInFailure, string> = {
  INVALID_CREDENTIALS: 'E-mail ou mot de passe incorrect.',
  INACTIVE: 'Ce compte est désactivé. Contactez l’accueil de votre salle.',
  LOCKED: 'Ce compte est temporairement verrouillé. Réessayez plus tard.',
  NO_ROLE: 'Aucun profil n’est associé à ce compte. Contactez l’accueil de votre salle.',
  TECHNICAL: 'Une erreur technique est survenue. Réessayez dans quelques instants.',
};

/** Most privileged role first: it decides the profile shown when an account has several. */
export const ROLE_PRIORITY: readonly AccessRole[] = [
  'OWNER',
  'MANAGER',
  'ADMIN',
  'COACH',
  'MEMBER',
];
