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
  IonLabel,
  IonInput,
  IonText,
  IonSpinner,
  ModalController
} from '@ionic/angular/standalone';
import { DocentesService, Docente } from '../../servicios/docentes';

@Component({
  selector: 'app-formulario-docente',
  templateUrl: './formulario-docente.component.html',
  styleUrls: ['./formulario-docente.component.scss'],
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
    IonLabel,
    IonInput,
    IonText,
    IonSpinner
  ]
})
export class FormularioDocenteComponent implements OnInit {

  @Input() docente: Docente | null = null;

  form: Docente = {
    nombre: '',
    apellido: '',
    correo: '',
    especialidad: '',
    titulo: ''
  };

  errores: { [key: string]: string } = {};
  cargando = false;
  esEdicion = false;

  constructor(
    private docentesService: DocentesService,
    private modalCtrl: ModalController
  ) {}

  ngOnInit() {
    if (this.docente) {
      this.esEdicion = true;
      this.form = { ...this.docente };
    }
  }

  validarFormulario(): boolean {
    this.errores = {};

    if (!this.form.nombre?.trim()) {
      this.errores['nombre'] = 'El nombre es requerido';
    }

    if (!this.form.apellido?.trim()) {
      this.errores['apellido'] = 'El apellido es requerido';
    }

    if (!this.form.correo?.trim()) {
      this.errores['correo'] = 'El correo es requerido';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(this.form.correo)) {
      this.errores['correo'] = 'Correo inválido';
    }

    return Object.keys(this.errores).length === 0;
  }

  guardar() {
    if (!this.validarFormulario()) {
      return;
    }

    this.cargando = true;

    const operacion = this.esEdicion
      ? this.docentesService.actualizarDocente(this.docente!.id_docente!, this.form)
      : this.docentesService.crearDocente(this.form);

    operacion.subscribe({
      next: (respuesta) => {
        this.cargando = false;
        this.modalCtrl.dismiss({
          guardado: true,
          emailSent: respuesta?.emailSent
        });
      },
      error: (err) => {
        this.cargando = false;
        const errorMsg = err.error?.message || 'Error al guardar';
        this.errores['general'] = errorMsg;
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