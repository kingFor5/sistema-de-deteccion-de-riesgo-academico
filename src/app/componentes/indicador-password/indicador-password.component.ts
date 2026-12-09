import { Component, Input, OnChanges } from '@angular/core';
import { NgFor, NgIf } from '@angular/common';
import { IonIcon } from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { checkmarkCircle, closeCircle, ellipseOutline } from 'ionicons/icons';
import { ContextoPassword, EvaluacionPassword, ReglaPassword, evaluarPassword } from '../../utils/password';

@Component({
  selector: 'app-indicador-password',
  templateUrl: './indicador-password.component.html',
  styleUrls: ['./indicador-password.component.scss'],
  standalone: true,
  imports: [NgFor, NgIf, IonIcon]
})
export class IndicadorPasswordComponent implements OnChanges {

  @Input() password = '';
  @Input() contexto: ContextoPassword = {};
  @Input() confirmacion: string | null = null;

  readonly niveles = [1, 2, 3, 4];

  constructor() {
    addIcons({ checkmarkCircle, closeCircle, ellipseOutline });
  }

  evaluacion: EvaluacionPassword = evaluarPassword('');

  coincide: boolean | null = null;

  ngOnChanges() {
    this.evaluacion = evaluarPassword(this.password, this.contexto);
    this.coincide = this.confirmacion === null || this.confirmacion.length === 0
      ? null
      : this.confirmacion === this.password;
  }

  seguirPorClave(_indice: number, regla: ReglaPassword): string {
    return regla.clave;
  }
}