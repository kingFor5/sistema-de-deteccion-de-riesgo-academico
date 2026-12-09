import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IonButton, IonIcon, IonSpinner, ModalController} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { keyOutline, alertCircleOutline } from 'ionicons/icons';

import { AuthService } from '../servicios/auth';
import { CampoPasswordComponent } from '../componentes/campo-password/campo-password.component';
import { IndicadorPasswordComponent } from '../componentes/indicador-password/indicador-password.component';
import { ContextoPassword, EvaluacionPassword, evaluarPassword } from '../utils/password';

@Component({
  selector: 'app-cambiar-password',
  templateUrl: './cambiar-password.component.html',
  styleUrls: ['./cambiar-password.component.scss'],
  standalone: true,
  imports: [
    CommonModule,
    IonButton,
    IonIcon,
    IonSpinner,
    CampoPasswordComponent,
    IndicadorPasswordComponent
  ]
})
export class CambiarPasswordComponent {

  passwordActual = '';
  passwordNueva = '';
  passwordConfirmar = '';
  error = '';
  cargando = false;

  contexto: ContextoPassword = {};
  private datosPersona: ContextoPassword = {};

  constructor(
    private authService: AuthService,
    private modalCtrl: ModalController
  ) {
    addIcons({ keyOutline, alertCircleOutline });

    const usuario = this.authService.obtenerUsuario();
    this.datosPersona = {
      correo: usuario?.correo ?? null,
      nombre: usuario?.nombre ?? null,
      apellido: usuario?.apellido ?? null
    };
    this.actualizarContexto();
  }

  actualizarContexto() {
    this.contexto = { ...this.datosPersona, passwordActual: this.passwordActual };
  }

  get evaluacion(): EvaluacionPassword {
    return evaluarPassword(this.passwordNueva, this.contexto);
  }

  get coincide(): boolean {
    return this.passwordConfirmar.length > 0 && this.passwordConfirmar === this.passwordNueva;
  }

  get puedeEnviar(): boolean {
    return !this.cargando && !!this.passwordActual && this.evaluacion.valida && this.coincide;
  }

  limpiarError() {
    if (this.error) this.error = '';
  }

  cambiarPassword() {
    if (this.cargando) return;
    this.error = '';

    if (!this.passwordActual || !this.passwordNueva || !this.passwordConfirmar) {
      this.error = 'Completa todos los campos.';
      return;
    }

    if (!this.evaluacion.valida) {
      this.error = 'Tu nueva contraseña aún no cumple todos los requisitos de seguridad.';
      return;
    }

    if (!this.coincide) {
      this.error = 'Las contraseñas no coinciden.';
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
          this.error = err.error?.message || 'No se pudo actualizar la contraseña.';
          this.cargando = false;
        }

      });
  }
}