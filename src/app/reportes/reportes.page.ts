import { Component, OnInit } from '@angular/core';
import { esFechaReal } from '../utils/validaciones';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import {
  IonContent,
  IonHeader,
  IonTitle,
  IonToolbar,
  IonButtons,
  IonButton,
  IonIcon,
  IonItem,
  IonLabel,
  IonInput,
  IonSpinner,
  IonText,
  IonBadge,
  IonSegment,
  IonSegmentButton,
  IonMenuButton, IonCard, IonCardContent } from '@ionic/angular/standalone';
import {
  ReportesService,
  ReporteRendimiento,
  ReporteAsistencia,
  DistribucionRiesgo,
  PuntoEvolucionRiesgo,
  ReporteHistorial,
  TipoReporte
} from '../servicios/reportes';
import { EstudiantesService, Curso, Paralelo } from '../servicios/estudiantes';
import { AsistenciaService, MateriaDisponible } from '../servicios/asistencia';
import { ActivatedRoute } from '@angular/router';
import { addIcons } from 'ionicons';

import { InformeJuntaComponent } from '../componentes/informe-junta/informe-junta.component';
import {
  calendarOutline,
  documentTextOutline,
  downloadOutline,
  statsChartOutline,
  timeOutline,
  warningOutline
} from 'ionicons/icons';


import { CampanaNotificacionesComponent } from '../componentes/campana-notificaciones/campana-notificaciones.component';

@Component({
  selector: 'app-reportes',
  templateUrl: './reportes.page.html',
  styleUrls: ['./reportes.page.scss'],
  standalone: true,
  imports: [CampanaNotificacionesComponent, IonCardContent, IonCard,  IonMenuButton,CommonModule,
    FormsModule,
    IonContent,
    IonHeader,
    IonTitle,
    IonToolbar,
    IonButtons,
    IonButton,
    IonIcon,
    IonItem,
    IonLabel,
    IonInput,
    IonSpinner,
    IonText,
    IonBadge,
    IonSegment,
    IonSegmentButton,
    InformeJuntaComponent
  ]
})
export class ReportesPage implements OnInit {

  tipo: TipoReporte = 'rendimiento';

  cursos: Curso[] = [];
  paralelos: Paralelo[] = [];
  materias: MateriaDisponible[] = [];

  idCurso: number | null = null;
  idParalelo: number | null = null;
  idAsignatura: number | null = null;
  parcial: string = '';
  fechaInicio: string = '';
  fechaFin: string = '';

  rendimiento: ReporteRendimiento | null = null;
  asistencia: ReporteAsistencia | null = null;
  distribucionRiesgo: DistribucionRiesgo | null = null;
  evolucionRiesgo: PuntoEvolucionRiesgo[] = [];

  historial: ReporteHistorial[] = [];

  cargandoCatalogos = false;
  cargandoVista = false;
  exportandoPdf = false;
  exportandoExcel = false;
  error = '';

  readonly tituloPagina = 'Reportes para junta';
  readonly descripcionPagina = 'Rendimiento, asistencia y riesgo de cualquier curso o paralelo, listos para la junta.';
  readonly tituloHistorial = 'Historial de reportes generados';

  constructor(
    private reportesService: ReportesService,
    private estudiantesService: EstudiantesService,
    private asistenciaService: AsistenciaService,
    private route: ActivatedRoute
  ) {
    addIcons({ calendarOutline, documentTextOutline, downloadOutline, statsChartOutline, timeOutline, warningOutline });
  }

  ngOnInit() {
    const tipo = this.route.snapshot.queryParamMap.get('tipo');
    if (tipo === 'rendimiento' || tipo === 'asistencia' || tipo === 'riesgo') this.tipo = tipo;
    this.cargarCatalogos();
    this.cargarHistorial();
  }

  cargarCatalogos() {
    this.cargandoCatalogos = true;

    this.estudiantesService.obtenerCursos().subscribe({
      next: (resp) => {
        this.cursos = resp;
        this.cargandoCatalogos = false;
      },
      error: (err) => {
        console.error('Error al cargar cursos:', err);
        this.cargandoCatalogos = false;
      }
    });
  }

  private cargarMaterias() {
    this.materias = [];
    if (!this.idCurso || !this.idParalelo) {
      this.idAsignatura = null;
      return;
    }
    this.asistenciaService.obtenerMateriasDisponibles(this.idCurso, this.idParalelo).subscribe({
      next: (resp) => {
        this.materias = resp;
        if (!resp.some(m => m.id_asignatura === this.idAsignatura)) this.idAsignatura = null;
      },
      error: (err) => console.error('Error al cargar materias:', err)
    });
  }

  seleccionarParalelo(idParalelo: number) {
    this.idParalelo = idParalelo;
    this.limpiarResultados();
    this.cargarMaterias();
  }

  cargarHistorial() {
    this.reportesService.obtenerHistorial().subscribe({
      next: (resp) => this.historial = resp,
      error: (err) => console.error('Error al cargar historial:', err)
    });
  }

