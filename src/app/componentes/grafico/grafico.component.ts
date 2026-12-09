import {
  AfterViewInit, Component, ElementRef, Input, OnChanges, OnDestroy, SimpleChanges, ViewChild
} from '@angular/core';
import Chart from 'chart.js/auto';
import { ConfigGrafico } from '../../graficos/configuraciones';

@Component({
  selector: 'app-grafico',
  standalone: true,
  template: `
    <div class="grafico-caja" [style.height.px]="alto">
      <canvas #lienzo role="img" [attr.aria-label]="descripcion"></canvas>
    </div>
  `,
  styles: [`
    :host { display: block; }
    .grafico-caja { position: relative; width: 100%; }
  `]
})
export class GraficoComponent implements AfterViewInit, OnChanges, OnDestroy {
  @Input() config!: ConfigGrafico;
  @Input() alto = 260;
  @Input() descripcion = 'Gráfico';

  @ViewChild('lienzo', { static: true }) lienzo!: ElementRef<HTMLCanvasElement>;

  private grafico: Chart | null = null;
  private listo = false;

  ngAfterViewInit() {
    this.listo = true;
    this.dibujar();
  }

  ngOnChanges(cambios: SimpleChanges) {
    if (this.listo && cambios['config']) this.dibujar();
  }

  ngOnDestroy() {
    this.grafico?.destroy();
    this.grafico = null;
  }

  private dibujar() {
    this.grafico?.destroy();
    this.grafico = null;

    const ctx = this.lienzo.nativeElement.getContext('2d');
    if (!ctx || !this.config) return;

    const fuente = getComputedStyle(document.documentElement).getPropertyValue('--font-ui').trim();
    if (fuente) Chart.defaults.font.family = fuente;

    this.grafico = new Chart(ctx, this.config);
  }
}