import { Component, Input, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import {
  IonHeader,
  IonToolbar,
  IonTitle,
  IonButtons,
  IonButton,
  IonContent,
  IonItem,
  IonInput,
  IonLabel,
  IonList,
  IonIcon,
  IonText,
  IonSpinner,
  ModalController,
  AlertController
} from '@ionic/angular/standalone';
import { DocentesService, Docente, Materia } from '../../servicios/docentes';
import { addIcons } from 'ionicons';
import { trashOutline, addOutline } from 'ionicons/icons';

@Component({
  selector: 'app-materias-docente',
  templateUrl: './materias-docente.component.html',
  styleUrls: ['./materias-docente.component.scss'],
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    IonHeader,
    IonToolbar,
    IonTitle,
    IonButtons,
    IonButton,
    IonContent,
    IonItem,
    IonInput,
    IonLabel,
    IonList,
    IonIcon,
    IonText,
    IonSpinner
  ]
})
export class MateriasDocenteComponent implements OnInit {

  @Input() docente!: Docente;

  materias: Materia[] = [];
  nuevaMateria = '';
  nuevaDescripcion = '';

  cargando = false;
  guardando = false;
  error = '';

  constructor(
    private docentesService: DocentesService,
    private modalCtrl: ModalController,
    private alertCtrl: AlertController
  ) {
    addIcons({ trashOutline, addOutline });
  }

  ngOnInit() {
    this.cargarMaterias();
  }

  cargarMaterias() {
    if (!this.docente?.id_docente) return;

    this.cargando = true;
    this.docentesService.obtenerMaterias(this.docente.id_docente).subscribe({
      next: (resp) => {
        this.materias = resp;
        this.cargando = false;
      },
      error: (err) => {
        console.error('Error al cargar materias:', err);
        this.error = 'No se pudieron cargar las materias.';
        this.cargando = false;
      }
    });
  }

  agregarMateria() {
    if (!this.nuevaMateria.trim() || !this.docente?.id_docente) return;

    this.guardando = true;

    this.docentesService.asignarMateria(this.docente.id_docente, {
      nombre_asignatura: this.nuevaMateria.trim(),
      descripcion: this.nuevaDescripcion.trim() || undefined
    }).subscribe({
      next: () => {
        this.nuevaMateria = '';
        this.nuevaDescripcion = '';
        this.guardando = false;
        this.cargarMaterias();
      },
      error: (err) => {
        console.error('Error al asignar materia:', err);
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

  cerrar() {
    this.modalCtrl.dismiss();
  }

}