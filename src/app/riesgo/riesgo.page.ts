// src/app/riesgo/riesgo.page.ts
import { Component, ElementRef, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IonicModule, ToastController, AlertController } from '@ionic/angular';
import { FormsModule } from '@angular/forms';
import { PrediccionService, ResultadoRiesgo } from '../servicios/prediccion';
import { AuthService } from '../servicios/auth';
import { Router } from '@angular/router';
import Chart from 'chart.js/auto';

@Component({
  selector: 'app-riesgo',
  standalone: true,
  imports: [IonicModule, CommonModule, FormsModule],
  templateUrl: './riesgo.page.html',
  styleUrls: ['./riesgo.page.scss'],
})
export class RiesgoPage {

  @ViewChild('chartRiesgo') chartRiesgoRef!: ElementRef<HTMLCanvasElement>;
  private chartRiesgo: Chart | null = null;

  archivoSeleccionado: File | null = null;
  resultados: ResultadoRiesgo[] = [];
  cargando = false;
  errorMsg = '';

  // métricas
  total = 0;
  totalAlto = 0;
  totalMedio = 0;
  totalBajo = 0;

  // plantilla genérica
  private readonly PLANTILLA_URL = 'assets/plantillas/plantilla_riesgo.xlsx';

  // ⚠️ id del usuario docente logueado (obtenido del objeto real de sesión,
  // no de una llave suelta que nunca se guardaba)
  idUsuarioLogueado: number | null = null;

  constructor(
    private prediccionService: PrediccionService,
    private authService: AuthService,
    private router: Router,
    private toastCtrl: ToastController,
    private alertCtrl: AlertController,
  ) {
    this.idUsuarioLogueado = this.authService.obtenerIdUsuario();
  }

  get plantillaUrl(): string {
    return this.PLANTILLA_URL;
  }

  // -----------------------------
  // Selección de archivo
  // -----------------------------
  onFileChange(event: any) {
    const file = event.target.files[0];
    this.archivoSeleccionado = file || null;
  }

  // -----------------------------
  // Enviar archivo al backend
  // -----------------------------
  subirYPredecir() {
    this.errorMsg = '';

    if (!this.archivoSeleccionado) {
      this.errorMsg = 'Por favor seleccione un archivo Excel.';
      return;
    }

    if (!this.idUsuarioLogueado) {
      this.errorMsg = 'No se encontró el id del usuario logueado.';
      return;
    }

    this.cargando = true;

    this.prediccionService
      .subirExcel(this.archivoSeleccionado, this.idUsuarioLogueado!) // ya validado arriba que no es null
      .subscribe({
        next: async (resp) => {
          this.resultados = resp.resultados || [];
          this.cargando = false;

          this.calcularEstadisticas();

          // esperamos a que el canvas exista en el DOM
          setTimeout(() => this.renderizarGrafico(), 0);

          await this.mostrarResumenNotificacion();

          // 👉 Avisar si algunas filas del Excel no se pudieron procesar
          //    (antes esto solo se veía en la consola del servidor)
          if (resp.totalOmitidos > 0) {
            await this.mostrarOmitidos(resp.noEncontrados || []);
          }
        },

        // 🔴 Manejo de errores con MODAL
        error: async (err) => {
          this.cargando = false;
          console.error('Error desde backend:', err);
          this.errorMsg = '';   // ocultamos texto rojo

          // 1) Plantilla incorrecta (backend envía lista de columnas faltantes)
          const faltan = err?.error?.faltan_columnas;
          if (Array.isArray(faltan) && faltan.length > 0) {
            const alert = await this.alertCtrl.create({
              header: 'Plantilla incorrecta',
              message:
                `El archivo Excel no cumple con el formato requerido.<br>` +
                `<br><strong>Faltan columnas:</strong> ${faltan.join(', ')}.<br>` +
                `<br>Descargue la plantilla oficial y vuelva a intentarlo.`,
              buttons: [
                {
                  text: 'Cerrar',
                  role: 'cancel',
                },
                {
                  text: 'Descargar plantilla',
                  handler: () => {
                    window.open(this.PLANTILLA_URL, '_blank');
                  },
                },
              ],
            });

            await alert.present();
            return;
          }

          // 2) Error de lectura / formato de archivo / error interno
          const alert = await this.alertCtrl.create({
            header: 'Error al procesar el archivo',
            message:
              'No se pudo leer el archivo Excel. ' +
              'Verifique que el archivo no esté dañado, que sea un .xlsx válido ' +
              'y que siga la plantilla oficial de la plataforma.',
            buttons: [
              {
                text: 'Cancelar',
                role: 'cancel',
              },
              {
                text: 'Descargar plantilla',
                handler: () => {
                  window.open(this.PLANTILLA_URL, '_blank');
                },
              },
            ],
          });

          await alert.present();
        },
      });
  }

