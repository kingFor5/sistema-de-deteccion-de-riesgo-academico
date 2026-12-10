import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { BehaviorSubject, Observable, tap } from 'rxjs';
import { GeneralService } from './general';
import { AuthService } from './auth';

export type PrioridadNotificacion = 'critica' | 'alta' | 'media';

export interface Notificacion {
  id_notificacion: number;
  id_usuario: number;
  tipo: string;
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
  private authService = inject(AuthService);

  /** Cantidad de notificaciones sin leer del usuario, compartida por la campana de todas las pantallas. */
  readonly noLeidas$ = new BehaviorSubject<number>(0);

  constructor(
    private http: HttpClient,
    private general: GeneralService,
  ) {
    this.apiUrl = this.general.URLSERV + 'notificaciones';
  }

  /** Vuelve a contar las notificaciones sin leer y avisa a todas las campanas. */
  refrescarNoLeidas(): void {
    const idUsuario = this.authService.obtenerIdUsuario();
    if (!idUsuario) {
      this.noLeidas$.next(0);
      return;
    }
    this.http.get<{ total: number }>(`${this.apiUrl}/no-leidas/contador`).subscribe({
      next: (resp) => this.noLeidas$.next(Number(resp.total) || 0),
      error: () => { /* si falla, la campana conserva el último número */ },
    });
  }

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

  marcarTodasComoLeidas() {
    return this.http.put<{ message: string; actualizadas: number }>(`${this.apiUrl}/marcar-todas`, {})
      .pipe(tap(() => this.refrescarNoLeidas()));
  }

  marcarComoLeida(idNotificacion: number, idUsuario: number) {
    return this.http.put<{ message: string }>(
      `${this.apiUrl}/${idNotificacion}/leida`,
      { id_usuario: idUsuario }
    ).pipe(tap(() => this.refrescarNoLeidas()));
  }
}