import { AccessRole } from './menu.models';

export type PersonTitle = 'M' | 'MME';
export type PersonStatus = 'ACTIVE' | 'INACTIVE';

export type Person = {
  id: number;
  title: PersonTitle;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  birthDate: string;
  address: string;
  role: AccessRole;
  status: PersonStatus;
};

export const TITLE_LABELS: Record<PersonTitle, string> = {
  M: 'M.',
  MME: 'Mme',
};

export const PERSON_STATUS_LABELS: Record<PersonStatus, string> = {
  ACTIVE: 'Actif',
  INACTIVE: 'Inactif',
};

export const CURRENT_MEMBER_ID = 1;

/**
 * Codes of the person statuses (table `statuses`, domain PERSON) of the maintenance workers:
 * « Réparateur » and « Dépanneur ». They do the maintenance of the equipment.
 */
export const MAINTENANCE_STATUS_CODES = ['REPAIRER', 'BREAKDOWN'] as const;
