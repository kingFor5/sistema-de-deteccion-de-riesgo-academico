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
  selector: 'app-recuperar-contrasena',
  templateUrl: './recuperar-contrasena.component.html',
  styleUrls: ['./recuperar-contrasena.component.scss'],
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
export class RecuperarContrasenaComponent {

  correo = '';
  error = '';
  exito = '';
  cargando = false;

  constructor(
    private authService: AuthService,
    public modalCtrl: ModalController
  ) {}

  validarEmail(correo: string): boolean {
    const regex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return regex.test(correo);
  }

  recuperarContrasena() {

    this.error = '';
    this.exito = '';

    if (!this.correo) {
      this.error = 'Ingrese su correo';
      return;
    }

    if (!this.validarEmail(this.correo)) {
      this.error = 'Ingrese un correo válido';
      return;
    }

    this.cargando = true;

    this.authService.recuperarContrasena(this.correo)
      .subscribe({

        next: (resp) => {

          console.log(resp);

          this.exito =
            'Se ha enviado una contraseña temporal a tu correo.';

          this.cargando = false;

          this.correo = '';

          setTimeout(() => {
            this.modalCtrl.dismiss();
          }, 2000);

        },

        error: (err) => {

          console.error(err);

          this.error =
            err.error?.message ||
            'No fue posible recuperar la contraseña.';

          this.cargando = false;

        }

      });

  }

}