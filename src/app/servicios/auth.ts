import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class AuthService {

  private api = 'http://localhost:3001/api/auth';

  constructor(private http: HttpClient) {}

  login(correo: string, contrasena: string): Observable<any> {
    return this.http.post(`${this.api}/login`, {
      correo,
      contrasena
    });
  }

  /*guardarUsuario(usuario: any) {
    localStorage.setItem(
      'usuario',
      JSON.stringify(usuario)
    );

    if (usuario.token) {
      this.guardarToken(usuario.token);
    }

    if (usuario.rol) {
      this.guardarRol(usuario.rol);
    }
  }*/

  guardarSesion(resp:any){

   localStorage.setItem(
      'usuario',
      JSON.stringify(resp.usuario)
   );

   localStorage.setItem(
      'token',
      resp.token
   );

   localStorage.setItem(
      'rol',
      resp.rol
   );

   localStorage.setItem(
      'requiereCambioPassword',
      resp.usuario?.requiere_cambio_password ? '1' : '0'
   );

}

  obtenerUsuario() {
    const usuario = localStorage.getItem('usuario');

    return usuario
      ? JSON.parse(usuario)
      : null;
  }

  obtenerIdUsuario(): number | null {
    const usuario = this.obtenerUsuario();
    return usuario?.id_usuario ?? null;
  }

  // Solo aplica si el usuario logueado tiene rol 'docente' (el backend
  // ya incluye id_docente en la respuesta del login vía LEFT JOIN docentes)
  obtenerIdDocente(): number | null {
    const usuario = this.obtenerUsuario();
    return usuario?.id_docente ?? null;
  }

  cerrarSesion() {
    localStorage.removeItem('usuario');
    localStorage.removeItem('token');
    localStorage.removeItem('rol');
    localStorage.removeItem('requiereCambioPassword');
    this.limpiarIntentos();
  }

  estaLogueado(): boolean {
    return localStorage.getItem('usuario') !== null;
  }

  guardarToken(token: string) {
    localStorage.setItem('token', token);
  }

  obtenerToken(): string | null {
    return localStorage.getItem('token');
  }

  guardarRol(rol: string) {
    localStorage.setItem('rol', rol);
  }

  obtenerRol(): string | null {
    return localStorage.getItem('rol');
  }

  esAdmin(): boolean {
    return this.obtenerRol() === 'administrador';
  }

  esDocente(): boolean {
    return this.obtenerRol() === 'docente';
  }

  recuperarContrasena(correo: string): Observable<any> {
    return this.http.post(`${this.api}/recuperar-password`, {
      correo
    });
  }

  restablecerContrasena(token: string, nuevaContrasena: string): Observable<any> {
    return this.http.post(`${this.api}/restablecer-contrasena`, {
      token,
      nuevaContrasena
    });
  }

  cambiarPassword(passwordActual: string, passwordNueva: string): Observable<any> {
    // El interceptor global (auth.interceptor.ts) agrega el token automáticamente
    return this.http.post(`${this.api}/cambiar-password`, {
      passwordActual,
      passwordNueva
    });
  }

  requiereCambioPassword(): boolean {
    return localStorage.getItem('requiereCambioPassword') === '1';
  }

  marcarPasswordCambiada() {
    localStorage.setItem('requiereCambioPassword', '0');
  }

  // === Métodos de seguridad: reintentos y bloqueo temporal ===

  private MAX_INTENTOS = 5;
  private TIEMPO_BLOQUEO_MIN = 15; // minutos

  registrarIntentoFallido() {
    const intentos = parseInt(localStorage.getItem('loginAttempts') || '0');
    const nuevoIntento = intentos + 1;

    localStorage.setItem('loginAttempts', nuevoIntento.toString());

    if (nuevoIntento >= this.MAX_INTENTOS) {
      const ahora = new Date().getTime();
      const bloqueadoHasta = ahora + (this.TIEMPO_BLOQUEO_MIN * 60 * 1000);
      localStorage.setItem('loginBlockedUntil', bloqueadoHasta.toString());
    }
  }

  validarBloqueo(): boolean {
    const bloqueadoHasta = localStorage.getItem('loginBlockedUntil');

    if (!bloqueadoHasta) {
      return true; // No está bloqueado
    }

    const ahora = new Date().getTime();
    const bloqueadoHastaNum = parseInt(bloqueadoHasta);

    if (ahora > bloqueadoHastaNum) {
      // El bloqueo expiró, limpiar
      this.limpiarIntentos();
      return true; // No está bloqueado
    }

    return false; // Aún está bloqueado
  }

  obtenerIntentosRestantes(): number {
    const intentos = parseInt(localStorage.getItem('loginAttempts') || '0');
    return Math.max(0, this.MAX_INTENTOS - intentos);
  }

  obtenerTiempoBloqueo(): number {
    const bloqueadoHasta = localStorage.getItem('loginBlockedUntil');

    if (!bloqueadoHasta) {
      return 0;
    }

    const ahora = new Date().getTime();
    const bloqueadoHastaNum = parseInt(bloqueadoHasta);
    const diferencia = Math.max(0, bloqueadoHastaNum - ahora);

    return Math.ceil(diferencia / (60 * 1000)); // convertir a minutos
  }

  limpiarIntentos() {
    localStorage.removeItem('loginAttempts');
    localStorage.removeItem('loginBlockedUntil');
  }

}