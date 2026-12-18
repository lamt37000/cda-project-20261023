import { Routes } from '@angular/router';
import { CoachDashboard } from '../components/coach/dashboard/dashboard';
import { Dashboard } from '../components/manager/dashboard/dashboard';
import { ManagersCoach } from '../components/Shared/FormBase/managers-coach/managers-coach';
import { COACH_ROLES, MANAGEMENT_ROLES, roleGuard } from '../guards/role.guard';
import { provideAppCalendar } from '../shared/calendar/calendar.providers';

export const STAFF_ROUTES: Routes = [
  {
    path: '',
    component: ManagersCoach,
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
      {
        path: '',
        children: [
          // Page principale : gérant et patron
          {
            path: 'dashboard',
            pathMatch: 'full',
            canMatch: [roleGuard(MANAGEMENT_ROLES)],
            component: Dashboard,
          },
          {
            path: 'profile',
            loadComponent: () =>
              import('../components/manager/profile-page/profile-page').then((m) => m.ProfilePage),
          },
          {
            path: 'users',
            canMatch: [roleGuard(MANAGEMENT_ROLES)],
            loadComponent: () =>
              import('../components/manager/users-page/users-page').then((m) => m.UsersPage),
          },
          {
            path: 'sessions',
            canMatch: [roleGuard(MANAGEMENT_ROLES)],
            providers: [provideAppCalendar()],
            loadComponent: () =>
              import('../components/manager/sessions/sessions').then((m) => m.Sessions),
          },
          {
            path: 'subscriptions',
            canMatch: [roleGuard(MANAGEMENT_ROLES)],
            loadComponent: () =>
              import('../components/manager/subscriptions-page/subscriptions-page').then(
                (m) => m.SubscriptionsPage,
              ),
          },
          {
            path: 'lessons',
            canMatch: [roleGuard(MANAGEMENT_ROLES)],
            loadComponent: () =>
              import('../components/manager/courses-page/courses-page').then((m) => m.CoursesPage),
          },
          {
            path: 'payments',
            canMatch: [roleGuard(MANAGEMENT_ROLES)],
            loadComponent: () =>
              import('../components/manager/payments-page/payments-page').then(
                (m) => m.PaymentsPage,
              ),
          },

          {
            path: 'resources',
            canMatch: [roleGuard(MANAGEMENT_ROLES)],
            loadComponent: () =>
              import('../components/manager/equipment-page/equipment-page').then(
                (m) => m.EquipmentPage,
              ),
          },
          {
            // Units of one equipment: `id` is given to the page as an input.
            path: 'resources/:id',
            canMatch: [roleGuard(MANAGEMENT_ROLES)],
            loadComponent: () =>
              import('../components/manager/equipment-detail-page/equipment-detail-page').then(
                (m) => m.EquipmentDetailPage,
              ),
          },

          // Composants pas encore créés : décommenter chaque route quand son composant existe
          // {
          //   path: 'rooms',
          //   canMatch: [roleGuard(MANAGEMENT_ROLES)],
          //   loadComponent: () => import('../components/manager/rooms/rooms').then((m) => m.Rooms), // TODO: à créer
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

          // Page principale du coach
          {
            path: 'dashboard',
            pathMatch: 'full',
            canMatch: [roleGuard(COACH_ROLES)],
            providers: [provideAppCalendar()],
            component: CoachDashboard,
          },
        ],
      },
      // 404 affichée DANS la mise en page back-office
      { path: '**', loadComponent: () => import('../not-found/not-found').then((m) => m.NotFound) },
    ],
  },
];
