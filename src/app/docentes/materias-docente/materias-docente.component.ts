import { Component, Input, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import {
  IonIcon,
  IonSpinner,
  ModalController,
  AlertController,
  ToastController
} from '@ionic/angular/standalone';
import { Router } from '@angular/router';
import { DocentesService, Docente, Materia } from '../../servicios/docentes';
import { CatalogosService, CatalogoItem } from '../../servicios/catalogos';
import { CursosMateriaComponent } from '../cursos-materia/cursos-materia.component';
import { addIcons } from 'ionicons';
import {
  trashOutline, addOutline, schoolOutline, closeOutline, bookOutline, alertCircleOutline,
  warningOutline, checkmarkCircleOutline, libraryOutline
} from 'ionicons/icons';

type MateriaConConteo = Materia & { total_paralelos?: number };

@Component({
  selector: 'app-materias-docente',
  templateUrl: './materias-docente.component.html',
  styleUrls: ['./materias-docente.component.scss'],
  standalone: true,
  imports: [CommonModule, FormsModule, IonIcon, IonSpinner]
})
export class MateriasDocenteComponent implements OnInit {
  @Input() docente!: Docente;

  materias: MateriaConConteo[] = [];
  catalogo: CatalogoItem[] = [];
  cargandoCatalogo = false;
  idMateriaElegida: number | null = null;
  cargando = false;
  guardando = false;
  error = '';

  constructor(
    private docentesService: DocentesService,
    private catalogosService: CatalogosService,
    private router: Router,
    private modalCtrl: ModalController,
    private alertCtrl: AlertController,
    private toastCtrl: ToastController
  ) {
    addIcons({
      'trash-outline': trashOutline,
      'add-outline': addOutline,
      'school-outline': schoolOutline,
      'close-outline': closeOutline,
      'book-outline': bookOutline,
      'alert-circle-outline': alertCircleOutline,
      'warning-outline': warningOutline,
      'checkmark-circle-outline': checkmarkCircleOutline,
      'library-outline': libraryOutline
    });
  }

  ngOnInit() {
    this.cargarMaterias();
    this.cargarCatalogo();
  }

  get iniciales(): string {
    return ((this.docente?.nombre?.trim()?.[0] || '') + (this.docente?.apellido?.trim()?.[0] || '')).toUpperCase() || '?';
  }

  get totalParalelos(): number {
    return this.materias.reduce((a, m) => a + (m.total_paralelos || 0), 0);
  }

  get materiasSinCursos(): number {
    return this.materias.filter(m => !m.total_paralelos).length;
  }

  get opciones(): CatalogoItem[] {
    const norm = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
    const ya = new Set(this.materias.map(m => norm(m.nombre_asignatura)));
    return this.catalogo.filter(m => !ya.has(norm(m.nombre)));
  }

  irACatalogos() {
    this.modalCtrl.dismiss();
    this.router.navigate(['/catalogos']);
  }

  cargarMaterias() {
    if (!this.docente?.id_docente) return;

    this.cargando = true;
    this.docentesService.obtenerMaterias(this.docente.id_docente).subscribe({
      next: (resp) => {
        this.materias = resp as MateriaConConteo[];
        this.cargando = false;
      },
      error: (err) => {
        console.error('Error al cargar materias:', err);
        this.error = 'No se pudieron cargar las materias.';
        this.cargando = false;
      }
    });
  }

  cargarCatalogo() {
    this.cargandoCatalogo = true;
    this.catalogosService.listarMaterias().subscribe({
      next: (lista) => { this.catalogo = lista; this.cargandoCatalogo = false; },
      error: (err) => {
        console.error('Error al cargar el catálogo de materias:', err);
        this.error = 'No se pudo cargar el catálogo de materias.';
        this.cargandoCatalogo = false;
      }
    });
  }

  agregarMateria() {
    if (this.idMateriaElegida === null || !this.docente?.id_docente || this.guardando) return;

    const elegida = this.catalogo.find(m => m.id === this.idMateriaElegida);
    if (!elegida) return;

    this.guardando = true;
    this.error = '';

    this.docentesService.asignarMateria(this.docente.id_docente, elegida.id).subscribe({
      next: async (resp) => {
        this.idMateriaElegida = null;
        this.guardando = false;
        this.cargarMaterias();

        if (resp?.id_asignatura) {
          const toast = await this.toastCtrl.create({
            message: `«${elegida.nombre}» agregada. Ahora elige los paralelos donde se dicta.`,
            duration: 2600,
            color: 'success'
          });
          await toast.present();
          await this.abrirCursos({ id_asignatura: resp.id_asignatura, nombre_asignatura: elegida.nombre });
        }
      },
      error: (err) => {
        console.error('Error al asignar materia:', err);
        this.error = err.error?.message || 'No se pudo asignar la materia.';
        this.guardando = false;
      }
    });
  }

  async eliminarMateria(materia: Materia) {
    if (!materia.id_asignatura || !this.docente?.id_docente) return;

    const alert = await this.alertCtrl.create({
      header: 'Quitar materia',
      message: `¿Quitar "${materia.nombre_asignatura}" de este docente?`,
      buttons: [
        { text: 'Cancelar', role: 'cancel' },
        {
          text: 'Quitar',
          role: 'destructive',
          handler: () => {
            this.docentesService.eliminarMateria(this.docente.id_docente!, materia.id_asignatura!).subscribe({
              next: () => this.cargarMaterias(),
              error: (err) => console.error('Error al eliminar materia:', err)
            });
          }
        }
      ]
    });

    await alert.present();
  }

  async abrirCursos(materia: Materia) {
    const modal = await this.modalCtrl.create({
      component: CursosMateriaComponent,
      cssClass: 'modal-cursos-materia',
      componentProps: { materia }
    });

    await modal.present();
    await modal.onWillDismiss();
    this.cargarMaterias();
  }

  cerrar() {
    this.modalCtrl.dismiss();
  }
}