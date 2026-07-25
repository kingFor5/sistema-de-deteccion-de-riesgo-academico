import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  IonModal,
  IonHeader,
  IonToolbar,
  IonTitle,
  IonContent,
  IonButton,
  IonButtons,
  IonIcon,
  ModalController
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { closeOutline } from 'ionicons/icons';

@Component({
  selector: 'app-modal-generico',
  templateUrl: './modal-generico.component.html',
  styleUrls: ['./modal-generico.component.scss'],
  standalone: true,
  imports: [
    CommonModule,
    IonModal,
    IonHeader,
    IonToolbar,
    IonTitle,
    IonContent,
    IonButton,
    IonButtons,
    IonIcon
  ]
})
export class ModalGenericoComponent {

  @Input() titulo: string = 'Modal';
  @Input() mostrarBtnCerrar: boolean = true;

  constructor(private modalCtrl: ModalController) {
    addIcons({ closeOutline });
  }

  cerrarModal() {
    this.modalCtrl.dismiss();
  }

}
