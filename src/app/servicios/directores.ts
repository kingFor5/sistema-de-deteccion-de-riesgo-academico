import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { GeneralService } from './general';

export interface Director {
  id_usuario?: number;
  nombre: string;
  apellido: string;
  correo: string;
  estado?: 'activo' | 'inactivo';
  ultimo_acceso?: string;
}

@Injectable({
  providedIn: 'root'
})
export class DirectoresService {

  private apiUrl: string;

  constructor(
    private http: HttpClient,
    private general: GeneralService
  ) {
    this.apiUrl = this.general.URLSERV + 'directores';
  }

  obtenerDirectores(filtros?: { estado?: string; buscar?: string }): Observable<Director[]> {
    const params: any = {};
    if (filtros?.estado) params.estado = filtros.estado;
    if (filtros?.buscar) params.buscar = filtros.buscar;

    return this.http.get<Director[]>(this.apiUrl, { params });
  }

  crearDirector(director: Director): Observable<any> {
    return this.http.post<any>(this.apiUrl, director);
  }

  actualizarDirector(id: number, director: Director): Observable<any> {
    return this.http.put<any>(`${this.apiUrl}/${id}`, director);
  }

  cambiarEstado(id: number, estado: 'activo' | 'inactivo'): Observable<any> {
    return this.http.patch<any>(`${this.apiUrl}/${id}/estado`, { estado });
  }
}