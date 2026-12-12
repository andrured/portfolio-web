import { RenderMode, type ServerRoute } from '@angular/ssr';

/** Solo desarrollo: `/dev/**` se renderiza en cliente. En producción lo reemplaza `dev.server-routes.prod.ts`. */
export const devServerRoutes: ServerRoute[] = [{ path: 'dev/**', renderMode: RenderMode.Client }];
