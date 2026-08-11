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
import { DirectoresService, Director } from '../../servicios/directores';

@Component({
  selector: 'app-formulario-director',
  templateUrl: './formulario-director.component.html',
  styleUrls: ['./formulario-director.component.scss'],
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
export class FormularioDirectorComponent implements OnInit {

  @Input() director: Director | null = null;

  form: Director = {
    nombre: '',
    apellido: '',
    correo: ''
  };

  errores: { [key: string]: string } = {};
  cargando = false;
  esEdicion = false;

  constructor(
    private directoresService: DirectoresService,
    private modalCtrl: ModalController
  ) {}

  ngOnInit() {
    if (this.director) {
      this.esEdicion = true;
      this.form = { ...this.director };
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
      ? this.directoresService.actualizarDirector(this.director!.id_usuario!, this.form)
      : this.directoresService.crearDirector(this.form);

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
        this.errores['general'] = err.error?.message || 'Error al guardar';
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