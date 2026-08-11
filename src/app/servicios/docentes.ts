import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { GeneralService } from './general';

export interface Docente {
  id_docente?: number;
  id_usuario?: number;
  nombre: string;
  apellido: string;
  correo: string;
  especialidad?: string;
  titulo?: string;
  estado?: 'activo' | 'inactivo';
  ultimo_acceso?: string;
  total_materias?: number;
}

export interface Materia {
  id_asignatura?: number;
  nombre_asignatura: string;
  descripcion?: string;
}

@Injectable({
  providedIn: 'root'
})
export class DocentesService {

  private apiUrl: string;

  constructor(
    private http: HttpClient,
    private general: GeneralService
  ) {
    this.apiUrl = this.general.URLSERV + 'docentes';
  }

  obtenerDocentes(filtros?: { estado?: string; buscar?: string }): Observable<Docente[]> {
    let params: any = {};
    if (filtros?.estado) params.estado = filtros.estado;
    if (filtros?.buscar) params.buscar = filtros.buscar;

    return this.http.get<Docente[]>(this.apiUrl, { params });
  }

  obtenerDocente(id: number): Observable<Docente> {
    return this.http.get<Docente>(`${this.apiUrl}/${id}`);
  }

  crearDocente(docente: Docente): Observable<any> {
    return this.http.post<any>(this.apiUrl, docente);
  }

  actualizarDocente(id: number, docente: Docente): Observable<any> {
    return this.http.put<any>(`${this.apiUrl}/${id}`, docente);
  }

  cambiarEstado(id: number, estado: 'activo' | 'inactivo'): Observable<any> {
    return this.http.patch<any>(`${this.apiUrl}/${id}/estado`, { estado });
  }

  obtenerMaterias(idDocente: number): Observable<Materia[]> {
    return this.http.get<Materia[]>(`${this.apiUrl}/${idDocente}/materias`);
  }

  asignarMateria(idDocente: number, materia: Materia): Observable<any> {
    return this.http.post<any>(`${this.apiUrl}/${idDocente}/materias`, materia);
  }

  eliminarMateria(idDocente: number, idAsignatura: number): Observable<any> {
    return this.http.delete<any>(`${this.apiUrl}/${idDocente}/materias/${idAsignatura}`);
  }
}