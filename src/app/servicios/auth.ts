import { Injectable, inject } from '@angular/core';
import { GeneralService } from './general';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface RegistroAcceso {
  id_acceso: number;
  correo_intentado: string;
  exitoso: number;
  motivo: string | null;
  ip_origen: string | null;
  fecha_hora: string;
  nombre: string | null;
  apellido: string | null;
  rol: string | null;
}

@Injectable({
  providedIn: 'root'
})
export class AuthService {

  private api = inject(GeneralService).URLSERV + 'auth';

  constructor(private http: HttpClient) {}

  login(correo: string, contrasena: string, recaptchaToken: string): Observable<any> {
    return this.http.post(`${this.api}/login`, {
      correo,
      contrasena,
      recaptchaToken
    });
  }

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

  obtenerIdDocente(): number | null {
    const usuario = this.obtenerUsuario();
    return usuario?.id_docente ?? null;
  }

  cerrarSesion() {
    localStorage.removeItem('usuario');
    localStorage.removeItem('token');
    localStorage.removeItem('rol');
    localStorage.removeItem('requiereCambioPassword');
  }

  estaLogueado(): boolean {
    return localStorage.getItem('usuario') !== null;
  }

  obtenerToken(): string | null {
    return localStorage.getItem('token');
  }

  obtenerRol(): string | null {
    return localStorage.getItem('rol');
  }

  recuperarContrasena(correo: string): Observable<any> {
    return this.http.post(`${this.api}/recuperar-password`, {
      correo
    });
  }

  restablecerContrasena(token: string, passwordNueva: string): Observable<any> {
    return this.http.post(`${this.api}/restablecer-password`, {
      token,
      passwordNueva
    });
  }

  cambiarPassword(passwordActual: string, passwordNueva: string): Observable<any> {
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

  obtenerRegistroAccesos(filtros?: { exitoso?: '0' | '1'; correo?: string }): Observable<{ registros: RegistroAcceso[] }> {
    let params = new HttpParams();
    if (filtros?.exitoso) params = params.set('exitoso', filtros.exitoso);
    if (filtros?.correo) params = params.set('correo', filtros.correo);

    return this.http.get<{ registros: RegistroAcceso[] }>(`${this.api}/registro-accesos`, { params });
  }
}