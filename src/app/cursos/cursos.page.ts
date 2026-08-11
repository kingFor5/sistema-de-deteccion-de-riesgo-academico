import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  IonContent,
  IonHeader,
  IonTitle,
  IonToolbar,
  IonButtons,
  IonButton,
  IonIcon,
  IonList,
  IonItem,
  IonLabel,
  IonBadge,
  IonSpinner,
  IonBackButton
} from '@ionic/angular/standalone';
import { Router } from '@angular/router';
import { EstudiantesService, Curso, Paralelo } from '../servicios/estudiantes';
import { addIcons } from 'ionicons';
import { arrowBackOutline } from 'ionicons/icons';

interface CursoConParalelos extends Curso {
  paralelos?: Paralelo[];
  cargandoParalelos?: boolean;
}

@Component({
  selector: 'app-cursos',
  templateUrl: './cursos.page.html',
  styleUrls: ['./cursos.page.scss'],
  standalone: true,
  imports: [
    CommonModule,
    IonContent,
    IonHeader,
    IonTitle,
    IonToolbar,
    IonButtons,
    IonButton,
    IonIcon,
    IonList,
    IonItem,
    IonLabel,
    IonBadge,
    IonSpinner,
    IonBackButton
  ]
})
export class CursosPage implements OnInit {

  cursos: CursoConParalelos[] = [];
  cargando = false;
  error = '';

  constructor(
    private estudiantesService: EstudiantesService,
    private router: Router
  ) {
    addIcons({ arrowBackOutline });
  }

  ngOnInit() {
    this.cargarCursos();
  }

  cargarCursos() {
    this.cargando = true;
    this.error = '';

    this.estudiantesService.obtenerCursos().subscribe({
      next: (resp) => {
        this.cursos = resp;
        this.cargando = false;
      },
      error: (err) => {
        console.error('Error al cargar cursos:', err);
        this.error = 'No se pudieron cargar los cursos.';
        this.cargando = false;
      }
    });
  }

  toggleParalelos(curso: CursoConParalelos) {
    if (curso.paralelos) {
      // ya cargados, solo colapsar/expandir
      curso.paralelos = undefined;
      return;
    }

    curso.cargandoParalelos = true;

    this.estudiantesService.obtenerParalelosPorCurso(curso.id_curso).subscribe({
      next: (resp) => {
        curso.paralelos = resp;
        curso.cargandoParalelos = false;
      },
      error: (err) => {
        console.error('Error al cargar paralelos:', err);
        curso.cargandoParalelos = false;
      }
    });
  }

  volver() {
    this.router.navigate(['/dashboard-admin']);
  }

}