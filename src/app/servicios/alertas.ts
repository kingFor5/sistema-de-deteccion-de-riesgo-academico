import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { GeneralService } from './general';

export interface AccionSugerida {
  protocolo: string;
  tipo_accion: string;
  tipo_etiqueta: string;
  observaciones: string;
  fecha_limite: string;
  id_usuario_responsable: number | null;
  motivo_responsable?: string;
}

export interface AlertaRiesgo {
  id_alerta: number;
  id_estudiante: number;
  nivel_riesgo: 'bajo' | 'medio' | 'alto';
  probabilidad: number;
  estado: 'nueva' | 'en seguimiento' | 'resuelta';
  fecha_generada: string;
  nombres: string;
  apellidos: string;
  nombre_curso: string;
  nombre_paralelo: string;
  id_docente_responsable?: number;
  nombre_docente_responsable?: string;
  apellido_docente_responsable?: string;
  id_usuario_responsable?: number | null;
  responsable_es_tutor?: boolean;
  accion_sugerida?: AccionSugerida | null;
  fecha_objetivo?: string;
  ultimo_update?: string;
  desactualizada?: boolean;
  protocolo_recomendado?: string | null;
  protocolo_etiqueta?: string | null;
  protocolo_texto?: string | null;
  id_usuario_escalado?: number | null;
  nombre_escalado?: string | null;
  apellido_escalado?: string | null;
  rol_escalado?: 'director' | null;
  fase_actual?: 'docente' | 'director' | 'cerrado';

  promedio_general?: number;
  porcentaje_asistencia?: number;
  materias_bajas?: string;

  notificado?: boolean;

  factores?: string;
}

export interface BannerMetricas {
  volumenRiesgoAlto: number;
  tendenciaSemanal: {
    tendencia: 'subida' | 'bajada' | 'estable';
    variacionPorcentual: number;
    nuevasEstaSemana: number;
    nuevasSemanaAnterior: number;
  };
}

export interface TarjetaCurso {
  id_curso: number;
  nombre_curso: string;
  id_paralelo: number;
  nombre_paralelo: string;
  total_estudiantes: number;
  en_riesgo_alto: number;
  en_riesgo_medio: number;
  en_riesgo_bajo: number;
  porcentaje_alto: number;
  porcentaje_medio: number;
}

export interface CorreoAlertaEnviado {
  id_correo: number;
  id_alerta: number;
  destinatario: string;
  tipo_destinatario: 'tutor' | 'dece' | 'docente';
  nivel_riesgo: string;
  probabilidad: number;
  asunto: string;
  estado_envio: 'enviado' | 'fallido';
  detalle_error: string | null;
  fecha_envio: string;
  id_estudiante: number;
  nombres: string;
  apellidos: string;
  nombre_curso: string;
  nombre_paralelo: string;
}

@Injectable({
  providedIn: 'root',
})
export class AlertasService {
  private apiUrl: string;

  constructor(
    private http: HttpClient,
    private general: GeneralService,
  ) {
    this.apiUrl = this.general.URLSERV + 'alertas';
  }

  obtenerAlertas(filtros?: {
    nivel?: string;
    estado?: string;
    curso?: string;
    paralelo?: string;
    notificacion?: string;
  }): Observable<{ alertas: AlertaRiesgo[] }> {
    let params = new HttpParams();

    if (filtros) {
      if (filtros.nivel) params = params.set('nivel', filtros.nivel);
      if (filtros.estado) params = params.set('estado', filtros.estado);
      if (filtros.curso) params = params.set('curso', filtros.curso);
      if (filtros.paralelo) params = params.set('paralelo', filtros.paralelo);
      if (filtros.notificacion) params = params.set('notificacion', filtros.notificacion);
    }

    return this.http.get<{ alertas: AlertaRiesgo[] }>(this.apiUrl, { params });
  }

  obtenerBanner(): Observable<BannerMetricas> {
    return this.http.get<BannerMetricas>(`${this.apiUrl}/banner`);
  }

  obtenerTarjetasPorCurso(): Observable<TarjetaCurso[]> {
    return this.http.get<TarjetaCurso[]>(`${this.apiUrl}/por-curso`);
  }

  obtenerHistorialCorreos(filtros?: {
    estado_envio?: string;
    tipo_destinatario?: string;
    curso?: string;
  }): Observable<{ correos: CorreoAlertaEnviado[] }> {
    let params = new HttpParams();
    if (filtros?.estado_envio) params = params.set('estado_envio', filtros.estado_envio);
    if (filtros?.tipo_destinatario) params = params.set('tipo_destinatario', filtros.tipo_destinatario);
    if (filtros?.curso) params = params.set('curso', filtros.curso);

    return this.http.get<{ correos: CorreoAlertaEnviado[] }>(`${this.apiUrl}/historial-correos`, { params });
  }

  descargarActaRemision(idAlerta: number): Observable<Blob> {
    return this.http.get(`${this.apiUrl}/${idAlerta}/acta-remision`, { responseType: 'blob' });
  }

  actualizarEstado(idAlerta: number, estado: string) {
    return this.http.put<{ message: string }>(
      `${this.apiUrl}/${idAlerta}/estado`,
      { estado }
    );
  }

  asignarResponsable(
    idAlerta: number,
    idDocente: number,
    fechaObjetivo?: string
  ) {
    return this.http.put<{ message: string }>(
      `${this.apiUrl}/${idAlerta}/asignar`,
      {
        id_docente_responsable: idDocente,
        fecha_objetivo: fechaObjetivo || null,
      }
    );
  }
}