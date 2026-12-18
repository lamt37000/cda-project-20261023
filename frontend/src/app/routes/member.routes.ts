/* temporaire a supprimer quand on aura fini de créer les pages adhérent*/
import { Routes } from '@angular/router';
import { MemberLayout } from '../components/Shared/FormBase/member-layout/member-layout';
import { MemberDashboard } from '../components/member/dashboard/dashboard';
import { MEMBER_ROLES, roleGuard } from '../guards/role.guard';

export const MEMBER_ROUTES: Routes = [
  {
    path: '',
    component: MemberLayout,
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'home' },
      {
        path: '',
        children: [
          {
            path: 'home',
            pathMatch: 'full',
            canMatch: [roleGuard(MEMBER_ROLES)],
            component: MemberDashboard,
          },

          {
            path: 'profile',
            canMatch: [roleGuard(MEMBER_ROLES)],
            loadComponent: () =>
              import('../components/manager/profile-page/profile-page').then((m) => m.ProfilePage),
          },
        ],
      },
      {
        path: 'reservations',
        title: 'Séances · Kinetik',
        canMatch: [roleGuard(MEMBER_ROLES)],
        loadComponent: () =>
          import('../components/member/reservations/reservations/reservations').then(
            (m) => m.Reservations,
          ),
      },
      {
        path: 'activities-view',
        canMatch: [roleGuard(MEMBER_ROLES)],
        loadComponent: () =>
          import('../components/member/activities-view/page-activities-view/page-activities-view').then(
            (m) => m.PageActivitiesView,
          ),
      },
      { path: '**', loadComponent: () => import('../not-found/not-found').then((m) => m.NotFound) },
    ],
  },
];

/*
import { Routes } from '@angular/router';
import { MemberLayout } from '../components/Shared/FormBase/member-layout/member-layout'; // TODO: à créer

export const MEMBER_ROUTES: Routes = [
  {
    path: '',
    component: MemberLayout,
    children: [
      // Page principale : séances par semaine, activité…
      { path: '', pathMatch: 'full', component: MemberDashboard },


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
      //  loadComponent: () => import('../components/manager/profile-page/profile-page').then((m) => m.ProfilePage), // même composant que le staff
      //},


      // 404 affichée DANS la mise en page adhérent
      { path: '**', loadComponent: () => import('../not-found/not-found').then((m) => m.NotFound) },
    ],
  },

];



*/
