import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { GeneralService } from './general';

export interface AccionAlerta {
  id_accion: number;
  fecha: string;
  responsable: string | null;
  tipo_accion: 'llamada' | 'reunion' | 'acuerdo' | 'observacion' | 'otro';
  observaciones: string | null;
  adjunto: string | null;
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
    archivo?: File | null
  ): Observable<any> {
    const formData = new FormData();
    formData.append('tipo_accion', tipoAccion);
    formData.append('observaciones', observaciones);

    if (archivo) {
      formData.append('adjunto', archivo);
    }

    return this.http.post<any>(`${this.apiAlertas}/${idAlerta}/acciones`, formData);
  }
}