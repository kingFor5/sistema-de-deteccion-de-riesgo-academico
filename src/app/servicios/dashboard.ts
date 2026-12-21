import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { GeneralService } from './general';

export type EstadoServicioPrediccion = 'activo' | 'despertando' | 'inactivo';

export interface ServicioPrediccion {
  activo: boolean;
  /** 'despertando': no respondió a tiempo (en Render se duerme sin uso y tarda hasta un minuto en despertar). */
  estado?: EstadoServicioPrediccion;
  modelos: number;
  version: string | null;
}

export interface MetricasAdmin {
  servicioPrediccion: ServicioPrediccion;
  estudiantes: {
    total: number;
    activos: number;
  };
  docentes: {
    total: number;
    sinFichaCompleta: number;
    sinMaterias: number;
  };
  usuarios: {
    administradores: number;
    directores: number;
    docentes: number;
  };
  cursos: {
    total: number;
    paralelos: number;
    paralelosSinTutor: number;
  };
  notificaciones: {
    noLeidas: number;
  };
  depuraciones: {
    pendientes: number;
  };
}

export interface NivelesRiesgo { bajo: number; medio: number; alto: number; }

export interface FiltrosDirector { id_curso?: number | null; id_paralelo?: number | null; parcial?: string | null; }

export interface DashboardDirector {
  resumen: {
    estudiantes_activos: number;
    en_riesgo_alto: number;
    alertas_sin_resolver: number;
    intervenciones_pendientes: number;
  };
  filtros: { id_curso: number | null; id_paralelo: number | null; parcial: string | null };
  opciones: { cursos: { id_curso: number; nombre_curso: string; paralelos: { id_paralelo: number; nombre_paralelo: string }[] }[] };
  distribucion_riesgo: NivelesRiesgo;
  evolucion_riesgo: { trimestre: string; alto: number; medio: number; bajo: number; total: number }[];
  riesgo_por_paralelo: { nombre_curso: string; nombre_paralelo: string; alto: number; medio: number; bajo: number }[];
  rendimiento_por_paralelo: { nombre_curso: string; nombre_paralelo: string; promedio: number | null; asistencia_pct: number | null }[];
  materias_reprobadas: { materia: string; estudiantes: number }[];
  gestion_casos: {
    alertas_por_estado: { nueva: number; 'en seguimiento': number; resuelta: number };
    intervenciones_por_estado: { sugerida: number; pendiente: number; completada: number; vencida: number };
  };
  /** Casos de riesgo alto o medio sin resolver, los más urgentes primero (máximo 6). */
  atencion?: CasoAtencion[];
  /** 3.º de Bachillerato: solo riesgo de reprobar (sin abandono ni alertas). */
  tercero_bachillerato?: { con_prediccion: number; en_riesgo: RiesgoTercero[] };
}

export interface RiesgoTercero {
  id_estudiante: number;
  estudiante: string;
  nombre_curso: string;
  nombre_paralelo: string;
  trimestre: string | null;
  prioridad: number | null;
  promedio: number | null;
  materias_bajas: number | null;
}

export interface CasoAtencion {
  id_alerta: number;
  estudiante: string;
  nombre_curso: string;
  nombre_paralelo: string;
  nivel_riesgo: 'alto' | 'medio';
  estado: string;
  horas: number | null;
  materias_bajas: number;
  promedio: number | null;
}

@Injectable({
  providedIn: 'root'
})
export class DashboardService {

  private apiUrl: string;

  constructor(
    private http: HttpClient,
    private general: GeneralService
  ) {
    this.apiUrl = this.general.URLSERV + 'dashboard';
  }

  obtenerMetricasAdmin(): Observable<MetricasAdmin> {
    return this.http.get<MetricasAdmin>(`${this.apiUrl}/admin/metricas`);
  }

  /** Consulta liviana del estado del servicio de predicción (para volver a preguntar mientras despierta). */
  obtenerEstadoServicioPrediccion(): Observable<ServicioPrediccion> {
    return this.http.get<ServicioPrediccion>(`${this.apiUrl}/admin/servicio-prediccion`);
  }

  obtenerDashboardDirector(filtros: FiltrosDirector = {}): Observable<DashboardDirector> {
    return this.http.get<DashboardDirector>(`${this.apiUrl}/director`, { params: this.aParametros(filtros) });
  }

  obtenerPanelDocente(filtros: FiltrosPanelDocente = {}): Observable<PanelDocente> {
    return this.http.get<PanelDocente>(`${this.apiUrl}/docente/panel`, { params: this.aParametros(filtros) });
  }

  private aParametros(filtros: object): HttpParams {
    let params = new HttpParams();
    for (const [clave, valor] of Object.entries(filtros)) {
      if (valor !== null && valor !== undefined && valor !== '') params = params.set(clave, String(valor));
    }
    return params;
  }
}
export interface FiltrosPanelDocente {
  id_asignatura?: number;
  id_curso?: number;
  id_paralelo?: number;
  parcial?: '1' | '2';
}

export interface GrupoDocente {
  id_asignatura: number;
  nombre_asignatura: string;
  id_curso: number;
  nombre_curso: string;
  id_paralelo: number;
  nombre_paralelo: string;
  es_tutor: boolean;
}

export interface EstudiantePanel {
  id_estudiante: number;
  nombre: string;
  nota_t1: number | null;
  nota_t2: number | null;
  faltas_recientes: number;
  comportamiento: number | null;
  nivel_riesgo: 'bajo' | 'medio' | 'alto' | null;
  riesgo_academico: boolean | null;
  con_prediccion: boolean;
  materias: { id_asignatura: number; materia: string; t1: number | null; t2: number | null }[];
  caso: {
    id_alerta: number;
    estado: string;
    pendientes: number;
    vencidas: number;
    proximo_plazo: string | null;
    ultima_accion: string | null;
    protocolo: { codigo: string; etiqueta: string; recomendacion: string | null } | null;
  } | null;
  sugerencia: { id_accion: number; estado: 'por_decidir' | 'aceptada' | 'realizada' | 'descartada' } | null;
}

export interface PanelDocente {
  grupos: GrupoDocente[];
  grupo: GrupoDocente | null;
  parcial: '1' | '2';
  hay_t2: boolean;
  estudiantes: EstudiantePanel[];
}