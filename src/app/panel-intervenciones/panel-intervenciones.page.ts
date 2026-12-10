import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AlertController, IonicModule, ToastController } from '@ionic/angular';
import { addIcons } from 'ionicons';
import {
  callOutline, peopleOutline, arrowRedoOutline, schoolOutline, heartOutline, layersOutline,
  ellipsisHorizontalOutline, checkmarkCircleOutline, alertCircleOutline, calendarOutline,
  personOutline, listOutline, checkboxOutline, bulbOutline, closeCircleOutline
} from 'ionicons/icons';
import { AuthService } from '../servicios/auth';
import { DocentesService, Docente } from '../servicios/docentes';
import {
  SeguimientoService,
  IntervencionPanel,
  TIPOS_ACCION,
  botonesResultado,
  esResultadoEstudiante,
} from '../servicios/seguimiento';

import { CampanaNotificacionesComponent } from '../componentes/campana-notificaciones/campana-notificaciones.component';
type FiltroEstado = 'todas' | 'sugerida' | 'pendiente' | 'vencida' | 'completada';

@Component({
  selector: 'app-panel-intervenciones',
  standalone: true,
  imports: [CampanaNotificacionesComponent,  IonicModule, CommonModule, FormsModule],
  templateUrl: './panel-intervenciones.page.html',
  styleUrls: ['./panel-intervenciones.page.scss'],
})
export class PanelIntervencionesPage implements OnInit {
  intervenciones: IntervencionPanel[] = [];
  cargando = false;
  errorMsg = '';
  guardandoId: number | null = null;

  total = 0;
  totalPendientes = 0;
  totalVencidas = 0;
  totalSugeridas = 0;

  filtroEstado: FiltroEstado = 'todas';

  esDirector = false;
  docentesDisponibles: Docente[] = [];
  filtroResponsable: number | null = null;

  tiposAccion = TIPOS_ACCION;

  constructor(
    private seguimientoService: SeguimientoService,
    private authService: AuthService,
    private docentesService: DocentesService,
    private toastCtrl: ToastController,
    private alertCtrl: AlertController,
  ) {
    this.esDirector = this.authService.obtenerRol() === 'director';
    addIcons({
      callOutline, peopleOutline, arrowRedoOutline, schoolOutline, heartOutline, layersOutline,
      ellipsisHorizontalOutline, checkmarkCircleOutline, alertCircleOutline, calendarOutline,
      personOutline, listOutline, checkboxOutline, bulbOutline, closeCircleOutline
    });
  }

  ngOnInit() {
    if (this.esDirector) {
      this.docentesService.obtenerDocentes({ estado: 'activo' }).subscribe({
        next: (docentes) => (this.docentesDisponibles = docentes),
        error: (err) => console.error('No se pudo cargar la lista de docentes:', err)
      });
    }
    this.cargarPanel();
  }

  cargarPanel() {
    this.cargando = true;
    this.errorMsg = '';

    const filtros: { estado?: 'pendiente' | 'vencida' | 'sugerida' | 'completada'; id_responsable?: number } = {};
    if (this.filtroEstado !== 'todas') filtros.estado = this.filtroEstado;
    if (this.filtroResponsable) filtros.id_responsable = this.filtroResponsable;

    this.seguimientoService.obtenerPanelIntervenciones(filtros).subscribe({
      next: (resp) => {
        this.intervenciones = resp.intervenciones || [];
        this.cargando = false;

        if (!filtros.estado) {
          this.total = resp.total;
          this.totalPendientes = resp.pendientes;
          this.totalVencidas = resp.vencidas;
          this.totalSugeridas = resp.sugeridas ?? 0;
        } else {
          const sinEstado: { id_responsable?: number } = {};
          if (this.filtroResponsable) sinEstado.id_responsable = this.filtroResponsable;
          this.seguimientoService.obtenerPanelIntervenciones(sinEstado).subscribe({
            next: (g) => {
              this.total = g.total;
              this.totalPendientes = g.pendientes;
              this.totalVencidas = g.vencidas;
              this.totalSugeridas = g.sugeridas ?? 0;
            },
            error: (err) => console.error('No se pudo calcular el resumen del panel:', err)
          });
        }
      },
      error: (err) => {
        console.error('Error al cargar el panel de intervenciones:', err);
        this.errorMsg = 'No se pudo cargar el panel de intervenciones.';
        this.cargando = false;
      }
    });
  }

