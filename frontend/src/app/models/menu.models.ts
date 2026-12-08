/**
 * MOK while waiting for profile management by the backend
 **/
export type AccessRole = 'MANAGER' | 'COACH' | 'MEMBER' | 'ADMIN' | 'OWNER';

export type MenuEntry = {
  label: string;
  icon: string;
  link: string;
  accessRoles: readonly AccessRole[];
};

/**
 * To be completed with the members' and coaches' menu
 */
export const MENU_ENTRIES: readonly MenuEntry[] = [
  { label: 'Accueil', icon: 'lucideHome', link: '/', accessRoles: ['MEMBER'] },
  { label: 'Séances', icon: 'lucideCalendarCheck', link: '/reservations', accessRoles: ['MEMBER'] },
  { label: 'Suivi', icon: 'lucideActivity', link: '/activities-view', accessRoles: ['MEMBER'] },
  { label: 'formules', icon: 'lucideCreditCard', link: '/subscriptions', accessRoles: ['MEMBER'] },

  {
    label: 'Tableau de bord',
    icon: 'lucideLayoutDashboard',
    link: '/backoffice',
    accessRoles: ['MANAGER', 'OWNER'],
  },
  {
    label: 'Utilisateurs',
    icon: 'lucideUsers',
    link: '/backoffice/users',
    accessRoles: ['MANAGER', 'OWNER'],
  },
  {
    label: 'Abonnements',
    icon: 'lucideCreditCard',
    link: '/backoffice/subscriptions',
    accessRoles: ['MANAGER'],
  },
  {
    label: 'Finances',
    icon: 'lucideWallet',
    link: '/backoffice/payments',
    accessRoles: ['MANAGER', 'OWNER'],
  },
  {
    label: 'Matériel',
    icon: 'lucideDumbbell',
    link: '/backoffice/resources',
    accessRoles: ['MANAGER', 'OWNER'],
  },
  {
    label: 'Salles',
    icon: 'lucideDoorOpen',
    link: '/backoffice/rooms',
    accessRoles: ['MANAGER', 'OWNER'],
  },
  {
    label: 'Cours',
    icon: 'lucideMessageSquare',
    link: '/backoffice/lessons',
    accessRoles: ['MANAGER', 'OWNER'],
  },
  {
    label: 'Plannings',
    icon: 'lucideCalendar',
    link: '/backoffice/sessions',
    accessRoles: ['MANAGER', 'OWNER'],
  },
  {
    label: 'Statistiques',
    icon: 'lucideChartColumn',
    link: '/backoffice',
    accessRoles: ['MANAGER', 'OWNER'],
  },
  {
    label: 'Mon profil',
    icon: 'lucideUser',
    link: '/backoffice/profile',
    accessRoles: ['MANAGER', 'COACH', 'MEMBER', 'ADMIN', 'OWNER'],
  },
];
