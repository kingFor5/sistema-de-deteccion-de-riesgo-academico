import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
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
  IonBadge
} from '@ionic/angular/standalone';
import { Router, RouterModule } from '@angular/router';
import { AuthService } from '../servicios/auth';
import { DashboardService, MetricasAdmin } from '../servicios/dashboard';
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
  documentTextOutline
} from 'ionicons/icons';

@Component({
  selector: 'app-dashboard-admin',
  templateUrl: './dashboard-admin.page.html',
  styleUrls: ['./dashboard-admin.page.scss'],
  standalone: true,
  imports: [
    CommonModule,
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
    IonBadge
  ]
})
export class DashboardAdminPage implements OnInit {

  usuario: any;
  metricas: MetricasAdmin | null = null;
  cargando = false;
  error = '';

  constructor(
    private authService: AuthService,
    private dashboardService: DashboardService,
    private router: Router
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
      documentTextOutline
    });
  }

  ngOnInit() {
    this.usuario = this.authService.obtenerUsuario();
    this.cargarMetricas();
  }

  ionViewWillEnter() {
    this.cargarMetricas();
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

  irAlertas() {
    this.router.navigate(['/alertas']);
  }

  irNotificaciones() {
    this.router.navigate(['/notificaciones']);
  }

  irCursos() {
    this.router.navigate(['/cursos']);
  }

  irDocentes() {
    this.router.navigate(['/docentes']);
  }

  irReporteAsistencia() {
    this.router.navigate(['/reporte-asistencia']);
  }

  irCalificaciones() {
    this.router.navigate(['/calificaciones']);
  }

  irRiesgo() {
    this.router.navigate(['/riesgo']);
  }

  irDirectores() {
    this.router.navigate(['/directores']);
  }

  irReportes() {
    this.router.navigate(['/reportes']);
  }

  cerrarSesion() {
    this.authService.cerrarSesion();
    this.router.navigate(['/login']);
  }

}