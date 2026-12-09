import { Component, OnDestroy, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { IonContent, IonButton, IonIcon, IonSpinner} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { keyOutline, checkmarkOutline, alertCircleOutline, arrowForwardOutline } from 'ionicons/icons';
import { AuthService } from '../servicios/auth';
import { CampoPasswordComponent } from '../componentes/campo-password/campo-password.component';
import { IndicadorPasswordComponent } from '../componentes/indicador-password/indicador-password.component';
import { EvaluacionPassword, evaluarPassword } from '../utils/password';

@Component({
  selector: 'app-restablecer-password',
  templateUrl: './restablecer-password.page.html',
  styleUrls: ['./restablecer-password.page.scss'],
  standalone: true,
  imports: [
    CommonModule,
    IonContent,
    IonButton,
    IonIcon,
    IonSpinner,
    CampoPasswordComponent,
    IndicadorPasswordComponent
  ]
})
export class RestablecerPasswordPage implements OnInit, OnDestroy {

  token: string | null = null;
  passwordNueva = '';
  confirmarPassword = '';

  cargando = false;
  exito = false;
  error = '';
  tokenAusente = false;

  private temporizador: ReturnType<typeof setTimeout> | null = null;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private authService: AuthService
  ) {
    addIcons({ keyOutline, checkmarkOutline, alertCircleOutline, arrowForwardOutline });
  }

  ngOnInit() {
    this.token = this.route.snapshot.queryParamMap.get('token');
    if (!this.token) {
      this.tokenAusente = true;
    }
  }

  ngOnDestroy() {
    if (this.temporizador) clearTimeout(this.temporizador);
  }

  get evaluacion(): EvaluacionPassword {
    return evaluarPassword(this.passwordNueva);
  }

  get coincide(): boolean {
    return this.confirmarPassword.length > 0 && this.confirmarPassword === this.passwordNueva;
  }

  get puedeEnviar(): boolean {
    return !this.cargando && this.evaluacion.valida && this.coincide;
  }

  limpiarError() {
    if (this.error) this.error = '';
  }

  restablecer() {
    if (this.cargando) return;
    this.error = '';

    if (!this.token) {
      this.error = 'El enlace no es válido. Solicita uno nuevo desde la pantalla de inicio de sesión.';
      return;
    }

    if (!this.passwordNueva || !this.confirmarPassword) {
      this.error = 'Completa ambos campos de contraseña.';
      return;
    }

    if (!this.evaluacion.valida) {
      this.error = 'Tu contraseña aún no cumple todos los requisitos de seguridad.';
      return;
    }

    if (!this.coincide) {
      this.error = 'Las contraseñas no coinciden.';
      return;
    }

    this.cargando = true;

    this.authService.restablecerContrasena(this.token, this.passwordNueva).subscribe({
      next: () => {
        this.cargando = false;
        this.exito = true;
        this.passwordNueva = '';
        this.confirmarPassword = '';
        this.temporizador = setTimeout(() => this.irALogin(), 6000);
      },
      error: (err) => {
        this.cargando = false;
        this.error = err.error?.message || 'No se pudo restablecer la contraseña. El enlace puede haber expirado.';
      }
    });
  }

  irALogin() {
    this.router.navigate(['/login']);
  }
}