  onCursoChange() {
    this.idParalelo = null;
    this.paralelos = [];
    this.limpiarResultados();
    this.cargarMaterias();

    if (!this.idCurso) return;

    this.estudiantesService.obtenerParalelosPorCurso(this.idCurso).subscribe({
      next: (resp) => this.paralelos = resp,
      error: (err) => console.error('Error al cargar paralelos:', err)
    });
  }

  limpiarResultados() {
    this.rendimiento = null;
    this.asistencia = null;
    this.distribucionRiesgo = null;
    this.evolucionRiesgo = [];
    this.error = '';
  }

  puedeGenerar(): boolean {
    if (this.tipo === 'riesgo') return true;
    return !!(this.idCurso && this.idParalelo);
  }

  private filtrosActuales() {
    return {
      id_curso: this.idCurso || undefined,
      id_paralelo: this.idParalelo || undefined,
      id_asignatura: this.idAsignatura || undefined,
      parcial: this.parcial || undefined,
      fecha_inicio: this.fechaInicio || undefined,
      fecha_fin: this.fechaFin || undefined
    };
  }

  /** Revisa el rango de fechas opcional. Devuelve el mensaje de error o ''. */
  private errorRangoFechas(): string {
    if (!this.fechaInicio && !this.fechaFin) return '';
    if (!this.fechaInicio || !this.fechaFin) return 'Indica las dos fechas del rango (desde y hasta), o deja ambas vacías.';
    if (!esFechaReal(this.fechaInicio) || !esFechaReal(this.fechaFin)) return 'Alguna de las fechas del rango no es válida. Elige fechas del calendario.';
    if (this.fechaInicio > this.fechaFin) return 'La fecha «desde» debe ser anterior o igual a la fecha «hasta».';
    return '';
  }

  generarVista() {
    if (!this.puedeGenerar()) return;
    const errorRango = this.errorRangoFechas();
    if (errorRango) { this.error = errorRango; return; }

    this.cargandoVista = true;
    this.limpiarResultados();

    const filtros = this.filtrosActuales();

    if (this.tipo === 'rendimiento') {
      this.reportesService.verRendimiento(filtros).subscribe({
        next: (resp) => { this.rendimiento = resp; this.cargandoVista = false; },
        error: (err) => this.manejarError(err)
      });
    } else if (this.tipo === 'asistencia') {
      this.reportesService.verAsistencia(filtros).subscribe({
        next: (resp) => { this.asistencia = resp; this.cargandoVista = false; },
        error: (err) => this.manejarError(err)
      });
    } else if (this.tipo === 'riesgo') {
      this.reportesService.verRiesgoDistribucion(filtros).subscribe({
        next: (resp) => {
          this.distribucionRiesgo = resp;
          this.reportesService.verRiesgoEvolucion(filtros).subscribe({
            next: (resp2) => { this.evolucionRiesgo = resp2.evolucion; this.cargandoVista = false; },
            error: (err) => this.manejarError(err)
          });
        },
        error: (err) => this.manejarError(err)
      });
    }
  }

  private manejarError(err: any) {
    console.error('Error al generar el reporte:', err);
    this.error = err.error?.message || 'No se pudo generar el reporte.';
    this.cargandoVista = false;
  }

  exportar(formato: 'pdf' | 'excel') {
    if (!this.puedeGenerar()) return;
    const errorRango = this.errorRangoFechas();
    if (errorRango) { this.error = errorRango; return; }

    if (formato === 'pdf') this.exportandoPdf = true;
    else this.exportandoExcel = true;

    this.reportesService.exportar(this.tipo, formato, this.filtrosActuales()).subscribe({
      next: (blob) => {
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `reporte_${this.tipo}.${formato === 'pdf' ? 'pdf' : 'xlsx'}`;
        a.click();
        window.URL.revokeObjectURL(url);

        this.exportandoPdf = false;
        this.exportandoExcel = false;
        this.cargarHistorial();
      },
      error: async (err) => {
        console.error('Error al exportar:', err);
        this.exportandoPdf = false;
        this.exportandoExcel = false;
        this.error = await this.mensajeDeError(err, 'No se pudo exportar el reporte.');
      }
    });
  }

  descargarDelHistorial(h: { id_reporte: number; ruta_archivo: string }) {
    this.error = '';

    this.reportesService.descargarArchivoHistorial(h.id_reporte).subscribe({
      next: (blob) => {
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = (h.ruta_archivo || '').split('/').pop() || `reporte_${h.id_reporte}`;
        a.click();
        window.URL.revokeObjectURL(url);
      },
      error: async (err) => {
        console.error('Error al descargar el reporte:', err);
        this.error = await this.mensajeDeError(err, 'No se pudo descargar el reporte.');
      }
    });
  }

  private async mensajeDeError(err: any, porDefecto: string): Promise<string> {
    try {
      const cuerpo = err?.error instanceof Blob ? JSON.parse(await err.error.text()) : err?.error;
      return cuerpo?.message || porDefecto;
    } catch {
      return porDefecto;
    }
  }

  colorAusentismo(porcentaje: number | null): string {
    if (porcentaje === null) return 'medium';
    if (porcentaje >= 25) return 'danger';
    if (porcentaje >= 10) return 'warning';
    return 'success';
  }

}