import { Routes } from '@angular/router';
import { devRoutes } from './dev/dev.routes';

export const routes: Routes = [
  {
    path: '',
    loadComponent: () => import('./pages/home/home').then((m) => m.Home),
    title: $localize`:@@home.pageTitle:Andrés Hernández · AppSec / DevSecOps · Red Team`,
  },
  ...devRoutes,
];
