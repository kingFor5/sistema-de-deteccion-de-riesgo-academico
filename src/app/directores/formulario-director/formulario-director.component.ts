import { Component, Input, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import {
  IonInput,
  IonSpinner,
  IonIcon,
  ModalController
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { closeOutline,
  personOutline,
  alertCircleOutline,
  informationCircleOutline,
  checkmarkOutline
} from 'ionicons/icons';
import { DirectoresService, Director } from '../../servicios/directores';
import { filtrarNombre, validarNombre, validarCorreo } from '../../utils/validaciones';

@Component({
  selector: 'app-formulario-director',
  templateUrl: './formulario-director.component.html',
  styleUrls: ['./formulario-director.component.scss'],
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    IonInput,
    IonSpinner,
    IonIcon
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
  ) {
    addIcons({ 'close-outline': closeOutline,
      'person-outline': personOutline,
      'alert-circle-outline': alertCircleOutline,
      'information-circle-outline': informationCircleOutline,
      'checkmark-outline': checkmarkOutline
    });
  }

  get nombreCompleto(): string {
    return `${this.form.nombre || ''} ${this.form.apellido || ''}`.replace(/\s+/g, ' ').trim();
  }

  get iniciales(): string {
    const n = (this.form.nombre || '').trim().charAt(0);
    const a = (this.form.apellido || '').trim().charAt(0);
    return (n + a).toUpperCase();
  }

  ngOnInit() {
    if (this.director) {
      this.esEdicion = true;
      this.form = { ...this.director };
    }
  }

  alEscribirNombre(campo: 'nombre' | 'apellido', ev: Event) {
    const input = ev.target as { value?: string | null };
    const filtrado = filtrarNombre(String(input.value ?? ''));
    if (input.value !== filtrado) input.value = filtrado;
    this.form[campo] = filtrado;
    if (this.errores[campo]) this.validarCampo(campo);
  }

  validarCampo(campo: 'nombre' | 'apellido' | 'correo') {
    const error =
      campo === 'nombre' ? validarNombre(this.form.nombre, 'El nombre')
      : campo === 'apellido' ? validarNombre(this.form.apellido, 'El apellido')
      : validarCorreo(this.form.correo);

    if (error) this.errores[campo] = error;
    else delete this.errores[campo];
  }

  validarFormulario(): boolean {
    this.errores = {};
    this.validarCampo('nombre');
    this.validarCampo('apellido');
    this.validarCampo('correo');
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
        const delServidor = err.error?.errores;
        this.errores = delServidor && typeof delServidor === 'object'
          ? { ...delServidor }
          : { general: err.error?.message || 'Error al guardar' };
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