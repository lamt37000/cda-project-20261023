import { Routes } from '@angular/router';

export const routes: Routes = [
  /*
    { path: '', component: Home },
    { path: 'reservations', loadComponent: () => import('Reservations').then((m) => m.Reservations) },
    { path: 'activities-view', loadComponent: () => import('<path to the component>').then((m) => m.ActivitiesView) },
    { path: 'subscriptions-menu', loadComponent: () => import('<path to the component>').then((m) => m.SubscriptionsMenu) },
    { path: 'reservations', loadComponent: () => import('<path to the component>').then((m) => m.Reservations) },
    { path: 'profile', loadComponent: () => import('<path to the component>').then((m) => m.Profile) },
     
    { path: 'backoffice', component: Backoffice },
    { path: 'backoffice/users', loadComponent: () => import('<path to the component>').then((m) => m.Users) },
    { path: 'backoffice/subscriptions', loadComponent: () => import('<path to the component>').then((m) => m.Subscriptions) },
    { path: 'backoffice/payments', loadComponent: () => import('<path to the component>').then((m) => m.Payments) },
    { path: 'backoffice/rooms', loadComponent: () => import('<path to the component>').then((m) => m.Rooms) },
    { path: 'backoffice/lessons', loadComponent: () => import('<path to the component>').then((m) => m.Lessons) },
    { path: 'backoffice/sessions', loadComponent: () => import('<path to the component>').then((m) => m.Sessions) }
    { path: 'backoffice/profile', loadComponent: () => import('<path to the component>').then((m) => m.Profile) },
    { path: 'backoffice/sessions', loadComponent: () => import('<path to the component>').then((m) => m.Sessions) },
    { path: 'backoffice/sessions-history', loadComponent: () => import('<path to the component>').then((m) => m.SessionsHistory) },
    { path: 'sign-in', loadComponent: () => import('<path to the component>').then((m) => m.SignIn) },
    { path: 'sign-up', loadComponent: () => import('<path to the component>').then((m) => m.SignUp) },
  */
  {
    path: 'backoffice',
    loadComponent: () =>
      import('./components/Shared/FormBase/managers-coach/managers-coach').then((m) => m.ManagersCoach),
    children: [
      { path: '', loadComponent: () => import('./components/manager/dashboard/dashboard').then((m) => m.dashboard) },
      // { path: 'users', loadComponent: () => import('…').then((m) => m.Users) },
      // { path: 'rooms', loadComponent: () => import('…').then((m) => m.Rooms) },
    ],
  },
  { path: '**', loadComponent: () => import('./not-found/not-found').then((m) => m.NotFound) },
];
