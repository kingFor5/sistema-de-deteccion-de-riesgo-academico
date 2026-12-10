import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { forkJoin } from 'rxjs';
import {
  IonHeader,
  IonToolbar,
  IonTitle,
  IonButtons,
  IonMenuButton,
  IonButton,
  IonIcon,
  IonContent,
  IonSearchbar,
  IonGrid,
  IonRow,
  IonCol,
  IonCard,
  IonCardHeader,
  IonCardTitle,
  IonCardContent,
  IonChip,
  IonBadge,
  IonSpinner,
  IonModal,
  IonInput,
  IonSelect,
  IonSelectOption,
  ToastController
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import {
  schoolOutline,
  peopleOutline,
  layersOutline,
  lockClosedOutline,
  lockOpenOutline,
  eyeOutline,
  settingsOutline,
  addOutline,
  closeOutline,
  personOutline,
  sunnyOutline,
  moonOutline,
  bookOutline
} from 'ionicons/icons';
import { CursosAdminService, CursoResumen, ParaleloDetalle } from '../servicios/cursos-admin';
import { DocentesService, Docente } from '../servicios/docentes';


import { CampanaNotificacionesComponent } from '../componentes/campana-notificaciones/campana-notificaciones.component';

@Component({
  selector: 'app-cursos',
  templateUrl: './cursos.page.html',
  styleUrls: ['./cursos.page.scss'],
  standalone: true,
  imports: [CampanaNotificacionesComponent, 
    CommonModule,
    FormsModule,
    IonHeader,
    IonToolbar,
    IonTitle,
    IonButtons,
    IonMenuButton,
    IonButton,
    IonIcon,
    IonContent,
    IonSearchbar,
    IonGrid,
    IonRow,
    IonCol,
    IonCard,
    IonCardHeader,
    IonCardTitle,
    IonCardContent,
    IonChip,
    IonBadge,
    IonSpinner,
    IonModal,
    IonInput,
    IonSelect,
    IonSelectOption
  ]
})
export class CursosPage implements OnInit {

  cursos: CursoResumen[] = [];
  cargando = false;
  textoBusqueda = '';

  cursoExpandidoId: number | null = null;
  // Paralelos de la tarjeta abierta con «Ver paralelos».
  detalleParalelos: ParaleloDetalle[] = [];
  cargandoDetalle = false;
  // Paralelos del modal «Gestionar»: lista aparte para no reemplazar la de la tarjeta abierta.
  paralelosGestion: ParaleloDetalle[] = [];
  cargandoGestion = false;

  mostrarModalGestion = false;
  cursoEnGestion: CursoResumen | null = null;
  nombreNuevoParalelo = '';
  creandoParalelo = false;
  docentesDisponibles: Docente[] = [];
  paraleloSeleccionadoParaTutor: number | null = null;
  tutorSeleccionado: number | null = null;
  guardandoTutor = false;
  cambiandoJornada = false;

  constructor(
    private cursosAdminService: CursosAdminService,
    private docentesService: DocentesService,
    private router: Router,
    private route: ActivatedRoute,
    private toastCtrl: ToastController
  ) {
    addIcons({
      'school-outline': schoolOutline,
      'people-outline': peopleOutline,
      'layers-outline': layersOutline,
      'lock-closed-outline': lockClosedOutline,
      'lock-open-outline': lockOpenOutline,
      'eye-outline': eyeOutline,
      'settings-outline': settingsOutline,
      'add-outline': addOutline,
      'close-outline': closeOutline,
      'person-outline': personOutline,
      'sunny-outline': sunnyOutline,
      'moon-outline': moonOutline,
      'book-outline': bookOutline
    });
  }

  private accionInicial: string | null = null;

  ngOnInit() {
    this.accionInicial = this.route.snapshot.queryParamMap.get('accion');
    this.cargarResumen();
  }

  private abrirTutorPendiente() {
    this.router.navigate([], { queryParams: { accion: null }, queryParamsHandling: 'merge', replaceUrl: true });
    if (!this.cursos.length) return;

    forkJoin(this.cursos.map(c => this.cursosAdminService.obtenerDetalleAdmin(c.id_curso))).subscribe({
      next: (detalles) => {
        for (let i = 0; i < detalles.length; i++) {
          const sinTutor = detalles[i].find(p => !p.tutor);
          if (sinTutor) {
            this.abrirGestion(this.cursos[i]);
            this.seleccionarParaleloParaTutor(sinTutor.id_paralelo, null);
            return;
          }
        }
      },
      error: (err) => console.error('No se pudo buscar el paralelo sin tutor:', err)
    });
  }

  cargarResumen() {
    this.cargando = true;
    this.cursosAdminService.obtenerResumenAdmin().subscribe({
      next: (resp) => {
        this.cursos = resp;
        this.cargando = false;
        if (this.accionInicial === 'tutor') {
          this.accionInicial = null;
          this.abrirTutorPendiente();
        }
      },
      error: (err) => {
        console.error('Error al cargar el resumen de cursos:', err);
        this.cargando = false;
      }
    });
  }

  get totalParalelos(): number { return this.cursos.reduce((a, c) => a + c.total_paralelos, 0); }
  get totalEstudiantes(): number { return this.cursos.reduce((a, c) => a + c.total_estudiantes, 0); }
  get totalCerrados(): number { return this.cursos.reduce((a, c) => a + c.periodos_cerrados, 0); }
  get totalPeriodos(): number { return this.cursos.reduce((a, c) => a + c.periodos_totales, 0); }

  get cursosFiltrados(): CursoResumen[] {
    const texto = this.textoBusqueda.trim().toLowerCase();
    if (!texto) return this.cursos;
    return this.cursos.filter(c =>
      c.nombre_curso.toLowerCase().includes(texto) ||
      c.seccion.toLowerCase().includes(texto) ||
      c.nivel.toLowerCase().includes(texto)
    );
  }

  claseEstadoPeriodo(curso: CursoResumen): string {
    if (curso.periodos_totales === 0) return 'periodo-sin-datos';
    if (curso.periodos_cerrados === 0) return 'periodo-abierto';
    if (curso.periodos_cerrados === curso.periodos_totales) return 'periodo-cerrado';
    return 'periodo-parcial';
  }

  etiquetaEstadoPeriodo(curso: CursoResumen): string {
    if (curso.periodos_totales === 0) return 'Sin materias asignadas';
    if (curso.periodos_cerrados === 0) return 'Todo abierto';
    if (curso.periodos_cerrados === curso.periodos_totales) return 'Todo cerrado';
    return `${curso.periodos_cerrados} de ${curso.periodos_totales} cerrados`;
  }

  toggleDetalle(curso: CursoResumen) {
    if (this.cursoExpandidoId === curso.id_curso) {
      this.cursoExpandidoId = null;
      this.detalleParalelos = [];
      return;
    }

    this.cursoExpandidoId = curso.id_curso;
    this.detalleParalelos = [];
    this.cargarDetalle(curso.id_curso);
  }

  // Carga los paralelos de un curso para la tarjeta o para el modal de gestión.
  // Si mientras tanto se abrió otro curso, la respuesta se descarta.
  private cargarDetalle(idCurso: number, paraGestion = false) {
    const vigente = () => paraGestion ? this.cursoEnGestion?.id_curso === idCurso : this.cursoExpandidoId === idCurso;
    if (paraGestion) this.cargandoGestion = true; else this.cargandoDetalle = true;
    this.cursosAdminService.obtenerDetalleAdmin(idCurso).subscribe({
      next: (resp) => {
        if (!vigente()) return;
        if (paraGestion) { this.paralelosGestion = resp; this.cargandoGestion = false; }
        else { this.detalleParalelos = resp; this.cargandoDetalle = false; }
      },
      error: (err) => {
        console.error('Error al cargar el detalle del curso:', err);
        if (!vigente()) return;
        if (paraGestion) this.cargandoGestion = false; else this.cargandoDetalle = false;
      }
    });
  }

  textoCierres(cerrados: number[] | undefined): string {
    const lista = cerrados || [];
    if (lista.length === 0) return 'Ningún trimestre cerrado';
    if (lista.length === 3) return 'Los tres trimestres están cerrados';
    return `Cerrados: ${lista.map(t => `T${t}`).join(', ')}`;
  }

  auditarMateria(idCurso: number, idParalelo: number, idAsignatura: number) {
    this.router.navigate(['/hoja-calificaciones'], {
      queryParams: { id_curso: idCurso, id_paralelo: idParalelo, id_asignatura: idAsignatura, parcial: '1' }
    });
  }

  abrirGestion(curso: CursoResumen) {
    this.cursoEnGestion = curso;
    this.nombreNuevoParalelo = '';
    this.paraleloSeleccionadoParaTutor = null;
    this.tutorSeleccionado = null;
    this.mostrarModalGestion = true;

    this.cargarDetalle(curso.id_curso, true);

    this.docentesService.obtenerDocentes({ estado: 'activo' }).subscribe({
      next: (resp) => this.docentesDisponibles = resp,
      error: (err) => console.error('Error al cargar docentes:', err)
    });
  }

  cerrarGestion() {
    const idCurso = this.cursoEnGestion?.id_curso;
    this.mostrarModalGestion = false;
    this.cursoEnGestion = null;
    this.paralelosGestion = [];
    // Si la tarjeta de ese mismo curso está abierta, se recarga por si cambiaron paralelos o tutores.
    if (idCurso && this.cursoExpandidoId === idCurso) this.cargarDetalle(idCurso);
  }

  async crearParalelo() {
    if (!this.cursoEnGestion || !this.nombreNuevoParalelo.trim()) return;

    this.creandoParalelo = true;
    this.cursosAdminService.crearParalelo(this.cursoEnGestion.id_curso, this.nombreNuevoParalelo).subscribe({
      next: async () => {
        this.creandoParalelo = false;
        this.nombreNuevoParalelo = '';
        await this.mostrarToast('Paralelo creado correctamente', 'success');
        this.cargarResumen();
        if (this.cursoEnGestion) this.abrirGestion(this.cursoEnGestion);
      },
      error: async (err) => {
        this.creandoParalelo = false;
        await this.mostrarToast(err.error?.message || 'Error al crear el paralelo', 'danger');
      }
    });
  }

  async cambiarJornada(seccion: 'Matutina' | 'Vespertina') {
    if (!this.cursoEnGestion || this.cursoEnGestion.seccion === seccion) return;

    this.cambiandoJornada = true;
    this.cursosAdminService.actualizarJornada(this.cursoEnGestion.id_curso, seccion).subscribe({
      next: async () => {
        this.cambiandoJornada = false;
        if (this.cursoEnGestion) this.cursoEnGestion.seccion = seccion;
        await this.mostrarToast('Jornada actualizada', 'success');
        this.cargarResumen();
      },
      error: async (err) => {
        this.cambiandoJornada = false;
        await this.mostrarToast(err.error?.message || 'Error al actualizar la jornada', 'danger');
      }
    });
  }

  seleccionarParaleloParaTutor(idParalelo: number, idTutorActual: number | null) {
    this.paraleloSeleccionadoParaTutor = idParalelo;
    this.tutorSeleccionado = idTutorActual;
  }

  async guardarTutor() {
    if (!this.paraleloSeleccionadoParaTutor) return;

    this.guardandoTutor = true;
    this.cursosAdminService.asignarTutor(this.paraleloSeleccionadoParaTutor, this.tutorSeleccionado).subscribe({
      next: async () => {
        this.guardandoTutor = false;
        await this.mostrarToast('Tutor asignado correctamente', 'success');
        if (this.cursoEnGestion) this.abrirGestion(this.cursoEnGestion);
      },
      error: async (err) => {
        this.guardandoTutor = false;
        await this.mostrarToast(err.error?.message || 'Error al asignar el tutor', 'danger');
      }
    });
  }

  private async mostrarToast(mensaje: string, color: 'success' | 'danger') {
    const toast = await this.toastCtrl.create({ message: mensaje, duration: 2200, color });
    await toast.present();
  }
}