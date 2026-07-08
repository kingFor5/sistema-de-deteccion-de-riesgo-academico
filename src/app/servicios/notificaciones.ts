// src/app/servicios/notificaciones.ts
import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { GeneralService } from './general';

export type PrioridadNotificacion = 'critica' | 'alta' | 'media';

export interface Notificacion {
  id_notificacion: number;
  id_usuario: number;
  tipo: string;        // ej: 'alerta_riesgo'
  titulo: string;
  mensaje: string;
  prioridad: PrioridadNotificacion;
  leido: 0 | 1;
  fecha_creacion: string;
}

@Injectable({
  providedIn: 'root',
})
export class NotificacionesService {
  private apiUrl: string;

  constructor(
    private http: HttpClient,
    private general: GeneralService,
  ) {
    this.apiUrl = this.general.URLSERV + 'notificaciones';
  }

  // Obtiene la lista de notificaciones del usuario
  obtenerNotificaciones(
    idUsuario: number,
    soloNoLeidas: boolean = false
  ): Observable<{ notificaciones: Notificacion[] }> {
    let params = new HttpParams().set('id_usuario', idUsuario);

    if (soloNoLeidas) {
      params = params.set('soloNoLeidas', '1');
    }

    return this.http.get<{ notificaciones: Notificacion[] }>(this.apiUrl, { params });
  }

  // Cuenta cuántas notificaciones no leídas tiene el usuario
  contarNoLeidas(idUsuario: number): Observable<{ total: number }> {
    const params = new HttpParams().set('id_usuario', idUsuario);
    return this.http.get<{ total: number }>(`${this.apiUrl}/no-leidas/contador`, {
      params,
    });
  }

  // Marca una notificación como leída
  marcarComoLeida(idNotificacion: number, idUsuario: number) {
    return this.http.put<{ message: string }>(
      `${this.apiUrl}/${idNotificacion}/leida`,
      { id_usuario: idUsuario }
    );
  }
}
