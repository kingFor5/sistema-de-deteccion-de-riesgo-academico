import { Injectable } from '@angular/core';
import { Router } from '@angular/router';
import { ToastController } from '@ionic/angular';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class GeneralService {
  /**
   * 1 = local | 2 = producción (nube)
   * cámbialo según necesites, o expón un setter para moverlo en runtime.
   */
  proceso: number = 1;

  /** URLs base que usarán tus endpoints e imágenes */
  public URLSERV: string = '';
  public imgurl: string = '';

  constructor(
    private router: Router,
    private toast: ToastController,
    private http: HttpClient
  ) {
    this.configureBaseUrls();
  }

  /**
   * Configura las URLs según "proceso"
   */
  private configureBaseUrls(): void {
    if (this.proceso === 1) {
      // LOCAL
      this.URLSERV = 'http://localhost:3001/api/';
      this.imgurl  = 'http://localhost:3001/';
    } else {
      // PRODUCCIÓN (NUBE) — PERSONALIZA ESTAS URLS PARA TU TESIS
      this.URLSERV = 'https://TU-DOMINIO-O-IP:PUERTO/api/';
      this.imgurl  = 'https://TU-DOMINIO-O-IP:PUERTO/';
    }
  }

  /**
   * Permite cambiar el entorno en caliente (por si quieres un toggle en la app)
   */
  setProceso(value: 1 | 2): void {
    this.proceso = value;
    this.configureBaseUrls();
  }

  /** ========= UTILIDADES DE UI ========= */

  async mostrarToast(mensaje: string, duracion = 2000, posicion: 'top'|'middle'|'bottom' = 'bottom') {
    const t = await this.toast.create({ message: mensaje, duration: duracion, position: posicion });
    await t.present();
  }

  /** ========= AUTENTICACIÓN Y SESIÓN ========= */

  saveToken(token: string) {
    localStorage.setItem('token', token);
  }
  getToken(): string | null {
    return localStorage.getItem('token');
  }
  removeToken() {
    localStorage.removeItem('token');
  }

  saveUsuario(usuario: any) {
    localStorage.setItem('usuario', JSON.stringify(usuario));
  }
  getUsuario(): any | null {
    const u = localStorage.getItem('usuario');
    return u ? JSON.parse(u) : null;
  }
  getRol(): string | null {
    const u = this.getUsuario();
    return u?.rol ?? null;
  }

  logout() {
    this.removeToken();
    localStorage.removeItem('usuario');
    this.router.navigate(['/login']);
    this.mostrarToast('Sesión cerrada');
  }

  /** ========= HTTP HELPERS ========= */

  private buildHeaders(extra?: Record<string, string>): HttpHeaders {
    let headers = new HttpHeaders({ 'Content-Type': 'application/json' });
    const token = this.getToken();
    if (token) headers = headers.set('Authorization', `Bearer ${token}`);
    if (extra) {
      Object.entries(extra).forEach(([k, v]) => (headers = headers.set(k, v)));
    }
    return headers;
  }

  get<T>(endpoint: string, params?: any, extraHeaders?: Record<string,string>): Observable<T> {
    return this.http.get<T>(`${this.URLSERV}${endpoint}`, {
      headers: this.buildHeaders(extraHeaders),
      params
    });
  }

  post<T>(endpoint: string, body: any, extraHeaders?: Record<string,string>): Observable<T> {
    return this.http.post<T>(`${this.URLSERV}${endpoint}`, body, {
      headers: this.buildHeaders(extraHeaders)
    });
  }

  put<T>(endpoint: string, body: any, extraHeaders?: Record<string,string>): Observable<T> {
    return this.http.put<T>(`${this.URLSERV}${endpoint}`, body, {
      headers: this.buildHeaders(extraHeaders)
    });
  }

  delete<T>(endpoint: string, params?: any, extraHeaders?: Record<string,string>): Observable<T> {
    return this.http.delete<T>(`${this.URLSERV}${endpoint}`, {
      headers: this.buildHeaders(extraHeaders),
      params
    });
  }

  /** ========= EJEMPLOS DE ENDPOINTS (ADÁPTALOS A TU TESIS) ========= */

  // Salud del backend
  getHealth() {
    return this.get<{ ok: boolean }>('health');
  }

  // Auth
  login(email: string, password: string) {
    return this.post<{ token: string; usuario: any }>('clientes/login', { email, password });
  }

  // Clientes (CRUD)
  listarClientes() {
    return this.get<any[]>('clientes');
  }

  crearCliente(data: { nombre: string; email: string; password?: string }) {
    return this.post('clientes', data);
  }

  // Subida de archivos (ejemplo)
  subirArchivo(endpoint: string, file: File) {
    const form = new FormData();
    form.append('file', file);
    // En uploads normalmente NO envíes Content-Type json
    const headers = this.buildHeaders();
    const cleanHeaders = headers.delete('Content-Type');
    return this.http.post(`${this.URLSERV}${endpoint}`, form, { headers: cleanHeaders });
  }
}
