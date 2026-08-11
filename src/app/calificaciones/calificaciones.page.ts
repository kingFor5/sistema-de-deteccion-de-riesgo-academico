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
  IonList,
  IonSpinner,
  IonText,
  IonBadge,
  ModalController,
  AlertController,
  ToastController
} from '@ionic/angular/standalone';
import { CalificacionesService, MateriaDisponible, EstudianteNota, EstadoPeriodo } from '../servicios/calificaciones';
import { EstudiantesService, Curso, Paralelo } from '../servicios/estudiantes';
import { CargaMasivaCalificacionesComponent } from './carga-masiva-calificaciones/carga-masiva-calificaciones.component';
import { addIcons } from 'ionicons';
import {
  arrowBackOutline,
  saveOutline,
  lockClosedOutline,
  lockOpenOutline,
  cloudUploadOutline
} from 'ionicons/icons';

@Component({
  selector: 'app-calificaciones',
  templateUrl: './calificaciones.page.html',
  styleUrls: ['./calificaciones.page.scss'],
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
    IonList,
    IonSpinner,
    IonText,
    IonBadge
  ]
})
export class CalificacionesPage implements OnInit {

  cursos: Curso[] = [];
  paralelos: Paralelo[] = [];
  materias: MateriaDisponible[] = [];
  roster: EstudianteNota[] = [];
  periodo: EstadoPeriodo | null = null;

  idCurso: number | null = null;
  idParalelo: number | null = null;
  idAsignatura: number | null = null;
  parcial: string = '1';

  esAdmin = false;

  cargandoCatalogos = false;
  cargandoRoster = false;
  guardando = false;
  procesandoCierre = false;
  error = '';

  constructor(
    private calificacionesService: CalificacionesService,
    private estudiantesService: EstudiantesService,
    private modalCtrl: ModalController,
    private alertCtrl: AlertController,
    private toastCtrl: ToastController
  ) {
    addIcons({ arrowBackOutline, saveOutline, lockClosedOutline, lockOpenOutline, cloudUploadOutline });
  }

  ngOnInit() {
    const usuario = JSON.parse(localStorage.getItem('usuario') || 'null');
    this.esAdmin = (localStorage.getItem('rol') || usuario?.rol) === 'administrador';
    this.cargarCatalogos();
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

    this.calificacionesService.obtenerMateriasDisponibles().subscribe({
      next: (resp) => this.materias = resp,
      error: (err) => console.error('Error al cargar materias:', err)
    });
  }

  onCursoChange() {
    this.idParalelo = null;
    this.paralelos = [];
    this.roster = [];
    this.periodo = null;

    if (!this.idCurso) return;

    this.estudiantesService.obtenerParalelosPorCurso(this.idCurso).subscribe({
      next: (resp) => this.paralelos = resp,
      error: (err) => console.error('Error al cargar paralelos:', err)
    });
  }

  puedeConsultar(): boolean {
    return !!(this.idCurso && this.idParalelo && this.idAsignatura && this.parcial);
  }

  consultarRoster() {
    if (!this.puedeConsultar()) return;

    this.cargandoRoster = true;
    this.error = '';

    this.calificacionesService.obtenerRoster(
      this.idCurso!,
      this.idParalelo!,
      this.idAsignatura!,
      this.parcial
    ).subscribe({
      next: (resp) => {
        this.roster = resp.estudiantes;
        this.periodo = resp.periodo;
        this.cargandoRoster = false;
      },
      error: (err) => {
        console.error('Error al obtener roster:', err);
        this.error = err.error?.message || 'No se pudo cargar la lista de estudiantes.';
        this.cargandoRoster = false;
      }
    });
  }

  validarNotaInput(est: EstudianteNota) {
    if (est.nota === null || est.nota === undefined) return;
    if (est.nota < 0) est.nota = 0;
    if (est.nota > 10) est.nota = 10;
  }

  async guardarCalificaciones() {
    if (this.roster.length === 0) return;

    const registros = this.roster
      .filter(e => e.nota !== null && e.nota !== undefined && !Number.isNaN(Number(e.nota)))
      .map(e => ({ id_estudiante: e.id_estudiante, nota: Number(e.nota) }));

    if (registros.length === 0) {
      const toast = await this.toastCtrl.create({
        message: 'Ingresa al menos una nota antes de guardar.',
        duration: 2000,
        color: 'warning'
      });
      await toast.present();
      return;
    }

    this.guardando = true;

    this.calificacionesService.registrarCalificaciones(
      this.idAsignatura!,
      this.idCurso!,
      this.idParalelo!,
      this.parcial,
      registros
    ).subscribe({
      next: async () => {
        this.guardando = false;
        const toast = await this.toastCtrl.create({
          message: 'Calificaciones guardadas correctamente',
          duration: 2000,
          color: 'success'
        });
        await toast.present();
      },
      error: async (err) => {
        console.error('Error al guardar calificaciones:', err);
        this.guardando = false;
        const toast = await this.toastCtrl.create({
          message: err.error?.message || 'Error al guardar las calificaciones',
          duration: 3000,
          color: 'danger'
        });
        await toast.present();
      }
    });
  }

  async cerrarPeriodo() {
    const alert = await this.alertCtrl.create({
      header: 'Cerrar periodo',
      message: `¿Confirma cerrar el parcial ${this.parcial} de esta materia para este curso/paralelo? Ya no se podrán modificar calificaciones hasta que un administrador lo reabra.`,
      buttons: [
        { text: 'Cancelar', role: 'cancel' },
        {
          text: 'Cerrar periodo',
          role: 'destructive',
          handler: () => {
            this.procesandoCierre = true;
            this.calificacionesService.cerrarPeriodo(
              this.idAsignatura!, this.idCurso!, this.idParalelo!, this.parcial
            ).subscribe({
              next: () => {
                this.procesandoCierre = false;
                this.consultarRoster();
              },
              error: (err) => {
                console.error('Error al cerrar periodo:', err);
                this.procesandoCierre = false;
              }
            });
          }
        }
      ]
    });

    await alert.present();
  }

  async reabrirPeriodo() {
    this.procesandoCierre = true;
    this.calificacionesService.reabrirPeriodo(
      this.idAsignatura!, this.idCurso!, this.idParalelo!, this.parcial
    ).subscribe({
      next: () => {
        this.procesandoCierre = false;
        this.consultarRoster();
      },
      error: (err) => {
        console.error('Error al reabrir periodo:', err);
        this.procesandoCierre = false;
      }
    });
  }

  async abrirCargaMasiva() {
    if (!this.puedeConsultar()) return;

    const modal = await this.modalCtrl.create({
      component: CargaMasivaCalificacionesComponent,
      componentProps: {
        idCurso: this.idCurso,
        idParalelo: this.idParalelo,
        idAsignatura: this.idAsignatura,
        parcial: this.parcial
      }
    });

    await modal.present();
    const { data } = await modal.onWillDismiss();

    if (data?.guardado) {
      this.consultarRoster();
    }
  }

  volver() {
    window.history.back();
  }

}