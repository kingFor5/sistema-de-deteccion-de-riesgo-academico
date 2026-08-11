import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

import {
  IonContent,
  IonHeader,
  IonTitle,
  IonToolbar,
  IonItem,
  IonInput,
  IonButton,
  IonText,
  IonLabel,
  IonSpinner,
  ModalController
} from '@ionic/angular/standalone';

import { Router } from '@angular/router';

import { AuthService } from '../servicios/auth';
import { RecuperarContrasenaComponent } from '../recuperar-contrasena/recuperar-contrasena.component';
import { CambiarPasswordComponent } from '../cambiar-password/cambiar-password.component';

@Component({
  selector: 'app-login',
  templateUrl: './login.page.html',
  styleUrls: ['./login.page.scss'],
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,

    IonContent,
    IonHeader,
    IonTitle,
    IonToolbar,
    IonItem,
    IonInput,
    IonButton,
    IonText,
    IonLabel,
    IonSpinner
  ]
})
export class LoginPage implements OnInit {

  correo = '';
  contrasena = '';
  error = '';
  cargando = false;
  intentosRestantes = 5;
  tiempoBloqueoMin = 0;

  constructor(
    private authService: AuthService,
    private router: Router,
    private modalCtrl: ModalController
  ) {}

  ngOnInit() {

    const usuario = localStorage.getItem('usuario');

    if (usuario && !this.authService.requiereCambioPassword()) {
      this.redirigirPorRol();
    }

  }

  validarEmail(correo: string): boolean {
    const regex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return regex.test(correo);
  }

  iniciarSesion() {

    this.error = '';

    // Validar bloqueo temporal
    if (!this.authService.validarBloqueo()) {
      this.tiempoBloqueoMin = this.authService.obtenerTiempoBloqueo();
      this.error = `Cuenta bloqueada. Inténtelo en ${this.tiempoBloqueoMin} minuto(s).`;
      this.cargando = false;
      return;
    }

    if (!this.correo || !this.contrasena) {
      this.error = 'Ingrese correo y contraseña';
      return;
    }

    if (!this.validarEmail(this.correo)) {
      this.error = 'Ingrese un correo válido';
      return;
    }

    this.cargando = true;

    this.authService.login(
      this.correo,
      this.contrasena
    )
    .subscribe({

      next: (resp) => {

        console.log('Login correcto', resp);

        // Limpiar intentos fallidos
        this.authService.limpiarIntentos();

        this.authService.guardarSesion(resp);

        this.cargando = false;

        if (this.authService.requiereCambioPassword()) {
          this.abrirCambioObligatorio();
        } else {
          this.redirigirPorRol();
        }

      },

      error: (err) => {

        console.log('STATUS:', err.status);
        console.log('BODY:', err.error);
        console.log(err);

        // Registrar intento fallido
        this.authService.registrarIntentoFallido();
        this.intentosRestantes = this.authService.obtenerIntentosRestantes();

        if (this.intentosRestantes > 0) {
          this.error =
            err.error?.message ||
            'Error al iniciar sesión';
          this.error += ` (Intentos restantes: ${this.intentosRestantes})`;
        } else {
          this.tiempoBloqueoMin = this.authService.obtenerTiempoBloqueo();
          this.error = `Demasiados intentos fallidos. Cuenta bloqueada por ${this.tiempoBloqueoMin} minuto(s).`;
        }

        this.cargando = false;

      }

    });

  }

  redirigirPorRol() {
    const rol = this.authService.obtenerRol();

    if (rol === 'administrador') {
      this.router.navigate(['/dashboard-admin']);
    } else if (rol === 'docente') {
      this.router.navigate(['/dashboard-docente']);
    } else if (rol === 'director') {
      this.router.navigate(['/dashboard-director']);
    } else {
      this.router.navigate(['/login']);
    }
  }

  async abrirRecuperarContrasena() {
    const modal = await this.modalCtrl.create({
      component: RecuperarContrasenaComponent,
      cssClass: 'modal-recuperar'
    });

    await modal.present();
  }

  async abrirCambioObligatorio() {

    const modal = await this.modalCtrl.create({
      component: CambiarPasswordComponent,
      backdropDismiss: false,
      cssClass: 'modal-cambiar-password'
    });

    await modal.present();

    const { data } = await modal.onWillDismiss();

    if (data?.cambiada) {
      this.redirigirPorRol();
    } else {
      // Si se cerró sin completar el cambio, cerramos sesión por seguridad
      this.authService.cerrarSesion();
    }

  }

}