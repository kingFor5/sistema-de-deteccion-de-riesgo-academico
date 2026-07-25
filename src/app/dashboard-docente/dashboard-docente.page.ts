// src/app/dashboard-docente/dashboard-docente.page.ts
import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IonicModule, ToastController } from '@ionic/angular';
import { FormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router'; // 👈 importas RouterModule
import { AlertasService, AlertaRiesgo } from '../servicios/alertas';
import { NotificacionesService } from '../servicios/notificaciones';
import { AuthService } from '../servicios/auth';

@Component({
  selector: 'app-dashboard-docente',
  standalone: true,
  imports: [
    IonicModule,
    CommonModule,
    FormsModule,
    RouterModule,      // 👈 necesario para [routerLink] en el HTML
  ],
  templateUrl: './dashboard-docente.page.html',
  styleUrls: ['./dashboard-docente.page.scss'],
})
export class DashboardDocentePage implements OnInit {
  nombreDocente = 'Docente';  // luego lo puedes llenar desde login
  alertas: AlertaRiesgo[] = [];

  cargando = false;
  errorMsg = '';

  // métricas generales de alertas
  totalAlertas = 0;
  alertasNuevas = 0;
  alertasEnSeguimiento = 0;
  alertasResueltas = 0;
  porcentajeResueltas = 0;

  // listas para las tarjetas
  alertasRecientes: AlertaRiesgo[] = [];
  estudiantesMayorRiesgo: AlertaRiesgo[] = [];

  // métricas de riesgo alto
  totalAlto = 0;      // todos los alto
  nuevasAlto = 0;     // alto + estado "nueva"

  // métricas por nivel
  totalMedio = 0;
  totalBajo = 0;

  // 🔔 contador de notificaciones no leídas (campanita)
  totalNotificacionesNoLeidas = 0;

  idUsuarioLogueado = 0;

  constructor(
    private alertasService: AlertasService,
    private router: Router,
    private toastCtrl: ToastController,
    private notiService: NotificacionesService,
    private authService: AuthService
  ) {}

ngOnInit() {

  const usuarioGuardado = localStorage.getItem('usuario');

  if (usuarioGuardado) {

    const usuario = JSON.parse(usuarioGuardado);

    this.idUsuarioLogueado = usuario.id_usuario;

    this.nombreDocente =
      `${usuario.nombre} ${usuario.apellido}`;

  } else {

    // Si no existe sesión, volver al login
    this.router.navigate(['/login']);
    return;

  }

  this.cargarAlertas();
  this.cargarNotificacionesNoLeidas();

}

  ionViewWillEnter() {
    // cuando vuelves al dashboard, refresca info
    this.cargarAlertas();
    this.cargarNotificacionesNoLeidas();
  }

  cargarAlertas() {
    this.cargando = true;
    this.errorMsg = '';

    this.alertasService
      .obtenerAlertas({})
      .subscribe({
        next: async (resp) => {
          this.alertas = resp.alertas || [];
          this.cargando = false;
          this.calcularMetricas();

          if (this.nuevasAlto > 0) {
            await this.mostrarToastAlerta();
          }
        },
        error: (err) => {
          console.error(err);
          this.errorMsg = 'Error al cargar las alertas.';
          this.cargando = false;
        },
      });
  }

  // 🔔 carga el contador de notificaciones no leídas
  cargarNotificacionesNoLeidas() {
    this.notiService
      .contarNoLeidas(this.idUsuarioLogueado)
      .subscribe({
        next: (resp) => {
          this.totalNotificacionesNoLeidas = resp.total || 0;
        },
        error: (err) => {
          console.error('Error al contar notificaciones no leídas', err);
        },
      });
  }

  calcularMetricas() {
    const a = this.alertas;
    this.totalAlertas = a.length;
    this.alertasNuevas = a.filter(x => x.estado === 'nueva').length;
    this.alertasEnSeguimiento = a.filter(x => x.estado === 'en seguimiento').length;
    this.alertasResueltas = a.filter(x => x.estado === 'resuelta').length;


    this.porcentajeResueltas =
      this.totalAlertas > 0
        ? Math.round((this.alertasResueltas * 100) / this.totalAlertas)
        : 0;

    // riesgo por nivel
    this.totalAlto  = a.filter(x => x.nivel_riesgo === 'alto').length;
    this.totalMedio = a.filter(x => x.nivel_riesgo === 'medio').length;
    this.totalBajo  = a.filter(x => x.nivel_riesgo === 'bajo').length;
    this.nuevasAlto = a.filter(
      x => x.nivel_riesgo === 'alto' && x.estado === 'nueva'
    ).length;

    // últimas alertas
    this.alertasRecientes = [...a]
      .sort((x, y) => new Date(y.fecha_generada).getTime() - new Date(x.fecha_generada).getTime())
      .slice(0, 3);

    // estudiantes con mayor riesgo (ordenados por probabilidad)
    this.estudiantesMayorRiesgo = [...a]
      .sort((x, y) => y.probabilidad - x.probabilidad)
      .slice(0, 5);
  }

  colorNivel(nivel: string): string {
    switch (nivel) {
      case 'alto': return 'danger';
      case 'medio': return 'warning';
      default: return 'success';
    }
  }

  private async mostrarToastAlerta() {
    const toast = await this.toastCtrl.create({
      message: `Tienes ${this.nuevasAlto} estudiante(s) con RIESGO ALTO sin revisar.`,
      duration: 5000,
      position: 'top',
      color: 'danger',
      buttons: [
        {
          text: 'Ver alertas',
          handler: () => this.irAlertas(),
        }
      ]
    });

    await toast.present();
  }

  // Navegación entre módulos
  irRiesgo() {
    this.router.navigate(['/riesgo']);
  }

  irAlertas() {
    this.router.navigate(['/alertas']);
  }

  irReportes() {
    this.router.navigate(['/reportes']);
  }

  irAsistencia() {
    this.router.navigate(['/asistencia']);
  }

  irCalificaciones() {
    this.router.navigate(['/calificaciones']);
  }

  cerrarSesion() {
    this.authService.cerrarSesion();
    this.router.navigate(['/login']);
  }
}

