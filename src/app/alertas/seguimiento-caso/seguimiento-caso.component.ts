import { Component, Input, OnInit } from '@angular/core';
import { validarFechaCampo } from '../../utils/validaciones';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import {
  IonHeader,
  IonToolbar,
  IonTitle,
  IonButtons,
  IonButton,
  IonContent,
  IonItem,
  IonLabel,
  IonList,
  IonSelect,
  IonSelectOption,
  IonTextarea,
  IonInput,
  IonIcon,
  IonText,
  IonSpinner,
  IonBadge,
  ModalController,
  ToastController,
  AlertController
} from '@ionic/angular/standalone';
import { AlertaRiesgo } from '../../servicios/alertas';
import { SeguimientoService, RespuestaCaso, CasoSeguimiento, AccionAlerta, TIPOS_ACCION, TipoAccion, RESULTADOS_ESTUDIANTE, ResultadoEstudiante, botonesResultado, esResultadoEstudiante, etiquetaResultado, colorResultado } from '../../servicios/seguimiento';
import { DocentesService, Docente } from '../../servicios/docentes';
import { AuthService } from '../../servicios/auth';
import { aplicarSugerencia, textoSugerencia } from './plan-sugerido';
import { addIcons } from 'ionicons';
import {
  attachOutline,
  addCircleOutline,
  lockClosedOutline,
  documentAttachOutline,
  refreshOutline,
} from 'ionicons/icons';

@Component({
  selector: 'app-seguimiento-caso',
  templateUrl: './seguimiento-caso.component.html',
  styleUrls: ['./seguimiento-caso.component.scss'],
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    IonHeader,
    IonToolbar,
    IonTitle,
    IonButtons,
    IonButton,
    IonContent,
    IonItem,
    IonLabel,
    IonList,
    IonSelect,
    IonSelectOption,
    IonTextarea,
    IonInput,
    IonIcon,
    IonText,
    IonSpinner,
    IonBadge
  ]
})
export class SeguimientoCasoComponent implements OnInit {

  @Input() alerta!: AlertaRiesgo;

  caso: RespuestaCaso['caso'] = null;
  seguimientoAnterior: CasoSeguimiento | null = null;
  acciones: AccionAlerta[] = [];

  planInicial = '';

  tiposAccion = TIPOS_ACCION;
  resultadosEstudiante = RESULTADOS_ESTUDIANTE;
  resultadoAccion: ResultadoEstudiante | null = null;
  etiquetaResultado = etiquetaResultado;
  colorResultado = colorResultado;

  tipoAccion: TipoAccion = 'otro';
  observacionesAccion = '';
  archivoSeleccionado: File | null = null;

  mostrarFormularioPlan = false;
  docentesDisponibles: Pick<Docente, 'id_usuario' | 'nombre' | 'apellido'>[] = [];
  planResponsable: number | null = null;
  planTipoAccion: TipoAccion = 'tutoria_academica';
  planFechaLimite = '';
  planObservaciones = '';
  sugerenciaPlan = '';

  mostrarFormularioCierre = false;
  resultadoCierre = '';
  observacionesCierre = '';

  cargando = false;
  guardando = false;
  error = '';
  /** Aviso del formulario de cierre, mostrado junto al campo «Resultado» (el aviso general queda arriba, fuera de la vista). */
  errorCierre = '';

  constructor(
    private seguimientoService: SeguimientoService,
    private docentesService: DocentesService,
    private modalCtrl: ModalController,
    private authService: AuthService,
    private toastCtrl: ToastController,
    private alertCtrl: AlertController
  ) {
    addIcons({ attachOutline, addCircleOutline, lockClosedOutline, documentAttachOutline, refreshOutline });
  }

  ngOnInit() {
    this.cargarCaso();
    this.docentesService.obtenerResponsables().subscribe({
      next: (docentes) => (this.docentesDisponibles = docentes),
      error: (err) => console.error('No se pudo cargar la lista de docentes:', err)
    });
  }

  cargarCaso() {
    this.cargando = true;
    this.error = '';

    this.seguimientoService.obtenerCaso(this.alerta.id_alerta).subscribe({
      next: (resp) => {
        this.caso = resp.caso;
        this.seguimientoAnterior = resp.seguimiento_anterior ?? null;
        this.acciones = resp.acciones;
        // Si el caso aún no se inicia, se propone el protocolo de la alerta como plan; el docente puede editarlo.
        if (!this.caso && !this.planInicial && this.alerta.protocolo_texto) {
          this.planInicial = this.alerta.protocolo_texto;
        }
        this.cargando = false;
      },
      error: (err) => {
        console.error('Error al cargar el caso:', err);
        this.error = 'No se pudo cargar la información del caso.';
        this.cargando = false;
      }
    });
  }

  private async avisar(message: string, color: 'success' | 'warning' | 'danger' | 'medium' = 'success') {
    const toast = await this.toastCtrl.create({ message, duration: 2200, color });
    await toast.present();
  }

