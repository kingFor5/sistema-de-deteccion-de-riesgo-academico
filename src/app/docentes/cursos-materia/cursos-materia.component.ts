import { Component, Input, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  IonIcon,
  IonSpinner,
  ModalController,
  ToastController
} from '@ionic/angular/standalone';
import { forkJoin } from 'rxjs';
import { DocentesService, Materia } from '../../servicios/docentes';
import { CursosService, Curso, Paralelo } from '../../servicios/cursos';
import { addIcons } from 'ionicons';
import { closeOutline, bookOutline, checkmarkOutline, alertCircleOutline, schoolOutline } from 'ionicons/icons';

interface ParaleloConEstado extends Paralelo {
  asignado: boolean;
  actualizando: boolean;
  ocupadoPor?: string;
}

interface GrupoCurso {
  curso: Curso;
  paralelos: ParaleloConEstado[];
}

@Component({
  selector: 'app-cursos-materia',
  templateUrl: './cursos-materia.component.html',
  styleUrls: ['./cursos-materia.component.scss'],
  standalone: true,
  imports: [CommonModule, IonIcon, IonSpinner]
})
export class CursosMateriaComponent implements OnInit {
  @Input() materia!: Materia;

  grupos: GrupoCurso[] = [];
  cargando = false;
  error = '';

  constructor(
    private docentesService: DocentesService,
    private cursosService: CursosService,
    private modalCtrl: ModalController,
    private toastCtrl: ToastController
  ) {
    addIcons({
      'close-outline': closeOutline,
      'book-outline': bookOutline,
      'checkmark-outline': checkmarkOutline,
      'alert-circle-outline': alertCircleOutline,
      'school-outline': schoolOutline
    });
  }

  ngOnInit() {
    this.cargarTodo();
  }

  get totalSeleccionados(): number {
    return this.grupos.reduce((a, g) => a + g.paralelos.filter(p => p.asignado).length, 0);
  }

  get totalParalelos(): number {
    return this.grupos.reduce((a, g) => a + g.paralelos.length, 0);
  }

  get ocupado(): boolean {
    return this.grupos.some(g => g.paralelos.some(p => p.actualizando));
  }

  disponiblesDe(grupo: GrupoCurso): ParaleloConEstado[] {
    return grupo.paralelos.filter(p => !p.ocupadoPor);
  }

  seleccionadosDe(grupo: GrupoCurso): number {
    return grupo.paralelos.filter(p => p.asignado).length;
  }

  cargarTodo() {
    if (!this.materia?.id_asignatura) return;

    this.cargando = true;
    this.error = '';

    this.cursosService.listarCursos().subscribe({
      next: (cursos) => {
        const llamadasParalelos = cursos.map(c => this.cursosService.listarParalelos(c.id_curso));

        forkJoin(llamadasParalelos).subscribe({
          next: (listasParalelos) => {
            this.docentesService.listarCursosDeMateria(this.materia.id_asignatura!).subscribe({
              next: (asignados) => {
                const idsAsignados = new Set(asignados.map(a => a.id_paralelo));
                this.docentesService.listarParalelosOcupados(this.materia.id_asignatura!).subscribe({
                  next: (ocupados) => this.armarGrupos(cursos, listasParalelos, idsAsignados, new Map(ocupados.map(o => [o.id_paralelo, o.docente]))),
                  error: () => this.armarGrupos(cursos, listasParalelos, idsAsignados, new Map())
                });
              },
              error: (err) => {
                console.error('Error al cargar la asignación actual:', err);
                this.error = 'No se pudo cargar en qué cursos ya se dicta esta materia.';
                this.cargando = false;
              }
            });
          },
          error: (err) => {
            console.error('Error al cargar paralelos:', err);
            this.error = 'No se pudieron cargar los paralelos.';
            this.cargando = false;
          }
        });
      },
      error: (err) => {
        console.error('Error al cargar cursos:', err);
        this.error = 'No se pudieron cargar los cursos.';
        this.cargando = false;
      }
    });
  }

  private armarGrupos(cursos: Curso[], listas: Paralelo[][], idsAsignados: Set<number>, ocupados: Map<number, string>) {
    this.grupos = cursos.map((curso, i) => ({
      curso,
      paralelos: listas[i].map(p => ({
        ...p,
        asignado: idsAsignados.has(p.id_paralelo),
        actualizando: false,
        ocupadoPor: ocupados.get(p.id_paralelo)
      }))
    }));
    this.cargando = false;
  }

  alternar(paralelo: ParaleloConEstado) {
    if (!this.materia?.id_asignatura || paralelo.actualizando || paralelo.ocupadoPor) return;

    const idAsignatura = this.materia.id_asignatura;
    paralelo.actualizando = true;

    if (paralelo.asignado) {
      this.docentesService.quitarMateriaDeCurso(idAsignatura, paralelo.id_paralelo).subscribe({
        next: () => {
          paralelo.asignado = false;
          paralelo.actualizando = false;
        },
        error: (err) => {
          console.error('Error al quitar la materia de ese paralelo:', err);
          paralelo.actualizando = false;
          this.avisarError(err, 'No se pudo quitar la materia de ese paralelo.');
        }
      });
    } else {
      this.docentesService.asignarMateriaACursos(idAsignatura, [paralelo.id_paralelo]).subscribe({
        next: () => {
          paralelo.asignado = true;
          paralelo.actualizando = false;
        },
        error: (err) => {
          console.error('Error al asignar la materia a ese paralelo:', err);
          paralelo.actualizando = false;
          this.avisarError(err, 'No se pudo asignar la materia a ese paralelo.');
        }
      });
    }
  }

  alternarCurso(grupo: GrupoCurso) {
    const disponibles = this.disponiblesDe(grupo);
    const todos = disponibles.every(p => p.asignado);
    disponibles
      .filter(p => p.asignado === todos && !p.actualizando)
      .forEach(p => this.alternar(p));
  }

  private async avisarError(err: any, porDefecto: string) {
    const toast = await this.toastCtrl.create({
      message: err?.error?.message || porDefecto,
      duration: 3000,
      color: 'danger'
    });
    await toast.present();
  }

  cerrar() {
    this.modalCtrl.dismiss();
  }
}