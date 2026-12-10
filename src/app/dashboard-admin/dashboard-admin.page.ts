import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ToastController } from '@ionic/angular';
import {
  IonContent,
  IonHeader,
  IonTitle,
  IonToolbar,
  IonButton,
  IonCard,
  IonCardHeader,
  IonCardTitle,
  IonCardSubtitle,
  IonCardContent,
  IonButtons,
  IonIcon,
  IonGrid,
  IonRow,
  IonCol,
  IonSpinner,
  IonMenuButton, IonText } from '@ionic/angular/standalone';
import { Router, RouterModule } from '@angular/router';
import { Subscription } from 'rxjs';
import { AuthService } from '../servicios/auth';
import { DashboardService, MetricasAdmin } from '../servicios/dashboard';
import { NotificacionesService } from '../servicios/notificaciones';
import { WebsocketService } from '../servicios/websocket';
import { addIcons } from 'ionicons';
import {
  logOutOutline,
  peopleOutline,
  schoolOutline,
  alertCircleOutline,
  notificationsOutline,
  bookOutline,
  settingsOutline,
  statsChartOutline,
  documentTextOutline,
  archiveOutline,
  listOutline,
  calendarOutline,
  shieldCheckmarkOutline,
  pulseOutline
} from 'ionicons/icons';


import { CampanaNotificacionesComponent } from '../componentes/campana-notificaciones/campana-notificaciones.component';

@Component({
  selector: 'app-dashboard-admin',
  templateUrl: './dashboard-admin.page.html',
  styleUrls: ['./dashboard-admin.page.scss'],
  standalone: true,
  imports: [CampanaNotificacionesComponent, IonText, 
    
    IonMenuButton,CommonModule,
    RouterModule,
    IonContent,
    IonHeader,
    IonTitle,
    IonToolbar,
    IonButton,
    IonCard,
    IonCardHeader,
    IonCardTitle,
    IonCardSubtitle,
    IonCardContent,
    IonButtons,
    IonIcon,
    IonGrid,
    IonRow,
    IonCol,
    IonSpinner,
  ]
})
export class DashboardAdminPage implements OnInit, OnDestroy {

  usuario: any;
  metricas: MetricasAdmin | null = null;
  cargando = false;
  error = '';
  totalNotificacionesNoLeidas = 0;
  idUsuarioLogueado = 0;

  private suscripcionWs?: Subscription;

  constructor(
    private authService: AuthService,
    private dashboardService: DashboardService,
    private router: Router,
    private notificacionesService: NotificacionesService,
    private wsService: WebsocketService,
    private toastCtrl: ToastController,
  ) {
    addIcons({
      logOutOutline,
      peopleOutline,
      schoolOutline,
      alertCircleOutline,
      notificationsOutline,
      bookOutline,
      settingsOutline,
      statsChartOutline,
      documentTextOutline,
      archiveOutline,
      listOutline,
      calendarOutline,
      shieldCheckmarkOutline,
      pulseOutline
    });
  }

  ngOnInit() {
    this.usuario = this.authService.obtenerUsuario();
    this.idUsuarioLogueado = this.usuario?.id_usuario ?? 0;
    this.cargarNotificacionesPendientes();
    this.cargarMetricas();

    this.suscripcionWs = this.wsService.nuevaNotificacion$.subscribe(async (noti) => {
      this.cargarNotificacionesPendientes();
      const toast = await this.toastCtrl.create({
        message: `🔔 ${noti.titulo}`,
        duration: 4000,
        color: noti.prioridad === 'critica' ? 'danger' : 'warning',
        position: 'top',
      });
      await toast.present();
    });
  }

  ngOnDestroy() {
    this.suscripcionWs?.unsubscribe();
  }

  private primeraVista = true;

  ionViewWillEnter() {
    if (this.primeraVista) { this.primeraVista = false; return; }
    this.cargarNotificacionesPendientes();
    this.cargarMetricas();
  }

  cargarNotificacionesPendientes() {
    if (!this.idUsuarioLogueado) {
      this.totalNotificacionesNoLeidas = 0;
      return;
    }

    this.notificacionesService.obtenerNotificaciones(this.idUsuarioLogueado, true).subscribe({
      next: (resp) => {
        this.totalNotificacionesNoLeidas = (resp.notificaciones || []).length;
      },
      error: () => {
        this.totalNotificacionesNoLeidas = 0;
      },
    });
  }

  cargarMetricas() {
    this.cargando = true;
    this.error = '';

    this.dashboardService.obtenerMetricasAdmin().subscribe({
      next: (resp) => {
        this.metricas = resp;
        this.cargando = false;
      },
      error: (err) => {
        console.error('Error al cargar métricas de admin:', err);
        this.error = 'No se pudieron cargar las métricas del sistema.';
        this.cargando = false;
      }
    });
  }

  irEstudiantes() {
    this.router.navigate(['/estudiantes']);
  }

  irNotificaciones() {
    this.router.navigate(['/notificaciones']);
  }

  irCursos() {
    this.router.navigate(['/cursos']);
  }

  completarFichas() {
    this.router.navigate(['/docentes'], { queryParams: { pendiente: 'ficha', accion: 'completar' } });
  }

  asignarMaterias() {
    this.router.navigate(['/docentes'], { queryParams: { pendiente: 'materias', accion: 'materias' } });
  }

  asignarTutores() {
    this.router.navigate(['/cursos'], { queryParams: { accion: 'tutor' } });
  }

  irDocentes() {
    this.router.navigate(['/docentes']);
  }

  irDirectores() {
    this.router.navigate(['/directores']);
  }

  irCatalogos() {
    this.router.navigate(['/catalogos']);
  }

  irDepuracion() {
    this.router.navigate(['/depuracion-casos']);
  }

  irAnioLectivo() {
    this.router.navigate(['/anio-lectivo']);
  }

  irSupervisionNotas() {
    this.router.navigate(['/hoja-calificaciones']);
  }

  irAuditoria() {
    this.router.navigate(['/auditoria-accesos']);
  }

  cerrarSesion() {
    this.authService.cerrarSesion();
    this.router.navigate(['/login']);
  }

}