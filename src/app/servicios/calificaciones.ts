import { Injectable } from '@angular/core';
import { HttpClient, HttpParams, HttpResponse } from '@angular/common/http';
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
  comportamiento: number | null;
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
  comportamiento?: number | null;
}

export interface FilaCargaMasiva {
  fila: number;
  cedula: string;
  componentes_originales: Record<string, string | number>;
  comportamiento_original?: string | number;
  nombre?: string;
  id_estudiante?: number;
  componentes_usados?: string[];
  aportes_usados?: string[];
  examen_usado?: string[];
  proyecto_usado?: string[];
  peso_aplicado?: string | null;
  nota_redondeada?: number;
  comportamiento_validado?: number | null;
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

export type TipoActividad = 'tarea' | 'taller' | 'leccion' | 'refuerzo' | 'examen' | 'proyecto';

export interface ColumnaActividad {
  clave: string;
  tipo: TipoActividad;
  numero_item: number;
}

export interface FilaHoja {
  id_estudiante: number;
  nombres: string;
  apellidos: string;
  valores: Record<string, number>;
  nota_final: number | null;
  comportamiento?: number | null;
}

export interface PesosCalificacion {
  aportes: number;
  examen: number;
  proyecto: number;
}

export interface HojaCalificaciones {
  columnas: ColumnaActividad[];
  filas: FilaHoja[];
  pesos: PesosCalificacion;
  periodo: EstadoPeriodo;
}

export interface TrimestrePlantilla {
  n_aportes: number;
  formativa: number | null;
  proyecto: number | null;
  examen: number | null;
  sumativa: number | null;
  trimestral: number | null;
  completa: boolean;
  provisional: boolean;
  escala: string | null;
}

export interface FilaPlantilla {
  fila: number;
  nombre_plantilla: string;
  id_estudiante: number | null;
  nombre_bd: string | null;
  coincidencia: 'exacta' | 'aproximada' | 'ambigua' | 'sin_coincidencia';
  con_errores: boolean;
  trimestres: Record<string, TrimestrePlantilla | null>;
  final: { promedio: number | null; estado: string | null } | null;
  alertas: string[];
}

export interface PrevisualizacionPlantilla {
  datos: { anio: string; curso: string; asignatura: string; docente: string };
  advertencias: string[];
  resumen: {
    estudiantes_plantilla: number;
    estudiantes_bd: number;
    exactas: number;
    aproximadas: number;
    sin_coincidencia: number;
    bd_sin_fila: number;
    trimestres_con_datos: number[];
    trimestres_cerrados: number[];
    por_trimestre: Record<string, {
      estudiantes_con_datos: number;
      completos: number;
      aportes?: string;
      tipos_aportes?: { columna: string; tipo: 'tarea' | 'taller' | 'leccion'; numero_item: number }[];
    }>;
    con_errores: number;
  };
  filas: FilaPlantilla[];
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

  obtenerMateriasDisponibles(idCurso?: number | null, idParalelo?: number | null): Observable<MateriaDisponible[]> {
    const params: Record<string, string> = {};
    if (idCurso) params['id_curso'] = String(idCurso);
    if (idParalelo) params['id_paralelo'] = String(idParalelo);
    return this.http.get<MateriaDisponible[]>(`${this.apiUrl}/materias-disponibles`, { params });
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
    filas: Record<string, string | number>[]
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

  obtenerHoja(idAsignatura: number, idCurso: number, idParalelo: number, parcial: string): Observable<HojaCalificaciones> {
    const params: any = {
      id_asignatura: idAsignatura,
      id_curso: idCurso,
      id_paralelo: idParalelo,
      parcial
    };
    return this.http.get<HojaCalificaciones>(`${this.apiUrl}/hoja`, { params });
  }

  guardarCelda(
    idEstudiante: number, idAsignatura: number, idCurso: number, idParalelo: number,
    parcial: string, tipo: TipoActividad, numeroItem: number, nota: number
  ): Observable<any> {
    return this.http.post<any>(`${this.apiUrl}/hoja/celda`, {
      id_estudiante: idEstudiante,
      id_asignatura: idAsignatura,
      id_curso: idCurso,
      id_paralelo: idParalelo,
      parcial,
      tipo,
      numero_item: numeroItem,
      nota
    });
  }

  eliminarCelda(
    idEstudiante: number, idAsignatura: number, idCurso: number, idParalelo: number,
    parcial: string, tipo: TipoActividad, numeroItem: number
  ): Observable<any> {
    return this.http.request<any>('delete', `${this.apiUrl}/hoja/celda`, {
      body: {
        id_estudiante: idEstudiante,
        id_asignatura: idAsignatura,
        id_curso: idCurso,
        id_paralelo: idParalelo,
        parcial,
        tipo,
        numero_item: numeroItem
      }
    });
  }

  guardarComportamientoHoja(
    idEstudiante: number, idAsignatura: number, idCurso: number, idParalelo: number,
    parcial: string, comportamiento: number | null
  ): Observable<any> {
    return this.http.post<any>(`${this.apiUrl}/hoja/comportamiento`, {
      id_estudiante: idEstudiante,
      id_asignatura: idAsignatura,
      id_curso: idCurso,
      id_paralelo: idParalelo,
      parcial,
      comportamiento
    });
  }

  descargarPlantilla(idCurso: number, idParalelo: number, idAsignatura: number): Observable<HttpResponse<Blob>> {
    const params = new HttpParams()
      .set('id_curso', idCurso).set('id_paralelo', idParalelo).set('id_asignatura', idAsignatura);
    return this.http.get(`${this.apiUrl}/plantilla`, { params, responseType: 'blob', observe: 'response' });
  }

  private formularioPlantilla(archivo: File, idCurso: number, idParalelo: number, idAsignatura: number): FormData {
    const f = new FormData();
    f.append('id_curso', String(idCurso));
    f.append('id_paralelo', String(idParalelo));
    f.append('id_asignatura', String(idAsignatura));
    f.append('archivo', archivo, archivo.name);
    return f;
  }

  previsualizarPlantilla(archivo: File, idCurso: number, idParalelo: number, idAsignatura: number): Observable<PrevisualizacionPlantilla> {
    return this.http.post<PrevisualizacionPlantilla>(`${this.apiUrl}/plantilla/previsualizar`, this.formularioPlantilla(archivo, idCurso, idParalelo, idAsignatura));
  }

  confirmarPlantilla(archivo: File, idCurso: number, idParalelo: number, idAsignatura: number, trimestres: number[]): Observable<any> {
    const f = this.formularioPlantilla(archivo, idCurso, idParalelo, idAsignatura);
    f.append('trimestres', trimestres.join(','));
    return this.http.post<any>(`${this.apiUrl}/plantilla/confirmar`, f);
  }
}