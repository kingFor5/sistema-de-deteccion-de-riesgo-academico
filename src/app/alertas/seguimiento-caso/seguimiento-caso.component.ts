import { Component, Input, OnInit } from '@angular/core';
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
  IonIcon,
  IonText,
  IonSpinner,
  IonBadge,
  ModalController
} from '@ionic/angular/standalone';
import { AlertaRiesgo } from '../../servicios/alertas';
import { SeguimientoService, RespuestaCaso, AccionAlerta } from '../../servicios/seguimiento';
import { GeneralService } from '../../servicios/general';
import { addIcons } from 'ionicons';
import {
  attachOutline,
  addCircleOutline,
  lockClosedOutline,
  documentAttachOutline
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
    IonIcon,
    IonText,
    IonSpinner,
    IonBadge
  ]
})
export class SeguimientoCasoComponent implements OnInit {

  @Input() alerta!: AlertaRiesgo;

  caso: RespuestaCaso['caso'] = null;
  acciones: AccionAlerta[] = [];

  // Formulario: iniciar caso
  planInicial = '';

  // Formulario: nueva acción
  tipoAccion: 'llamada' | 'reunion' | 'acuerdo' | 'observacion' | 'otro' = 'observacion';
  observacionesAccion = '';
  archivoSeleccionado: File | null = null;

  // Formulario: cerrar caso
  mostrarFormularioCierre = false;
  resultadoCierre = '';
  observacionesCierre = '';

  private baseArchivos: string;

  cargando = false;
  guardando = false;
  error = '';

  constructor(
    private seguimientoService: SeguimientoService,
    private general: GeneralService,
    private modalCtrl: ModalController
  ) {
    addIcons({ attachOutline, addCircleOutline, lockClosedOutline, documentAttachOutline });
    // El backend guarda "adjunto" como ruta relativa (/uploads/...);
    // aquí armamos la URL completa quitando el sufijo "api/" del backend.
    this.baseArchivos = this.general.URLSERV.replace(/api\/?$/, '');
  }

  ngOnInit() {
    this.cargarCaso();
  }

  cargarCaso() {
    this.cargando = true;
    this.error = '';

    this.seguimientoService.obtenerCaso(this.alerta.id_alerta).subscribe({
      next: (resp) => {
        this.caso = resp.caso;
        this.acciones = resp.acciones;
        this.cargando = false;
      },
      error: (err) => {
        console.error('Error al cargar el caso:', err);
        this.error = 'No se pudo cargar la información del caso.';
        this.cargando = false;
      }
    });
  }

  urlAdjunto(rutaRelativa: string): string {
    return `${this.baseArchivos}${rutaRelativa.replace(/^\//, '')}`;
  }

  iniciarCaso() {
    this.guardando = true;
    this.error = '';

    this.seguimientoService.iniciarCaso(this.alerta.id_alerta, this.planInicial || undefined).subscribe({
      next: () => {
        this.guardando = false;
        this.planInicial = '';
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

    this.guardando = true;
    this.error = '';

    this.seguimientoService.registrarAccion(
      this.alerta.id_alerta,
      this.tipoAccion,
      this.observacionesAccion.trim(),
      this.archivoSeleccionado
    ).subscribe({
      next: () => {
        this.guardando = false;
        this.observacionesAccion = '';
        this.archivoSeleccionado = null;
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
  }

  cerrarCaso() {
    if (!this.resultadoCierre.trim()) {
      this.error = 'El resultado es obligatorio para cerrar el caso.';
      return;
    }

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
    // Avisamos al padre que puede haber cambiado el estado de la alerta
    this.modalCtrl.dismiss({ actualizado: true });
  }

}