  cambiarFiltro(estado: FiltroEstado) {
    this.filtroEstado = estado;
    this.cargarPanel();
  }

  iniciales(i: IntervencionPanel): string {
    return ((i.estudiante_apellidos?.trim()?.[0] || '') + (i.estudiante_nombres?.trim()?.[0] || '')).toUpperCase() || '?';
  }

  iconoTipo(valor: string): string {
    const mapa: Record<string, string> = {
      llamada_representante: 'call-outline',
      reunion_representante: 'people-outline',
      derivacion_dece: 'arrow-redo-outline',
      tutoria_academica: 'school-outline',
      seguimiento_psicologico: 'heart-outline',
      plan_nivelacion: 'layers-outline',
    };
    return mapa[valor] || 'ellipsis-horizontal-outline';
  }

  diasRestantes(fecha: string | null | undefined): number | null {
    if (!fecha) return null;
    const limite = new Date(`${String(fecha).slice(0, 10)}T00:00:00`).getTime();
    if (isNaN(limite)) return null;
    const hoy = new Date(); hoy.setHours(0, 0, 0, 0);
    return Math.round((limite - hoy.getTime()) / 86400000);
  }

  textoPlazo(fecha: string | null | undefined): string {
    const d = this.diasRestantes(fecha);
    if (d === null) return '';
    if (d === 0) return 'Vence hoy';
    if (d === 1) return 'Vence mañana';
    if (d > 1) return `Vence en ${d} días`;
    if (d === -1) return 'Venció ayer';
    return `Venció hace ${Math.abs(d)} días`;
  }

  get subtituloFiltro(): string {
    if (this.filtroEstado === 'pendiente') return 'Mostrando solo las pendientes.';
    if (this.filtroEstado === 'vencida') return 'Mostrando solo las vencidas: atiéndelas primero.';
    if (this.filtroEstado === 'completada') return 'Intervenciones ya realizadas, con el resultado registrado.';
    if (this.filtroEstado === 'sugerida') return 'Refuerzos que el sistema propone en tu materia: acepta los que vayas a realizar o descarta los que no correspondan.';
    return this.esDirector
      ? 'Todas las acciones de intervención asignadas en la institución.'
      : 'Las acciones de intervención que te asignaron.';
  }

  etiquetaEstado(i: IntervencionPanel): string {
    if (i.estado_accion === 'completada') return 'Completada';
    return i.estado_accion === 'sugerida' ? 'Sugerida' : i.estado_accion === 'vencida' ? 'Vencida' : 'Pendiente';
  }

  claseEstado(i: IntervencionPanel): string {
    if (i.estado_accion === 'completada') return 'ui-etiqueta--bajo';
    return i.estado_accion === 'sugerida' ? 'ui-etiqueta--oro' : i.estado_accion === 'vencida' ? 'ui-etiqueta--alto' : 'ui-etiqueta--medio';
  }

  get textoVacio(): string {
    switch (this.filtroEstado) {
      case 'vencida': return 'No hay intervenciones vencidas en este momento.';
      case 'pendiente': return 'No hay intervenciones pendientes en este momento.';
      case 'sugerida': return 'No hay sugerencias por revisar en este momento.';
      case 'completada': return 'Todavía no hay intervenciones completadas.';
      default: return 'No hay intervenciones pendientes, vencidas ni sugeridas en este momento.';
    }
  }

