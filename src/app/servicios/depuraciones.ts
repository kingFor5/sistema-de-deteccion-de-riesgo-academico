import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { GeneralService } from './general';

export interface ReglasDepuracion {
  dias_retencion: number;
  fecha_hoy: string;
  fecha_corte_maxima: string;
  frase_confirmacion: string;
  motivo_minimo: number;
  motivo_maximo: number;
}

export interface AlcanceDepuracion {
  alertas: number;
  acciones: number;
  seguimientos: number;
  correos: number;
}

export interface EjemploCaso {
  id_alerta: number;
  nombres: string;
  apellidos: string;
  nombre_curso: string | null;
  nivel_riesgo: string;
  ultima_actualizacion: string;
}

export interface VistaPreviaDepuracion extends AlcanceDepuracion {
  criterios: { fecha_corte: string; id_curso: number | null };
  dias_retencion: number;
  fecha_corte_maxima: string;
  ejemplos: EjemploCaso[];
}

export type EstadoDepuracion = 'solicitada' | 'ejecutada' | 'rechazada';

export interface Depuracion {
  id_depuracion: number;
  estado: EstadoDepuracion;
  origen: 'solicitud' | 'directa';
  fecha_corte: string;
  id_curso: number | null;
  nombre_curso: string | null;
  motivo_solicitud: string | null;
  fecha_solicitud: string | null;
  solicitante: string | null;
  motivo_resolucion: string | null;
  fecha_resolucion: string | null;
  resolutor: string | null;
  total_alertas: number | null;
  total_acciones: number | null;
  total_seguimientos: number | null;
  total_correos: number | null;
  tiene_respaldo: boolean;
}

@Injectable({
  providedIn: 'root'
})
export class DepuracionesService {

  private apiUrl: string;

  constructor(
    private http: HttpClient,
    private general: GeneralService
  ) {
    this.apiUrl = this.general.URLSERV + 'depuraciones';
  }

  obtenerReglas(): Observable<ReglasDepuracion> {
    return this.http.get<ReglasDepuracion>(`${this.apiUrl}/reglas`);
  }

  vistaPrevia(fechaCorte: string, idCurso: number | null): Observable<VistaPreviaDepuracion> {
    let params = new HttpParams().set('fecha_corte', fechaCorte);
    if (idCurso) params = params.set('id_curso', String(idCurso));
    return this.http.get<VistaPreviaDepuracion>(`${this.apiUrl}/vista-previa`, { params });
  }

  listar(): Observable<Depuracion[]> {
    return this.http.get<Depuracion[]>(this.apiUrl);
  }

  solicitar(datos: { fecha_corte: string; id_curso: number | null; motivo: string }): Observable<any> {
    return this.http.post<any>(this.apiUrl, datos);
  }

  ejecutar(datos: {
    id_solicitud?: number | null;
    fecha_corte: string;
    id_curso: number | null;
    motivo: string;
    confirmacion: string;
    total_alertas_previsto: number;
  }): Observable<any> {
    return this.http.post<any>(`${this.apiUrl}/ejecutar`, datos);
  }

  rechazar(idDepuracion: number, motivo: string): Observable<any> {
    return this.http.post<any>(`${this.apiUrl}/${idDepuracion}/rechazar`, { motivo });
  }

  descargarRespaldo(idDepuracion: number): Observable<Blob> {
    return this.http.get(`${this.apiUrl}/${idDepuracion}/respaldo`, { responseType: 'blob' });
  }
}