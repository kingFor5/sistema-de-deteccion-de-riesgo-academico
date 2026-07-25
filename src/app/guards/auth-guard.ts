import { CanActivateFn, Router } from '@angular/router';
import { inject } from '@angular/core';

export const authGuard: CanActivateFn = () => {

  const router = inject(Router);

  const usuario = localStorage.getItem('usuario');
  const token = localStorage.getItem('token');
  const requiereCambio = localStorage.getItem('requiereCambioPassword') === '1';

  if (usuario && token && !requiereCambio) {
    return true;
  }

  return router.createUrlTree(['/login']);
  
};