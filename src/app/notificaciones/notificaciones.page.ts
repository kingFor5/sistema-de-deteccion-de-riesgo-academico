// src/app/notificaciones/notificaciones.page.ts
import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IonicModule, ToastController } from '@ionic/angular';
import { NotificacionesService, Notificacion } from '../servicios/notificaciones';
import { AuthService } from '../servicios/auth';

@Component({
  selector: 'app-notificaciones',
  standalone: true,
  imports: [IonicModule, CommonModule],
  templateUrl: './notificaciones.page.html',
  styleUrls: ['./notificaciones.page.scss'],
})
export class NotificacionesPage implements OnInit {

  notificaciones: Notificacion[] = [];
  cargando = false;
  errorMsg = '';
  totalNoLeidas = 0;

  // Id del usuario logueado, obtenido del objeto real de sesión guardado
  // por AuthService (antes se leía una llave 'id_usuario' que nunca se guardaba)
  idUsuarioLogueado: number = 0;

  constructor(
    private notiService: NotificacionesService,
    private authService: AuthService,
    private toastCtrl: ToastController,
  ) {
    this.idUsuarioLogueado = this.authService.obtenerIdUsuario() || 0;
  }

  ngOnInit() {
    this.cargarNotificaciones();
    this.cargarContador();
  }

  ionViewWillEnter() {
    // por si vuelves a la página
    this.cargarNotificaciones();
    this.cargarContador();
  }

  cargarNotificaciones() {
    this.cargando = true;
    this.errorMsg = '';

    this.notiService
      .obtenerNotificaciones(this.idUsuarioLogueado, false)
      .subscribe({
        next: (resp) => {
          this.notificaciones = resp.notificaciones || [];
          this.cargando = false;
        },
        error: (err) => {
          console.error(err);
          this.errorMsg = 'Error al cargar las notificaciones.';
          this.cargando = false;
        },
      });
  }

  cargarContador() {
    this.notiService.contarNoLeidas(this.idUsuarioLogueado).subscribe({
      next: (resp) => {
        this.totalNoLeidas = resp.total || 0;
      },
      error: (err) => {
        console.error('Error al contar no leídas', err);
      },
    });
  }

  colorPrioridad(prioridad: string): string {
    switch (prioridad) {
      case 'critica':
        return 'danger';
      case 'alta':
        return 'warning';
      default:
        return 'medium';
    }
  }

  async marcarLeida(notif: Notificacion) {
    if (notif.leido === 1) return;

    this.notiService
      .marcarComoLeida(notif.id_notificacion, this.idUsuarioLogueado)
      .subscribe({
        next: async () => {
          notif.leido = 1;
          this.cargarContador();

          const toast = await this.toastCtrl.create({
            message: 'Notificación marcada como leída.',
            duration: 2000,
            position: 'bottom',
          });
          await toast.present();
        },
        error: (err) => {
          console.error(err);
          this.errorMsg = 'No se pudo marcar la notificación como leída.';
        },
      });
  }
}