// src/app/servicios/alertas.ts
import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { GeneralService } from './general';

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
  fecha_objetivo?: string;

  promedio_general?: number;
  porcentaje_asistencia?: number;
  materias_bajas?: string;

  // 👇 explicación textual del modelo (viene de ar.factores)
  factores?: string;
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
  }): Observable<{ alertas: AlertaRiesgo[] }> {
    let params = new HttpParams();

    if (filtros) {
      if (filtros.nivel) params = params.set('nivel', filtros.nivel);
      if (filtros.estado) params = params.set('estado', filtros.estado);
      if (filtros.curso) params = params.set('curso', filtros.curso);
      if (filtros.paralelo) params = params.set('paralelo', filtros.paralelo);
    }

    return this.http.get<{ alertas: AlertaRiesgo[] }>(this.apiUrl, { params });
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
