import { Routes } from '@angular/router';
import { devRoutes } from './dev/dev.routes';

export const routes: Routes = [
  {
    path: '',
    // El título y la descripción los fija el propio Home desde profile.yaml, según el idioma.
    loadComponent: () => import('./pages/home/home').then((m) => m.Home),
  },
  ...devRoutes,
];