  esSugerenciaSistema(accion: AccionAlerta): boolean {
    return !!accion.trimestre_origen;
  }

  // El adjunto se pide con la sesión del usuario: PDF e imágenes se abren en otra pestaña; el resto se descarga.
  verAdjunto(accion: AccionAlerta, evento: Event) {
    evento.preventDefault();
    const nombre = (accion.adjunto || 'adjunto').split('/').pop() || 'adjunto';
    const verEnPestana = /\.(pdf|png|jpe?g|webp)$/i.test(nombre);
    const pestana = verEnPestana ? window.open('', '_blank') : null;

    this.seguimientoService.descargarAdjunto(accion.id_accion).subscribe({
      next: (archivo) => {
        const url = URL.createObjectURL(archivo);
        if (pestana) {
          pestana.location.href = url;
        } else {
          const enlace = document.createElement('a');
          enlace.href = url;
          enlace.download = nombre;
          enlace.click();
        }
        setTimeout(() => URL.revokeObjectURL(url), 60000);
      },
      error: (err) => {
        pestana?.close();
        console.error('No se pudo abrir el adjunto:', err);
        void this.avisar(err?.status === 404 ? 'El adjunto ya no está disponible.' : 'No se pudo abrir el adjunto.', 'danger');
      }
    });
  }

  etiquetaTipo(valor: TipoAccion): string {
    return this.tiposAccion.find(t => t.value === valor)?.label || valor;
  }

  iniciarCaso() {
    this.guardando = true;
    this.error = '';

    this.seguimientoService.iniciarCaso(this.alerta.id_alerta, this.planInicial || undefined).subscribe({
      next: () => {
        this.guardando = false;
        this.planInicial = '';
        this.alerta.estado = 'en seguimiento' as any;
        void this.avisar('Seguimiento del caso iniciado.');
        this.cargarCaso();
      },
      error: (err) => {
        console.error('Error al iniciar el caso:', err);
        this.error = err.error?.message || 'No se pudo iniciar el seguimiento.';
        this.guardando = false;
      }
    });
  }

  onArchivoSeleccionado(event: Event) {
    const input = event.target as HTMLInputElement;
    this.archivoSeleccionado = input.files?.[0] || null;
  }

  registrarAccion() {
    if (!this.observacionesAccion.trim()) {
      this.error = 'Escribe una observación para registrar la acción.';
      return;
    }
    if (!this.resultadoAccion) {
      this.error = 'Indica cómo respondió el estudiante: mejoró, se mantuvo o empeoró.';
      return;
    }

    this.guardando = true;
    this.error = '';

    this.seguimientoService.registrarAccion(
      this.alerta.id_alerta,
      this.tipoAccion,
      this.observacionesAccion.trim(),
      this.archivoSeleccionado,
      this.resultadoAccion
    ).subscribe({
      next: () => {
        this.guardando = false;
        this.observacionesAccion = '';
        this.resultadoAccion = null;
        this.archivoSeleccionado = null;
        void this.avisar('Acción registrada en el caso.');
        this.cargarCaso();
      },
      error: (err) => {
        console.error('Error al registrar la acción:', err);
        this.error = err.error?.message || 'No se pudo registrar la acción.';
        this.guardando = false;
      }
    });
  }

  toggleFormularioCierre() {
    this.mostrarFormularioCierre = !this.mostrarFormularioCierre;
    this.errorCierre = '';
  }

  toggleFormularioPlan() {
    this.mostrarFormularioPlan = !this.mostrarFormularioPlan;
    if (this.mostrarFormularioPlan) this.llenarConSugerencia();
  }

  private llenarConSugerencia() {
    const resultado = aplicarSugerencia(
      { planResponsable: this.planResponsable, planTipoAccion: this.planTipoAccion, planFechaLimite: this.planFechaLimite, planObservaciones: this.planObservaciones },
      this.alerta.accion_sugerida,
      this.tiposAccion.map((t) => t.value),
      this.docentesDisponibles.map((d) => d.id_usuario).filter((id): id is number => typeof id === 'number'),
    );
    if (!resultado.aplicada) return;
    this.planResponsable = resultado.borrador.planResponsable;
    this.planTipoAccion = resultado.borrador.planTipoAccion as TipoAccion;
    this.planFechaLimite = resultado.borrador.planFechaLimite;
    this.planObservaciones = resultado.borrador.planObservaciones;
    this.sugerenciaPlan = this.alerta.accion_sugerida
      ? textoSugerencia(this.alerta.accion_sugerida, this.alerta.protocolo_etiqueta, resultado.responsableAplicado)
      : '';
  }

