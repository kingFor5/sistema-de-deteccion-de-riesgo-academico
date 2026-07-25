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
  IonSelect,
  IonSelectOption,
  IonText,
  IonSpinner,
  ModalController
} from '@ionic/angular/standalone';
import { EstudiantesService, Estudiante, Curso, Paralelo } from '../../servicios/estudiantes';

@Component({
  selector: 'app-formulario-estudiante',
  templateUrl: './formulario-estudiante.component.html',
  styleUrls: ['./formulario-estudiante.component.scss'],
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
    IonSelect,
    IonSelectOption,
    IonText,
    IonSpinner
  ]
})
export class FormularioEstudianteComponent implements OnInit {

  @Input() estudiante: Estudiante | null = null;
  @Input() cursos: Curso[] = [];

  paralelos: Paralelo[] = [];
  
  form: Estudiante = {
    nombres: '',
    apellidos: '',
    cedula: '',
    correo: '',
    telefono: '',
    fecha_nacimiento: '',
    direccion: '',
    id_curso: 0,
    id_paralelo: 0,
    estado: 'activo',
    codigo_externo: ''
  };

  errores: { [key: string]: string } = {};
  cargando = false;
  esEdicion = false;

  constructor(
    private estudiantesService: EstudiantesService,
    private modalCtrl: ModalController
  ) {}

  ngOnInit() {
    if (this.estudiante) {
      this.esEdicion = true;
      this.form = { ...this.estudiante };
      this.cargarParalelos();
    }
  }

  cargarParalelos() {
    if (this.form.id_curso) {
      this.estudiantesService.obtenerParalelosPorCurso(this.form.id_curso)
        .subscribe({
          next: (paralelos) => {
            this.paralelos = paralelos;
          },
          error: (err) => {
            console.error('Error al cargar paralelos:', err);
          }
        });
    }
  }

  onCursoChange() {
    this.form.id_paralelo = 0;
    this.cargarParalelos();
  }

  validarFormulario(): boolean {
    this.errores = {};

    if (!this.form.nombres?.trim()) {
      this.errores['nombres'] = 'El nombre es requerido';
    }

    if (!this.form.apellidos?.trim()) {
      this.errores['apellidos'] = 'El apellido es requerido';
    }

    if (!this.form.cedula?.trim()) {
      this.errores['cedula'] = 'La cédula es requerida';
    } else if (!/^\d{6,15}$/.test(this.form.cedula)) {
      this.errores['cedula'] = 'La cédula debe contener solo números (6-15 dígitos)';
    }

    if (this.form.correo && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(this.form.correo)) {
      this.errores['correo'] = 'Correo inválido';
    }

    if (this.form.telefono && !/^\d{7,15}$/.test(this.form.telefono)) {
      this.errores['telefono'] = 'Teléfono inválido (7-15 dígitos)';
    }

    if (!this.form.id_curso) {
      this.errores['id_curso'] = 'Seleccione un curso';
    }

    if (!this.form.id_paralelo) {
      this.errores['id_paralelo'] = 'Seleccione un paralelo';
    }

    return Object.keys(this.errores).length === 0;
  }

  guardar() {
    if (!this.validarFormulario()) {
      return;
    }

    this.cargando = true;

    const operacion = this.esEdicion
      ? this.estudiantesService.actualizarEstudiante(this.estudiante!.id_estudiante!, this.form)
      : this.estudiantesService.crearEstudiante(this.form);

    operacion.subscribe({
      next: (respuesta) => {
        this.cargando = false;
        this.modalCtrl.dismiss({ guardado: true });
      },
      error: (err) => {
        this.cargando = false;
        const errorMsg = err.error?.message || 'Error al guardar';
        
        if (err.error?.campo) {
          this.errores[err.error.campo] = errorMsg;
        } else {
          this.errores['general'] = errorMsg;
        }
      }
    });
  }

  cerrar() {
    this.modalCtrl.dismiss();
  }

  tieneError(campo: string): boolean {
    return !!this.errores[campo];
  }

  obtenerError(campo: string): string {
    return this.errores[campo] || '';
  }

}
