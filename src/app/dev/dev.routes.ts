import type { Routes } from '@angular/router';

/** Rutas solo de desarrollo. En producción `angular.json` lo reemplaza por `dev.routes.prod.ts`. */
export const devRoutes: Routes = [
  {
    path: 'dev/ui',
    loadComponent: () => import('./ui-showcase/ui-showcase').then((m) => m.UiShowcase),
    title: 'UI showcase',
  },
  {
    path: 'dev/home',
    loadComponent: () => import('./home-fixture/home-fixture').then((m) => m.HomeFixture),
    title: 'Home (fixtures)',
  },
];