  asignarPlanAccion() {
    if (!this.planResponsable || !this.planTipoAccion || !this.planFechaLimite) {
      this.error = 'Responsable, tipo de intervención y fecha límite son obligatorios.';
      return;
    }
    const errorFecha = validarFechaCampo(this.planFechaLimite, 'Fecha límite', { requerida: true, noPasada: true });
    if (errorFecha) {
      this.error = errorFecha;
      return;
    }

    this.guardando = true;
    this.error = '';

    this.seguimientoService.asignarPlanAccion(
      this.alerta.id_alerta,
      this.planResponsable,
      this.planTipoAccion,
      this.planFechaLimite,
      this.planObservaciones.trim() || undefined
    ).subscribe({
      next: () => {
        this.guardando = false;
        this.mostrarFormularioPlan = false;
        this.planResponsable = null;
        this.planFechaLimite = '';
        this.planObservaciones = '';
        this.sugerenciaPlan = '';
        void this.avisar('Plan de acción asignado.');
        this.cargarCaso();
      },
      error: (err) => {
        console.error('Error al asignar el plan de acción:', err);
        this.error = err.error?.message || 'No se pudo asignar el plan de acción.';
        this.guardando = false;
      }
    });
  }

  puedeDecidir(accion: AccionAlerta): boolean {
    return accion.estado_accion === 'sugerida'
      && (this.authService.obtenerRol() === 'director' || accion.id_responsable === this.authService.obtenerIdUsuario());
  }

  textoEstado(accion: AccionAlerta): string {
    const mapa: Record<string, string> = { pendiente: 'Pendiente', vencida: 'Vencida', sugerida: 'Sugerida', descartada: 'Descartada', completada: 'Completada' };
    return mapa[accion.estado_accion] || '';
  }

  colorEstado(accion: AccionAlerta): string {
    const mapa: Record<string, string> = { pendiente: 'warning', vencida: 'danger', sugerida: 'tertiary', descartada: 'medium', completada: 'success' };
    return mapa[accion.estado_accion] || 'medium';
  }

  decidirSugerencia(accion: AccionAlerta, decision: 'aceptar' | 'descartar') {
    this.guardando = true;
    this.error = '';
    this.seguimientoService.decidirSugerencia(accion.id_accion, decision).subscribe({
      next: () => {
        this.guardando = false;
        void this.avisar(decision === 'aceptar' ? 'Sugerencia aceptada: quedó como pendiente.' : 'Sugerencia descartada.', decision === 'aceptar' ? 'success' : 'medium');
        this.cargarCaso();
      },
      error: (err) => {
        console.error('Error al decidir la sugerencia:', err);
        this.error = err.error?.message || 'No se pudo guardar la decisión sobre la sugerencia.';
        this.guardando = false;
      }
    });
  }

  async completarAccion(accion: AccionAlerta) {
    const dialogo = await this.alertCtrl.create({
      header: 'Completar acción',
      message: 'Describe lo realizado y elige cómo respondió el estudiante después de la intervención.',
      inputs: [{ name: 'resultado', type: 'textarea', placeholder: 'Ej.: el estudiante asistió a 3 sesiones de refuerzo' }],
      buttons: botonesResultado(),
      cssClass: 'dialogo-resultado',
    });
    await dialogo.present();
    const { role, data } = await dialogo.onDidDismiss();
    if (!esResultadoEstudiante(role)) return;
    const resultado = String(data?.values?.resultado || '').trim();
    if (resultado.length < 3) {
      this.error = 'Escribe el resultado de la acción para marcarla como completada.';
      return;
    }

    this.guardando = true;
    this.error = '';

    this.seguimientoService.completarAccion(accion.id_accion, resultado, role).subscribe({
      next: () => {
        this.guardando = false;
        void this.avisar('Acción marcada como completada.');
        this.cargarCaso();
      },
      error: (err) => {
        console.error('Error al completar la acción:', err);
        this.error = err.error?.message || 'No se pudo marcar la acción como completada.';
        this.guardando = false;
      }
    });
  }

  async cerrarCaso() {
    if (!this.resultadoCierre.trim()) {
      this.errorCierre = 'Escribe el resultado para cerrar el caso.';
      return;
    }
    this.errorCierre = '';
    const confirmacion = await this.alertCtrl.create({
      header: 'Cerrar caso',
      message: 'El caso quedará como resuelto y las sugerencias sin revisar se descartarán. ¿Continuar?',
      buttons: [{ text: 'Cancelar', role: 'cancel' }, { text: 'Cerrar caso', role: 'confirm' }],
    });
    await confirmacion.present();
    if ((await confirmacion.onDidDismiss()).role !== 'confirm') return;

    this.guardando = true;
    this.error = '';

    this.seguimientoService.cerrarCaso(
      this.alerta.id_alerta,
      this.resultadoCierre.trim(),
      this.observacionesCierre.trim() || undefined
    ).subscribe({
      next: () => {
        this.guardando = false;
        this.mostrarFormularioCierre = false;
        this.alerta.estado = 'resuelta' as any;
        void this.avisar('Caso cerrado.');
        this.cargarCaso();
      },
      error: (err) => {
        console.error('Error al cerrar el caso:', err);
        this.error = err.error?.message || 'No se pudo cerrar el caso.';
        this.guardando = false;
      }
    });
  }

  cerrarModal() {
    this.modalCtrl.dismiss({ actualizado: true });
  }

}