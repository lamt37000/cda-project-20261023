import { Routes } from '@angular/router';
import {
  CalCalendarIntl,
  provideCalendar,
  withDateAdapter,
  withDefaults,
} from '@ascentsparksoftware/angular-calendar';
import { provideDateFnsAdapter } from '@ascentsparksoftware/angular-calendar/date-fns';
import { Dashboard } from '../components/manager/dashboard/dashboard';
import { ManagersCoach } from '../components/Shared/FormBase/managers-coach/managers-coach';
import { MANAGEMENT_ROLES, roleGuard } from '../guards/role.guard';

/** Fixed words of the calendar; dates and times already follow the locale. */
class FrenchCalendarIntl extends CalCalendarIntl {
  override allDay = 'Journée';
}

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
            // Provided here, not in app.config.ts, to keep the calendar out of the initial bundle
            providers: [
              provideCalendar(
                withDateAdapter(provideDateFnsAdapter()),
                withDefaults({ locale: 'fr', weekStartsOn: 1 }),
              ),
              { provide: CalCalendarIntl, useClass: FrenchCalendarIntl },
            ],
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

          // Composants pas encore créés : décommenter chaque route quand son composant existe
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
        ],
      },
      // 404 affichée DANS la mise en page back-office
      { path: '**', loadComponent: () => import('../not-found/not-found').then((m) => m.NotFound) },
    ],
  },
];
