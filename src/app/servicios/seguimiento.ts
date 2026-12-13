import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { GeneralService } from './general';

export type TipoAccion =
  | 'llamada_representante'
  | 'reunion_representante'
  | 'derivacion_dece'
  | 'tutoria_academica'
  | 'seguimiento_psicologico'
  | 'plan_nivelacion'
  | 'otro';

/** Cómo respondió el estudiante después de una intervención (se pide al completarla). */
export type ResultadoEstudiante = 'mejoro' | 'se_mantuvo' | 'empeoro';
export const RESULTADOS_ESTUDIANTE: { value: ResultadoEstudiante; label: string; color: string }[] = [
  { value: 'mejoro', label: 'Mejoró', color: 'success' },
  { value: 'se_mantuvo', label: 'Se mantuvo', color: 'medium' },
  { value: 'empeoro', label: 'Empeoró', color: 'danger' },
];
export const etiquetaResultado = (valor?: string | null): string =>
  RESULTADOS_ESTUDIANTE.find((r) => r.value === valor)?.label ?? '';
export const colorResultado = (valor?: string | null): string =>
  RESULTADOS_ESTUDIANTE.find((r) => r.value === valor)?.color ?? 'medium';
/** Botones para un diálogo de Ionic: cada uno confirma con su resultado (role = valor). */
export const botonesResultado = () => [
  { text: 'Cancelar', role: 'cancel' },
  ...RESULTADOS_ESTUDIANTE.map((r) => ({ text: r.label, role: r.value })),
];
export const esResultadoEstudiante = (role?: string): role is ResultadoEstudiante =>
  RESULTADOS_ESTUDIANTE.some((r) => r.value === role);

export const TIPOS_ACCION: { value: TipoAccion; label: string }[] = [
  { value: 'llamada_representante', label: 'Llamada al representante' },
  { value: 'reunion_representante', label: 'Reunión con el representante' },
  { value: 'derivacion_dece', label: 'Derivación al DECE' },
  { value: 'tutoria_academica', label: 'Tutoría académica' },
  { value: 'seguimiento_psicologico', label: 'Seguimiento psicológico' },
  { value: 'plan_nivelacion', label: 'Plan de nivelación' },
  { value: 'otro', label: 'Otro' },
];

export interface AccionAlerta {
  id_accion: number;
  id_alerta: number;
  fecha: string;
  responsable: string | null;
  id_responsable: number | null;
  responsable_nombre?: string | null;
  responsable_apellido?: string | null;
  tipo_accion: TipoAccion;
  fecha_limite: string | null;
  estado_accion: 'pendiente' | 'completada' | 'vencida' | 'sugerida' | 'descartada';
  observaciones: string | null;
  resultado_estudiante?: ResultadoEstudiante | null;
  adjunto: string | null;
  id_archivo?: number | null;
  nombre_asignatura?: string | null;
  trimestre_origen?: '1' | '2' | null;
}

export interface IntervencionPanel extends AccionAlerta {
  id_estudiante: number;
  estudiante_nombres: string;
  estudiante_apellidos: string;
  nombre_curso: string;
  nombre_paralelo: string;
  nivel_riesgo: 'bajo' | 'medio' | 'alto';
}

export interface RespuestaPanelIntervenciones {
  total: number;
  vencidas: number;
  pendientes: number;
  sugeridas?: number;
  completadas?: number;
  intervenciones: IntervencionPanel[];
}

export interface CasoSeguimiento {
  id_seguimiento: number;
  id_alerta: number;
  id_docente: number;
  acciones: string | null;
  observaciones: string | null;
  fecha_inicio: string;
  fecha_cierre: string | null;
  resultado: string | null;
  docente_nombre: string;
  docente_apellido: string;
}

export interface RespuestaCaso {
  caso: CasoSeguimiento | null;
  /** Seguimiento ya cerrado de un caso que se reabrió por una nueva predicción (historial). */
  seguimiento_anterior?: CasoSeguimiento | null;
  acciones: AccionAlerta[];
}

@Injectable({
  providedIn: 'root'
})
export class SeguimientoService {

  private apiSeguimiento: string;
  private apiAlertas: string;

  constructor(
    private http: HttpClient,
    private general: GeneralService
  ) {
    this.apiSeguimiento = this.general.URLSERV + 'seguimiento';
    this.apiAlertas = this.general.URLSERV + 'alertas';
  }

  obtenerCaso(idAlerta: number): Observable<RespuestaCaso> {
    return this.http.get<RespuestaCaso>(`${this.apiSeguimiento}/${idAlerta}`);
  }

  iniciarCaso(idAlerta: number, planInicial?: string): Observable<any> {
    return this.http.post<any>(`${this.apiSeguimiento}/${idAlerta}/iniciar`, {
      acciones: planInicial || undefined
    });
  }

  cerrarCaso(idAlerta: number, resultado: string, observaciones?: string): Observable<any> {
    return this.http.post<any>(`${this.apiSeguimiento}/${idAlerta}/cerrar`, {
      resultado,
      observaciones: observaciones || undefined
    });
  }

  registrarAccion(
    idAlerta: number,
    tipoAccion: string,
    observaciones: string,
    archivo: File | null | undefined,
    resultadoEstudiante: ResultadoEstudiante
  ): Observable<any> {
    const formData = new FormData();
    formData.append('tipo_accion', tipoAccion);
    formData.append('observaciones', observaciones);
    formData.append('resultado_estudiante', resultadoEstudiante);

    if (archivo) {
      formData.append('adjunto', archivo);
    }

    return this.http.post<any>(`${this.apiAlertas}/${idAlerta}/acciones`, formData);
  }

  descargarAdjunto(idAccion: number): Observable<Blob> {
    return this.http.get(`${this.apiAlertas}/acciones/${idAccion}/adjunto`, { responseType: 'blob' });
  }

  asignarPlanAccion(
    idAlerta: number,
    idResponsable: number,
    tipoAccion: TipoAccion,
    fechaLimite: string,
    observaciones?: string
  ): Observable<any> {
    return this.http.post<any>(`${this.apiAlertas}/${idAlerta}/plan-accion`, {
      id_responsable: idResponsable,
      tipo_accion: tipoAccion,
      fecha_limite: fechaLimite,
      observaciones: observaciones || undefined
    });
  }

  completarAccion(idAccion: number, observaciones: string, resultadoEstudiante: ResultadoEstudiante): Observable<any> {
    return this.http.patch<any>(`${this.apiAlertas}/acciones/${idAccion}/completar`, {
      observaciones: observaciones || undefined,
      resultado_estudiante: resultadoEstudiante,
    });
  }

  decidirSugerencia(idAccion: number, decision: 'aceptar' | 'descartar', motivo?: string): Observable<{ message: string }> {
    return this.http.patch<{ message: string }>(`${this.apiAlertas}/acciones/${idAccion}/decidir`, {
      decision,
      motivo: motivo || undefined
    });
  }

  obtenerPanelIntervenciones(filtros?: { estado?: 'pendiente' | 'vencida' | 'sugerida' | 'completada'; id_responsable?: number }): Observable<RespuestaPanelIntervenciones> {
    const params: any = {};
    if (filtros?.estado) params.estado = filtros.estado;
    if (filtros?.id_responsable) params.id_responsable = filtros.id_responsable;

    return this.http.get<RespuestaPanelIntervenciones>(`${this.apiAlertas}/panel-intervenciones`, { params });
  }
}