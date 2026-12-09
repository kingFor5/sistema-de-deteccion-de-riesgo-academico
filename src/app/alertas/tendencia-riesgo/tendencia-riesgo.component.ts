import { Component, ElementRef, Input, OnInit, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  IonHeader,
  IonToolbar,
  IonTitle,
  IonButtons,
  IonButton,
  IonContent,
  IonText,
  IonSpinner,
  IonBadge,
  ModalController
} from '@ionic/angular/standalone';
import Chart from 'chart.js/auto';
import { AlertaRiesgo } from '../../servicios/alertas';
import { PrediccionService, PuntoHistorico } from '../../servicios/prediccion';

const NIVEL_A_NUMERO: Record<string, number> = { bajo: 0, medio: 1, alto: 2 };
const NIVEL_COLOR: Record<string, string> = {
  bajo: '#2dd36f',
  medio: '#ffc409',
  alto: '#eb445a',
};

@Component({
  selector: 'app-tendencia-riesgo',
  templateUrl: './tendencia-riesgo.component.html',
  styleUrls: ['./tendencia-riesgo.component.scss'],
  standalone: true,
  imports: [
    CommonModule,
    IonHeader,
    IonToolbar,
    IonTitle,
    IonButtons,
    IonButton,
    IonContent,
    IonText,
    IonSpinner,
    IonBadge,
  ]
})
export class TendenciaRiesgoComponent implements OnInit {

  @Input() alerta!: AlertaRiesgo;
  @ViewChild('chartTendenciaRef') chartTendenciaRef?: ElementRef<HTMLCanvasElement>;

  historico: PuntoHistorico[] = [];
  cargando = false;
  error = '';

  resumenTrimestres: { trimestre: string; nivel: string; riesgoAcademico: boolean | null; fecha: string }[] = [];
  tendencia: 'mejoro' | 'igual' | 'empeoro' | null = null;

  private chart: Chart | null = null;

  constructor(
    private prediccionService: PrediccionService,
    private modalCtrl: ModalController,
  ) {}

  ngOnInit() {
    this.cargarHistorico();
  }

  cargarHistorico() {
    this.cargando = true;
    this.error = '';

    this.prediccionService.obtenerHistorico(this.alerta.id_estudiante).subscribe({
      next: (resp) => {
        this.historico = resp.historico || [];
        this.cargando = false;
        this.calcularResumen();

        if (this.historico.length === 0) return;

        setTimeout(() => this.renderizarGrafico(), 0);
      },
      error: (err) => {
        console.error('Error al cargar histórico:', err);
        this.error = 'No se pudo cargar la evolución del riesgo de este estudiante.';
        this.cargando = false;
      }
    });
  }

  private calcularResumen() {
    const ultimaPorTrimestre = new Map<string, PuntoHistorico>();
    [...this.historico]
      .filter(p => p.trimestre === '1' || p.trimestre === '2')
      .sort((a, b) => new Date(a.fecha_registro).getTime() - new Date(b.fecha_registro).getTime())
      .forEach(p => ultimaPorTrimestre.set(String(p.trimestre), p));

    this.resumenTrimestres = ['1', '2']
      .filter(tri => ultimaPorTrimestre.has(tri))
      .map(tri => {
        const p = ultimaPorTrimestre.get(tri)!;
        return {
          trimestre: tri,
          nivel: p.nivel_riesgo,
          riesgoAcademico: p.en_riesgo_academico === null || p.en_riesgo_academico === undefined ? null : Boolean(Number(p.en_riesgo_academico)),
          fecha: p.fecha_registro,
        };
      });

    const t1 = ultimaPorTrimestre.get('1');
    const t2 = ultimaPorTrimestre.get('2');
    if (!t1 || !t2) { this.tendencia = null; return; }
    const diferencia = Number(t2.probabilidad) - Number(t1.probabilidad);
    const UMBRAL = 0.02;
    this.tendencia = diferencia < -UMBRAL ? 'mejoro' : diferencia > UMBRAL ? 'empeoro' : 'igual';
  }

  get textoTendencia(): string {
    switch (this.tendencia) {
      case 'mejoro': return 'Mejoró: del trimestre 1 al 2 bajó su prioridad de atención';
      case 'empeoro': return 'Empeoró: del trimestre 1 al 2 subió su prioridad de atención';
      case 'igual': return 'Se mantiene: sin cambios importantes entre el trimestre 1 y el 2';
      default: return '';
    }
  }

  textoSiNo(valor: boolean | null): string {
    return valor === null ? '—' : (valor ? 'Sí' : 'No');
  }

  private renderizarGrafico() {
    if (!this.chartTendenciaRef) return;

    const ctx = this.chartTendenciaRef.nativeElement.getContext('2d');
    if (!ctx) return;

    if (this.chart) {
      this.chart.destroy();
      this.chart = null;
    }

    const etiquetas = this.historico.map(p => {
      const fecha = new Date(p.fecha_registro).toLocaleDateString('es-EC', { day: '2-digit', month: 'short' });
      return p.trimestre ? `T${p.trimestre} · ${fecha}` : fecha;
    });
    const valoresNivel = this.historico.map(p => NIVEL_A_NUMERO[p.nivel_riesgo] ?? 0);
    const coloresPunto = this.historico.map(p => NIVEL_COLOR[p.nivel_riesgo] ?? '#999999');

    this.chart = new Chart(ctx, {
      type: 'line',
      data: {
        labels: etiquetas,
        datasets: [{
          label: 'Nivel de riesgo',
          data: valoresNivel,
          borderColor: '#999999',
          backgroundColor: 'transparent',
          pointBackgroundColor: coloresPunto,
          pointBorderColor: coloresPunto,
          pointRadius: 6,
          pointHoverRadius: 8,
          stepped: true,
        }]
      },
      options: {
        responsive: true,
        scales: {
          y: {
            min: -0.5,
            max: 2.5,
            ticks: {
              stepSize: 1,
              callback: (valor) => ({ 0: 'Bajo', 1: 'Medio', 2: 'Alto' } as Record<number, string>)[valor as number] ?? ''
            }
          }
        },
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: {
              label: (context) => {
                const punto = this.historico[context.dataIndex];
                const partes = [`Riesgo ${punto.nivel_riesgo.toUpperCase()}`];
                if (punto.trimestre) partes.push(`trimestre ${punto.trimestre}`);
                if (punto.en_riesgo_academico !== null && punto.en_riesgo_academico !== undefined) {
                  partes.push(`podría reprobar alguna materia: ${Number(punto.en_riesgo_academico) ? 'sí' : 'no'}`);
                }
                if (punto.origen === 'excel') partes.push('(Excel)');
                return partes.join(' — ');
              }
            }
          }
        }
      }
    });
  }

  cerrarModal() {
    this.modalCtrl.dismiss();
  }
}