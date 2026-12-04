/* temporaire a supprimer quand on aura fini de créer les pages adhérent*/
import { Routes } from '@angular/router';

export const MEMBER_ROUTES: Routes = [
  { path: '**', loadComponent: () => import('../not-found/not-found').then((m) => m.NotFound) }
];


/*
import { Routes } from '@angular/router';


// A verifier pour la page principale de l'adhérent : 
// il faudra peut-être créer un composant spécifique pour la mise en page,
// ou bien utiliser le même que pour le staff
import { MemberLayout } from '../components/Shared/FormBase/member-layout/member-layout'; // TODO: à créer

// Member area. Layout + dashboard in the same lazy chunk, other pages lazy-loaded. 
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
      //  loadComponent: () => import('../components/Shared/profile/profile').then((m) => m.Profile), // même composant que le staff
      //},


      // 404 affichée DANS la mise en page adhérent
      { path: '**', loadComponent: () => import('../not-found/not-found').then((m) => m.NotFound) },
    ],
  },

];



*/