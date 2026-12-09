import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IonicModule, ModalController } from '@ionic/angular';
import { AlertaRiesgo } from '../../servicios/alertas';

@Component({
  selector: 'app-explicabilidad-modal',
  standalone: true,
  imports: [CommonModule, IonicModule],
  templateUrl: './explicabilidad-modal.component.html',
  styleUrls: ['./explicabilidad-modal.component.scss'],
})
export class ExplicabilidadModalComponent {
  @Input() alerta!: AlertaRiesgo;

  constructor(private modalCtrl: ModalController) {}

  get listaFactores(): string[] {
    if (!this.alerta?.factores) return [];
    return this.alerta.factores.split(' / ').map((f) => f.trim()).filter(Boolean);
  }

  colorNivel(): string {
    if (this.alerta?.nivel_riesgo === 'alto') return 'danger';
    if (this.alerta?.nivel_riesgo === 'medio') return 'warning';
    return 'success';
  }

  cerrar() {
    this.modalCtrl.dismiss();
  }
}