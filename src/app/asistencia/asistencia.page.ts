import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import {
  IonContent,
  IonHeader,
  IonTitle,
  IonToolbar,
  IonButtons,
  IonIcon,
  IonSpinner,
  ToastController,
  IonMenuButton } from '@ionic/angular/standalone';
import { AsistenciaService, MateriaDisponible, EstudianteRoster, ResumenAsistencia, ResumenEstudianteAsistencia } from '../servicios/asistencia';
import * as XLSX from 'xlsx';
import { EstudiantesService, Curso, Paralelo } from '../servicios/estudiantes';
import { addIcons } from 'ionicons';
import { fechaISOHoy } from '../utils/validaciones';
import {
  saveOutline, checkmarkDoneOutline, checkmarkCircleOutline, closeCircleOutline,
  documentTextOutline, timeOutline, peopleOutline, alertCircleOutline,
  listOutline, statsChartOutline, downloadOutline
} from 'ionicons/icons';

/** Por debajo de este porcentaje de asistencia el resumen resalta al estudiante. */
const UMBRAL_ASISTENCIA_BAJA = 85;

import { CampanaNotificacionesComponent } from '../componentes/campana-notificaciones/campana-notificaciones.component';
type EstadoAsistencia = 'asistio' | 'falto' | 'justificado' | 'atraso';

const normalizarEstado = (valor: string | null | undefined): EstadoAsistencia | null => {
  if (!valor) return null;
  const v = valor.normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLowerCase();
  return (['asistio', 'falto', 'justificado', 'atraso'] as string[]).includes(v) ? (v as EstadoAsistencia) : null;
};

@Component({
  selector: 'app-asistencia',
  templateUrl: './asistencia.page.html',
  styleUrls: ['./asistencia.page.scss'],
  standalone: true,
  imports: [CampanaNotificacionesComponent,  IonMenuButton, CommonModule,
    FormsModule,
    IonContent,
    IonHeader,
    IonTitle,
    IonToolbar,
    IonButtons,
    IonIcon,
    IonSpinner
  ]
})
export class AsistenciaPage implements OnInit {

  cursos: Curso[] = [];
  paralelos: Paralelo[] = [];
  materias: MateriaDisponible[] = [];
  roster: EstudianteRoster[] = [];

  idCurso: number | null = null;
  idParalelo: number | null = null;
  idAsignatura: number | null = null;
  readonly hoy: string = fechaISOHoy();
  fecha: string = this.hoy;

  /** 'lista' = pasar lista de un día; 'resumen' = resumen del trimestre por estudiante (solo lectura). */
  modo: 'lista' | 'resumen' = 'lista';
  trimestreResumen = 1;
  resumen: ResumenAsistencia | null = null;
  cargandoResumen = false;
  readonly umbralAsistencia = UMBRAL_ASISTENCIA_BAJA;

  cargandoCatalogos = false;
  cargandoRoster = false;
  guardando = false;
  error = '';

  constructor(
    private asistenciaService: AsistenciaService,
    private estudiantesService: EstudiantesService,
    private toastCtrl: ToastController
  ) {
    addIcons({
      saveOutline, checkmarkDoneOutline, checkmarkCircleOutline, closeCircleOutline,
      documentTextOutline, timeOutline, peopleOutline, alertCircleOutline,
      listOutline, statsChartOutline, downloadOutline
    });
  }

  ngOnInit() {
    this.cargarCatalogos();
  }

  private contar(estado: EstadoAsistencia): number {
    return this.roster.filter(e => e.estado === estado).length;
  }
  get nPresentes(): number { return this.contar('asistio'); }
  get nFaltas(): number { return this.contar('falto'); }
  get nJustificados(): number { return this.contar('justificado'); }
  get nAtrasos(): number { return this.contar('atraso'); }

  get nombreCurso(): string { return this.cursos.find(c => c.id_curso === this.idCurso)?.nombre_curso || ''; }
  get nombreParalelo(): string { return this.paralelos.find(p => p.id_paralelo === this.idParalelo)?.nombre_paralelo || ''; }
  get nombreMateria(): string { return this.materias.find(m => m.id_asignatura === this.idAsignatura)?.nombre_asignatura || ''; }

  get fechaLegible(): string {
    if (!this.fecha) return '';
    const f = new Date(`${this.fecha}T00:00:00`);
    return isNaN(f.getTime()) ? '' : f.toLocaleDateString('es-EC', { weekday: 'long', day: 'numeric', month: 'long' });
  }

