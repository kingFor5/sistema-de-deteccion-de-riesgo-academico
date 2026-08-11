import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  IonHeader,
  IonToolbar,
  IonTitle,
  IonButtons,
  IonButton,
  IonContent,
  IonItem,
  IonLabel,
  IonList,
  IonIcon,
  IonText,
  IonSpinner,
  IonBadge,
  ModalController
} from '@ionic/angular/standalone';
import { CalificacionesService, FilaCargaMasiva, ResultadoPrevisualizacion } from '../../servicios/calificaciones';
import { addIcons } from 'ionicons';
import { documentTextOutline, checkmarkCircleOutline, closeCircleOutline } from 'ionicons/icons';

@Component({
  selector: 'app-carga-masiva-calificaciones',
  templateUrl: './carga-masiva-calificaciones.component.html',
  styleUrls: ['./carga-masiva-calificaciones.component.scss'],
  standalone: true,
  imports: [
    CommonModule,
    IonHeader,
    IonToolbar,
    IonTitle,
    IonButtons,
    IonButton,
    IonContent,
    IonItem,
    IonLabel,
    IonList,
    IonIcon,
    IonText,
    IonSpinner,
    IonBadge
  ]
})
export class CargaMasivaCalificacionesComponent {

  @Input() idCurso!: number;
  @Input() idParalelo!: number;
  @Input() idAsignatura!: number;
  @Input() parcial!: string;

  nombreArchivo = '';
  resultado: ResultadoPrevisualizacion | null = null;

  procesando = false;
  guardando = false;
  error = '';

  constructor(
    private calificacionesService: CalificacionesService,
    private modalCtrl: ModalController
  ) {
    addIcons({ documentTextOutline, checkmarkCircleOutline, closeCircleOutline });
  }

  onArchivoSeleccionado(event: Event) {
    const input = event.target as HTMLInputElement;
    const archivo = input.files?.[0];
    if (!archivo) return;

    this.nombreArchivo = archivo.name;
    this.resultado = null;
    this.error = '';
    this.procesando = true;

    const lector = new FileReader();
    lector.onload = () => {
      try {
        const texto = String(lector.result || '');
        const filas = this.parsearCSV(texto);

        if (filas.length === 0) {
          this.error = 'El archivo no tiene filas de datos (¿solo tiene el encabezado?)';
          this.procesando = false;
          return;
        }

        this.calificacionesService.previsualizarCargaMasiva(
          this.idCurso, this.idParalelo, this.idAsignatura, this.parcial, filas
        ).subscribe({
          next: (resp) => {
            this.resultado = resp;
            this.procesando = false;
          },
          error: (err) => {
            console.error('Error al previsualizar:', err);
            this.error = err.error?.message || 'Error al procesar el archivo';
            this.procesando = false;
          }
        });
      } catch (e) {
        console.error('Error al leer el CSV:', e);
        this.error = 'No se pudo leer el archivo. Verifica que sea un CSV válido.';
        this.procesando = false;
      }
    };

    lector.readAsText(archivo, 'UTF-8');
  }

  /**
   * Parser simple de CSV: espera encabezado "Cedula,Nota" (en cualquier orden
   * de mayúsculas) y una fila por estudiante. Separador: coma.
   */
  private parsearCSV(texto: string): { cedula: string; nota: string }[] {
    const lineas = texto
      .split(/\r?\n/)
      .map(l => l.trim())
      .filter(l => l.length > 0);

    if (lineas.length === 0) return [];

    const encabezado = lineas[0].split(',').map(h => h.trim().toLowerCase());
    const indiceCedula = encabezado.findIndex(h => h.includes('cedula') || h.includes('cédula'));
    const indiceNota = encabezado.findIndex(h => h.includes('nota'));

    if (indiceCedula === -1 || indiceNota === -1) {
      throw new Error('El CSV debe tener columnas "Cedula" y "Nota"');
    }

    return lineas.slice(1).map(linea => {
      const columnas = linea.split(',').map(c => c.trim().replace(/^"|"$/g, ''));
      return {
        cedula: columnas[indiceCedula] || '',
        nota: columnas[indiceNota] || ''
      };
    });
  }

  guardarValidos() {
    if (!this.resultado) return;

    const registros = this.resultado.filas
      .filter(f => f.valido && f.id_estudiante !== undefined && f.nota_redondeada !== undefined)
      .map(f => ({ id_estudiante: f.id_estudiante!, nota: f.nota_redondeada! }));

    if (registros.length === 0) return;

    this.guardando = true;

    this.calificacionesService.confirmarCargaMasiva(
      this.idAsignatura, this.idCurso, this.idParalelo, this.parcial, registros
    ).subscribe({
      next: () => {
        this.guardando = false;
        this.modalCtrl.dismiss({ guardado: true });
      },
      error: (err) => {
        console.error('Error al confirmar carga masiva:', err);
        this.error = err.error?.message || 'Error al guardar las calificaciones';
        this.guardando = false;
      }
    });
  }

  cerrar() {
    this.modalCtrl.dismiss();
  }

}