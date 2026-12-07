
export type AccessRole = 'MANAGER' | 'COACH' | 'MEMBER' | 'ADMIN' | 'OWNER';

export type MenuEntry = {
  label: string;
  icon: string;
  link: string;
  accessRoles: readonly AccessRole[];
};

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
  { label: 'Finances', icon: 'lucideWallet', link: '/payments', accessRoles: ['MANAGER', 'OWNER'] },
  { label: 'Matériel', icon: 'lucideDumbbell', link: '/resources', accessRoles: ['MANAGER', 'OWNER'] },
  { label: 'Salles', icon: 'lucideDoorOpen', link: '/rooms', accessRoles: ['MANAGER', 'OWNER'] },
  {
    label: 'Cours',
    icon: 'lucideMessageSquare',
    link: '/lessons',
    accessRoles: ['MANAGER', 'OWNER'],
  },
  {
    label: 'Plannings',
    icon: 'lucideCalendar',
    link: '/sessions',
    accessRoles: ['MANAGER', 'OWNER'],
  },
  {
    label: 'Statistiques',
    icon: 'lucideChartColumn',
    link: '/statistics',
    accessRoles: ['MANAGER','OWNER'],
  },
  {
    label: 'Mon profil',
    icon: 'lucideUser',
    link: '/profile',
    accessRoles: ['MANAGER', 'COACH', 'MEMBER', 'ADMIN', 'OWNER'],
  },
];
