import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { GeneralService } from './general';

export interface MateriaDisponible {
  id_asignatura: number;
  nombre_asignatura: string;
  docente_nombre?: string;
  docente_apellido?: string;
}

export interface EstudianteNota {
  id_estudiante: number;
  nombres: string;
  apellidos: string;
  cedula: string;
  nota: number | null;
}

export interface EstadoPeriodo {
  cerrado: boolean;
  fecha_cierre: string | null;
}

export interface RosterCalificaciones {
  estudiantes: EstudianteNota[];
  periodo: EstadoPeriodo;
}

export interface RegistroNota {
  id_estudiante: number;
  nota: number;
}

export interface FilaCargaMasiva {
  fila: number;
  cedula: string;
  nota_original: string | number;
  nombre?: string;
  id_estudiante?: number;
  nota_redondeada?: number;
  valido: boolean;
  mensaje: string;
}

export interface ResultadoPrevisualizacion {
  periodo_cerrado: boolean;
  total_filas: number;
  validos: number;
  invalidos: number;
  filas: FilaCargaMasiva[];
}

@Injectable({
  providedIn: 'root'
})
export class CalificacionesService {

  private apiUrl: string;

  constructor(
    private http: HttpClient,
    private general: GeneralService
  ) {
    this.apiUrl = this.general.URLSERV + 'calificaciones';
  }

  obtenerMateriasDisponibles(): Observable<MateriaDisponible[]> {
    return this.http.get<MateriaDisponible[]>(`${this.apiUrl}/materias-disponibles`);
  }

  obtenerRoster(idCurso: number, idParalelo: number, idAsignatura: number, parcial: string): Observable<RosterCalificaciones> {
    const params: any = {
      id_curso: idCurso,
      id_paralelo: idParalelo,
      id_asignatura: idAsignatura,
      parcial
    };
    return this.http.get<RosterCalificaciones>(`${this.apiUrl}/roster`, { params });
  }

  registrarCalificaciones(
    idAsignatura: number,
    idCurso: number,
    idParalelo: number,
    parcial: string,
    registros: RegistroNota[]
  ): Observable<any> {
    return this.http.post<any>(`${this.apiUrl}/registrar`, {
      id_asignatura: idAsignatura,
      id_curso: idCurso,
      id_paralelo: idParalelo,
      parcial,
      registros
    });
  }

  cerrarPeriodo(idAsignatura: number, idCurso: number, idParalelo: number, parcial: string): Observable<any> {
    return this.http.post<any>(`${this.apiUrl}/cerrar-periodo`, {
      id_asignatura: idAsignatura,
      id_curso: idCurso,
      id_paralelo: idParalelo,
      parcial
    });
  }

  reabrirPeriodo(idAsignatura: number, idCurso: number, idParalelo: number, parcial: string): Observable<any> {
    return this.http.post<any>(`${this.apiUrl}/reabrir-periodo`, {
      id_asignatura: idAsignatura,
      id_curso: idCurso,
      id_paralelo: idParalelo,
      parcial
    });
  }

  previsualizarCargaMasiva(
    idCurso: number,
    idParalelo: number,
    idAsignatura: number,
    parcial: string,
    filas: { cedula: string; nota: string }[]
  ): Observable<ResultadoPrevisualizacion> {
    return this.http.post<ResultadoPrevisualizacion>(`${this.apiUrl}/carga-masiva/previsualizar`, {
      id_curso: idCurso,
      id_paralelo: idParalelo,
      id_asignatura: idAsignatura,
      parcial,
      filas
    });
  }

  confirmarCargaMasiva(
    idAsignatura: number,
    idCurso: number,
    idParalelo: number,
    parcial: string,
    registros: RegistroNota[]
  ): Observable<any> {
    return this.http.post<any>(`${this.apiUrl}/carga-masiva/confirmar`, {
      id_asignatura: idAsignatura,
      id_curso: idCurso,
      id_paralelo: idParalelo,
      parcial,
      registros
    });
  }
}