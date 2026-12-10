import { Injectable, inject } from '@angular/core';
import { GeneralService } from './general';
import { Subject } from 'rxjs';
import { io, Socket } from 'socket.io-client';
import { AuthService } from './auth';

export interface NotificacionTiempoReal {
  titulo: string;
  mensaje: string;
  prioridad: 'critica' | 'alta' | 'media';
  fecha: string;
}

@Injectable({
  providedIn: 'root'
})
export class WebsocketService {

  private socket: Socket | null = null;
  private tokenSocket: string | null = null;
  private urlSocket = inject(GeneralService).URLSOCKET;

  public nuevaNotificacion$ = new Subject<NotificacionTiempoReal>();

  constructor(private authService: AuthService) {}

  conectar() {
    const token = this.authService.obtenerToken();
    if (!token) return;

    if (this.socket && this.tokenSocket === token) return;

    this.desconectar();
    this.tokenSocket = token;

    this.socket = io(this.urlSocket, {
      auth: { token },
      transports: ['websocket'],
    });

    this.socket.on('connect', () => {
      console.log('🔌 Conectado a notificaciones en tiempo real');
    });

    this.socket.on('connect_error', (err) => {
      console.warn('No se pudo conectar el WebSocket de notificaciones:', err.message);
    });

    this.socket.on('notificacion-nueva', (payload: NotificacionTiempoReal) => {
      this.nuevaNotificacion$.next(payload);
    });
  }

  desconectar() {
    this.socket?.disconnect();
    this.socket = null;
    this.tokenSocket = null;
  }
}