// src/app/dashboard-docente/dashboard-docente.page.ts
import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IonicModule, ToastController } from '@ionic/angular';
import { FormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { NotificacionesService } from '../servicios/notificaciones';
import { AuthService } from '../servicios/auth';
import { PanelRiesgoComponent } from '../componentes/panel-riesgo/panel-riesgo.component';

@Component({
  selector: 'app-dashboard-docente',
  standalone: true,
  imports: [IonicModule, CommonModule, FormsModule, RouterModule, PanelRiesgoComponent],
  templateUrl: './dashboard-docente.page.html',
  styleUrls: ['./dashboard-docente.page.scss'],
})
export class DashboardDocentePage implements OnInit {
  nombreDocente = 'Docente';
  totalNotificacionesNoLeidas = 0;
  idUsuarioLogueado = 0;

  constructor(
    private router: Router,
    private toastCtrl: ToastController,
    private notiService: NotificacionesService,
    private authService: AuthService
  ) {}

  ngOnInit() {
    const usuarioGuardado = localStorage.getItem('usuario');

    if (!usuarioGuardado) {
      this.router.navigate(['/login']);
      return;
    }

    const usuario = JSON.parse(usuarioGuardado);
    this.idUsuarioLogueado = usuario.id_usuario;
    this.nombreDocente = `${usuario.nombre} ${usuario.apellido}`;

    this.cargarNotificacionesNoLeidas();
  }

  ionViewWillEnter() {
    this.cargarNotificacionesNoLeidas();
  }

  cargarNotificacionesNoLeidas() {
    this.notiService.contarNoLeidas(this.idUsuarioLogueado).subscribe({
      next: (resp) => (this.totalNotificacionesNoLeidas = resp.total || 0),
      error: (err) => console.error('Error al contar notificaciones no leídas', err),
    });
  }

  /** Se dispara desde <app-panel-riesgo> cuando detecta riesgo alto sin revisar */
  async onRiesgoAltoNuevo(cantidad: number) {
    if (cantidad <= 0) return;

    const toast = await this.toastCtrl.create({
      message: `Tienes ${cantidad} estudiante(s) con RIESGO ALTO sin revisar.`,
      duration: 5000,
      position: 'top',
      color: 'danger',
      buttons: [{ text: 'Ver alertas', handler: () => this.irAlertas() }],
    });
    await toast.present();
  }

  irRiesgo() { this.router.navigate(['/riesgo']); }
  irAlertas() { this.router.navigate(['/alertas']); }
  irReportes() { this.router.navigate(['/reportes']); }
  irAsistencia() { this.router.navigate(['/asistencia']); }
  irCalificaciones() { this.router.navigate(['/calificaciones']); }
  irNotificaciones() { this.router.navigate(['/notificaciones']); }

  cerrarSesion() {
    this.authService.cerrarSesion();
    this.router.navigate(['/login']);
  }
}