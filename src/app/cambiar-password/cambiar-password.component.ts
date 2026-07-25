import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import {
  IonHeader,
  IonToolbar,
  IonTitle,
  IonButtons,
  IonContent,
  IonItem,
  IonInput,
  IonButton,
  IonText,
  IonSpinner,
  ModalController
} from '@ionic/angular/standalone';

import { AuthService } from '../servicios/auth';

@Component({
  selector: 'app-cambiar-password',
  templateUrl: './cambiar-password.component.html',
  styleUrls: ['./cambiar-password.component.scss'],
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    IonHeader,
    IonToolbar,
    IonTitle,
    IonButtons,
    IonContent,
    IonItem,
    IonInput,
    IonButton,
    IonText,
    IonSpinner
  ]
})
export class CambiarPasswordComponent {

  passwordActual = '';
  passwordNueva = '';
  passwordConfirmar = '';
  error = '';
  cargando = false;

  constructor(
    private authService: AuthService,
    private modalCtrl: ModalController
  ) {}

  validarPassword(pass: string): boolean {
    return pass.length >= 6;
  }

  cambiarPassword() {

    this.error = '';

    if (!this.passwordActual || !this.passwordNueva || !this.passwordConfirmar) {
      this.error = 'Complete todos los campos';
      return;
    }

    if (!this.validarPassword(this.passwordNueva)) {
      this.error = 'La nueva contraseña debe tener al menos 6 caracteres';
      return;
    }

    if (this.passwordNueva !== this.passwordConfirmar) {
      this.error = 'Las contraseñas no coinciden';
      return;
    }

    if (this.passwordNueva === this.passwordActual) {
      this.error = 'La nueva contraseña debe ser diferente a la actual';
      return;
    }

    this.cargando = true;

    this.authService.cambiarPassword(this.passwordActual, this.passwordNueva)
      .subscribe({

        next: () => {
          this.authService.marcarPasswordCambiada();
          this.cargando = false;
          this.modalCtrl.dismiss({ cambiada: true });
        },

        error: (err) => {
          this.error = err.error?.message || 'No se pudo actualizar la contraseña';
          this.cargando = false;
        }

      });
  }
}
