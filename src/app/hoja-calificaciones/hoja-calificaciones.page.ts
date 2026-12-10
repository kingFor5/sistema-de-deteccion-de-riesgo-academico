import { Component, OnInit } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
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
  IonSelect,
  IonSelectOption,
  IonSpinner,
  ToastController,
  AlertController,
  ModalController
} from '@ionic/angular/standalone';
import {
  CalificacionesService,
  MateriaDisponible,
  HojaCalificaciones,
  ColumnaActividad,
  TipoActividad
} from '../servicios/calificaciones';
import { EstudiantesService, Curso, Paralelo } from '../servicios/estudiantes';
import { AuthService } from '../servicios/auth';
import { CargaMasivaCalificacionesComponent } from '../calificaciones/carga-masiva-calificaciones/carga-masiva-calificaciones.component';
import { addIcons } from 'ionicons';
import {
  addCircleOutline, lockClosedOutline, lockOpenOutline, cloudUploadOutline,
  peopleOutline, statsChartOutline, alertCircleOutline, documentTextOutline, informationCircleOutline
} from 'ionicons/icons';

import { CampanaNotificacionesComponent } from '../componentes/campana-notificaciones/campana-notificaciones.component';
const ETIQUETAS_TIPO: Record<TipoActividad, { nombre: string; corta: string }> = {
  tarea: { nombre: 'Tarea', corta: 'T' },
  taller: { nombre: 'Taller', corta: 'Tll' },
  leccion: { nombre: 'Lección', corta: 'L' },
  refuerzo: { nombre: 'Refuerzo', corta: 'Rf' },
  examen: { nombre: 'Examen', corta: 'Ex' },
  proyecto: { nombre: 'Proyecto', corta: 'Pr' }
};

const ORDEN_TIPOS: TipoActividad[] = ['tarea', 'taller', 'leccion', 'refuerzo', 'examen', 'proyecto'];

@Component({
  selector: 'app-hoja-calificaciones',
  templateUrl: './hoja-calificaciones.page.html',
  styleUrls: ['./hoja-calificaciones.page.scss'],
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
    IonIcon,
    IonSelect,
    IonSelectOption,
    IonSpinner
  ]
})
export class HojaCalificacionesPage implements OnInit {

  cursos: Curso[] = [];
  paralelos: Paralelo[] = [];
  materias: MateriaDisponible[] = [];
  idCursoSeleccionado: number | null = null;
  idParaleloSeleccionado: number | null = null;
  idAsignaturaSeleccionada: number | null = null;
  parcialSeleccionado: '1' | '2' | '3' = '1';

  cargandoSelectores = false;
  cargandoHoja = false;
  error = '';

  esAdmin = false;

  get soloLectura(): boolean {
    return this.esAdmin;
  }
  procesandoCierre = false;

  private celdasGuardadas = new Map<string, number>();

  hoja: HojaCalificaciones | null = null;

  readonly ORDEN_TIPOS = ORDEN_TIPOS;
  readonly ETIQUETAS_TIPO = ETIQUETAS_TIPO;

  constructor(
    private calificacionesService: CalificacionesService,
    private estudiantesService: EstudiantesService,
    private authService: AuthService,
    private route: ActivatedRoute,
    private toastCtrl: ToastController,
    private alertCtrl: AlertController,
    private modalCtrl: ModalController
  ) {
    addIcons({
      'add-circle-outline': addCircleOutline,
      'lock-closed-outline': lockClosedOutline,
      'lock-open-outline': lockOpenOutline,
      'cloud-upload-outline': cloudUploadOutline,
      'people-outline': peopleOutline,
      'stats-chart-outline': statsChartOutline,
      'alert-circle-outline': alertCircleOutline,
      'document-text-outline': documentTextOutline,
      'information-circle-outline': informationCircleOutline
    });
  }

  ngOnInit() {
    this.esAdmin = this.authService.obtenerRol() === 'administrador';

    this.cargarCursos();

    const params = this.route.snapshot.queryParamMap;
    const idCurso = Number(params.get('id_curso'));
    const idParalelo = Number(params.get('id_paralelo'));
    const idAsignatura = Number(params.get('id_asignatura'));
    const parcial = params.get('parcial');

    if (idCurso && idParalelo && idAsignatura) {
      this.idCursoSeleccionado = idCurso;
      this.idParaleloSeleccionado = idParalelo;
      this.idAsignaturaSeleccionada = idAsignatura;
      this.parcialSeleccionado = (parcial === '2' || parcial === '3') ? parcial : '1';

      this.estudiantesService.obtenerParalelosPorCurso(idCurso).subscribe({
        next: (paralelos) => {
          this.paralelos = paralelos;
          this.intentarCargarHoja();
        },
        error: () => { }
      });
    }

    this.cargarMaterias();
  }

