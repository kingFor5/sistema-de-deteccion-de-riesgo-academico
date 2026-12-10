import { Component, OnDestroy, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { IonBadge, IonButton, IonIcon } from '@ionic/angular/standalone';
import { Subscription } from 'rxjs';
import { addIcons } from 'ionicons';
import { notificationsOutline } from 'ionicons/icons';
import { NotificacionesService } from '../../servicios/notificaciones';
import { WebsocketService } from '../../servicios/websocket';

/**
 * Campana de notificaciones del encabezado. Se usa en todas las pantallas con menú,
 * comparte el número de no leídas y se actualiza al llegar una notificación nueva.
 */
@Component({
  selector: 'app-campana-notificaciones',
  standalone: true,
  imports: [CommonModule, IonButton, IonIcon, IonBadge],
  templateUrl: './campana-notificaciones.component.html',
  styleUrls: ['./campana-notificaciones.component.scss'],
})
export class CampanaNotificacionesComponent implements OnInit, OnDestroy {
  noLeidas = 0;
  private suscripciones = new Subscription();

  constructor(
    private notiService: NotificacionesService,
    private wsService: WebsocketService,
    private router: Router,
  ) {
    addIcons({ notificationsOutline });
  }

  ngOnInit() {
    this.suscripciones.add(this.notiService.noLeidas$.subscribe((n) => (this.noLeidas = n)));
    this.suscripciones.add(this.wsService.nuevaNotificacion$.subscribe(() => this.notiService.refrescarNoLeidas()));
    this.notiService.refrescarNoLeidas();
  }

  ngOnDestroy() {
    this.suscripciones.unsubscribe();
  }

  get etiqueta(): string {
    return this.noLeidas > 99 ? '99+' : String(this.noLeidas);
  }

  abrir() {
    this.router.navigate(['/notificaciones']);
  }
}
