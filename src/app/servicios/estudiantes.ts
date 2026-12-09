import { Injectable, inject } from '@angular/core';
import { GeneralService } from './general';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface Representante {
  tipo_representante: 'padre' | 'madre' | 'representante';
  nombre_completo?: string | null;
  documento_identidad?: string | null;
  fecha_nacimiento?: string | null;
  nacionalidad?: string | null;
  vive?: 0 | 1 | null;
  edad?: number | null;
  escolaridad?: string | null;
  ocupacion?: string | null;
  estado_civil?: string | null;
  correo?: string | null;
  telefono?: string | null;
  telefono_convencional?: string | null;
  direccion?: string | null;
  trabaja?: 0 | 1 | null;
  direccion_trabajo?: string | null;
  telefono_trabajo?: string | null;
  parentesco?: string | null;
}

export interface Estudiante {
  id_estudiante?: number;

  nombres: string;
  apellidos: string;
  cedula: string;
  tipo_documento?: string;
  correo?: string;
  telefono?: string;
  telefono_convencional?: string | null;
  fecha_nacimiento?: string;
  direccion?: string;
  lugar_nacimiento?: string | null;
  provincia_nacimiento?: string | null;
  nacionalidad?: string | null;
  genero?: 'Masculino' | 'Femenino' | null;

  id_curso: number;
  id_paralelo: number;
  estado?: 'activo' | 'inactivo';
  codigo_externo?: string;
  repitencia_previa?: 0 | 1;

  representantes?: Representante[];

  carnet_discapacidad?: 0 | 1 | null;
  tipo_discapacidad?: string | null;
  porcentaje_discapacidad?: number | null;
  problemas_salud?: string | null;
  emergencia_llamar_a?: string | null;

  autorizacion_responsable_nombre?: string;
  autorizacion_fecha?: string;
  autorizacion_firma_base64?: string;

  id_anio_lectivo_actualizacion?: number | null;
  fecha_actualizacion?: string;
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

  private api = inject(GeneralService).URLSERV + 'estudiantes';
  private cursosApi = inject(GeneralService).URLSERV + 'cursos';

  constructor(private http: HttpClient) {}

  obtenerEstudiantes(
    pagina?: number,
    limite?: number,
    id_curso?: number,
    estado?: string
  ): Observable<any> {
    let params = new HttpParams();

    if (pagina !== undefined) params = params.set('page', pagina.toString());
    if (limite !== undefined) params = params.set('limit', limite.toString());
    if (id_curso !== undefined) params = params.set('curso', id_curso.toString());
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

  obtenerCursos(): Observable<Curso[]> {
    return this.http.get<Curso[]>(this.cursosApi);
  }

  obtenerParalelosPorCurso(idCurso: number): Observable<Paralelo[]> {
    return this.http.get<Paralelo[]>(`${this.cursosApi}/${idCurso}/paralelos`);
  }

}