  private cargarCursos() {
    this.cargandoSelectores = true;
    this.estudiantesService.obtenerCursos().subscribe({
      next: (cursos) => { this.cursos = cursos; this.cargandoSelectores = false; },
      error: () => { this.cargandoSelectores = false; }
    });
  }

  private cargarMaterias() {
    this.calificacionesService.obtenerMateriasDisponibles(this.idCursoSeleccionado, this.idParaleloSeleccionado).subscribe({
      next: (materias) => {
        this.materias = materias;
        if (this.idAsignaturaSeleccionada && !materias.some(m => m.id_asignatura === this.idAsignaturaSeleccionada)) {
          this.idAsignaturaSeleccionada = null;
          this.hoja = null;
        }
      },
      error: () => { }
    });
  }

  onCambioParalelo() {
    this.cargarMaterias();
    this.intentarCargarHoja();
  }

  onCambioCurso() {
    this.idParaleloSeleccionado = null;
    this.paralelos = [];
    this.hoja = null;
    this.cargarMaterias();
    if (!this.idCursoSeleccionado) return;

    this.estudiantesService.obtenerParalelosPorCurso(this.idCursoSeleccionado).subscribe({
      next: (paralelos) => { this.paralelos = paralelos; },
      error: () => { }
    });
  }

  intentarCargarHoja() {
    this.hoja = null;
    this.error = '';

    if (!this.idCursoSeleccionado || !this.idParaleloSeleccionado || !this.idAsignaturaSeleccionada || !this.parcialSeleccionado) {
      return;
    }

    this.cargandoHoja = true;
    this.calificacionesService.obtenerHoja(
      this.idAsignaturaSeleccionada, this.idCursoSeleccionado, this.idParaleloSeleccionado, this.parcialSeleccionado
    ).subscribe({
      next: (hoja) => {
        this.hoja = hoja;
        this.celdasGuardadas.clear();
        for (const f of hoja.filas) {
          for (const clave of Object.keys(f.valores)) {
            this.celdasGuardadas.set(`${f.id_estudiante}|${clave}`, Number(f.valores[clave]));
          }
        }
        this.cargandoHoja = false;
      },
      error: (err) => {
        console.error('Error al cargar la hoja:', err);
        this.error = err?.error?.message || 'No se pudo cargar la hoja de calificaciones.';
        this.cargandoHoja = false;
      }
    });
  }

  columnasDe(tipo: TipoActividad): ColumnaActividad[] {
    if (!this.hoja) return [];
    return this.hoja.columnas.filter(c => c.tipo === tipo);
  }

  puedeAgregarColumna(tipo: TipoActividad): boolean {
    if (tipo === 'examen' || tipo === 'proyecto') {
      return this.columnasDe(tipo).length === 0;
    }
    if (tipo === 'refuerzo') {
      return this.columnasDe(tipo).length < 2;
    }
    return true;
  }

  etiquetaPeso(tipo: TipoActividad): string {
    if (!this.hoja) return '';
    if (tipo === 'examen') return Math.round(this.hoja.pesos.examen * 100) + '%';
    if (tipo === 'proyecto') return Math.round(this.hoja.pesos.proyecto * 100) + '%';
    return 'aporte';
  }

  siguienteNumero(tipo: TipoActividad): number {
    const existentes = this.columnasDe(tipo).map(c => c.numero_item);
    return existentes.length ? Math.max(...existentes) + 1 : 1;
  }

  agregarColumna(tipo: TipoActividad) {
    if (this.soloLectura || !this.hoja || !this.puedeAgregarColumna(tipo)) return;

    const numero = this.siguienteNumero(tipo);
    const clave = `${tipo}_${numero}`;

    this.hoja.columnas.push({ clave, tipo, numero_item: numero });
  }

