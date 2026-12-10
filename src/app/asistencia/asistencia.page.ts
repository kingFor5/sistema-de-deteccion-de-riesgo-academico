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
import { AsistenciaService, MateriaDisponible, EstudianteRoster } from '../servicios/asistencia';
import { EstudiantesService, Curso, Paralelo } from '../servicios/estudiantes';
import { addIcons } from 'ionicons';
import { fechaISOHoy } from '../utils/validaciones';
import {
  saveOutline, checkmarkDoneOutline, checkmarkCircleOutline, closeCircleOutline,
  documentTextOutline, timeOutline, peopleOutline, alertCircleOutline
} from 'ionicons/icons';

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
      documentTextOutline, timeOutline, peopleOutline, alertCircleOutline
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
      return [this.nombreCurso, this.nombreParalelo ? `Paralelo ${this.nombreParalelo}` : '', this.nombreMateria]
        .filter(Boolean).join(' · ') + (this.fechaLegible ? ` — ${this.fechaLegible}` : '');
    }
    return 'Elige el curso, el paralelo y la materia para pasar lista.';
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
    this.cargarMaterias();
  }

  seleccionarMateria(idAsignatura: number) {
    this.idAsignatura = idAsignatura;
    this.roster = [];
  }

  cambioFecha() {
    this.roster = [];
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