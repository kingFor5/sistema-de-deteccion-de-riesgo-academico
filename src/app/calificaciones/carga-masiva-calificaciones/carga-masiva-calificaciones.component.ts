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
import * as XLSX from 'xlsx';
import {
  CalificacionesService,
  ResultadoPrevisualizacion,
  PrevisualizacionPlantilla,
  FilaPlantilla,
  TrimestrePlantilla
} from '../../servicios/calificaciones';
import { addIcons } from 'ionicons';
import {
  documentTextOutline,
  checkmarkCircleOutline,
  closeCircleOutline,
  downloadOutline,
  informationCircleOutline
} from 'ionicons/icons';

const ALIAS_CEDULA = ['cedula', 'cédula', 'ci', 'identificacion', 'identificación'];
const ALIAS_COMPORTAMIENTO = ['comportamiento', 'conducta'];

function normalizarClave(texto: string): string {
  return texto
    .trim()
    .toLowerCase()
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, '_');
}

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

  modo: 'plantilla' | 'simple' = 'plantilla';
  descargando = false;
  procesandoPlantilla = false;
  guardandoPlantilla = false;
  errorPlantilla = '';
  archivoPlantilla: File | null = null;
  nombrePlantilla = '';
  previa: PrevisualizacionPlantilla | null = null;
  trimestresElegidos = new Set<number>();

  nombreArchivo = '';
  resultado: ResultadoPrevisualizacion | null = null;

  procesando = false;
  guardando = false;
  error = '';

  constructor(
    private calificacionesService: CalificacionesService,
    private modalCtrl: ModalController
  ) {
    addIcons({
      documentTextOutline,
      checkmarkCircleOutline,
      closeCircleOutline,
      downloadOutline,
      informationCircleOutline,
      'document-text-outline': documentTextOutline,
      'download-outline': downloadOutline,
      'information-circle-outline': informationCircleOutline
    });
  }

  onArchivoSeleccionado(event: Event) {
    const input = event.target as HTMLInputElement;
    const archivo = input.files?.[0];
    if (!archivo) return;

    this.nombreArchivo = archivo.name;
    this.resultado = null;
    this.error = '';
    this.procesando = true;

    const esCSV = archivo.name.toLowerCase().endsWith('.csv');
    const lector = new FileReader();

    lector.onload = () => {
      try {
        const filas = esCSV
          ? this.parsearCSV(String(lector.result || ''))
          : this.parsearXLSX(lector.result as ArrayBuffer);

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
        console.error('Error al leer el archivo:', e);
        this.error = e instanceof Error ? e.message : 'No se pudo leer el archivo.';
        this.procesando = false;
      }
    };

    if (esCSV) {
      lector.readAsText(archivo, 'UTF-8');
    } else {
      lector.readAsArrayBuffer(archivo);
    }
  }

  private parsearXLSX(buffer: ArrayBuffer): Record<string, string | number>[] {
    const libro = XLSX.read(buffer, { type: 'array' });
    const hoja = libro.Sheets[libro.SheetNames[0]];
    const filasCrudas: Record<string, any>[] = XLSX.utils.sheet_to_json(hoja, { defval: '' });

    return filasCrudas.map(filaCruda => {
      const filaNormalizada: Record<string, string | number> = {};

      for (const [claveOriginal, valor] of Object.entries(filaCruda)) {
        const claveNorm = normalizarClave(claveOriginal);

        if (ALIAS_CEDULA.includes(claveNorm)) {
          filaNormalizada['cedula'] = String(valor).trim();
        } else if (ALIAS_COMPORTAMIENTO.includes(claveNorm)) {
          filaNormalizada['comportamiento'] = valor;
        } else {
          filaNormalizada[claveNorm] = valor;
        }
      }

      return filaNormalizada;
    });
  }

  private parsearCSV(texto: string): Record<string, string | number>[] {
    const lineas = texto
      .split(/\r?\n/)
      .map(l => l.trim())
      .filter(l => l.length > 0);

    if (lineas.length === 0) return [];

    const encabezado = lineas[0].split(',').map(h => normalizarClave(h));
    const indiceCedula = encabezado.findIndex(h => ALIAS_CEDULA.includes(h));

    if (indiceCedula === -1) {
      throw new Error('El archivo debe tener una columna "Cedula"');
    }

    return lineas.slice(1).map(linea => {
      const columnas = linea.split(',').map(c => c.trim().replace(/^"|"$/g, ''));
      const fila: Record<string, string | number> = {};

      encabezado.forEach((clave, idx) => {
        const valor = columnas[idx] ?? '';
        if (ALIAS_CEDULA.includes(clave)) {
          fila['cedula'] = valor;
        } else if (ALIAS_COMPORTAMIENTO.includes(clave)) {
          fila['comportamiento'] = valor;
        } else {
          fila[clave] = valor;
        }
      });

      return fila;
    });
  }

  private async mensajeDeError(err: any, porDefecto: string): Promise<string> {
    try {
      if (err?.error instanceof Blob) return JSON.parse(await err.error.text())?.message || porDefecto;
      return err?.error?.message || porDefecto;
    } catch {
      return porDefecto;
    }
  }

  descargarPlantilla() {
    this.descargando = true;
    this.errorPlantilla = '';
    this.calificacionesService.descargarPlantilla(this.idCurso, this.idParalelo, this.idAsignatura).subscribe({
      next: (resp) => {
        const disp = resp.headers.get('Content-Disposition') || '';
        const nombre = /filename="?([^";]+)"?/i.exec(disp)?.[1] || 'FORMATO_NOTAS.xlsx';
        const url = URL.createObjectURL(resp.body as Blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = nombre;
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(url);
        this.descargando = false;
      },
      error: async (err) => {
        this.errorPlantilla = await this.mensajeDeError(err, 'No se pudo descargar la plantilla.');
        this.descargando = false;
      }
    });
  }

  onPlantillaSeleccionada(event: Event) {
    const input = event.target as HTMLInputElement;
    const archivo = input.files?.[0];
    if (!archivo) return;
    this.previa = null;
    this.errorPlantilla = '';
    if (!archivo.name.toLowerCase().endsWith('.xlsx')) {
      this.errorPlantilla = 'Sube la plantilla en formato .xlsx (Excel).';
      return;
    }
    this.archivoPlantilla = archivo;
    this.nombrePlantilla = archivo.name;
    this.procesandoPlantilla = true;
    this.calificacionesService.previsualizarPlantilla(archivo, this.idCurso, this.idParalelo, this.idAsignatura).subscribe({
      next: (resp) => {
        this.previa = resp;
        this.trimestresElegidos = new Set(resp.resumen.trimestres_con_datos.filter(t => !resp.resumen.trimestres_cerrados.includes(t)));
        this.procesandoPlantilla = false;
      },
      error: async (err) => {
        this.errorPlantilla = await this.mensajeDeError(err, 'No se pudo leer la plantilla.');
        this.procesandoPlantilla = false;
      }
    });
  }

  cerrado(t: number): boolean {
    return !!this.previa?.resumen.trimestres_cerrados.includes(t);
  }

  alternarTrimestre(t: number) {
    if (this.cerrado(t)) return;
    if (this.trimestresElegidos.has(t)) this.trimestresElegidos.delete(t);
    else this.trimestresElegidos.add(t);
    this.trimestresElegidos = new Set(this.trimestresElegidos);
  }

  tri(f: FilaPlantilla, t: number): TrimestrePlantilla | null {
    return f.trimestres[String(t)] ?? null;
  }

  datosTrimestre(t: number) {
    return this.previa?.resumen.por_trimestre[String(t)];
  }

  get emparejados(): number {
    return this.previa ? this.previa.resumen.exactas + this.previa.resumen.aproximadas : 0;
  }

  get puedeGuardarPlantilla(): boolean {
    return !!this.previa && this.emparejados > 0 && this.trimestresElegidos.size > 0 && !this.guardandoPlantilla;
  }

  get textoGuardarPlantilla(): string {
    const t = [...this.trimestresElegidos].sort();
    return t.length ? `Guardar las notas del trimestre ${t.join(' y ')}` : 'Elige al menos un trimestre';
  }

  guardarPlantilla() {
    if (!this.archivoPlantilla || !this.puedeGuardarPlantilla) return;
    this.guardandoPlantilla = true;
    this.errorPlantilla = '';
    this.calificacionesService.confirmarPlantilla(
      this.archivoPlantilla, this.idCurso, this.idParalelo, this.idAsignatura, [...this.trimestresElegidos].sort()
    ).subscribe({
      next: () => {
        this.guardandoPlantilla = false;
        this.modalCtrl.dismiss({ guardado: true });
      },
      error: async (err) => {
        this.errorPlantilla = await this.mensajeDeError(err, 'No se pudieron guardar las calificaciones.');
        this.guardandoPlantilla = false;
      }
    });
  }

  guardarValidos() {
    if (!this.resultado) return;

    const registros = this.resultado.filas
      .filter(f => f.valido && f.id_estudiante !== undefined && f.nota_redondeada !== undefined)
      .map(f => ({
        id_estudiante: f.id_estudiante!,
        nota: f.nota_redondeada!,
        comportamiento: f.comportamiento_validado ?? null
      }));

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