  async guardarCelda(fila: HojaCalificaciones['filas'][number], columna: ColumnaActividad) {
    if (this.soloLectura) return;
    const valor = fila.valores[columna.clave];
    const claveCelda = `${fila.id_estudiante}|${columna.clave}`;

    if (valor === null || valor === undefined || (valor as unknown as string) === '') {
      if (this.celdasGuardadas.has(claveCelda)) {
        this.borrarCelda(fila, columna, claveCelda);
      }
      return;
    }

    const notaNum = Number(valor);
    if (Number.isNaN(notaNum) || notaNum < 0 || notaNum > 10) {
      const anterior = this.celdasGuardadas.get(claveCelda);
      if (anterior === undefined) delete fila.valores[columna.clave];
      else fila.valores[columna.clave] = anterior;
      const toast = await this.toastCtrl.create({
        message: 'La nota debe ser un número entre 0 y 10.',
        duration: 2500,
        color: 'danger'
      });
      await toast.present();
      return;
    }

    this.calificacionesService.guardarCelda(
      fila.id_estudiante, this.idAsignaturaSeleccionada!, this.idCursoSeleccionado!, this.idParaleloSeleccionado!,
      this.parcialSeleccionado, columna.tipo, columna.numero_item, notaNum
    ).subscribe({
      next: (resp) => {
        fila.nota_final = resp.nota_final;
        this.celdasGuardadas.set(claveCelda, notaNum);
      },
      error: async (err) => {
        const toast = await this.toastCtrl.create({
          message: err?.error?.message || 'No se pudo guardar la nota.',
          duration: 3000,
          color: 'danger'
        });
        await toast.present();
      }
    });
  }

  private borrarCelda(fila: HojaCalificaciones['filas'][number], columna: ColumnaActividad, claveCelda: string) {
    this.calificacionesService.eliminarCelda(
      fila.id_estudiante, this.idAsignaturaSeleccionada!, this.idCursoSeleccionado!, this.idParaleloSeleccionado!,
      this.parcialSeleccionado, columna.tipo, columna.numero_item
    ).subscribe({
      next: (resp) => {
        fila.nota_final = resp.nota_final;
        this.celdasGuardadas.delete(claveCelda);
        delete fila.valores[columna.clave];
      },
      error: (err) => this.avisar(err?.error?.message || 'No se pudo borrar la nota.')
    });
  }

  letraComportamiento(valor: number | null | undefined): string {
    const n = Number(valor);
    return Number.isInteger(n) && n >= 1 && n <= 5 ? ['E', 'D', 'C', 'B', 'A'][n - 1] : '';
  }

  async guardarComportamiento(fila: HojaCalificaciones['filas'][number]) {
    if (this.soloLectura) return;
    const valor = fila.comportamiento;
    if (valor !== null && valor !== undefined && (valor < 1 || valor > 5)) {
      const toast = await this.toastCtrl.create({
        message: 'El comportamiento debe ser un número entero entre 1 y 5.',
        duration: 2500,
        color: 'danger'
      });
      await toast.present();
      return;
    }

    this.calificacionesService.guardarComportamientoHoja(
      fila.id_estudiante, this.idAsignaturaSeleccionada!, this.idCursoSeleccionado!, this.idParaleloSeleccionado!,
      this.parcialSeleccionado, valor ?? null
    ).subscribe({
      error: async (err) => {
        if (err?.status === 409) {
          fila.comportamiento = null;
        }
        const toast = await this.toastCtrl.create({
          message: err?.error?.message || 'No se pudo guardar el comportamiento.',
          duration: 3000,
          color: 'danger'
        });
        await toast.present();
      }
    });
  }

  get totalEstudiantes(): number { return this.hoja?.filas.length ?? 0; }

  private get notasFinales(): number[] {
    return (this.hoja?.filas ?? [])
      .map(f => f.nota_final)
      .filter((n): n is number => n !== null && n !== undefined && !isNaN(Number(n)))
      .map(Number);
  }

  get promedioCurso(): string {
    const n = this.notasFinales;
    return n.length ? (n.reduce((a, b) => a + b, 0) / n.length).toFixed(2) : '—';
  }

  get bajoSiete(): number { return this.notasFinales.filter(n => n < 7).length; }

  get nombreCurso(): string { return this.cursos.find(c => c.id_curso === this.idCursoSeleccionado)?.nombre_curso || ''; }
  get nombreParalelo(): string { return this.paralelos.find(p => p.id_paralelo === this.idParaleloSeleccionado)?.nombre_paralelo || ''; }
  get nombreMateria(): string { return this.materias.find(m => m.id_asignatura === this.idAsignaturaSeleccionada)?.nombre_asignatura || ''; }

  get subtitulo(): string {
    if (this.nombreCurso && this.nombreParalelo && this.nombreMateria) {
      return `${this.nombreCurso} · Paralelo ${this.nombreParalelo} · ${this.nombreMateria} · Trimestre ${this.parcialSeleccionado}`;
    }
    return 'Elige curso, paralelo y materia para abrir la hoja del trimestre.';
  }

