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
  IonBadge
} from '@ionic/angular/standalone';
import { Router } from '@angular/router';
import { AsistenciaService, MateriaDisponible, IndicadorCurso } from '../servicios/asistencia';
import { EstudiantesService, Curso, Paralelo } from '../servicios/estudiantes';
import { addIcons } from 'ionicons';
import { arrowBackOutline, downloadOutline, searchOutline } from 'ionicons/icons';

@Component({
  selector: 'app-reporte-asistencia',
  templateUrl: './reporte-asistencia.page.html',
  styleUrls: ['./reporte-asistencia.page.scss'],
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
    IonBadge
  ]
})
export class ReporteAsistenciaPage implements OnInit {

  cursos: Curso[] = [];
  paralelos: Paralelo[] = [];
  materias: MateriaDisponible[] = [];

  idCurso: number | null = null;
  idParalelo: number | null = null;
  idAsignatura: number | null = null;
  fechaInicio: string = '';
  fechaFin: string = '';

  indicador: IndicadorCurso | null = null;

  cargandoCatalogos = false;
  cargandoIndicador = false;
  exportando = false;
  error = '';

  constructor(
    private asistenciaService: AsistenciaService,
    private estudiantesService: EstudiantesService,
    private router: Router
  ) {
    addIcons({ arrowBackOutline, downloadOutline, searchOutline });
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
    this.indicador = null;

    if (!this.idCurso) return;

    this.estudiantesService.obtenerParalelosPorCurso(this.idCurso).subscribe({
      next: (resp) => this.paralelos = resp,
      error: (err) => console.error('Error al cargar paralelos:', err)
    });
  }

  puedeConsultar(): boolean {
    return !!(this.idCurso && this.idParalelo);
  }

  consultarIndicador() {
    if (!this.puedeConsultar()) return;

    this.cargandoIndicador = true;
    this.error = '';

    this.asistenciaService.obtenerIndicadorCurso(this.idCurso!, this.idParalelo!, {
      fecha_inicio: this.fechaInicio || undefined,
      fecha_fin: this.fechaFin || undefined,
      id_asignatura: this.idAsignatura || undefined
    }).subscribe({
      next: (resp) => {
        this.indicador = resp;
        this.cargandoIndicador = false;
      },
      error: (err) => {
        console.error('Error al obtener indicador:', err);
        this.error = 'No se pudo calcular el indicador.';
        this.cargandoIndicador = false;
      }
    });
  }

  exportar() {
    if (!this.puedeConsultar()) return;

    this.exportando = true;

    this.asistenciaService.exportarCSV(this.idCurso!, this.idParalelo!, {
      fecha_inicio: this.fechaInicio || undefined,
      fecha_fin: this.fechaFin || undefined,
      id_asignatura: this.idAsignatura || undefined
    }).subscribe({
      next: (blob) => {
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'asistencia.csv';
        a.click();
        window.URL.revokeObjectURL(url);
        this.exportando = false;
      },
      error: (err) => {
        console.error('Error al exportar:', err);
        this.exportando = false;
      }
    });
  }

  colorAusentismo(porcentaje: number | null): string {
    if (porcentaje === null) return 'medium';
    if (porcentaje >= 25) return 'danger';
    if (porcentaje >= 10) return 'warning';
    return 'success';
  }

  volver() {
    this.router.navigate(['/asistencia']);
  }

}