  get subtitulo(): string {
    if (this.roster.length > 0 || (this.idCurso && this.idParalelo && this.idAsignatura)) {
      const clase = [this.nombreCurso, this.nombreParalelo ? `Paralelo ${this.nombreParalelo}` : '', this.nombreMateria]
        .filter(Boolean).join(' · ');
      if (this.modo === 'resumen') return `${clase} — Trimestre ${this.trimestreResumen}`;
      return clase + (this.fechaLegible ? ` — ${this.fechaLegible}` : '');
    }
    return this.modo === 'resumen'
      ? 'Elige el curso, el paralelo y la materia para ver el resumen del trimestre.'
      : 'Elige el curso, el paralelo y la materia para pasar lista.';
  }

  // ---------- Resumen del trimestre (solo lectura) ----------

  cambiarModo(modo: 'lista' | 'resumen') {
    if (this.modo === modo) return;
    this.modo = modo;
    this.error = '';
    if (modo === 'resumen') this.roster = [];
    else this.resumen = null;
  }

  seleccionarTrimestreResumen(t: number) {
    this.trimestreResumen = t;
    this.resumen = null;
    this.error = '';
  }

  consultarResumen() {
    if (!this.idCurso || !this.idParalelo || !this.idAsignatura) return;
    this.cargandoResumen = true;
    this.error = '';
    this.resumen = null;
    this.asistenciaService.obtenerResumen(this.idCurso, this.idParalelo, this.idAsignatura, this.trimestreResumen).subscribe({
      next: (resp) => {
        const orden = (e: ResumenEstudianteAsistencia) => e.porcentaje_asistencia ?? 101;
        resp.estudiantes = [...resp.estudiantes].sort((a, b) => orden(a) - orden(b)
          || `${a.apellidos} ${a.nombres}`.localeCompare(`${b.apellidos} ${b.nombres}`));
        this.resumen = resp;
        this.cargandoResumen = false;
      },
      error: (err) => {
        this.error = err.error?.message || 'No se pudo cargar el resumen de asistencia.';
        this.cargandoResumen = false;
      }
    });
  }

  asistenciaBaja(e: ResumenEstudianteAsistencia): boolean {
    return e.porcentaje_asistencia !== null && e.porcentaje_asistencia < this.umbralAsistencia;
  }

  get nAsistenciaBaja(): number {
    return this.resumen?.estudiantes.filter(e => this.asistenciaBaja(e)).length ?? 0;
  }

  fechaCorta(iso: string): string {
    const [a, m, d] = iso.split('-');
    return `${d}/${m}/${a}`;
  }

  /** Abre «Pasar lista» en el día elegido, para corregir ese registro (por ejemplo, justificar una falta). */
  abrirDia(fechaISO: string) {
    this.modo = 'lista';
    this.resumen = null;
    this.fecha = fechaISO;
    this.consultarRoster();
  }

