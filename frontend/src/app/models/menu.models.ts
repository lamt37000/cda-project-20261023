/**
 * MOK while waiting for profile management by the backend
 **/
export type AccessRole = 'MANAGER' | 'COACH' | 'MEMBER' | 'ADMIN' | 'OWNER';

export interface MenuEntry {
  label: string;
  icon: string;
  link: string;
  accessRoles: readonly AccessRole[];
}

/**
 * To be completed with the members' and coaches' menu
 */
export const MENU_ENTRIES: readonly MenuEntry[] = [
  {
    label: 'Tableau de bord',
    icon: 'lucideLayoutDashboard',
    link: '/dashboard',
    accessRoles: ['MANAGER', 'OWNER'],
  },
  { label: 'Utilisateurs', icon: 'lucideUsers', link: '/users', accessRoles: ['MANAGER', 'OWNER'] },
  {
    label: 'Abonnements',
    icon: 'lucideCreditCard',
    link: '/subscriptions',
    accessRoles: ['MANAGER'],
  },
  { label: 'Finances', icon: 'lucideWallet', link: '/finances', accessRoles: ['MANAGER', 'OWNER'] },
  { label: 'Matériel', icon: 'lucideDumbbell', link: '/equipment', accessRoles: ['MANAGER', 'OWNER'] },
  { label: 'Salles', icon: 'lucideDoorOpen', link: '/rooms', accessRoles: ['MANAGER', 'OWNER'] },
  {
    label: 'Cours',
    icon: 'lucideMessageSquare',
    link: '/courses',
    accessRoles: ['MANAGER', 'OWNER'],
  },
  {
    label: 'Plannings',
    icon: 'lucideCalendar',
    link: '/schedules',
    accessRoles: ['MANAGER', 'OWNER'],
  },
  {
    label: 'Statistiques',
    icon: 'lucideChartColumn',
    link: '/statistics',
    accessRoles: ['OWNER'],
  },
  {
    label: 'Mon profil',
    icon: 'lucideUser',
    link: '/profile',
    accessRoles: ['MANAGER', 'COACH', 'MEMBER', 'ADMIN', 'OWNER'],
  },
];
