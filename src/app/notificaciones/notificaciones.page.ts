import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IonicModule, ToastController } from '@ionic/angular';
import { NotificacionesService, Notificacion } from '../servicios/notificaciones';
import { AuthService } from '../servicios/auth';
import { addIcons } from 'ionicons';
import {
  notificationsOutline, notificationsOffOutline, warningOutline, personAddOutline, documentTextOutline,
  archiveOutline, checkmarkDoneOutline, ellipseOutline, alertCircleOutline, mailUnreadOutline
} from 'ionicons/icons';

import { CampanaNotificacionesComponent } from '../componentes/campana-notificaciones/campana-notificaciones.component';
interface GrupoNotificaciones {
  titulo: string;
  items: Notificacion[];
}

@Component({
  selector: 'app-notificaciones',
  standalone: true,
  imports: [CampanaNotificacionesComponent,  IonicModule, CommonModule],
  templateUrl: './notificaciones.page.html',
  styleUrls: ['./notificaciones.page.scss'],
})
export class NotificacionesPage implements OnInit {
  notificaciones: Notificacion[] = [];
  grupos: GrupoNotificaciones[] = [];
  tiempos: Record<number, string> = {};
  cargando = false;
  marcandoTodas = false;
  errorMsg = '';
  totalNoLeidas = 0;
  soloNoLeidas = false;
  idUsuarioLogueado: number = 0;

  constructor(
    private notiService: NotificacionesService,
    private authService: AuthService,
    private toastCtrl: ToastController,
  ) {
    addIcons({
      notificationsOutline, notificationsOffOutline, warningOutline, personAddOutline, documentTextOutline,
      archiveOutline, checkmarkDoneOutline, ellipseOutline, alertCircleOutline, mailUnreadOutline
    });
    this.idUsuarioLogueado = this.authService.obtenerIdUsuario() || 0;
  }

  private primeraVista = true;

  ngOnInit() {
    this.cargarNotificaciones();
  }

  ionViewWillEnter() {
    if (this.primeraVista) { this.primeraVista = false; return; }
    this.cargarNotificaciones();
  }

  cargarNotificaciones() {
    this.cargando = true;
    this.errorMsg = '';

    this.notiService
      .obtenerNotificaciones(this.idUsuarioLogueado, false)
      .subscribe({
        next: (resp) => {
          this.notificaciones = resp.notificaciones || [];
          this.actualizarContador();
          this.reagrupar();
          this.cargando = false;
        },
        error: (err) => {
          console.error(err);
          this.errorMsg = 'Error al cargar las notificaciones.';
          this.cargando = false;
        },
      });
  }

  private actualizarContador() {
    this.totalNoLeidas = this.notificaciones.filter(n => n.leido === 0).length;
  }

  get totalCriticas(): number {
    return this.notificaciones.filter(n => n.leido === 0 && n.prioridad === 'critica').length;
  }

  cambiarFiltro(soloNoLeidas: boolean) {
    this.soloNoLeidas = soloNoLeidas;
    this.reagrupar();
  }

  private reagrupar() {
    const lista = this.soloNoLeidas ? this.notificaciones.filter(n => n.leido === 0) : this.notificaciones;
    this.notificaciones.forEach(n => (this.tiempos[n.id_notificacion] = this.tiempo(n.fecha_creacion)));

    const hoy = new Date(); hoy.setHours(0, 0, 0, 0);
    const dia = 86400000;
    const cubetas: Record<string, Notificacion[]> = { Hoy: [], Ayer: [], 'Esta semana': [], Anteriores: [] };

    for (const n of lista) {
      const f = new Date(n.fecha_creacion); f.setHours(0, 0, 0, 0);
      const dif = Math.round((hoy.getTime() - f.getTime()) / dia);
      const clave = dif <= 0 ? 'Hoy' : dif === 1 ? 'Ayer' : dif < 7 ? 'Esta semana' : 'Anteriores';
      cubetas[clave].push(n);
    }

    this.grupos = Object.entries(cubetas)
      .filter(([, items]) => items.length > 0)
      .map(([titulo, items]) => ({ titulo, items }));
  }

  iconoTipo(tipo: string): string {
    if (tipo?.startsWith('alerta')) return 'warning-outline';
    if (tipo === 'asignacion_responsable') return 'person-add-outline';
    if (tipo === 'informe_junta') return 'document-text-outline';
    if (tipo?.startsWith('depuracion')) return 'archive-outline';
    return 'notifications-outline';
  }

  etiquetaPrioridad(prioridad: string): string {
    return prioridad === 'critica' ? 'Crítica' : prioridad === 'alta' ? 'Alta' : 'Normal';
  }

  tiempo(fecha: string): string {
    const f = new Date(fecha);
    if (isNaN(f.getTime())) return '';
    const min = Math.round((Date.now() - f.getTime()) / 60000);
    if (min < 1) return 'Ahora';
    if (min < 60) return `Hace ${min} min`;
    const h = Math.round(min / 60);
    if (h < 24) return `Hace ${h} h`;
    return f.toLocaleDateString('es-EC', { day: 'numeric', month: 'short' });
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
          this.actualizarContador();
          if (this.soloNoLeidas) this.reagrupar();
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

  marcarTodas() {
    if (this.marcandoTodas || this.totalNoLeidas === 0) return;
    this.marcandoTodas = true;

    this.notiService.marcarTodasComoLeidas().subscribe({
      next: async () => {
        this.notificaciones.forEach(n => (n.leido = 1));
        this.totalNoLeidas = 0;
        this.reagrupar();
        this.marcandoTodas = false;
        const toast = await this.toastCtrl.create({
          message: 'Todas las notificaciones quedaron como leídas.',
          duration: 2000,
          position: 'bottom',
        });
        await toast.present();
      },
      error: (err) => {
        console.error(err);
        this.errorMsg = 'No se pudieron marcar las notificaciones como leídas.';
        this.marcandoTodas = false;
      },
    });
  }
}