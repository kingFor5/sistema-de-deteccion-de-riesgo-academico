import { Component, OnInit } from '@angular/core';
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
  IonSelect,
  IonSelectOption,
  IonInput,
  IonSpinner,
  IonText,
  IonBadge,
  IonSegment,
  IonSegmentButton
} from '@ionic/angular/standalone';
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
import { GeneralService } from '../servicios/general';
import { addIcons } from 'ionicons';
import {
  arrowBackOutline,
  documentTextOutline,
  downloadOutline,
  statsChartOutline,
  timeOutline
} from 'ionicons/icons';

@Component({
  selector: 'app-reportes',
  templateUrl: './reportes.page.html',
  styleUrls: ['./reportes.page.scss'],
  standalone: true,
  imports: [
    CommonModule,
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
    IonSelect,
    IonSelectOption,
    IonInput,
    IonSpinner,
    IonText,
    IonBadge,
    IonSegment,
    IonSegmentButton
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

  // resultados de la vista ejecutiva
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

  private baseArchivos: string;

  constructor(
    private reportesService: ReportesService,
    private estudiantesService: EstudiantesService,
    private asistenciaService: AsistenciaService,
    private general: GeneralService
  ) {
    addIcons({ arrowBackOutline, documentTextOutline, downloadOutline, statsChartOutline, timeOutline });
    this.baseArchivos = this.general.URLSERV.replace(/api\/?$/, '');
  }

  ngOnInit() {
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

    this.asistenciaService.obtenerMateriasDisponibles().subscribe({
      next: (resp) => this.materias = resp,
      error: (err) => console.error('Error al cargar materias:', err)
    });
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
    if (this.tipo === 'riesgo') return true; // curso/paralelo son opcionales ahí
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

  generarVista() {
    if (!this.puedeGenerar()) return;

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
    } else {
      // general: pedimos las 3 vistas para mostrarlas juntas
      this.reportesService.verRendimiento(filtros).subscribe({
        next: (r) => {
          this.rendimiento = r;
          this.reportesService.verAsistencia(filtros).subscribe({
            next: (a) => {
              this.asistencia = a;
              this.reportesService.verRiesgoDistribucion(filtros).subscribe({
                next: (d) => { this.distribucionRiesgo = d; this.cargandoVista = false; },
                error: (err) => this.manejarError(err)
              });
            },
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
      error: (err) => {
        console.error('Error al exportar:', err);
        this.exportandoPdf = false;
        this.exportandoExcel = false;
      }
    });
  }

  urlArchivo(rutaRelativa: string): string {
    return `${this.baseArchivos}${rutaRelativa.replace(/^\//, '')}`;
  }

  colorAusentismo(porcentaje: number | null): string {
    if (porcentaje === null) return 'medium';
    if (porcentaje >= 25) return 'danger';
    if (porcentaje >= 10) return 'warning';
    return 'success';
  }

  volver() {
    window.history.back();
  }

}