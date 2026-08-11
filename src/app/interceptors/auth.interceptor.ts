import { HttpInterceptorFn } from '@angular/common/http';

/**
 * Interceptor funcional (Angular 17+) que agrega automáticamente
 * el header "Authorization: Bearer <token>" a TODAS las peticiones HTTP
 * salientes, siempre que exista un token guardado en localStorage.
 *
 * Esto evita tener que agregar el header manualmente en cada servicio
 * (AlertasService, NotificacionesService, EstudiantesService, etc.).
 */
export const authInterceptor: HttpInterceptorFn = (req, next) => {

  const token = localStorage.getItem('token');

  if (!token) {
    return next(req);
  }

  const reqClonada = req.clone({
    setHeaders: {
      Authorization: `Bearer ${token}`
    }
  });

  return next(reqClonada);
};