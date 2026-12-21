import { Component, Input, OnInit } from '@angular/core';
import { validarFechaCampo } from '../../utils/validaciones';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { IonIcon, IonSpinner, AlertController, ToastController } from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import {
  documentTextOutline, mailOutline, downloadOutline, peopleOutline, alertCircleOutline,
  checkmarkCircleOutline, chevronDownOutline, ribbonOutline
} from 'ionicons/icons';
import { ReportesService, DestinatarioJunta, ParametrosJunta } from '../../servicios/reportes';
import { EstudiantesService, Curso, Paralelo } from '../../servicios/estudiantes';

@Component({
  selector: 'app-informe-junta',
  standalone: true,
  imports: [CommonModule, FormsModule, IonIcon, IonSpinner],
  templateUrl: './informe-junta.component.html',
  styleUrls: ['./informe-junta.component.scss']
})
export class InformeJuntaComponent implements OnInit {

  /** Los cursos los carga la página de Reportes y se los pasa, para no pedirlos dos veces. */
  @Input() cursos: Curso[] = [];
  paralelos: Paralelo[] = [];

  parcial: '1' | '2' | '3' | '' = '';
  idCurso: number | null = null;
  idParalelo: number | null = null;
  fechaJunta = '';
  mensaje = '';
  readonly MAX_MENSAJE = 600;

  docentes: DestinatarioJunta[] = [];
  cargandoDestinatarios = false;
  verLista = false;

  descargando = false;
  enviando = false;
  error = '';
  resultado: { ok: boolean; texto: string; fallidos: string[] } | null = null;

  constructor(
    private reportesService: ReportesService,
    private estudiantesService: EstudiantesService,
    private alertCtrl: AlertController,
    private toastCtrl: ToastController
  ) {
    addIcons({
      documentTextOutline, mailOutline, downloadOutline, peopleOutline, alertCircleOutline,
      checkmarkCircleOutline, chevronDownOutline, ribbonOutline
    });
  }

  ngOnInit() {
    this.cargarDestinatarios();
  }

  private get parametros(): ParametrosJunta {
    return {
      parcial: this.parcial, id_curso: this.idCurso, id_paralelo: this.idParalelo,
      fecha_junta: this.fechaJunta, mensaje: this.mensaje
    };
  }

  get nombreAlcance(): string {
    const c = this.cursos.find(x => x.id_curso === this.idCurso)?.nombre_curso;
    const p = this.paralelos.find(x => x.id_paralelo === this.idParalelo)?.nombre_paralelo;
    if (c && p) return `${c} — Paralelo ${p}`;
    if (c) return `${c} (todos los paralelos)`;
    return 'Todos los cursos y paralelos';
  }

  get fechaLegible(): string {
    if (!this.fechaJunta) return '';
    const f = new Date(`${this.fechaJunta}T00:00:00`);
    return isNaN(f.getTime()) ? '' : f.toLocaleDateString('es-EC', { day: 'numeric', month: 'long', year: 'numeric' });
  }

  elegirParcial(p: '1' | '2' | '3' | '') { this.parcial = p; this.resultado = null; }

  elegirCurso(id: number | null) {
    if (this.idCurso === id) return;
    this.idCurso = id;
    this.idParalelo = null;
    this.paralelos = [];
    this.resultado = null;
    if (id) {
      this.estudiantesService.obtenerParalelosPorCurso(id).subscribe({
        next: (resp) => this.paralelos = resp,
        error: (err) => console.error('Error al cargar paralelos:', err)
      });
    }
    this.cargarDestinatarios();
  }

  elegirParalelo(id: number | null) {
    this.idParalelo = id;
    this.resultado = null;
    this.cargarDestinatarios();
  }

  cargarDestinatarios() {
    this.cargandoDestinatarios = true;
    this.reportesService.destinatariosJunta({ id_curso: this.idCurso, id_paralelo: this.idParalelo }).subscribe({
      next: (resp) => { this.docentes = resp.docentes; this.cargandoDestinatarios = false; },
      error: (err) => { console.error('Error al consultar destinatarios:', err); this.docentes = []; this.cargandoDestinatarios = false; }
    });
  }

  private async mensajeDeError(err: any, porDefecto: string): Promise<string> {
    try {
      const cuerpo = err?.error instanceof Blob ? JSON.parse(await err.error.text()) : err?.error;
      return cuerpo?.message || porDefecto;
    } catch {
      return porDefecto;
    }
  }

  private nombreArchivo(): string {
    return ['Informe_junta', this.parcial ? `Parcial${this.parcial}` : null, this.fechaJunta || null]
      .filter(Boolean).join('_') + '.docx';
  }

  descargar() {
    if (this.descargando) return;
    const errorFecha = validarFechaCampo(this.fechaJunta, 'Fecha de la junta', { desde: '2000-01-01' });
    if (errorFecha) { this.error = errorFecha; return; }
    this.descargando = true;
    this.error = '';
    this.resultado = null;

    this.reportesService.descargarInformeJunta(this.parametros).subscribe({
      next: (blob) => {
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = this.nombreArchivo();
        a.click();
        window.URL.revokeObjectURL(url);
        this.descargando = false;
      },
      error: async (err) => {
        console.error('Error al descargar el informe:', err);
        this.error = await this.mensajeDeError(err, 'No se pudo generar el informe.');
        this.descargando = false;
      }
    });
  }

  async confirmarEnvio() {
    if (this.enviando || this.docentes.length === 0) return;
    const errorFecha = validarFechaCampo(this.fechaJunta, 'Fecha de la junta', { desde: '2000-01-01' });
    if (errorFecha) { this.error = errorFecha; return; }
    const n = this.docentes.length;
    const alerta = await this.alertCtrl.create({
      header: 'Enviar informe a los docentes',
      message: `Se enviará el informe en Word por correo a ${n} docente${n === 1 ? '' : 's'}` +
        `${this.fechaLegible ? ` para la junta del ${this.fechaLegible}` : ''}. ¿Deseas continuar?`,
      cssClass: 'alerta-junta',
      buttons: [
        { text: 'Cancelar', role: 'cancel' },
        { text: 'Enviar', role: 'confirm', cssClass: 'alerta-junta__enviar', handler: () => { this.enviar(); } }
      ]
    });
    await alerta.present();
  }

  private enviar() {
    this.enviando = true;
    this.error = '';
    this.resultado = null;

    this.reportesService.enviarInformeJunta(this.parametros).subscribe({
      next: async (resp) => {
        this.enviando = false;
        this.resultado = { ok: true, texto: resp.message, fallidos: resp.fallidos.map(f => f.correo) };
        const toast = await this.toastCtrl.create({ message: resp.message, duration: 3000, color: 'success' });
        await toast.present();
      },
      error: async (err) => {
        console.error('Error al enviar el informe:', err);
        this.enviando = false;
        this.error = await this.mensajeDeError(err, 'No se pudo enviar el informe.');
      }
    });
  }
}