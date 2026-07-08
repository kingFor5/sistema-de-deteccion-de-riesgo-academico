import { Routes } from '@angular/router';
import { authGuard } from './guards/auth-guard';

export const routes: Routes = [

  {
    path: '',
    redirectTo: 'login',
    pathMatch: 'full',
  },

  {
    path: 'login',
    loadComponent: () =>
      import('./login/login.page').then(m => m.LoginPage)
  },

  {
    path: 'dashboard-docente',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./dashboard-docente/dashboard-docente.page')
        .then(m => m.DashboardDocentePage)
  },

  {
    path: 'riesgo',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./riesgo/riesgo.page')
        .then(m => m.RiesgoPage)
  },

  {
    path: 'alertas',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./alertas/alertas.page')
        .then(m => m.AlertasPage)
  },

  {
    path: 'notificaciones',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./notificaciones/notificaciones.page')
        .then(m => m.NotificacionesPage)
  },

  {
    path: 'home',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./home/home.page')
        .then(m => m.HomePage)
  },

];