  descargarResumenExcel() {
    if (!this.resumen) return;
    const r = this.resumen;
    const encabezado = [
      ['Resumen de asistencia'],
      ['Curso', `${this.nombreCurso} ${this.nombreParalelo}`],
      ['Materia', this.nombreMateria],
      ['Trimestre', String(r.trimestre)],
      ['Periodo', `${this.fechaCorta(r.desde)} al ${this.fechaCorta(r.hasta)}`],
      ['Clases registradas', String(r.clases)],
      [],
      ['N.º', 'Estudiante', 'Cédula', 'Asistió', 'Faltó', 'Justificado', 'Atraso', 'Total', '% asistencia', 'Fechas de faltas', 'Fechas justificadas', 'Fechas de atraso'],
    ];
    const filas = r.estudiantes.map((e, i) => [
      i + 1, `${e.apellidos} ${e.nombres}`, e.cedula, e.asistio, e.falto, e.justificado, e.atraso, e.total,
      e.porcentaje_asistencia ?? '',
      e.fechas.falto.map(f => this.fechaCorta(f)).join(', '),
      e.fechas.justificado.map(f => this.fechaCorta(f)).join(', '),
      e.fechas.atraso.map(f => this.fechaCorta(f)).join(', '),
    ]);
    const hoja = XLSX.utils.aoa_to_sheet([...encabezado, ...filas]);
    hoja['!cols'] = [{ wch: 5 }, { wch: 34 }, { wch: 12 }, { wch: 8 }, { wch: 8 }, { wch: 11 }, { wch: 8 }, { wch: 7 }, { wch: 12 }, { wch: 30 }, { wch: 30 }, { wch: 30 }];
    const libro = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(libro, hoja, `Trimestre ${r.trimestre}`);
    const limpiar = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^A-Za-z0-9]+/g, '_');
    XLSX.writeFile(libro, `ASISTENCIA_${limpiar(this.nombreCurso)}_${limpiar(this.nombreParalelo)}_${limpiar(this.nombreMateria)}_T${r.trimestre}.xlsx`);
  }

  get pasoActual(): number {
    if (!this.idCurso) return 1;
    if (!this.idParalelo) return 2;
    if (!this.idAsignatura) return 3;
    return 4;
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
    if (!this.idCurso || !this.idParalelo) return;
    this.asistenciaService.obtenerMateriasDisponibles(this.idCurso, this.idParalelo).subscribe({
      next: (resp) => {
        this.materias = resp;
        if (!resp.some(m => m.id_asignatura === this.idAsignatura)) this.idAsignatura = null;
      },
      error: (err) => console.error('Error al cargar materias:', err)
    });
  }

  onCursoChange() {
    this.idParalelo = null;
    this.paralelos = [];
    this.roster = [];
    this.resumen = null;
    this.materias = [];
    this.idAsignatura = null;
    if (!this.idCurso) return;

    this.estudiantesService.obtenerParalelosPorCurso(this.idCurso).subscribe({
      next: (resp) => this.paralelos = resp,
      error: (err) => console.error('Error al cargar paralelos:', err)
    });
  }

  seleccionarCurso(idCurso: number) {
    if (this.idCurso === idCurso) return;
    this.idCurso = idCurso;
    this.onCursoChange();
  }

  seleccionarParalelo(idParalelo: number) {
    this.idParalelo = idParalelo;
    this.roster = [];
    this.resumen = null;
    this.cargarMaterias();
  }

  seleccionarMateria(idAsignatura: number) {
    this.idAsignatura = idAsignatura;
    this.roster = [];
    this.resumen = null;
  }

  cambioFecha() {
    this.roster = [];
    this.error = this.fecha ? '' : 'La fecha está incompleta o no es válida. Elige una fecha del calendario.';
  }

  /** Devuelve el motivo por el que la fecha no sirve, o '' si es una fecha real y no futura. */
  private problemaFecha(): string {
    const partes = /^(\d{4})-(\d{2})-(\d{2})$/.exec(this.fecha || '');
    if (!partes) return 'La fecha no es válida. Elige una fecha del calendario.';
    const [anio, mes, dia] = partes.slice(1).map(Number);
    const bisiesto = (anio % 4 === 0 && anio % 100 !== 0) || anio % 400 === 0;
    const diasDelMes = [31, bisiesto ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][mes - 1];
    if (!diasDelMes || dia < 1 || dia > diasDelMes) {
      return 'La fecha no existe en el calendario. Revisa el día y el mes.';
    }
    if (this.fecha > this.hoy) return 'No se puede usar una fecha futura.';
    return '';
  }

  iniciales(est: EstudianteRoster): string {
    const n = est.nombres?.trim()?.[0] || '';
    const a = est.apellidos?.trim()?.[0] || '';
    return (a + n).toUpperCase() || '?';
  }

  seleccionarEstadoAsistencia(est: EstudianteRoster, valor: EstadoAsistencia) {
    est.estado = valor;
  }

  marcarTodos(valor: EstadoAsistencia) {
    this.roster.forEach(e => e.estado = valor);
  }

  puedeConsultar(): boolean {
    return !!(this.idCurso && this.idParalelo && this.idAsignatura && this.fecha);
  }

  consultarRoster() {
    if (!this.puedeConsultar()) return;

    const problema = this.problemaFecha();
    if (problema) {
      this.roster = [];
      this.error = problema;
      return;
    }

    this.cargandoRoster = true;
    this.error = '';

    this.asistenciaService.obtenerRoster(
      this.idCurso!,
      this.idParalelo!,
      this.idAsignatura!,
      this.fecha
    ).subscribe({
      next: (resp) => {
        this.roster = resp.map(e => ({
          ...e,
          estado: normalizarEstado(e.estado) || 'asistio'
        }));
        this.cargandoRoster = false;
      },
      error: (err) => {
        console.error('Error al obtener roster:', err);
        this.error = err.error?.message || 'No se pudo cargar la lista de estudiantes.';
        this.cargandoRoster = false;
      }
    });
  }

  async guardarAsistencia() {
    if (this.roster.length === 0) return;

    this.guardando = true;

    const registros = this.roster.map(e => ({
      id_estudiante: e.id_estudiante,
      estado: e.estado as EstadoAsistencia
    }));

    this.asistenciaService.registrarAsistencia(this.idAsignatura!, this.idCurso!, this.idParalelo!, this.fecha, registros).subscribe({
      next: async () => {
        this.guardando = false;
        const toast = await this.toastCtrl.create({
          message: 'Asistencia guardada correctamente',
          duration: 2000,
          color: 'success'
        });
        await toast.present();
      },
      error: async (err) => {
        console.error('Error al guardar asistencia:', err);
        this.guardando = false;
        const toast = await this.toastCtrl.create({
          message: err.error?.message || 'Error al guardar la asistencia',
          duration: 2500,
          color: 'danger'
        });
        await toast.present();
      }
    });
  }
}