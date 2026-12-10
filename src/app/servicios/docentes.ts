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
  tipo_documento?: 'Cédula' | 'Pasaporte';
  cedula?: string | null;
  fecha_nacimiento?: string | null;
  genero?: 'Masculino' | 'Femenino' | '' | null;
  telefono?: string | null;
  direccion?: string | null;
  id_titulo?: number | null;
  id_especialidad?: number | null;
  especialidad?: string;
  titulo?: string;
  registro_senescyt?: string | null;
  titulo_verificado?: boolean;
  titulo_verificado_por?: string | null;
  titulo_verificado_en?: string | null;
  id_tipo_contrato?: number | null;
  tipo_contrato?: string | null;
  fecha_ingreso?: string | null;
  estado?: 'activo' | 'inactivo';
  ultimo_acceso?: string;
  total_materias?: number;
}

export interface RespuestaVerificacion {
  message: string;
  titulo_verificado: boolean;
  titulo_verificado_por: string | null;
  titulo_verificado_en: string | null;
}

export interface ParaleloOcupado {
  id_paralelo: number;
  nombre_paralelo: string;
  nombre_curso: string;
  id_docente: number;
  docente: string;
}

export interface Materia {
  id_asignatura?: number;
  nombre_asignatura: string;
  descripcion?: string;
}

export interface CursoAsignadoMateria {
  id_paralelo: number;
  nombre_paralelo: string;
  id_curso: number;
  nombre_curso: string;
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

  /** Docentes activos con solo id de usuario y nombre: para elegir responsable (también lo usan los docentes). */
  obtenerResponsables(): Observable<Pick<Docente, 'id_usuario' | 'nombre' | 'apellido'>[]> {
    return this.http.get<Pick<Docente, 'id_usuario' | 'nombre' | 'apellido'>[]>(`${this.apiUrl}/responsables`);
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

  verificarTitulo(id: number): Observable<RespuestaVerificacion> {
    return this.http.post<RespuestaVerificacion>(`${this.apiUrl}/${id}/verificar-titulo`, {});
  }

  quitarVerificacionTitulo(id: number): Observable<RespuestaVerificacion> {
    return this.http.delete<RespuestaVerificacion>(`${this.apiUrl}/${id}/verificar-titulo`);
  }

  cambiarEstado(id: number, estado: 'activo' | 'inactivo'): Observable<any> {
    return this.http.patch<any>(`${this.apiUrl}/${id}/estado`, { estado });
  }

  obtenerMaterias(idDocente: number): Observable<Materia[]> {
    return this.http.get<Materia[]>(`${this.apiUrl}/${idDocente}/materias`);
  }

  asignarMateria(idDocente: number, idMateria: number): Observable<any> {
    return this.http.post<any>(`${this.apiUrl}/${idDocente}/materias`, { id_materia: idMateria });
  }

  eliminarMateria(idDocente: number, idAsignatura: number): Observable<any> {
    return this.http.delete<any>(`${this.apiUrl}/${idDocente}/materias/${idAsignatura}`);
  }

  listarParalelosOcupados(idAsignatura: number): Observable<ParaleloOcupado[]> {
    return this.http.get<ParaleloOcupado[]>(`${this.apiUrl}/materias/${idAsignatura}/ocupados`);
  }

  listarCursosDeMateria(idAsignatura: number): Observable<CursoAsignadoMateria[]> {
    return this.http.get<CursoAsignadoMateria[]>(`${this.apiUrl}/materias/${idAsignatura}/cursos`);
  }

  asignarMateriaACursos(idAsignatura: number, paralelos: number[]): Observable<any> {
    return this.http.post<any>(`${this.apiUrl}/materias/${idAsignatura}/cursos`, { paralelos });
  }

  quitarMateriaDeCurso(idAsignatura: number, idParalelo: number): Observable<any> {
    return this.http.delete<any>(`${this.apiUrl}/materias/${idAsignatura}/cursos/${idParalelo}`);
  }
}