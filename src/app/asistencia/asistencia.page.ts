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
  IonRadioGroup,
  IonRadio,
  IonSpinner,
  IonText,
  ToastController
} from '@ionic/angular/standalone';
import { Router } from '@angular/router';
import { AsistenciaService, MateriaDisponible, EstudianteRoster } from '../servicios/asistencia';
import { EstudiantesService, Curso, Paralelo } from '../servicios/estudiantes';
import { addIcons } from 'ionicons';
import { arrowBackOutline, saveOutline, statsChartOutline } from 'ionicons/icons';

@Component({
  selector: 'app-asistencia',
  templateUrl: './asistencia.page.html',
  styleUrls: ['./asistencia.page.scss'],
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
    IonRadioGroup,
    IonRadio,
    IonSpinner,
    IonText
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
  fecha: string = new Date().toISOString().substring(0, 10);

  cargandoCatalogos = false;
  cargandoRoster = false;
  guardando = false;
  error = '';

  constructor(
    private asistenciaService: AsistenciaService,
    private estudiantesService: EstudiantesService,
    private router: Router,
    private toastCtrl: ToastController
  ) {
    addIcons({ arrowBackOutline, saveOutline, statsChartOutline });
  }

  ngOnInit() {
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

    this.asistenciaService.obtenerMateriasDisponibles().subscribe({
      next: (resp) => this.materias = resp,
      error: (err) => console.error('Error al cargar materias:', err)
    });
  }

  onCursoChange() {
    this.idParalelo = null;
    this.paralelos = [];
    this.roster = [];

    if (!this.idCurso) return;

    this.estudiantesService.obtenerParalelosPorCurso(this.idCurso).subscribe({
      next: (resp) => this.paralelos = resp,
      error: (err) => console.error('Error al cargar paralelos:', err)
    });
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
        // Por defecto, si no hay registro previo, se marca "asistió"
        this.roster = resp.map(e => ({
          ...e,
          estado: e.estado || 'asistió'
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
      estado: e.estado as 'asistió' | 'faltó' | 'justificado'
    }));

    this.asistenciaService.registrarAsistencia(this.idAsignatura!, this.fecha, registros).subscribe({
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

  irReporte() {
    this.router.navigate(['/reporte-asistencia']);
  }

  volver() {
    window.history.back();
  }

}