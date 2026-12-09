import { Component } from '@angular/core';
import { NavigationStart, Router } from '@angular/router';
import { filter } from 'rxjs/operators';
import { IonApp, IonRouterOutlet } from '@ionic/angular/standalone';
import { SidebarMenuComponent } from './componentes/sidebar-menu/sidebar-menu.component';
import { AuthService } from './servicios/auth';
import { WebsocketService } from './servicios/websocket';

@Component({
  selector: 'app-root',
  templateUrl: 'app.component.html',
  imports: [IonApp, IonRouterOutlet, SidebarMenuComponent],
})
export class AppComponent {
  constructor(
    private authService: AuthService,
    private wsService: WebsocketService,
    private router: Router
  ) {
    this.router.events
      .pipe(filter((evento) => evento instanceof NavigationStart))
      .subscribe(() => (document.activeElement as HTMLElement | null)?.blur?.());

    if (this.authService.estaLogueado()) {
      this.wsService.conectar();
    }
  }
}