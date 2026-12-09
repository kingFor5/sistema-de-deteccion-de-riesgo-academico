import { Component, Input } from '@angular/core';
import { Router } from '@angular/router';

@Component({
  selector: 'app-boton-volver',
  standalone: true,
  templateUrl: './boton-volver.component.html',
  styleUrls: ['./boton-volver.component.scss'],
})
export class BotonVolverComponent {
  @Input() ruta?: string;

  constructor(private router: Router) {}

  get defaultHref(): string {
    if (this.ruta) {
      return this.ruta;
    }

    const rol = localStorage.getItem('rol');
    if (rol === 'docente') return '/dashboard-docente';
    if (rol === 'director') return '/dashboard-director';
    if (rol === 'administrador') return '/dashboard-admin';
    return '/login';
  }

  volver() {
    if (this.ruta) {
      this.router.navigateByUrl(this.ruta);
      return;
    }

    if (window.history.length > 1) {
      window.history.back();
      return;
    }

    this.router.navigateByUrl(this.defaultHref);
  }
}