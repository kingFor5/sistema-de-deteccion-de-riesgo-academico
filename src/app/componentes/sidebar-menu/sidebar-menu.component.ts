import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule, NavigationEnd } from '@angular/router';
import { IonicModule, MenuController } from '@ionic/angular';
import { filter } from 'rxjs/operators';
import { defineCustomElement as definirMenu } from '@ionic/core/components/ion-menu.js';
import { defineCustomElement as definirEncabezadoLista } from '@ionic/core/components/ion-list-header.js';

// Ningún otro componente importa ion-menu ni ion-list-header: sin registrarlos,
// en la compilación de producción el menú se dibuja como texto suelto sobre la página.
definirMenu();
definirEncabezadoLista();
import { addIcons } from 'ionicons';
import {
  homeOutline,
  schoolOutline,
  peopleOutline,
  bookOutline,
  documentTextOutline,
  checkmarkDoneOutline,
  cloudUploadOutline,
  alertCircleOutline,
  checkboxOutline,
  statsChartOutline,
  notificationsOutline,
  settingsOutline,
  logOutOutline,
  shieldCheckmarkOutline,
  archiveOutline,
  listOutline,
  calendarOutline,
} from 'ionicons/icons';
import { AuthService } from '../../servicios/auth';
import { WebsocketService } from '../../servicios/websocket';

interface ItemMenu {
  etiqueta: string;
  ruta: string;
  icono: string;
}

interface SeccionMenu {
  titulo: string | null;
  items: ItemMenu[];
}

@Component({
  selector: 'app-sidebar-menu',
  standalone: true,
  imports: [CommonModule, RouterModule, IonicModule],
  templateUrl: './sidebar-menu.component.html',
  styleUrls: ['./sidebar-menu.component.scss'],
})
export class SidebarMenuComponent implements OnInit {
  rol: string | null = null;
  nombreUsuario = '';
  rutaActual = '';

  mostrarMenu = false;

  secciones: SeccionMenu[] = [];

  constructor(
    private authService: AuthService,
    private wsService: WebsocketService,
    private router: Router,
    private menuCtrl: MenuController,
  ) {
    addIcons({
      homeOutline, schoolOutline, peopleOutline, bookOutline, documentTextOutline,
      checkmarkDoneOutline, cloudUploadOutline, alertCircleOutline, checkboxOutline,
      statsChartOutline, notificationsOutline, settingsOutline, logOutOutline,
      shieldCheckmarkOutline, archiveOutline, listOutline,calendarOutline, 
    });
  }

  ngOnInit() {
    this.actualizarEstado();

    this.router.events
      .pipe(filter((evento): evento is NavigationEnd => evento instanceof NavigationEnd))
      .subscribe((evento) => {
        this.rutaActual = evento.urlAfterRedirects;
        this.actualizarEstado();
      });
  }

  private actualizarEstado() {
    const usuario = this.authService.obtenerUsuario();
    this.rol = this.authService.obtenerRol();
    this.nombreUsuario = usuario ? `${usuario.nombre} ${usuario.apellido}` : '';
    this.mostrarMenu = !!this.rol && !this.rutaActual.startsWith('/login');
    this.secciones = this.construirMenuPorRol(this.rol);
  }

  private construirMenuPorRol(rol: string | null): SeccionMenu[] {
    if (rol === 'docente') {
      return [
        { titulo: null, items: [
          { etiqueta: 'Inicio', ruta: '/dashboard-docente', icono: 'home-outline' },
        ]},
        { titulo: 'Registro académico', items: [
          { etiqueta: 'Calificaciones', ruta: '/hoja-calificaciones', icono: 'document-text-outline' },
          { etiqueta: 'Asistencia', ruta: '/asistencia', icono: 'checkmark-done-outline' },
        ]},
        { titulo: 'Riesgo y alertas', items: [
          { etiqueta: 'Predicción de riesgo', ruta: '/riesgo', icono: 'cloud-upload-outline' },
          { etiqueta: 'Alertas de mis alumnos', ruta: '/alertas', icono: 'alert-circle-outline' },
          { etiqueta: 'Mis intervenciones', ruta: '/panel-intervenciones', icono: 'checkbox-outline' },
        ]},
        { titulo: null, items: [
          { etiqueta: 'Notificaciones', ruta: '/notificaciones', icono: 'notifications-outline' },
        ]},
      ];
    }

    if (rol === 'director') {
      return [
        { titulo: null, items: [
          { etiqueta: 'Inicio', ruta: '/dashboard-director', icono: 'home-outline' },
        ]},
        { titulo: 'Supervisión institucional', items: [
          { etiqueta: 'Dashboard ejecutivo (KPIs)', ruta: '/dashboard-kpis', icono: 'stats-chart-outline' },
          { etiqueta: 'Predicción de riesgo', ruta: '/riesgo', icono: 'cloud-upload-outline' },
          { etiqueta: 'Alertas y casos críticos', ruta: '/alertas', icono: 'alert-circle-outline' },
          { etiqueta: 'Intervenciones', ruta: '/panel-intervenciones', icono: 'checkbox-outline' },
          { etiqueta: 'Reportes para junta', ruta: '/reportes', icono: 'document-text-outline' },
          { etiqueta: 'Depuración de casos', ruta: '/depuracion-casos', icono: 'archive-outline' },
        ]},
        { titulo: null, items: [
          { etiqueta: 'Notificaciones', ruta: '/notificaciones', icono: 'notifications-outline' },
        ]},
      ];
    }

    if (rol === 'administrador') {
      return [
        { titulo: null, items: [
          { etiqueta: 'Inicio', ruta: '/dashboard-admin', icono: 'home-outline' },
        ]},
        { titulo: 'Gestión académica', items: [
          { etiqueta: 'Estudiantes', ruta: '/estudiantes', icono: 'school-outline' },
          { etiqueta: 'Docentes y asignaturas', ruta: '/docentes', icono: 'people-outline' },
          { etiqueta: 'Cursos y paralelos', ruta: '/cursos', icono: 'book-outline' },
          { etiqueta: 'Supervisión de notas', ruta: '/hoja-calificaciones', icono: 'document-text-outline' },
          { etiqueta: 'Año lectivo', ruta: '/anio-lectivo', icono: 'calendar-outline' },
        ]},
        { titulo: 'Sistema', items: [
          { etiqueta: 'Cuentas de dirección', ruta: '/directores', icono: 'settings-outline' },
          { etiqueta: 'Catálogos', ruta: '/catalogos', icono: 'list-outline' },
          { etiqueta: 'Depuración de casos', ruta: '/depuracion-casos', icono: 'archive-outline' },
          { etiqueta: 'Notificaciones', ruta: '/notificaciones', icono: 'notifications-outline' },
          { etiqueta: 'Auditoría de sesiones', ruta: '/auditoria-accesos', icono: 'shield-checkmark-outline' },
        ]},
      ];
    }

    return [];
  }

  async navegarA(ruta: string) {
    await this.menuCtrl.close();
    this.router.navigate([ruta]);
  }

  esRutaActiva(ruta: string): boolean {
    return this.rutaActual === ruta || this.rutaActual.startsWith(ruta + '/');
  }

  async cerrarSesion() {
    await this.menuCtrl.close();
    this.wsService.desconectar();
    this.authService.cerrarSesion();
    this.router.navigate(['/login']);
  }
}