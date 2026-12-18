
import { Component, OnInit, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

import {
  IonContent,
  IonItem,
  IonInput,
  IonButton,
  IonText,
  IonIcon,
  IonSpinner,
  ModalController
} from '@ionic/angular/standalone';

import { addIcons } from 'ionicons';
import {
  shieldCheckmarkOutline,
  eyeOutline,
  eyeOffOutline,
  createOutline,
  notificationsOutline,
  peopleOutline
} from 'ionicons/icons';

import { Router } from '@angular/router';

import { AuthService } from '../servicios/auth';
import { WebsocketService } from '../servicios/websocket';
import { RecuperarContrasenaComponent } from '../recuperar-contrasena/recuperar-contrasena.component';
import { CambiarPasswordComponent } from '../cambiar-password/cambiar-password.component';
import { RecaptchaComponent } from '../componentes/recaptcha/recaptcha.component';

@Component({
  selector: 'app-login',
  templateUrl: './login.page.html',
  styleUrls: ['./login.page.scss'],
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    IonContent,
    IonItem,
    IonInput,
    IonButton,
    IonText,
    IonIcon,
    IonSpinner,
    RecaptchaComponent
  ]
})
export class LoginPage implements OnInit {

  correo = '';
  contrasena = '';

  verContrasena = false;

  error = '';
  cargando = false;

  recaptchaToken: string | null = null;

  get pendienteParaIngresar(): string {
    if (!this.correo || !this.contrasena) return 'Escribe tu correo y tu contraseña para continuar.';
    if (!this.recaptchaToken) return 'Marca la verificación de seguridad para continuar.';
    return '';
  }

  @ViewChild(RecaptchaComponent)
  recaptcha?: RecaptchaComponent;

  constructor(
    private authService: AuthService,
    private router: Router,
    private modalCtrl: ModalController,
    private wsService: WebsocketService
  ) {
    addIcons({
      shieldCheckmarkOutline,
      eyeOutline,
      eyeOffOutline,
      createOutline,
      notificationsOutline,
      peopleOutline
    });
  }

  ngOnInit() {

    const usuario = localStorage.getItem('usuario');
    if (
      usuario &&
      !this.authService.requiereCambioPassword()
    ) {
      this.redirigirPorRol();
      return;
    }

    this.mostrarAvisoSesionExpirada();
  }

  ionViewWillEnter() {
    this.mostrarAvisoSesionExpirada();
  }

  // Aviso cuando se llega aquí porque la sesión venció (?sesion=expirada).
  private mostrarAvisoSesionExpirada() {
    if (this.router.parseUrl(this.router.url).queryParams['sesion'] === 'expirada') {
      this.error = 'Tu sesión expiró. Vuelve a iniciar sesión.';
    }
  }

  validarEmail(correo: string): boolean {
    const regex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return regex.test(correo);

  }

  iniciarSesion() {
    this.error = '';

    if (!this.correo || !this.contrasena) {
      this.error = 'Ingrese correo y contraseña';
      return;
    }

    if (!this.validarEmail(this.correo)) {
      this.error = 'Ingrese un correo válido';
      return;
    }

    if (!this.recaptchaToken) {
      this.error = 'Marque la casilla «No soy un robot»';
      return;
    }

    this.cargando = true;

    this.authService.login(
      this.correo,
      this.contrasena,
      this.recaptchaToken
    )
    .subscribe({

      next: (resp) => {

        this.authService.guardarSesion(resp);

        this.wsService.conectar();

        this.cargando = false;

        if (this.authService.requiereCambioPassword()) {
          this.abrirCambioObligatorio();
        } else {
          this.redirigirPorRol();
        }
      },

      error: (err) => {

        this.error =
          err.error?.message ||
          'Error al iniciar sesión';

        if (
          err.status === 401 &&
          err.error?.intentosRestantes !== undefined
        ) {
          this.error +=
            ` (Intentos restantes: ${err.error.intentosRestantes})`;
        }

        this.cargando = false;
        this.recaptcha?.reiniciar();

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
      this.authService.cerrarSesion();
    }
  }
}