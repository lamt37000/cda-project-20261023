import { Routes } from '@angular/router';
import { dashboard } from '../components/manager/dashboard/dashboard';
import { ManagersCoach } from '../components/Shared/FormBase/managers-coach/managers-coach';
import { MANAGEMENT_ROLES, roleGuard } from '../guards/role.guard';

/**
 * Back-office. The layout and the dashboard (main page) are imported directly,
 * so they come in the same lazy chunk; the other pages stay lazy-loaded.
 */
export const STAFF_ROUTES: Routes = [
  {
    path: '',
    component: ManagersCoach,
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'backoffice' },
      {
        path: 'backoffice',
        children: [
          // Page principale : gérant et patron
          {
            path: '',
            pathMatch: 'full',
            canMatch: [roleGuard(MANAGEMENT_ROLES)],
            component: dashboard,
          },
          // Coach et admin n'ont pas de dashboard pour l'instant : ils arrivent sur leur profil
          { path: '', pathMatch: 'full', redirectTo: 'profile' },

          // Composants pas encore créés : décommenter chaque route quand son composant existe
          // {
          //   path: 'users',
          //   canMatch: [roleGuard(MANAGEMENT_ROLES)],
          //   loadComponent: () => import('../components/manager/users/users').then((m) => m.Users), // TODO: à créer
          // },
          // {
          //   path: 'subscriptions',
          //   canMatch: [roleGuard(['MANAGER'])],
          //   loadComponent: () =>
          //     import('../components/manager/subscriptions/subscriptions').then((m) => m.Subscriptions), // TODO: à créer
          // },
          // {
          //   path: 'payments',
          //   canMatch: [roleGuard(MANAGEMENT_ROLES)],
          //   loadComponent: () => import('../components/manager/payments/payments').then((m) => m.Payments), // TODO: à créer
          // },
          // {
          //   path: 'resources',
          //   canMatch: [roleGuard(MANAGEMENT_ROLES)],
          //   loadComponent: () => import('../components/manager/resources/resources').then((m) => m.Resources), // TODO: à créer
          // },
          // {
          //   path: 'rooms',
          //   canMatch: [roleGuard(MANAGEMENT_ROLES)],
          //   loadComponent: () => import('../components/manager/rooms/rooms').then((m) => m.Rooms), // TODO: à créer
          // },
          // {
          //   path: 'lessons',
          //   canMatch: [roleGuard(MANAGEMENT_ROLES)],
          //   loadComponent: () => import('../components/manager/lessons/lessons').then((m) => m.Lessons), // TODO: à créer
          // },
          // {
          //   path: 'sessions',
          //   canMatch: [roleGuard(MANAGEMENT_ROLES)],
          //   loadComponent: () => import('../components/manager/sessions/sessions').then((m) => m.Sessions), // TODO: à créer
          // },
          // {
          //   path: 'sessions-history',
          //   canMatch: [roleGuard(MANAGEMENT_ROLES)],
          //   loadComponent: () =>
          //     import('../components/manager/sessions-history/sessions-history').then((m) => m.SessionsHistory), // TODO: à créer
          // },
          // {
          //   path: 'profile',
          //   loadComponent: () => import('../components/Shared/profile/profile').then((m) => m.Profile), // TODO: à créer
          // },
        ],
      },
      // 404 affichée DANS la mise en page back-office
      { path: '**', loadComponent: () => import('../not-found/not-found').then((m) => m.NotFound) },
    ],
  },
];
