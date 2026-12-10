import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { GeneralService } from './general';

export type Trimestre = '1' | '2';

export interface ResultadoRiesgo {
  prob_riesgo: number;
  nivel_riesgo: string | null;
  abandono_aplica?: boolean;
  tipo_prioridad?: string;
  student_id?: string;
  id_estudiante?: number;
  nombres?: string;
  curso?: string;
  paralelo?: string;
  explicacion?: string;
  trimestre?: Trimestre | null;
  en_riesgo_academico?: boolean | null;
  en_riesgo_trim_siguiente?: boolean | null;
  modelo_version?: string | null;
  promedio?: number | null;
  asistencia?: number | null;
  materias_bajas?: string | null;
}

export interface OmitidoPrediccion {
  student_id: string | null;
  nombres?: string;
  motivo: string;
}

export interface RespuestaPrediccion {
  message: string;
  origen?: 'excel' | 'plataforma';
  id_curso?: number;
  id_paralelo?: number;
  trimestre?: Trimestre;
  abandono_aplica?: boolean;
  materias_totales_curso?: number;
  totalPredicciones: number;
  totalAlertas: number;
  totalOmitidos: number;
  noEncontrados: OmitidoPrediccion[];
  resultados: ResultadoRiesgo[];
}

export interface PuntoHistorico {
  nivel_riesgo: 'bajo' | 'medio' | 'alto';
  probabilidad: number | string;
  promedio_general?: number;
  porcentaje_asistencia?: number;
  origen: 'excel' | 'plataforma';
  fecha_registro: string;
  trimestre?: Trimestre | null;
  en_riesgo_academico?: number | boolean | null;
  en_riesgo_trim_siguiente?: number | boolean | null;
  modelo_version?: string | null;
}

export interface OverridesSimulacion {
  promedio_t1?: number;
  materias_bajo7_t1?: number;
  nota_min_t1?: number;
  promedio_t2?: number;
  materias_bajo7_t2?: number;
  nota_min_t2?: number;
}

export interface EscenarioSimulacion {
  valores: Record<string, any>;
  nivel_riesgo: string;
  prob_riesgo: number;
  riesgo_academico_anio?: boolean;
  riesgo_trimestre_siguiente?: boolean | null;
}

export interface RespuestaSimulacion {
  estudiante: { id_estudiante: number; nombres: string; apellidos: string };
  trimestre: Trimestre;
  escenario_actual: EscenarioSimulacion;
  escenario_simulado: EscenarioSimulacion;
  diferencia_probabilidad: number;
  mejora: boolean;
}

export interface GestionCasos {
  casos: number;
  con_accion: number;
  cobertura_pct: number | null;
  resueltos: number;
  con_mejora: number;
  eficacia_pct: number | null;
  con_plazo_vencido: number;
  escalados: number;
}

export interface MttrDocente {
  id_usuario: number;
  nombre: string;
  apellido: string;
  casos_atendidos: number;
  mttr_horas: number;
}

export interface TiempoRespuesta {
  global_horas: number | null;
  docentes_total: number;
  por_docente: MttrDocente[];
}

export interface IntervencionResponsable {
  id_usuario: number;
  nombre: string;
  apellido: string;
  completadas: number;
  pendientes: number;
  vencidas: number;
  total: number;
}

/** Cómo respondieron los estudiantes después de cada tipo de intervención completada. */
export interface EfectividadTipo {
  tipo_accion: string;
  mejoro: number;
  se_mantuvo: number;
  empeoro: number;
  total: number;
  mejoro_pct: number | null;
}

export interface RespuestaKpis {
  umbral_escalamiento_horas: number;
  gestion: GestionCasos;
  tiempo_respuesta: TiempoRespuesta;
  efectividad_por_tipo: EfectividadTipo[];
  intervenciones_por_responsable: IntervencionResponsable[];
  /** Intervenciones sugeridas por el sistema que nadie ha aceptado ni descartado. */
  sugerencias_por_decidir?: { intervenciones: number; casos: number };
}

@Injectable({
  providedIn: 'root'
})
export class PrediccionService {

  private apiUrl: string;

  constructor(
    private http: HttpClient,
    private general: GeneralService,
  ) {
    this.apiUrl = this.general.URLSERV + 'prediccion';
  }

  obtenerKpis(): Observable<RespuestaKpis> {
    return this.http.get<RespuestaKpis>(`${this.apiUrl}/kpis`);
  }

  simularImpacto(idEstudiante: number, trimestre: Trimestre, overrides: OverridesSimulacion): Observable<RespuestaSimulacion> {
    return this.http.post<RespuestaSimulacion>(`${this.apiUrl}/simular`, {
      id_estudiante: idEstudiante,
      trimestre,
      overrides
    });
  }

  obtenerHistorico(idEstudiante: number): Observable<{ id_estudiante: number; historico: PuntoHistorico[] }> {
    return this.http.get<{ id_estudiante: number; historico: PuntoHistorico[] }>(
      `${this.apiUrl}/historico/${idEstudiante}`
    );
  }

  predecirDesdeBD(idCurso: number, idParalelo: number, trimestre: Trimestre): Observable<RespuestaPrediccion> {
    return this.http.post<RespuestaPrediccion>(`${this.apiUrl}/predecir-bd`, {
      id_curso: idCurso,
      id_paralelo: idParalelo,
      trimestre,
    });
  }

  obtenerUltimosResultados(idCurso: number, idParalelo: number): Observable<{
    resultados: ResultadoRiesgo[];
    totalPredicciones: number;
    fecha_ultima: string | null;
  }> {
    return this.http.get<{ resultados: ResultadoRiesgo[]; totalPredicciones: number; fecha_ultima: string | null }>(
      `${this.apiUrl}/ultimos`,
      { params: { id_curso: idCurso, id_paralelo: idParalelo } }
    );
  }

  exportarUltimoLote(idCurso?: number | null, idParalelo?: number | null): Observable<Blob> {
    const url = `${this.apiUrl}/exportar-ultimo`;

    let params = new HttpParams();
    if (idCurso) params = params.set('id_curso', String(idCurso));
    if (idParalelo) params = params.set('id_paralelo', String(idParalelo));

    return this.http.get(url, { params, responseType: 'blob' });
  }
}