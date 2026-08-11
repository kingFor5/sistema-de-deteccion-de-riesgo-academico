// src/app/servicios/prediccion.ts
import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { GeneralService } from './general';

export interface ResultadoRiesgo {
  prob_riesgo: number;
  nivel_riesgo: string;
  student_id?: string;
  nombres?: string;
  curso?: string;
  paralelo?: string;
  explicacion?: string;
}

export interface RespuestaPrediccion {
  message: string;
  totalPredicciones: number;
  totalAlertas: number;
  totalOmitidos: number;
  noEncontrados: { student_id: string | null; motivo: string }[];
  resultados: ResultadoRiesgo[];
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
    // ej: http://localhost:3000/api/prediccion/subir-excel
    this.apiUrl = this.general.URLSERV + 'prediccion/subir-excel';
  }

  /**
   * Sube el Excel al backend y le envía también el id del usuario docente.
   */
  subirExcel(file: File, idUsuario: number): Observable<RespuestaPrediccion> {
    const formData = new FormData();
    formData.append('archivo', file);
    formData.append('id_usuario', String(idUsuario));  // 👈 importante

    // NO poner Content-Type manualmente, el navegador lo arma solo
    return this.http.post<RespuestaPrediccion>(this.apiUrl, formData);
  }
}