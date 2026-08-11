import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { GeneralService } from './general';

export interface MetricasAdmin {
  estudiantes: {
    total: number;
    activos: number;
  };
  docentes: {
    total: number;
  };
  usuarios: {
    administradores: number;
    docentes: number;
  };
  cursos: {
    total: number;
  };
  alertas: {
    total: number;
    porNivel: {
      bajo: number;
      medio: number;
      alto: number;
    };
    porEstado: {
      nueva: number;
      'en seguimiento': number;
      resuelta: number;
    };
  };
  notificaciones: {
    noLeidas: number;
  };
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
}