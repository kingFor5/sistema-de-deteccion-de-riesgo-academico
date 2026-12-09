import { Component, EventEmitter, Input, Output } from '@angular/core';
import { IonIcon, IonInput } from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { eyeOutline, eyeOffOutline } from 'ionicons/icons';

@Component({
  selector: 'app-campo-password',
  templateUrl: './campo-password.component.html',
  styleUrls: ['./campo-password.component.scss'],
  standalone: true,
  imports: [IonInput, IonIcon]
})
export class CampoPasswordComponent {

  @Input() etiqueta = 'Contraseña';
  @Input() placeholder = '';
  @Input() valor = '';
  @Input() invalido = false;
  @Input() autocompletar: 'current-password' | 'new-password' = 'new-password';

  @Output() valorChange = new EventEmitter<string>();
  @Output() enviar = new EventEmitter<void>();

  visible = false;

  constructor() {
    addIcons({ eyeOutline, eyeOffOutline });
  }

  alternar() {
    this.visible = !this.visible;
  }

  alEscribir(ev: Event) {
    this.valorChange.emit(String((ev as CustomEvent).detail?.value ?? ''));
  }
}