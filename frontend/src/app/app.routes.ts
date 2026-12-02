import { Routes } from '@angular/router';
import { NotFound } from './not-found/not-found';

export const routes: Routes = [
  //   { path: '/', component: Home }, add possible route here...
  //   { path: '/tests/:id', component: Test }, 
  { path: '**', component: NotFound },
];
