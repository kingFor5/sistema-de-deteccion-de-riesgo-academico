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
  IonLabel
} from '@ionic/angular/standalone';

import { Router } from '@angular/router';

import { AuthService } from '../servicios/auth';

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
    IonLabel
  ]
})
export class LoginPage implements OnInit {

  correo = '';
  contrasena = '';
  error = '';

  constructor(
    private authService: AuthService,
    private router: Router
  ) {}

  ngOnInit() {

    const usuario = localStorage.getItem('usuario');

    if (usuario) {
      this.router.navigate(['/dashboard-docente']);
    }

  }

  iniciarSesion() {

    this.error = '';

    if (!this.correo || !this.contrasena) {

      this.error = 'Ingrese correo y contraseña';
      return;

    }

    this.authService.login(
      this.correo,
      this.contrasena
    )
    .subscribe({

      next: (resp) => {

        console.log('Login correcto', resp);

        this.authService.guardarUsuario(
          resp.usuario
        );

        this.router.navigate([
          '/dashboard-docente'
        ]);

      },

      error: (err) => {

        console.error(err);

        this.error =
          err.error?.message ||
          'Error al iniciar sesión';

      }

    });

  }

}