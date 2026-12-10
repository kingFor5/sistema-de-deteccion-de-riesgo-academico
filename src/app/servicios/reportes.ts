import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { GeneralService } from './general';

export type TipoReporte = 'rendimiento' | 'asistencia' | 'riesgo' | 'general';

export interface FiltrosReporte {
  id_curso?: number;
  id_paralelo?: number;
  id_asignatura?: number;
  parcial?: string;
  fecha_inicio?: string;
  fecha_fin?: string;
  meses?: number;
}

export interface EstudianteRendimiento {
  id_estudiante: number;
  nombres: string;
  apellidos: string;
  promedio: number | null;
  total_notas: number;
}

export interface ReporteRendimiento {
  estudiantes: EstudianteRendimiento[];
  totalEstudiantes: number;
  conCalificacion: number;
  aprobados: number;
  reprobados: number;
  promedioGeneral: number | null;
}

export interface EstudianteAsistenciaReporte {
  id_estudiante: number;
  nombres: string;
  apellidos: string;
  total: number;
  asistio: number;
  falto: number;
  justificado: number;
  atraso: number;
  porcentaje_asistencia: number | null;
  porcentaje_ausentismo: number | null;
}

export interface ReporteAsistencia {
  estudiantes: EstudianteAsistenciaReporte[];
  promedioAusentismo: number | null;
}

export interface DistribucionRiesgo {
  distribucion: { bajo: number; medio: number; alto: number };
  total: number;
}

export interface PuntoEvolucionRiesgo {
  periodo: string;
  bajo: number;
  medio: number;
  alto: number;
}

export interface ReporteHistorial {
  id_reporte: number;
  tipo: TipoReporte;
  periodo: string;
  ruta_archivo: string;
  fecha_generado: string;
  nombre: string;
  apellido: string;
}

export interface ParametrosJunta {
  parcial?: '1' | '2' | '3' | '';
  id_curso?: number | null;
  id_paralelo?: number | null;
  fecha_junta?: string;
  mensaje?: string;
}

export interface DestinatarioJunta {
  id_usuario: number;
  nombre: string;
  apellido: string;
  correo: string;
}

export interface RespuestaEnvioJunta {
  message: string;
  total: number;
  enviados: number;
  fallidos: { correo: string; error: string }[];
  id_reporte: number;
  archivo: string;
}

@Injectable({
  providedIn: 'root'
})
export class ReportesService {

  private apiUrl: string;

  constructor(
    private http: HttpClient,
    private general: GeneralService
  ) {
    this.apiUrl = this.general.URLSERV + 'reportes';
  }

  private construirParams(filtros: FiltrosReporte): HttpParams {
    let params = new HttpParams();
    Object.entries(filtros).forEach(([clave, valor]) => {
      if (valor !== undefined && valor !== null && valor !== '') {
        params = params.set(clave, String(valor));
      }
    });
    return params;
  }

  verRendimiento(filtros: FiltrosReporte): Observable<ReporteRendimiento> {
    return this.http.get<ReporteRendimiento>(`${this.apiUrl}/rendimiento`, { params: this.construirParams(filtros) });
  }

  verAsistencia(filtros: FiltrosReporte): Observable<ReporteAsistencia> {
    return this.http.get<ReporteAsistencia>(`${this.apiUrl}/asistencia`, { params: this.construirParams(filtros) });
  }

  verRiesgoDistribucion(filtros: FiltrosReporte): Observable<DistribucionRiesgo> {
    return this.http.get<DistribucionRiesgo>(`${this.apiUrl}/riesgo/distribucion`, { params: this.construirParams(filtros) });
  }

  verRiesgoEvolucion(filtros: FiltrosReporte): Observable<{ evolucion: PuntoEvolucionRiesgo[] }> {
    return this.http.get<{ evolucion: PuntoEvolucionRiesgo[] }>(`${this.apiUrl}/riesgo/evolucion`, { params: this.construirParams(filtros) });
  }

  exportar(tipo: TipoReporte, formato: 'pdf' | 'excel', filtros: FiltrosReporte): Observable<Blob> {
    const params = this.construirParams(filtros).set('tipo', tipo).set('formato', formato);
    return this.http.get(`${this.apiUrl}/exportar`, { params, responseType: 'blob' });
  }

  private paramsJunta(p: ParametrosJunta): HttpParams {
    let params = new HttpParams();
    if (p.parcial) params = params.set('parcial', p.parcial);
    if (p.id_curso) params = params.set('id_curso', String(p.id_curso));
    if (p.id_paralelo) params = params.set('id_paralelo', String(p.id_paralelo));
    if (p.fecha_junta) params = params.set('fecha_junta', p.fecha_junta);
    return params;
  }

  destinatariosJunta(p: ParametrosJunta): Observable<{ total: number; docentes: DestinatarioJunta[] }> {
    return this.http.get<{ total: number; docentes: DestinatarioJunta[] }>(`${this.apiUrl}/junta/destinatarios`, { params: this.paramsJunta(p) });
  }

  descargarInformeJunta(p: ParametrosJunta): Observable<Blob> {
    return this.http.get(`${this.apiUrl}/junta/documento`, { params: this.paramsJunta(p), responseType: 'blob' });
  }

  enviarInformeJunta(p: ParametrosJunta): Observable<RespuestaEnvioJunta> {
    return this.http.post<RespuestaEnvioJunta>(`${this.apiUrl}/junta/enviar`, {
      parcial: p.parcial || null,
      id_curso: p.id_curso || null,
      id_paralelo: p.id_paralelo || null,
      fecha_junta: p.fecha_junta || null,
      mensaje: p.mensaje || ''
    });
  }

  obtenerHistorial(): Observable<ReporteHistorial[]> {
    return this.http.get<ReporteHistorial[]>(`${this.apiUrl}/historial`);
  }

  descargarArchivoHistorial(idReporte: number): Observable<Blob> {
    return this.http.get(`${this.apiUrl}/archivo/${idReporte}`, { responseType: 'blob' });
  }
}