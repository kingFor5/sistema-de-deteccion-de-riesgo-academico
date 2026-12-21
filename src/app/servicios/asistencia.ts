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
  estado: 'asistio' | 'falto' | 'justificado' | 'atraso' | null;
}

export interface RegistroAsistencia {
  id_estudiante: number;
  estado: 'asistio' | 'falto' | 'justificado' | 'atraso';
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

  obtenerMateriasDisponibles(idCurso?: number | null, idParalelo?: number | null): Observable<MateriaDisponible[]> {
    const params: Record<string, string> = {};
    if (idCurso) params['id_curso'] = String(idCurso);
    if (idParalelo) params['id_paralelo'] = String(idParalelo);
    return this.http.get<MateriaDisponible[]>(`${this.apiUrl}/materias-disponibles`, { params });
  }

  obtenerRoster(idCurso: number, idParalelo: number, idAsignatura: number, fecha: string): Observable<EstudianteRoster[]> {
    const params = new HttpParams()
      .set('id_curso', idCurso.toString())
      .set('id_paralelo', idParalelo.toString())
      .set('id_asignatura', idAsignatura.toString())
      .set('fecha', fecha);

    return this.http.get<EstudianteRoster[]>(`${this.apiUrl}/roster`, { params });
  }

  registrarAsistencia(
    idAsignatura: number,
    idCurso: number,
    idParalelo: number,
    fecha: string,
    registros: RegistroAsistencia[]
  ): Observable<any> {
    return this.http.post<any>(`${this.apiUrl}/registrar`, {
      id_asignatura: idAsignatura,
      id_curso: idCurso,
      id_paralelo: idParalelo,
      fecha,
      registros
    });
  }

  obtenerResumen(idCurso: number, idParalelo: number, idAsignatura: number, trimestre: number): Observable<ResumenAsistencia> {
    const params = new HttpParams()
      .set('id_curso', idCurso.toString())
      .set('id_paralelo', idParalelo.toString())
      .set('id_asignatura', idAsignatura.toString())
      .set('trimestre', trimestre.toString());
    return this.http.get<ResumenAsistencia>(`${this.apiUrl}/resumen`, { params });
  }
}

export interface ResumenEstudianteAsistencia {
  id_estudiante: number;
  nombres: string;
  apellidos: string;
  cedula: string;
  asistio: number;
  falto: number;
  justificado: number;
  atraso: number;
  total: number;
  porcentaje_asistencia: number | null;
  fechas: { falto: string[]; justificado: string[]; atraso: string[] };
}

export interface ResumenAsistencia {
  trimestre: number;
  desde: string;
  hasta: string;
  cerrado: boolean;
  clases: number;
  estudiantes: ResumenEstudianteAsistencia[];
}
