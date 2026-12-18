import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';

import { AuthService } from '../servicios/auth';
import { WebsocketService } from '../servicios/websocket';

let redirigiendo = false;

export const authInterceptor: HttpInterceptorFn = (req, next) => {

  const router = inject(Router);
  const authService = inject(AuthService);
  const wsService = inject(WebsocketService);

  const token = localStorage.getItem('token');

  if (!token) {
    return next(req);
  }

  const reqClonada = req.clone({
    setHeaders: {
      Authorization: `Bearer ${token}`
    }
  });

  return next(reqClonada).pipe(
    catchError((error: HttpErrorResponse) => {
      // Sesión vencida o no válida: se cierra y se vuelve al inicio de sesión (una sola vez).
      if (error.status === 401 && !req.url.includes('/auth/login') && !redirigiendo) {
        redirigiendo = true;
        wsService.desconectar();
        authService.cerrarSesion();
        router.navigate(['/login'], { queryParams: { sesion: 'expirada' } })
          .finally(() => (redirigiendo = false));
      }
      return throwError(() => error);
    })
  );
};
