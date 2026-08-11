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
    path: 'dashboard-admin',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./dashboard-admin/dashboard-admin.page')
        .then(m => m.DashboardAdminPage)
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

  {
    path: 'estudiantes',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./estudiantes/estudiantes.page')
        .then(m => m.EstudiantesPage)
  },
  {
    path: 'cursos',
    canActivate: [authGuard],
    loadComponent: () => import('./cursos/cursos.page').then( m => m.CursosPage)
  },
  {
    path: 'docentes',
    canActivate: [authGuard],
    loadComponent: () => import('./docentes/docentes.page').then( m => m.DocentesPage)
  },
  {
    path: 'asistencia',
    canActivate: [authGuard],
    loadComponent: () => import('./asistencia/asistencia.page').then( m => m.AsistenciaPage)
  },
  {
    path: 'reporte-asistencia',
    canActivate: [authGuard],
    loadComponent: () => import('./reporte-asistencia/reporte-asistencia.page').then( m => m.ReporteAsistenciaPage)
  },
  {
    path: 'calificaciones',
    canActivate: [authGuard],
    loadComponent: () => import('./calificaciones/calificaciones.page').then( m => m.CalificacionesPage)
  },
  {
    path: 'directores',
    canActivate: [authGuard],
    loadComponent: () => import('./directores/directores.page').then( m => m.DirectoresPage)
  },
  {
    path: 'dashboard-director',
    canActivate: [authGuard],
    loadComponent: () => import('./dashboard-director/dashboard-director.page').then( m => m.DashboardDirectorPage)
  },
  {
    path: 'reportes',
    canActivate: [authGuard],
    loadComponent: () => import('./reportes/reportes.page').then( m => m.ReportesPage)
  }


];