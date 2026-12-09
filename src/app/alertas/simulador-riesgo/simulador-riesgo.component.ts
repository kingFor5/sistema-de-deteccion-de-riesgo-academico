import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import {
  IonHeader,
  IonToolbar,
  IonTitle,
  IonButtons,
  IonButton,
  IonContent,
  IonItem,
  IonInput,
  IonText,
  IonSpinner,
  IonBadge,
  IonCard,
  IonCardHeader,
  IonCardTitle,
  IonCardContent,
  ModalController
} from '@ionic/angular/standalone';
import { AlertaRiesgo } from '../../servicios/alertas';
import { PrediccionService, RespuestaSimulacion, OverridesSimulacion, Trimestre } from '../../servicios/prediccion';

@Component({
  selector: 'app-simulador-riesgo',
  templateUrl: './simulador-riesgo.component.html',
  styleUrls: ['./simulador-riesgo.component.scss'],
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    IonHeader,
    IonToolbar,
    IonTitle,
    IonButtons,
    IonButton,
    IonContent,
    IonItem,
    IonInput,
    IonText,
    IonSpinner,
    IonBadge,
    IonCard,
    IonCardHeader,
    IonCardTitle,
    IonCardContent,
  ]
})
export class SimuladorRiesgoComponent {

  @Input() alerta!: AlertaRiesgo;

  trimestre: Trimestre = '1';

  promedioSimulado: number | null = null;
  materiasBajo7Simuladas: number | null = null;
  notaMinSimulada: number | null = null;

  cargando = false;
  error = '';
  resultado: RespuestaSimulacion | null = null;

  etiquetasProtocolo: Record<string, string> = {
    A: 'Protocolo A — Riesgo Académico Severo',
    B: 'Protocolo B — Riesgo por Inasistencia/Atrasos',
    C: 'Protocolo C — Riesgo Socioemocional/Socioeconómico',
    A_B: 'Protocolos A+B — Académico y de Asistencia',
    A_C: 'Protocolos A+C — Académico y Socioemocional',
    B_C: 'Protocolos B+C — Asistencia y Socioemocional',
    A_B_C: 'Caso Integral — Los 3 protocolos aplican (prioridad máxima)',
  };

  constructor(
    private prediccionService: PrediccionService,
    private modalCtrl: ModalController,
  ) {}

  get etiquetaProtocoloActual(): string {
    const p = (this.alerta as any).protocolo_recomendado;
    return p ? (this.etiquetasProtocolo[p] || p) : 'Sin protocolo automático — evaluar caso a caso';
  }

  seleccionarTrimestre(trimestre: Trimestre) {
    this.trimestre = trimestre;
    this.resultado = null;
    this.error = '';
  }

  private enRango(valor: number | null, min: number, max: number): boolean {
    return valor === null || (Number.isFinite(Number(valor)) && Number(valor) >= min && Number(valor) <= max);
  }

  simular() {
    const t = this.trimestre;
    const overrides: OverridesSimulacion = {};
    if (this.promedioSimulado !== null) overrides[`promedio_t${t}`] = Number(this.promedioSimulado);
    if (this.materiasBajo7Simuladas !== null) overrides[`materias_bajo7_t${t}`] = Number(this.materiasBajo7Simuladas);
    if (this.notaMinSimulada !== null) overrides[`nota_min_t${t}`] = Number(this.notaMinSimulada);

    if (Object.keys(overrides).length === 0) {
      this.error = 'Ingresa al menos un valor hipotético para simular (promedio, materias bajo 7 o nota más baja).';
      return;
    }
    if (!this.enRango(this.promedioSimulado, 0, 10) || !this.enRango(this.notaMinSimulada, 0, 10)) {
      this.error = 'El promedio y la nota más baja deben estar entre 0 y 10.';
      return;
    }
    if (!this.enRango(this.materiasBajo7Simuladas, 0, 30) || (this.materiasBajo7Simuladas !== null && !Number.isInteger(Number(this.materiasBajo7Simuladas)))) {
      this.error = 'Las materias con nota menor a 7 deben ser un número entero (0 o más).';
      return;
    }

    this.cargando = true;
    this.error = '';
    this.resultado = null;

    this.prediccionService.simularImpacto(this.alerta.id_estudiante, t, overrides).subscribe({
      next: (resp) => {
        this.resultado = resp;
        this.cargando = false;
      },
      error: (err) => {
        console.error('Error al simular impacto:', err);
        this.error = err.error?.message || 'No se pudo calcular la simulación.';
        this.cargando = false;
      }
    });
  }

  textoSiNo(valor: boolean | null | undefined): string {
    return valor === null || valor === undefined ? '—' : (valor ? 'Sí' : 'No');
  }

  get notaNivel(): string | null {
    const r = this.resultado;
    if (!r || !r.mejora) return null;
    const orden: Record<string, number> = { bajo: 0, medio: 1, alto: 2 };
    return orden[r.escenario_simulado.nivel_riesgo] > orden[r.escenario_actual.nivel_riesgo]
      ? 'Aunque la prioridad baja, el nivel mostrado puede cambiar entre categorías cercanas (medio y alto casi empatan con notas bajas). Guíate por la prioridad.'
      : null;
  }

  colorNivel(nivel: string): string {
    switch (nivel) {
      case 'alto': return 'danger';
      case 'medio': return 'warning';
      default: return 'success';
    }
  }

  cerrarModal() {
    this.modalCtrl.dismiss();
  }
}