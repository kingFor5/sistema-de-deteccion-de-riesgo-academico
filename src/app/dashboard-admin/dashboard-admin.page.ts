import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  IonContent,
  IonHeader,
  IonTitle,
  IonToolbar,
  IonButton,
  IonCard,
  IonCardHeader,
  IonCardTitle,
  IonCardContent,
  IonButtons,
  IonIcon,
  IonGrid,
  IonRow,
  IonCol
} from '@ionic/angular/standalone';
import { Router } from '@angular/router';
import { AuthService } from '../servicios/auth';
import { addIcons } from 'ionicons';
import { logOutOutline, personOutline, alertOutline, notificationsOutline, peopleOutline } from 'ionicons/icons';

@Component({
  selector: 'app-dashboard-admin',
  templateUrl: './dashboard-admin.page.html',
  styleUrls: ['./dashboard-admin.page.scss'],
  standalone: true,
  imports: [
    CommonModule,
    IonContent,
    IonHeader,
    IonTitle,
    IonToolbar,
    IonButton,
    IonCard,
    IonCardHeader,
    IonCardTitle,
    IonCardContent,
    IonButtons,
    IonIcon,
    IonGrid,
    IonRow,
    IonCol
  ]
})
export class DashboardAdminPage implements OnInit {

  usuario: any;

  constructor(
    private authService: AuthService,
    private router: Router
  ) {
    addIcons({ logOutOutline, personOutline, alertOutline, notificationsOutline });
  }

  ngOnInit() {
    this.usuario = this.authService.obtenerUsuario();
  }

  cerrarSesion() {
    this.authService.cerrarSesion();
    this.router.navigate(['/login']);
  }

}
