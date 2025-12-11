import { RenderMode, ServerRoute } from '@angular/ssr';

export const serverRoutes: ServerRoute[] = [
  {
    path: '',
    renderMode: RenderMode.Prerender
  },
  {
    path: 'project/**',
    renderMode: RenderMode.Client
  },
  {
    path: 'author/**',
    renderMode: RenderMode.Client
  },
  {
    path: 'output/**',
    renderMode: RenderMode.Client
  },
  {
    path: '**',
    renderMode: RenderMode.Client
  }
];
