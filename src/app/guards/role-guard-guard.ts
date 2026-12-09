import { CanActivateFn, Router } from '@angular/router';
import { inject } from '@angular/core';
import { ToastController } from '@ionic/angular';
import { AuthService } from '../servicios/auth';

export const roleGuard = (rolesPermitidos: string[]): CanActivateFn => {
  return () => {
    const router = inject(Router);
    const authService = inject(AuthService);
    const toastCtrl = inject(ToastController);

    const rol = authService.obtenerRol();

    if (rol && rolesPermitidos.includes(rol)) {
      return true;
    }

    const destinoPorRol: Record<string, string> = {
      administrador: '/dashboard-admin',
      docente: '/dashboard-docente',
      director: '/dashboard-director',
    };
    const destino = destinoPorRol[rol || ''] || '/login';

    toastCtrl.create({
      message: 'No tienes acceso a esa sección.',
      duration: 2500,
      color: 'warning',
      position: 'top',
    }).then(t => t.present());

    return router.createUrlTree([destino]);
  };
};