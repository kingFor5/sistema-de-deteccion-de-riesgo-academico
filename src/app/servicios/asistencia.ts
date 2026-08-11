import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { GeneralService } from './general';

export interface MateriaDisponible {
  id_asignatura: number;
  nombre_asignatura: string;
  docente_nombre?: string;
  docente_apellido?: string;
}

export interface EstudianteRoster {
  id_estudiante: number;
  nombres: string;
  apellidos: string;
  cedula: string;
  estado: 'asistió' | 'faltó' | 'justificado' | null;
}

export interface RegistroAsistencia {
  id_estudiante: number;
  estado: 'asistió' | 'faltó' | 'justificado';
}

export interface IndicadorEstudiante {
  id_estudiante: number;
  total_sesiones: number;
  asistio: number;
  falto: number;
  justificado: number;
  porcentaje_asistencia: number | null;
  porcentaje_ausentismo: number | null;
}

export interface IndicadorCursoEstudiante {
  id_estudiante: number;
  nombres: string;
  apellidos: string;
  total: number;
  asistio: number;
  falto: number;
  justificado: number;
  porcentaje_asistencia: number | null;
  porcentaje_ausentismo: number | null;
}

export interface IndicadorCurso {
  estudiantes: IndicadorCursoEstudiante[];
  promedio_ausentismo_curso: number | null;
}

@Injectable({
  providedIn: 'root'
})
export class AsistenciaService {

  private apiUrl: string;

  constructor(
    private http: HttpClient,
    private general: GeneralService
  ) {
    this.apiUrl = this.general.URLSERV + 'asistencia';
  }

  obtenerMateriasDisponibles(): Observable<MateriaDisponible[]> {
    return this.http.get<MateriaDisponible[]>(`${this.apiUrl}/materias-disponibles`);
  }

  obtenerRoster(idCurso: number, idParalelo: number, idAsignatura: number, fecha: string): Observable<EstudianteRoster[]> {
    const params = new HttpParams()
      .set('id_curso', idCurso.toString())
      .set('id_paralelo', idParalelo.toString())
      .set('id_asignatura', idAsignatura.toString())
      .set('fecha', fecha);

    return this.http.get<EstudianteRoster[]>(`${this.apiUrl}/roster`, { params });
  }

  registrarAsistencia(idAsignatura: number, fecha: string, registros: RegistroAsistencia[]): Observable<any> {
    return this.http.post<any>(`${this.apiUrl}/registrar`, {
      id_asignatura: idAsignatura,
      fecha,
      registros
    });
  }

  obtenerIndicadorEstudiante(idEstudiante: number): Observable<IndicadorEstudiante> {
    return this.http.get<IndicadorEstudiante>(`${this.apiUrl}/estudiante/${idEstudiante}/indicador`);
  }

  obtenerIndicadorCurso(
    idCurso: number,
    idParalelo: number,
    filtros?: { fecha_inicio?: string; fecha_fin?: string; id_asignatura?: number }
  ): Observable<IndicadorCurso> {
    let params = new HttpParams();
    if (filtros?.fecha_inicio) params = params.set('fecha_inicio', filtros.fecha_inicio);
    if (filtros?.fecha_fin) params = params.set('fecha_fin', filtros.fecha_fin);
    if (filtros?.id_asignatura) params = params.set('id_asignatura', filtros.id_asignatura.toString());

    return this.http.get<IndicadorCurso>(
      `${this.apiUrl}/curso/${idCurso}/paralelo/${idParalelo}/indicador`,
      { params }
    );
  }

  exportarCSV(
    idCurso: number,
    idParalelo: number,
    filtros?: { fecha_inicio?: string; fecha_fin?: string; id_asignatura?: number }
  ): Observable<Blob> {
    let params = new HttpParams()
      .set('id_curso', idCurso.toString())
      .set('id_paralelo', idParalelo.toString());

    if (filtros?.fecha_inicio) params = params.set('fecha_inicio', filtros.fecha_inicio);
    if (filtros?.fecha_fin) params = params.set('fecha_fin', filtros.fecha_fin);
    if (filtros?.id_asignatura) params = params.set('id_asignatura', filtros.id_asignatura.toString());

    return this.http.get(`${this.apiUrl}/exportar`, { params, responseType: 'blob' });
  }
}