  aceptar(intervencion: IntervencionPanel) {
    this.guardarDecision(intervencion, 'aceptar');
  }

  async descartar(intervencion: IntervencionPanel) {
    const alerta = await this.alertCtrl.create({
      header: 'Descartar sugerencia',
      message: 'Puedes indicar el motivo (opcional). Quedará registrado en el caso.',
      inputs: [{ name: 'motivo', type: 'textarea', placeholder: 'Ej.: el estudiante ya asiste a refuerzo' }],
      buttons: [
        { text: 'Cancelar', role: 'cancel' },
        { text: 'Descartar', role: 'confirm', handler: (datos) => { this.guardarDecision(intervencion, 'descartar', datos?.motivo); } },
      ],
    });
    await alerta.present();
  }

  private guardarDecision(intervencion: IntervencionPanel, decision: 'aceptar' | 'descartar', motivo?: string) {
    this.guardandoId = intervencion.id_accion;
    this.seguimientoService.decidirSugerencia(intervencion.id_accion, decision, motivo).subscribe({
      next: async (resp) => {
        this.guardandoId = null;
        this.cargarPanel();
        const toast = await this.toastCtrl.create({ message: resp.message, duration: 2200, color: decision === 'aceptar' ? 'success' : 'medium' });
        await toast.present();
      },
      error: async (err) => {
        this.guardandoId = null;
        console.error('Error al decidir la sugerencia:', err);
        const toast = await this.toastCtrl.create({
          message: err.error?.message || 'No se pudo guardar tu decisión.',
          duration: 3000,
          color: 'danger',
        });
        await toast.present();
      }
    });
  }

  etiquetaTipo(valor: string): string {
    return this.tiposAccion.find(t => t.value === valor)?.label || valor;
  }

  colorNivel(nivel: string): string {
    switch (nivel) {
      case 'alto': return 'danger';
      case 'medio': return 'warning';
      default: return 'success';
    }
  }

  async completar(intervencion: IntervencionPanel) {
    const dialogo = await this.alertCtrl.create({
      header: 'Completar intervención',
      subHeader: `${intervencion.estudiante_apellidos} ${intervencion.estudiante_nombres}`,
      message: 'Describe lo realizado y elige cómo respondió el estudiante después de la intervención.',
      inputs: [{ name: 'resultado', type: 'textarea', placeholder: 'Ej.: se reunió con la madre; se acordó revisar tareas a diario' }],
      buttons: botonesResultado(),
      cssClass: 'dialogo-resultado',
    });
    await dialogo.present();
    const { role, data } = await dialogo.onDidDismiss();
    if (!esResultadoEstudiante(role)) return;
    const resultado = String(data?.values?.resultado || '').trim();
    if (resultado.length < 3) {
      const aviso = await this.toastCtrl.create({ message: 'Escribe el resultado de la intervención para completarla.', duration: 2500, color: 'warning' });
      await aviso.present();
      return;
    }

    this.guardandoId = intervencion.id_accion;

    this.seguimientoService.completarAccion(intervencion.id_accion, resultado, role).subscribe({
      next: async () => {
        this.guardandoId = null;
        this.intervenciones = this.intervenciones.filter(i => i.id_accion !== intervencion.id_accion);
        this.total--;
        if (intervencion.estado_accion === 'vencida') this.totalVencidas--;
        else this.totalPendientes--;

        const toast = await this.toastCtrl.create({
          message: 'Intervención marcada como completada.',
          duration: 2000,
          color: 'success',
        });
        await toast.present();
      },
      error: async (err) => {
        this.guardandoId = null;
        console.error('Error al completar la intervención:', err);
        const toast = await this.toastCtrl.create({
          message: err.error?.message || 'No se pudo marcar la intervención como completada.',
          duration: 3000,
          color: 'danger',
        });
        await toast.present();
      }
    });
  }
}