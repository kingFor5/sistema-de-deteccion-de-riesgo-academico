import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import {
  IonContent,
  IonHeader,
  IonTitle,
  IonToolbar,
  IonButton,
  IonIcon,
  IonItem,
  IonSelect,
  IonSelectOption,
  IonSearchbar,
  IonCard,
  IonCardContent,
  IonText,
  IonSpinner,
  IonButtons,
  ModalController,
  AlertController,
  IonCol,
  IonRow,
  IonGrid,
  IonLabel,
  IonBadge
} from '@ionic/angular/standalone';
import { Router } from '@angular/router';
import { AuthService } from '../servicios/auth';
import { EstudiantesService, Estudiante, Curso } from '../servicios/estudiantes';
import { FormularioEstudianteComponent } from './formulario-estudiante/formulario-estudiante.component';
import { addIcons } from 'ionicons';
import { addOutline, createOutline, trashOutline, logOutOutline } from 'ionicons/icons';

@Component({
  selector: 'app-estudiantes',
  templateUrl: './estudiantes.page.html',
  styleUrls: ['./estudiantes.page.scss'],
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    IonContent,
    IonHeader,
    IonTitle,
    IonToolbar,
    IonButton,
    IonIcon,
    IonItem,
    IonSelect,
    IonSelectOption,
    IonSearchbar,
    IonCard,
    IonCardContent,
    IonText,
    IonSpinner,
    IonButtons,
    IonCol,
    IonRow,
    IonGrid,
    IonLabel,
    IonBadge
  ]
})
export class EstudiantesPage implements OnInit {

  estudiantes: Estudiante[] = [];
  cursos: Curso[] = [];
  
  filtroEstado = '';
  filtroCurso = 0;
  busqueda = '';
  
  cargando = false;
  error = '';

  constructor(
    private estudiantesService: EstudiantesService,
    private authService: AuthService,
    private router: Router,
    private modalCtrl: ModalController,
    private alertCtrl: AlertController
  ) {
    addIcons({ addOutline, createOutline, trashOutline, logOutOutline });
  }

  ngOnInit() {
    this.cargarCursos();
    this.cargarEstudiantes();
  }

  cargarCursos() {
    this.estudiantesService.obtenerCursos()
      .subscribe({
        next: (cursos) => {
          this.cursos = cursos;
        },
        error: (err) => {
          console.error('Error al cargar cursos:', err);
        }
      });
  }

  cargarEstudiantes() {
    this.cargando = true;
    this.error = '';

    this.estudiantesService.obtenerEstudiantes(
      1,
      100,
      this.filtroCurso || undefined,
      this.filtroEstado || undefined
    )
    .subscribe({
      next: (respuesta) => {
        this.estudiantes = respuesta.data || respuesta;
        
        // Filtrar por búsqueda
        if (this.busqueda.trim()) {
          const busquedaLower = this.busqueda.toLowerCase();
          this.estudiantes = this.estudiantes.filter(e =>
            e.nombres.toLowerCase().includes(busquedaLower) ||
            e.apellidos.toLowerCase().includes(busquedaLower) ||
            e.cedula.includes(this.busqueda) ||
            e.correo?.toLowerCase().includes(busquedaLower)
          );
        }

        this.cargando = false;
      },
      error: (err) => {
        this.error = err.error?.message || 'Error al cargar estudiantes';
        this.cargando = false;
        console.error(err);
      }
    });
  }

  async abrirFormulario(estudiante?: Estudiante) {
    const modal = await this.modalCtrl.create({
      component: FormularioEstudianteComponent,
      componentProps: {
        estudiante: estudiante || null,
        cursos: this.cursos
      }
    });

    await modal.present();

    const { data } = await modal.onWillDismiss();

    if (data?.guardado) {
      this.cargarEstudiantes();
    }
  }

  async eliminarEstudiante(estudiante: Estudiante) {
    const alert = await this.alertCtrl.create({
      header: 'Eliminar estudiante',
      message: `¿Está seguro de eliminar a ${estudiante.nombres} ${estudiante.apellidos}?`,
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
              this.estudiantesService.eliminarEstudiante(estudiante.id_estudiante)
                .subscribe({
                  next: () => {
                    this.cargarEstudiantes();
                  },
                  error: (err) => {
                    console.error('Error al eliminar:', err);
                  }
                });
            }
          }
        }
      ]
    });

    await alert.present();
  }

  async cambiarEstado(estudiante: Estudiante) {
    if (!estudiante.id_estudiante) return;

    const nuevoEstado = estudiante.estado === 'activo' ? 'inactivo' : 'activo';

    this.estudiantesService.cambiarEstado(estudiante.id_estudiante, nuevoEstado)
      .subscribe({
        next: () => {
          this.cargarEstudiantes();
        },
        error: (err) => {
          console.error('Error al cambiar estado:', err);
        }
      });
  }

  filtrar() {
    this.cargarEstudiantes();
  }

  limpiarFiltros() {
    this.filtroEstado = '';
    this.filtroCurso = 0;
    this.busqueda = '';
    this.cargarEstudiantes();
  }

  cerrarSesion() {
    this.authService.cerrarSesion();
    this.router.navigate(['/login']);
  }

}
