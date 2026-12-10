import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import {
  IonContent,
  IonHeader,
  IonTitle,
  IonToolbar,
  IonIcon,
  IonButtons,
  ModalController,
  AlertController,
  ToastController,
  IonMenuButton} from '@ionic/angular/standalone';
import { Router } from '@angular/router';
import { AuthService } from '../servicios/auth';
import { EstudiantesService, Estudiante, Curso } from '../servicios/estudiantes';
import { FormularioEstudianteComponent } from './formulario-estudiante/formulario-estudiante.component';
import { addIcons } from 'ionicons';
import {
  addOutline, createOutline, trashOutline, logOutOutline, schoolOutline, searchOutline,
  mailOutline, callOutline, powerOutline, alertCircleOutline, peopleOutline
} from 'ionicons/icons';

import { CampanaNotificacionesComponent } from '../componentes/campana-notificaciones/campana-notificaciones.component';
type EstudianteLista = Estudiante & { nombre_curso?: string; nombre_paralelo?: string };

@Component({
  selector: 'app-estudiantes',
  templateUrl: './estudiantes.page.html',
  styleUrls: ['./estudiantes.page.scss'],
  standalone: true,
  imports: [CampanaNotificacionesComponent, IonMenuButton,
    CommonModule,
    FormsModule,
    IonContent,
    IonHeader,
    IonTitle,
    IonToolbar,
    IonIcon,
    IonButtons,
  ]
})
export class EstudiantesPage implements OnInit {

  todos: EstudianteLista[] = [];
  estudiantes: EstudianteLista[] = [];
  cursos: Curso[] = [];

  filtroEstado = '';
  filtroCurso = 0;
  busqueda = '';

  cargando = false;
  error = '';

  totalActivos = 0;
  totalInactivos = 0;
  porCurso: Record<number, number> = {};

  constructor(
    private estudiantesService: EstudiantesService,
    private authService: AuthService,
    private router: Router,
    private modalCtrl: ModalController,
    private alertCtrl: AlertController,
    private toastCtrl: ToastController
  ) {
    addIcons({
      'add-outline': addOutline,
      'create-outline': createOutline,
      'trash-outline': trashOutline,
      'log-out-outline': logOutOutline,
      'school-outline': schoolOutline,
      'search-outline': searchOutline,
      'mail-outline': mailOutline,
      'call-outline': callOutline,
      'power-outline': powerOutline,
      'alert-circle-outline': alertCircleOutline,
      'people-outline': peopleOutline
    });
  }

  ngOnInit() {
    this.cargarCursos();
    this.cargarEstudiantes();
  }

  cargarCursos() {
    this.estudiantesService.obtenerCursos().subscribe({
      next: (cursos) => { this.cursos = cursos; },
      error: (err) => console.error('Error al cargar cursos:', err)
    });
  }

  cargarEstudiantes() {
    this.cargando = true;
    this.error = '';

    this.estudiantesService.obtenerEstudiantes(1, 1000).subscribe({
      next: (respuesta: any) => {
        this.todos = (respuesta.data || respuesta) as EstudianteLista[];
        this.recontar();
        this.aplicarFiltros();
        this.cargando = false;
      },
      error: (err) => {
        this.error = err.error?.message || 'Error al cargar estudiantes';
        this.cargando = false;
        console.error(err);
      }
    });
  }

  private recontar() {
    this.totalActivos = this.todos.filter(e => e.estado === 'activo').length;
    this.totalInactivos = this.todos.length - this.totalActivos;
    this.porCurso = {};
    for (const e of this.todos) {
      const id = Number(e.id_curso);
      this.porCurso[id] = (this.porCurso[id] || 0) + 1;
    }
  }

