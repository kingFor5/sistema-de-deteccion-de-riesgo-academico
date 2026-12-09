import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

import {
  IonButton,
  IonIcon,
  IonInput,
  IonSpinner,
  ModalController} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import {
  closeOutline,
  lockClosedOutline,
  mailOpenOutline,
  alertCircleOutline,
  arrowForwardOutline,
  shieldCheckmarkOutline
} from 'ionicons/icons';

import { AuthService } from '../servicios/auth';
import { enmascararCorreo } from '../utils/privacidad';

@Component({
  selector: 'app-recuperar-contrasena',
  templateUrl: './recuperar-contrasena.component.html',
  styleUrls: ['./recuperar-contrasena.component.scss'],
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    IonButton,
    IonIcon,
    IonInput,
    IonSpinner
  ]
})
export class RecuperarContrasenaComponent {

  correo = '';
  error = '';
  cargando = false;

  enviado = false;
  cuentaEnmascarada = '';

  constructor(
    private authService: AuthService,
    public modalCtrl: ModalController
  ) {
    addIcons({
      closeOutline,
      lockClosedOutline,
      mailOpenOutline,
      alertCircleOutline,
      arrowForwardOutline,
      shieldCheckmarkOutline
    });
  }

  validarEmail(correo: string): boolean {
    const regex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return regex.test(correo);
  }

  limpiarError() {
    if (this.error) this.error = '';
  }

  recuperarContrasena() {
    if (this.cargando) return;

    this.error = '';

    const correo = this.correo.trim();

    if (!correo) {
      this.error = 'Ingresa tu correo';
      return;
    }

    if (!this.validarEmail(correo)) {
      this.error = 'Ingresa un correo válido';
      return;
    }

    this.cargando = true;

    this.authService.recuperarContrasena(correo)
      .subscribe({
        next: () => {
          this.cuentaEnmascarada = enmascararCorreo(correo);
          this.correo = '';
          this.cargando = false;
          this.enviado = true;
        },

        error: (err) => {
          console.error(err);
          this.error =
            err.error?.message ||
            'No fue posible procesar la solicitud. Intenta de nuevo en unos minutos.';
          this.cargando = false;
        }
      });
  }

  otroCorreo() {
    this.enviado = false;
    this.cuentaEnmascarada = '';
    this.error = '';
    this.correo = '';
  }

  cerrar() {
    this.modalCtrl.dismiss();
  }
}