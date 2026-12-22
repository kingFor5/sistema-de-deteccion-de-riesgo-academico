import { Routes } from '@angular/router';
import { authGuard } from './guards/auth-guard';
import { roleGuard } from './guards/role-guard-guard';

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
    path: 'restablecer-password',
    loadComponent: () =>
      import('./restablecer-password/restablecer-password.page')
        .then(m => m.RestablecerPasswordPage)
  },

  {
    path: 'dashboard-docente',
    canActivate: [authGuard, roleGuard(['docente'])],
    loadComponent: () =>
      import('./dashboard-docente/dashboard-docente.page')
        .then(m => m.DashboardDocentePage)
  },

  {
    path: 'dashboard-admin',
    canActivate: [authGuard, roleGuard(['administrador'])],
    loadComponent: () =>
      import('./dashboard-admin/dashboard-admin.page')
        .then(m => m.DashboardAdminPage)
  },

  {
    path: 'riesgo',
    canActivate: [authGuard, roleGuard(['docente', 'director'])],
    loadComponent: () =>
      import('./riesgo/riesgo.page')
        .then(m => m.RiesgoPage)
  },

  {
    path: 'alertas',
    canActivate: [authGuard, roleGuard(['docente', 'director'])],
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
    path: 'estudiantes',
    canActivate: [authGuard, roleGuard(['administrador'])],
    loadComponent: () =>
      import('./estudiantes/estudiantes.page')
        .then(m => m.EstudiantesPage)
  },
  {
    path: 'cursos',
    canActivate: [authGuard, roleGuard(['administrador'])],
    loadComponent: () => import('./cursos/cursos.page').then( m => m.CursosPage)
  },
  {
    path: 'docentes',
    canActivate: [authGuard, roleGuard(['administrador'])],
    loadComponent: () => import('./docentes/docentes.page').then( m => m.DocentesPage)
  },
  {
    path: 'auditoria-accesos',
    canActivate: [authGuard, roleGuard(['administrador'])],
    loadComponent: () => import('./auditoria-accesos/auditoria-accesos.page').then( m => m.AuditoriaAccesosPage)
  },
  {
    path: 'asistencia',
    canActivate: [authGuard, roleGuard(['administrador', 'docente', 'director'])],
    loadComponent: () => import('./asistencia/asistencia.page').then( m => m.AsistenciaPage)
  },
  {
    path: 'reporte-asistencia',
    redirectTo: 'reportes',
    pathMatch: 'full'
  },
  {
    path: 'calificaciones',
    redirectTo: 'hoja-calificaciones',
    pathMatch: 'full'
  },
  {
    path: 'directores',
    canActivate: [authGuard, roleGuard(['administrador'])],
    loadComponent: () => import('./directores/directores.page').then( m => m.DirectoresPage)
  },
  {
    path: 'dashboard-director',
    canActivate: [authGuard, roleGuard(['director'])],
    loadComponent: () => import('./dashboard-director/dashboard-director.page').then( m => m.DashboardDirectorPage)
  },
  {
    path: 'reportes',
    canActivate: [authGuard, roleGuard(['director'])],
    loadComponent: () => import('./reportes/reportes.page').then( m => m.ReportesPage)
  },
  {
    path: 'panel-intervenciones',
    canActivate: [authGuard, roleGuard(['docente', 'director'])],
    loadComponent: () => import('./panel-intervenciones/panel-intervenciones.page').then( m => m.PanelIntervencionesPage)
  },
  {
    path: 'dashboard-kpis',
    canActivate: [authGuard, roleGuard(['director'])],
    loadComponent: () => import('./dashboard-kpis/dashboard-kpis.page').then( m => m.DashboardKpisPage)
  },
  {
    path: 'hoja-calificaciones',
    canActivate: [authGuard, roleGuard(['administrador', 'docente'])],
    loadComponent: () => import('./hoja-calificaciones/hoja-calificaciones.page').then( m => m.HojaCalificacionesPage)
  },
  {
    path: 'depuracion-casos',
    canActivate: [authGuard, roleGuard(['director', 'administrador'])],
    loadComponent: () => import('./depuracion-casos/depuracion-casos.page').then( m => m.DepuracionCasosPage)
  },
  {
    path: 'catalogos',
    canActivate: [authGuard, roleGuard(['administrador'])],
    loadComponent: () => import('./catalogos/catalogos.page').then( m => m.CatalogosPage)
  },
  {
  path: 'anio-lectivo',
  canActivate: [authGuard, roleGuard(['administrador'])],
  loadComponent: () => import('./anio-lectivo/anio-lectivo.page').then( m => m.AnioLectivoPage)
},

  // Cualquier dirección que no existe va al login (y el login lleva a quien ya tiene sesión a su panel).
  { path: '**', redirectTo: 'login' },
];