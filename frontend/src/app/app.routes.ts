import { Routes } from '@angular/router';
import { guestGuard, MEMBER_ROLES, roleGuard, STAFF_ROLES } from './guards/role.guard';

export const routes: Routes = [
  // Pages sans mise en page : AVANT les profils, sinon le '**' d'un profil les attrape
  {
    path: 'sign-in',
    title: 'Connexion · Kinetik',
    canMatch: [guestGuard],
    loadComponent: () => import('./components/auth/sign-in/sign-in').then((m) => m.SignIn),
  },
  {
    path: 'forgot-password',
    title: 'Mot de passe oublié · Kinetik',
    canMatch: [guestGuard],
    loadComponent: () =>
      import('./components/auth/forgot-password/forgot-password').then((m) => m.ForgotPassword),
  },
  // { path: 'sign-up', loadComponent: () => import('./components/auth/sign-up/sign-up').then((m) => m.SignUp) }, // TODO: à créer
  {
    path: 'sign-in',
    title: 'Connexion · Kinetik',
    canMatch: [guestGuard],
    loadComponent: () => import('./components/auth/sign-in/sign-in').then((m) => m.SignIn),
  },
  {
    path: 'forgot-password',
    title: 'Mot de passe oublié · Kinetik',
    canMatch: [guestGuard],
    loadComponent: () =>
      import('./components/auth/forgot-password/forgot-password').then((m) => m.ForgotPassword),
  },
  // Gérant / patron / admin / coach
  {
    path: '',
    canMatch: [roleGuard(STAFF_ROLES)],
    loadChildren: () => import('./routes/staff.routes').then((m) => m.STAFF_ROUTES),
  },

  // Adhérent
  {
    path: '',
    canMatch: [roleGuard(MEMBER_ROLES)],
    loadChildren: () => import('./routes/member.routes').then((m) => m.MEMBER_ROUTES),
  },

  // Aucun profil reconnu (pas connecté)
  { path: '**', redirectTo: 'sign-in' },
];