  elegirParcial(p: '1' | '2' | '3') {
    if (this.parcialSeleccionado === p) return;
    this.parcialSeleccionado = p;
    this.intentarCargarHoja();
  }

  esBaja(valor: unknown): boolean {
    if (valor === null || valor === undefined || valor === '') return false;
    const n = Number(valor);
    return !isNaN(n) && n < 7;
  }

  claseNota(n: number | null | undefined): string {
    if (n === null || n === undefined) return 'final--sin';
    return Number(n) < 7 ? 'final--baja' : 'final--ok';
  }

  get hayNotasSinActividades(): boolean {
    return !!this.hoja
      && this.hoja.columnas.length === 0
      && this.hoja.filas.some(f => (f.nota_final ?? 0) > 0);
  }

  private async avisar(mensaje: string, color: 'success' | 'danger' = 'danger') {
    const toast = await this.toastCtrl.create({ message: mensaje, duration: 3000, color });
    await toast.present();
  }

  async cerrarPeriodo() {
    if (this.soloLectura || !this.hoja || this.hoja.periodo.cerrado) return;

    const generaPrediccion = this.parcialSeleccionado === '1' || this.parcialSeleccionado === '2';
    const alert = await this.alertCtrl.create({
      cssClass: 'alerta-cierre',
      header: `Cerrar el trimestre ${this.parcialSeleccionado}`,
      subHeader: `${this.nombreMateria} · ${this.nombreCurso} ${this.nombreParalelo}`,
      message: 'Después de cerrarlo ya no se podrán modificar las calificaciones: solo un administrador puede reabrirlo.'
        + (generaPrediccion ? '\n\nCuando todas las materias del paralelo estén cerradas, el sistema calculará solo el riesgo de cada estudiante.' : ''),
      buttons: [
        { text: 'Cancelar', role: 'cancel', cssClass: 'alerta-cierre__cancelar' },
        { text: 'Cerrar trimestre', role: 'confirm', cssClass: 'alerta-cierre__confirmar', handler: () => this.ejecutarCierre(true) }
      ]
    });
    await alert.present();
  }

  async reabrirPeriodo() {
    if (!this.hoja || !this.hoja.periodo.cerrado || !this.esAdmin) return;
    const alert = await this.alertCtrl.create({
      cssClass: 'alerta-cierre',
      header: `Reabrir el trimestre ${this.parcialSeleccionado}`,
      subHeader: `${this.nombreMateria} · ${this.nombreCurso} ${this.nombreParalelo}`,
      message: 'El docente podrá volver a modificar las calificaciones de este trimestre. Cuando termine, deberá cerrarlo otra vez para que se actualice la predicción de riesgo.',
      buttons: [
        { text: 'Cancelar', role: 'cancel', cssClass: 'alerta-cierre__cancelar' },
        { text: 'Reabrir trimestre', role: 'confirm', cssClass: 'alerta-cierre__confirmar', handler: () => this.ejecutarCierre(false) }
      ]
    });
    await alert.present();
  }

  private ejecutarCierre(cerrar: boolean) {
    this.procesandoCierre = true;

    const llamada = cerrar
      ? this.calificacionesService.cerrarPeriodo(
          this.idAsignaturaSeleccionada!, this.idCursoSeleccionado!, this.idParaleloSeleccionado!, this.parcialSeleccionado)
      : this.calificacionesService.reabrirPeriodo(
          this.idAsignaturaSeleccionada!, this.idCursoSeleccionado!, this.idParaleloSeleccionado!, this.parcialSeleccionado);

    llamada.subscribe({
      next: () => {
        this.procesandoCierre = false;
        this.avisar(cerrar ? 'Trimestre cerrado.' : 'Trimestre reabierto: el docente ya puede modificar las notas.', 'success');
        this.intentarCargarHoja();
      },
      error: (err) => {
        this.procesandoCierre = false;
        this.avisar(err?.error?.message || 'No se pudo completar la operación.');
      }
    });
  }

  async abrirCargaMasiva() {
    if (this.soloLectura || !this.hoja || this.hoja.periodo.cerrado) return;

    const modal = await this.modalCtrl.create({
      component: CargaMasivaCalificacionesComponent,
      cssClass: 'modal-asistente',
      componentProps: {
        idCurso: this.idCursoSeleccionado,
        idParalelo: this.idParaleloSeleccionado,
        idAsignatura: this.idAsignaturaSeleccionada,
        parcial: this.parcialSeleccionado
      }
    });

    await modal.present();
    const { data } = await modal.onWillDismiss();

    if (data?.guardado) {
      this.intentarCargarHoja();
    }
  }

}