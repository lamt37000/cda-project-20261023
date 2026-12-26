import { Routes } from '@angular/router';
import {
  anonymousGuard,
  guestGuard,
  MEMBER_ROLES,
  roleGuard,
  signInRequiredGuard,
  STAFF_ROLES,
} from './guards/role.guard';

export const routes: Routes = [
  // Vitrine publique : seulement sans session, sinon '' tombe sur l'espace du profil
  {
    path: '',
    pathMatch: 'full',
    title: 'Kinetik · Votre salle de sport',
    canMatch: [anonymousGuard],
    loadComponent: () => import('./components/public/landing/landing').then((m) => m.Landing),
  },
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
  { path: 'subscriptions', canMatch: [signInRequiredGuard], children: [] },
  // Abonnement en ligne depuis la vitrine, puis lien d'inscription reçu par e-mail
  {
    path: 'subscribe/:subscriptionId',
    title: 'S’abonner · Kinetik',
    loadComponent: () => import('./components/public/subscribe/subscribe').then((m) => m.Subscribe),
  },
  {
    path: 'activation',
    title: 'Finaliser mon inscription · Kinetik',
    loadComponent: () =>
      import('./components/public/activation/activation').then((m) => m.Activation),
  },
  // { path: 'sign-up', loadComponent: () => import('./components/auth/sign-up/sign-up').then((m) => m.SignUp) }, // TODO: à créer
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

  // Aucun profil reconnu (pas connecté) : retour à la vitrine
  { path: '**', redirectTo: '' },
];
