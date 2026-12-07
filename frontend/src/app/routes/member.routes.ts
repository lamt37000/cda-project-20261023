import { Routes } from '@angular/router';
import { MemberLayout } from '../components/Shared/FormBase/member-layout/member-layout';
import { HomePage } from '../components/member/home-page/home-page';
import { MEMBER_ROLES, roleGuard } from '../guards/role.guard';

export const MEMBER_ROUTES: Routes = [
  {
    path: '',
    component: MemberLayout,
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'Accueil' },
      {
        path: '',
        children: [
          {
            path: 'Accueil',
            pathMatch: 'full',
            canMatch: [roleGuard(MEMBER_ROLES)],
            component: HomePage,
          },

          {
            path: 'profile',
            canMatch: [roleGuard(MEMBER_ROLES)],
            loadComponent: () => import('../components/member/profile/profile').then((m) => m.Profile), // TODO: à créer
          },

        //{
        //  path: 'reservations',
        //  loadComponent: () => import('../components/member/reservations/reservations').then((m) => m.Reservations), // TODO: à créer
        //},
        //{
        //  path: 'activities',
        //  loadComponent: () => import('../components/member/activities/activities').then((m) => m.Activities), // TODO: à créer
        //},
        //{
        //  path: 'subscriptions',
        // loadComponent: () =>
        //    import('../components/member/subscriptions-menu/subscriptions-menu').then((m) => m.SubscriptionsMenu), // TODO: à créer
        //},
        //{
        //  path: 'profile',
        //  loadComponent: () => import('../components/Shared/profile/profile').then((m) => m.Profile), // même composant que le staff
        //},

        ],
      },
      // 404 affichée DANS la mise en page adhérent
      { path: '**', loadComponent: () => import('../not-found/not-found').then((m) => m.NotFound) },
    ],
  },
];