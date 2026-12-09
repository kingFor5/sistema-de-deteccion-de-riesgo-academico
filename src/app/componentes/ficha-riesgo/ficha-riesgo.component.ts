import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  IonHeader,
  IonToolbar,
  IonTitle,
  IonButtons,
  IonButton,
  IonContent,
  IonFooter,
  ModalController,
} from '@ionic/angular/standalone';
import { AlertaRiesgo } from '../../servicios/alertas';

@Component({
  selector: 'app-ficha-riesgo',
  templateUrl: './ficha-riesgo.component.html',
  styleUrls: ['./ficha-riesgo.component.scss'],
  standalone: true,
  imports: [
    CommonModule,
    IonHeader,
    IonToolbar,
    IonTitle,
    IonButtons,
    IonButton,
    IonContent,
    IonFooter,
  ],
})
export class FichaRiesgoComponent {
  @Input() alerta!: AlertaRiesgo;
  @Input() explicacion = '';
  @Input() protocolo = '';

  constructor(private modalCtrl: ModalController) {}

  cerrar() {
    this.modalCtrl.dismiss(null, 'cerrar');
  }

  generarActa() {
    this.modalCtrl.dismiss(null, 'acta');
  }
}