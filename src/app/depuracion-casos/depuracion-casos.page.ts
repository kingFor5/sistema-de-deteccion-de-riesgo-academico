import { Component, OnInit } from '@angular/core';
import { esFechaReal } from '../utils/validaciones';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import {
  IonContent,
  IonHeader,
  IonToolbar,
  IonTitle,
  IonButtons,
  IonMenuButton,
  IonButton,
  IonIcon,
  IonInput,
  IonSelect,
  IonSelectOption,
  IonTextarea,
  IonSpinner,
  IonBadge,
  AlertController,
  ToastController
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { downloadOutline, shieldCheckmarkOutline, archiveOutline } from 'ionicons/icons';
import { AuthService } from '../servicios/auth';
import { CursosService, Curso } from '../servicios/cursos';
import {
  DepuracionesService,
  ReglasDepuracion,
  VistaPreviaDepuracion,
  Depuracion
} from '../servicios/depuraciones';


import { CampanaNotificacionesComponent } from '../componentes/campana-notificaciones/campana-notificaciones.component';

@Component({
  selector: 'app-depuracion-casos',
  templateUrl: './depuracion-casos.page.html',
  styleUrls: ['./depuracion-casos.page.scss'],
  standalone: true,
  imports: [CampanaNotificacionesComponent, 
    CommonModule,
    FormsModule,
    IonContent,
    IonHeader,
    IonToolbar,
    IonTitle,
    IonButtons,
    IonMenuButton,
    IonButton,
    IonIcon,
    IonInput,
    IonSelect,
    IonSelectOption,
    IonTextarea,
    IonSpinner,
    IonBadge
  ]
})
export class DepuracionCasosPage implements OnInit {

  esDirector = false;

  reglas: ReglasDepuracion | null = null;
  cursos: Curso[] = [];

  fechaCorte = '';
  idCurso: number | null = null;

  vista: VistaPreviaDepuracion | null = null;
  calculando = false;

  motivo = '';
  confirmacion = '';
  enviando = false;

  solicitudEnRevision: Depuracion | null = null;

  historial: Depuracion[] = [];
  cargandoHistorial = false;

  error = '';

  constructor(
    private depuraciones: DepuracionesService,
    private cursosService: CursosService,
    private authService: AuthService,
    private alertCtrl: AlertController,
    private toastCtrl: ToastController
  ) {
    addIcons({ 'download-outline': downloadOutline, 'shield-checkmark-outline': shieldCheckmarkOutline, 'archive-outline': archiveOutline });
  }

  ngOnInit() {
    this.esDirector = this.authService.obtenerRol() === 'director';

    this.depuraciones.obtenerReglas().subscribe({
      next: (reglas) => {
        this.reglas = reglas;
        this.fechaCorte = reglas.fecha_corte_maxima;
      },
      error: (err) => (this.error = err.error?.message || 'No se pudieron cargar las reglas de depuración.')
    });

    this.cursosService.listarCursos().subscribe({
      next: (cursos) => (this.cursos = cursos),
      error: () => (this.cursos = [])
    });

    this.cargarHistorial();
  }

  get frase(): string {
    return this.reglas?.frase_confirmacion || 'ELIMINAR';
  }

  get motivoValido(): boolean {
    const largo = this.motivo.trim().length;
    return largo >= (this.reglas?.motivo_minimo ?? 10) && largo <= (this.reglas?.motivo_maximo ?? 500);
  }

  get fechaValida(): boolean {
    return esFechaReal(this.fechaCorte) && !!this.reglas && this.fechaCorte <= this.reglas.fecha_corte_maxima;
  }

  get solicitudPendiente(): Depuracion | null {
    return this.historial.find(d => d.estado === 'solicitada') ?? null;
  }

  get hayCasos(): boolean {
    return !!this.vista && this.vista.alertas > 0;
  }

  get puedeSolicitar(): boolean {
    return !this.esDirector && this.hayCasos && this.motivoValido && !this.solicitudPendiente && !this.enviando;
  }

  get puedeEliminar(): boolean {
    return this.esDirector && this.hayCasos && this.motivoValido && this.confirmacion === this.frase && !this.enviando;
  }

  alCambiarCriterios() {
    this.vista = null;
    this.confirmacion = '';
    this.error = '';
  }

  calcular(conservarError = false) {
    if (!this.fechaValida) {
      this.error = this.reglas
        ? `La fecha de corte no puede ser posterior al ${this.reglas.fecha_corte_maxima}.`
        : 'Indica la fecha de corte.';
      return;
    }

    this.calculando = true;
    if (!conservarError) this.error = '';
    this.confirmacion = '';

    this.depuraciones.vistaPrevia(this.fechaCorte, this.idCurso).subscribe({
      next: (vista) => {
        this.vista = vista;
        this.calculando = false;
      },
      error: (err) => {
        this.vista = null;
        this.calculando = false;
        this.error = err.error?.message || 'No se pudo calcular la vista previa.';
      }
    });
  }

  solicitar() {
    if (!this.puedeSolicitar) return;
    this.enviando = true;
    this.error = '';

    this.depuraciones.solicitar({
      fecha_corte: this.fechaCorte,
      id_curso: this.idCurso,
      motivo: this.motivo.trim()
    }).subscribe({
      next: async () => {
        this.enviando = false;
        this.limpiarFormulario();
        this.cargarHistorial();
        await this.mensaje('Solicitud enviada al director. Recibirás un aviso con su respuesta.', 'success');
      },
      error: (err) => {
        this.enviando = false;
        this.error = err.error?.message || 'No se pudo enviar la solicitud.';
      }
    });
  }

  revisarSolicitud(solicitud: Depuracion) {
    this.solicitudEnRevision = solicitud;
    this.fechaCorte = solicitud.fecha_corte;
    this.idCurso = solicitud.id_curso;
    this.motivo = '';
    this.confirmacion = '';
    this.calcular();
  }

  cancelarRevision() {
    this.solicitudEnRevision = null;
    this.limpiarFormulario();
  }

  eliminar() {
    if (!this.puedeEliminar || !this.vista) return;
    this.enviando = true;
    this.error = '';

    this.depuraciones.ejecutar({
      id_solicitud: this.solicitudEnRevision?.id_depuracion ?? null,
      fecha_corte: this.fechaCorte,
      id_curso: this.idCurso,
      motivo: this.motivo.trim(),
      confirmacion: this.confirmacion,
      total_alertas_previsto: this.vista.alertas
    }).subscribe({
      next: async (resp) => {
        this.enviando = false;
        this.solicitudEnRevision = null;
        this.limpiarFormulario();
        this.cargarHistorial();
        await this.mensaje(
          `Depuración ejecutada: ${resp?.eliminados?.alertas ?? 0} caso(s) eliminados. Se guardó un respaldo y se avisó al administrador.`,
          'success'
        );
      },
      error: (err) => {
        this.enviando = false;
        this.error = err.error?.message || 'No se pudo ejecutar la depuración. No se eliminó nada.';
        if (err.status === 409) this.calcular(true);
      }
    });
  }

  async rechazar(solicitud: Depuracion) {
    const minimo = this.reglas?.motivo_minimo ?? 10;
    const alerta = await this.alertCtrl.create({
      header: 'Rechazar solicitud',
      message: 'Explica el motivo: el administrador recibirá este mensaje.',
      inputs: [{ name: 'motivo', type: 'textarea', placeholder: 'Motivo del rechazo' }],
      buttons: [
        { text: 'Cancelar', role: 'cancel' },
        {
          text: 'Rechazar',
          role: 'destructive',
          handler: (datos) => {
            const motivo = String(datos?.motivo ?? '').trim();
            if (motivo.length < minimo) {
              void this.mensaje(`Escribe el motivo (mínimo ${minimo} caracteres).`, 'danger');
              return false;
            }
            this.confirmarRechazo(solicitud, motivo);
            return true;
          }
        }
      ]
    });
    await alerta.present();
  }

  private confirmarRechazo(solicitud: Depuracion, motivo: string) {
    this.depuraciones.rechazar(solicitud.id_depuracion, motivo).subscribe({
      next: async () => {
        if (this.solicitudEnRevision?.id_depuracion === solicitud.id_depuracion) this.cancelarRevision();
        this.cargarHistorial();
        await this.mensaje('Solicitud rechazada. Se avisó al administrador.', 'medium');
      },
      error: (err) => (this.error = err.error?.message || 'No se pudo rechazar la solicitud.')
    });
  }

  descargarRespaldo(depuracion: Depuracion) {
    this.depuraciones.descargarRespaldo(depuracion.id_depuracion).subscribe({
      next: (blob) => {
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `respaldo_depuracion_${depuracion.id_depuracion}.json`;
        a.click();
        window.URL.revokeObjectURL(url);
      },
      error: () => (this.error = 'No se pudo descargar el respaldo.')
    });
  }

  cargarHistorial() {
    this.cargandoHistorial = true;
    this.depuraciones.listar().subscribe({
      next: (lista) => {
        this.historial = lista;
        this.cargandoHistorial = false;
      },
      error: () => {
        this.cargandoHistorial = false;
        this.error = 'No se pudo cargar el historial de depuraciones.';
      }
    });
  }

  etiquetaEstado(estado: string): string {
    return { solicitada: 'Pendiente', ejecutada: 'Ejecutada', rechazada: 'Rechazada' }[estado] ?? estado;
  }

  colorEstado(estado: string): string {
    return { solicitada: 'warning', ejecutada: 'success', rechazada: 'medium' }[estado] ?? 'medium';
  }

  private limpiarFormulario() {
    this.vista = null;
    this.motivo = '';
    this.confirmacion = '';
    if (this.reglas) this.fechaCorte = this.reglas.fecha_corte_maxima;
    this.idCurso = null;
  }

  private async mensaje(texto: string, color: 'success' | 'medium' | 'danger') {
    const toast = await this.toastCtrl.create({ message: texto, duration: 3500, color, position: 'bottom' });
    await toast.present();
  }
}