  // -----------------------------
  // Contar niveles de riesgo
  // -----------------------------
  private calcularEstadisticas() {
    this.total = this.resultados.length;
    this.totalAlto  = this.resultados.filter(r => r.nivel_riesgo === 'alto').length;
    this.totalMedio = this.resultados.filter(r => r.nivel_riesgo === 'medio').length;
    this.totalBajo  = this.resultados.filter(r => r.nivel_riesgo === 'bajo').length;
  }

  // -----------------------------
  // Gráfico doughnut
  // -----------------------------
  private renderizarGrafico() {
    if (!this.total || !this.chartRiesgoRef) return;

    const ctx = this.chartRiesgoRef.nativeElement.getContext('2d');
    if (!ctx) return;

    if (this.chartRiesgo) {
      this.chartRiesgo.destroy();
      this.chartRiesgo = null;
    }

    this.chartRiesgo = new Chart(ctx, {
      type: 'doughnut',
      data: {
        labels: ['Alto', 'Medio', 'Bajo'],
        datasets: [
          {
            label: 'Estudiantes por nivel de riesgo',
            data: [this.totalAlto, this.totalMedio, this.totalBajo],
          }
        ]
      },
      options: {
        responsive: true,
        plugins: {
          legend: { position: 'bottom' },
          tooltip: {
            callbacks: {
              label: (context) => {
                const label = context.label || '';
                const valor = context.raw as number;
                const porcentaje = this.total ? (valor * 100) / this.total : 0;
                return `${label}: ${valor} estudiante(s) (${porcentaje.toFixed(1)}%)`;
              }
            }
          }
        }
      }
    });
  }

  // Color badge según nivel
  colorNivel(nivel: string): string {
    switch (nivel) {
      case 'alto': return 'danger';
      case 'medio': return 'warning';
      default: return 'success';
    }
  }

  irAlertas() {
    this.router.navigate(['/alertas']);
  }

  // Toast resumen
  private async mostrarOmitidos(noEncontrados: { student_id: string | null; motivo: string }[]) {
    const filas = noEncontrados
      .map(n => `<li><strong>${n.student_id ?? '(sin ID)'}</strong>: ${n.motivo}</li>`)
      .join('');

    const alert = await this.alertCtrl.create({
      header: `${noEncontrados.length} fila(s) no procesada(s)`,
      message:
        `Algunos estudiantes del archivo no se pudieron identificar y ` +
        `no recibieron predicción. Revisa que tengan cédula o código ` +
        `externo correcto en el sistema:<br><ul>${filas}</ul>`,
      buttons: ['Entendido']
    });

    await alert.present();
  }

  private async mostrarResumenNotificacion() {
    let mensaje = '';

    if (this.total === 0) {
      mensaje = 'No se detectaron estudiantes en riesgo en el archivo procesado.';
    } else {
      mensaje =
        `Se procesaron ${this.total} estudiantes. ` +
        `Alto: ${this.totalAlto}, Medio: ${this.totalMedio}, Bajo: ${this.totalBajo}.`;
    }

    const toast = await this.toastCtrl.create({
      message: mensaje,
      duration: 4000,
      position: 'bottom',
      buttons: [
        {
          text: 'Ver alertas',
          handler: () => this.irAlertas(),
        }
      ]
    });

    await toast.present();
  }
}