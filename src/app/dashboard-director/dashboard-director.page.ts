import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  IonContent, IonHeader, IonTitle, IonToolbar, IonButton, IonButtons, IonIcon,
  IonChip, IonLabel, IonCard, IonCardHeader, IonCardTitle, IonCardContent, IonSpinner, IonText, IonGrid, IonRow, IonCol } from '@ionic/angular/standalone';
import { Router, RouterModule } from '@angular/router';
import { AuthService } from '../servicios/auth';
import { addIcons } from 'ionicons';
import { logOutOutline, notificationsOutline, barChartOutline, documentTextOutline } from 'ionicons/icons';
import { PanelRiesgoComponent } from '../componentes/panel-riesgo/panel-riesgo.component';

@Component({
  selector: 'app-dashboard-director',
  templateUrl: './dashboard-director.page.html',
  styleUrls: ['./dashboard-director.page.scss'],
  standalone: true,
  imports: [IonCol, IonRow, IonGrid, IonText, IonSpinner, IonCardContent, IonCardTitle, IonCardHeader, IonCard, 
    CommonModule, RouterModule,
    IonContent, IonHeader, IonTitle, IonToolbar, IonButton, IonButtons, IonIcon,
    IonChip, IonLabel,
    PanelRiesgoComponent,
  ]
})
export class DashboardDirectorPage implements OnInit {

  usuario: any;

  constructor(
    private authService: AuthService,
    private router: Router
  ) {
    addIcons({ logOutOutline, notificationsOutline, barChartOutline, documentTextOutline });
  }

  ngOnInit() {
    this.usuario = this.authService.obtenerUsuario();
  }

  irNotificaciones() { this.router.navigate(['/notificaciones']); }
  irReporteAsistencia() { this.router.navigate(['/reporte-asistencia']); }
  irReportes() { this.router.navigate(['/reportes']); }

  cerrarSesion() {
    this.authService.cerrarSesion();
    this.router.navigate(['/login']);
  }
}