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

  guardarUsuario(usuario: any) {
    localStorage.setItem(
      'usuario',
      JSON.stringify(usuario)
    );
  }

  obtenerUsuario() {
    const usuario = localStorage.getItem('usuario');

    return usuario
      ? JSON.parse(usuario)
      : null;
  }

  cerrarSesion() {
    localStorage.removeItem('usuario');
  }

  estaLogueado(): boolean {
    return localStorage.getItem('usuario') !== null;
  }

}