  private normalizar(t: string): string {
    return (t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  }

  aplicarFiltros() {
    const q = this.normalizar(this.busqueda.trim());
    const idCurso = Number(this.filtroCurso);

    this.estudiantes = this.todos.filter(e =>
      (!this.filtroEstado || e.estado === this.filtroEstado) &&
      (idCurso <= 0 || Number(e.id_curso) === idCurso) &&
      (!q || this.normalizar(`${e.nombres} ${e.apellidos} ${e.cedula} ${e.correo || ''}`).includes(q))
    );
  }

  filtrar() {
    this.aplicarFiltros();
  }

  limpiarFiltros() {
    this.filtroEstado = '';
    this.filtroCurso = 0;
    this.busqueda = '';
    this.aplicarFiltros();
  }

  get hayFiltros(): boolean {
    return !!(this.filtroEstado || Number(this.filtroCurso) > 0 || this.busqueda.trim());
  }

  iniciales(e: EstudianteLista): string {
    return ((e.apellidos?.trim()?.[0] || '') + (e.nombres?.trim()?.[0] || '')).toUpperCase() || '?';
  }

  porId(_: number, e: EstudianteLista) { return e.id_estudiante; }

  async abrirFormulario(estudiante?: Estudiante) {
    const modal = await this.modalCtrl.create({
      component: FormularioEstudianteComponent,
      cssClass: 'modal-asistente',
      componentProps: {
        estudiante: estudiante || null,
        cursos: this.cursos
      }
    });

    await modal.present();

    const { data } = await modal.onWillDismiss();
    if (data?.guardado) {
      this.cargarEstudiantes();
      await this.avisar(estudiante ? 'Matrícula actualizada.' : 'Estudiante matriculado correctamente.', 'success');
    }
  }

  private async avisar(message: string, color: 'success' | 'danger' | 'warning') {
    const toast = await this.toastCtrl.create({ message, duration: color === 'success' ? 1800 : 3500, color });
    await toast.present();
  }

  async eliminarEstudiante(estudiante: Estudiante) {
    const alert = await this.alertCtrl.create({
      header: 'Eliminar estudiante',
      message: `¿Eliminar definitivamente a ${estudiante.nombres} ${estudiante.apellidos}? Solo es posible si aún no tiene notas, asistencia ni predicciones; si las tiene, desactívalo.`,
      buttons: [
        {
          text: 'Cancelar',
          role: 'cancel'
        },
        {
          text: 'Eliminar',
          role: 'destructive',
          handler: () => {
            if (estudiante.id_estudiante) {
              this.estudiantesService
                .eliminarEstudiante(estudiante.id_estudiante)
                .subscribe({
                  next: () => {
                    this.todos = this.todos.filter(e => e.id_estudiante !== estudiante.id_estudiante);
                    this.recontar();
                    this.aplicarFiltros();
                    this.avisar('Estudiante eliminado.', 'success');
                  },
                  error: (err) => {
                    console.error('Error al eliminar:', err);
                    this.avisar(err.error?.message || 'No se pudo eliminar el estudiante.', err.status === 409 ? 'warning' : 'danger');
                  }
                });
            }
          }
        }
      ]
    });

    await alert.present();
  }

  async cambiarEstado(estudiante: EstudianteLista) {
    if (!estudiante.id_estudiante) return;

    const nuevoEstado: 'activo' | 'inactivo' = estudiante.estado === 'activo' ? 'inactivo' : 'activo';

    const alert = await this.alertCtrl.create({
      header: nuevoEstado === 'inactivo' ? 'Desactivar estudiante' : 'Activar estudiante',
      message: `¿Confirma cambiar el estado de ${estudiante.nombres} ${estudiante.apellidos} a "${nuevoEstado}"?`,
      buttons: [
        { text: 'Cancelar', role: 'cancel' },
        {
          text: 'Confirmar',
          handler: () => {
            this.estudiantesService.cambiarEstado(estudiante.id_estudiante!, nuevoEstado).subscribe({
              next: async () => {
                estudiante.estado = nuevoEstado;
                this.recontar();
                this.aplicarFiltros();
                const toast = await this.toastCtrl.create({
                  message: `Estudiante ${nuevoEstado === 'activo' ? 'activado' : 'desactivado'}.`,
                  duration: 1800,
                  color: 'success'
                });
                await toast.present();
              },
              error: async (err) => {
                console.error('Error al cambiar estado:', err);
                const toast = await this.toastCtrl.create({
                  message: err.error?.message || 'No se pudo cambiar el estado.',
                  duration: 2500,
                  color: 'danger'
                });
                await toast.present();
              }
            });
          }
        }
      ]
    });

    await alert.present();
  }

  cerrarSesion() {
    this.authService.cerrarSesion();
    this.router.navigate(['/login']);
  }

}