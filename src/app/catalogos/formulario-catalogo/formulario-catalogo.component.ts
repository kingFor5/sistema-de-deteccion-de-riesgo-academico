import { AfterViewInit, Component, Input, OnInit, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { IonIcon, IonInput, IonSpinner, ModalController } from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import {
  addOutline,
  alertCircleOutline,
  checkmarkOutline,
  closeOutline,
  createOutline,
  informationCircleOutline
} from 'ionicons/icons';
import { Observable } from 'rxjs';

@Component({
  selector: 'app-formulario-catalogo',
  templateUrl: './formulario-catalogo.component.html',
  styleUrls: ['./formulario-catalogo.component.scss'],
  standalone: true,
  imports: [CommonModule, FormsModule, IonIcon, IonInput, IonSpinner]
})
export class FormularioCatalogoComponent implements OnInit, AfterViewInit {
  @Input() modo: 'nuevo' | 'editar' = 'nuevo';
  @Input() categoria = '';
  @Input() singular = '';
  @Input() ejemplo = '';
  @Input() descripcion = '';
  @Input() valor = '';
  @Input() enUso = 0;
  @Input() pronombre = 'lo';
  @Input() maxLen = 100;
  @Input() dondeSeOfrece = '';
  @Input() accion!: (nombre: string) => Observable<unknown>;

  @ViewChild('campo') campo?: IonInput;

  valorOriginal = '';
  error = '';
  guardando = false;

  constructor(private modalCtrl: ModalController) {
    addIcons({
      'add-outline': addOutline,
      'alert-circle-outline': alertCircleOutline,
      'checkmark-outline': checkmarkOutline,
      'close-outline': closeOutline,
      'create-outline': createOutline,
      'information-circle-outline': informationCircleOutline
    });
  }

  ngOnInit() {
    this.valorOriginal = this.valor;
  }

  ngAfterViewInit() {
    setTimeout(() => void this.campo?.setFocus(), 300);
  }

  alEscribir() {
    if (this.error) this.error = '';
  }

  cerrar() {
    if (this.guardando) return;
    void this.modalCtrl.dismiss(null, 'cancel');
  }

  guardar() {
    if (this.guardando) return;
    const nombre = (this.valor || '').replace(/\s+/g, ' ').trim();
    if (nombre.length < 3) {
      this.error = 'Escribe al menos 3 letras.';
      return;
    }
    if (this.modo === 'editar' && nombre === this.valorOriginal) {
      void this.modalCtrl.dismiss(null, 'cancel');
      return;
    }
    this.guardando = true;
    this.error = '';
    this.accion(nombre).subscribe({
      next: () => {
        this.guardando = false;
        void this.modalCtrl.dismiss({ nombre }, 'confirmar');
      },
      error: (err) => {
        this.guardando = false;
        this.error = err?.error?.message || 'No se pudo guardar. Inténtalo de nuevo.';
      }
    });
  }
}