import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface Estudiante {
  id_estudiante?: number;
  nombres: string;
  apellidos: string;
  cedula: string;
  correo?: string;
  telefono?: string;
  fecha_nacimiento?: string;
  direccion?: string;
  id_curso: number;
  id_paralelo: number;
  estado?: 'activo' | 'inactivo';
  codigo_externo?: string;
}

export interface Curso {
  id_curso: number;
  nombre_curso: string;
  descripcion?: string;
  nivel: string;
  seccion: string;
}

export interface Paralelo {
  id_paralelo: number;
  nombre_paralelo: string;
}

@Injectable({
  providedIn: 'root'
})
export class EstudiantesService {

  private api = 'http://localhost:3001/api/estudiantes';
  private cursosApi = 'http://localhost:3001/api/cursos';

  constructor(private http: HttpClient) {}

  // ===== CRUD ESTUDIANTES =====

  obtenerEstudiantes(
    pagina?: number,
    limite?: number,
    id_curso?: number,
    estado?: string
  ): Observable<any> {
    let params = new HttpParams();

    if (pagina !== undefined) params = params.set('pagina', pagina.toString());
    if (limite !== undefined) params = params.set('limite', limite.toString());
    if (id_curso !== undefined) params = params.set('id_curso', id_curso.toString());
    if (estado) params = params.set('estado', estado);

    return this.http.get<any>(this.api, { params });
  }

  obtenerEstudiante(id: number): Observable<Estudiante> {
    return this.http.get<Estudiante>(`${this.api}/${id}`);
  }

  crearEstudiante(estudiante: Estudiante): Observable<any> {
    return this.http.post<any>(this.api, estudiante);
  }

  actualizarEstudiante(id: number, estudiante: Estudiante): Observable<any> {
    return this.http.put<any>(`${this.api}/${id}`, estudiante);
  }

  cambiarEstado(id: number, estado: 'activo' | 'inactivo'): Observable<any> {
    return this.http.patch<any>(`${this.api}/${id}/estado`, { estado });
  }

  eliminarEstudiante(id: number): Observable<any> {
    return this.http.delete<any>(`${this.api}/${id}`);
  }

  // ===== VALIDACIONES =====

  validarCedula(cedula: string): Observable<any> {
    return this.http.get<any>(`${this.api}/validar/cedula/${cedula}`);
  }

  validarCodigo(codigo: string): Observable<any> {
    return this.http.get<any>(`${this.api}/validar/codigo/${codigo}`);
  }

  // ===== CATÁLOGOS =====

  obtenerCursos(): Observable<Curso[]> {
    return this.http.get<Curso[]>(this.cursosApi);
  }

  obtenerParalelosPorCurso(idCurso: number): Observable<Paralelo[]> {
    return this.http.get<Paralelo[]>(`${this.cursosApi}/${idCurso}/paralelos`);
  }

}