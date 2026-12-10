import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import {
  IonContent,
  IonHeader,
  IonToolbar,
  IonTitle,
  IonButtons,
  IonMenuButton,
  IonIcon,
  IonSpinner,
  AlertController,
  ToastController
} from '@ionic/angular/standalone';
import { forkJoin } from 'rxjs';
import { addIcons } from 'ionicons';
import {
  calendarOutline, checkmarkCircleOutline, warningOutline, lockClosedOutline, alertCircleOutline,
  trendingUpOutline, ribbonOutline, refreshOutline, schoolOutline
} from 'ionicons/icons';
import {
  AnioLectivoService, AnioLectivo, VistaPreviaCierre, RespuestaCierre
} from '../servicios/anio-lectivo';

import { CampanaNotificacionesComponent } from '../componentes/campana-notificaciones/campana-notificaciones.component';
const ETIQUETA_RESULTADO: Record<string, string> = {
  promovido: 'Promovidos',
  no_promovido: 'Repiten el curso',
  graduado: 'Se gradúan',
  retirado: 'Retirados'
};

@Component({
  selector: 'app-anio-lectivo',
  templateUrl: './anio-lectivo.page.html',
  styleUrls: ['./anio-lectivo.page.scss'],
  standalone: true,
  imports: [CampanaNotificacionesComponent, CommonModule, FormsModule, IonContent, IonHeader, IonToolbar, IonTitle, IonButtons, IonMenuButton, IonIcon, IonSpinner]
})
export class AnioLectivoPage {
  cargando = false;
  enviando = false;
  error = '';
  anios: AnioLectivo[] = [];
  previa: VistaPreviaCierre | null = null;
  resultado: RespuestaCierre | null = null;

  nombre = '';
  fechaInicio = '';
  fechaFin = '';
  confirmacion = '';
  erroresServidor: Record<string, string> = {};

  constructor(
    private anioService: AnioLectivoService,
    private alertCtrl: AlertController,
    private toastCtrl: ToastController
  ) {
    addIcons({
      'calendar-outline': calendarOutline,
      'checkmark-circle-outline': checkmarkCircleOutline,
      'warning-outline': warningOutline,
      'lock-closed-outline': lockClosedOutline,
      'alert-circle-outline': alertCircleOutline,
      'trending-up-outline': trendingUpOutline,
      'ribbon-outline': ribbonOutline,
      'refresh-outline': refreshOutline,
      'school-outline': schoolOutline
    });
  }

  ionViewWillEnter() {
    this.cargar();
  }

  cargar() {
    this.cargando = true;
    this.error = '';

    forkJoin({ anios: this.anioService.listar(), previa: this.anioService.vistaPrevia() }).subscribe({
      next: ({ anios, previa }) => {
        this.anios = anios;
        this.previa = previa;
        if (!this.nombre) this.nombre = previa.sugerencia.nombre;
        if (!this.fechaInicio) this.fechaInicio = previa.sugerencia.fecha_inicio;
        this.cargando = false;
      },
      error: (err) => {
        console.error('Error al cargar el año lectivo:', err);
        this.error = err.error?.message || 'No se pudo cargar la información del año lectivo.';
        this.cargando = false;
      }
    });
  }

  get anioVigente(): AnioLectivo | undefined {
    return this.anios.find(a => a.estado === 'vigente');
  }

  get aniosCerrados(): AnioLectivo[] {
    return this.anios.filter(a => a.estado === 'cerrado');
  }

  etiquetaResultado(clave: string): string {
    return ETIQUETA_RESULTADO[clave] || clave;
  }

  get restantes(): number {
    const ej = this.previa?.bloqueos.find(b => b.tipo === 'sin_notas');
    return ej ? ej.cantidad - (ej.ejemplos?.length || 0) : 0;
  }

  get nombreValido(): boolean {
    const m = /^(\d{4})-(\d{4})$/.exec(this.nombre.trim());
    return !!m && Number(m[2]) === Number(m[1]) + 1;
  }

  get inicioValido(): boolean {
    return !!this.fechaInicio && !!this.previa && this.fechaInicio > this.previa.anio.fecha_inicio;
  }

  get finValido(): boolean {
    return !this.fechaFin || (!!this.fechaInicio && this.fechaFin > this.fechaInicio);
  }

  get formularioValido(): boolean {
    return this.nombreValido && this.inicioValido && this.finValido;
  }

  get fraseCorrecta(): boolean {
    return !!this.previa && this.confirmacion === this.previa.frase_confirmacion;
  }

  get puedeCerrar(): boolean {
    return !!this.previa?.puede_cerrar && this.formularioValido && this.fraseCorrecta && !this.enviando;
  }

  async cerrarAnio() {
    if (!this.puedeCerrar || !this.previa) return;

    const alerta = await this.alertCtrl.create({
      header: `¿Cerrar el año ${this.previa.anio.nombre}?`,
      message: `Se registrará el resultado de ${this.previa.resumen.total} estudiantes, se archivarán sus notas y asistencia, se promoverá a quienes aprueben y comenzará el año ${this.nombre.trim()}. Esta acción no se puede deshacer.`,
      buttons: [
        { text: 'Cancelar', role: 'cancel' },
        { text: 'Cerrar el año', role: 'destructive', handler: () => this.ejecutarCierre() }
      ]
    });
    await alerta.present();
  }

  private ejecutarCierre() {
    if (!this.previa) return;
    this.enviando = true;
    this.error = '';
    this.erroresServidor = {};

    this.anioService.cerrar({
      nombre: this.nombre.trim(),
      fecha_inicio: this.fechaInicio,
      fecha_fin: this.fechaFin || null,
      confirmacion: this.confirmacion
    }).subscribe({
      next: async (resp) => {
        this.resultado = resp;
        this.enviando = false;
        this.confirmacion = '';
        this.nombre = '';
        this.fechaInicio = '';
        this.fechaFin = '';
        const toast = await this.toastCtrl.create({ message: resp.message, duration: 4000, color: 'success' });
        await toast.present();
        this.cargar();
      },
      error: (err) => {
        console.error('Error al cerrar el año:', err);
        this.erroresServidor = err.error?.errores || {};
        this.error = err.error?.message || 'No se pudo cerrar el año lectivo.';
        this.enviando = false;
        this.cargar();
      }
    });
  }
}