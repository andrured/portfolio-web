import { RenderMode, ServerRoute } from '@angular/ssr';
import { devServerRoutes } from './dev/dev.server-routes';

export const serverRoutes: ServerRoute[] = [
  // Debe ir antes de '**'. Vacío en producción (angular.json > fileReplacements).
  ...devServerRoutes,
  {
    path: '**',
    renderMode: RenderMode.Prerender,
  },
];
