import { Component, Input, Output, EventEmitter, OnInit, ViewChild, ElementRef, AfterViewInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { IonicModule, AlertController, ModalController } from '@ionic/angular';
import { ExplicabilidadModalComponent } from '../explicabilidad-modal/explicabilidad-modal.component';
import { Router } from '@angular/router';
import Chart from 'chart.js/auto';
import { AlertasService, AlertaRiesgo } from '../../servicios/alertas';
import { EstudiantesService, Curso } from '../../servicios/estudiantes';
import { addIcons } from 'ionicons';
import { informationCircleOutline } from 'ionicons/icons';

const COLOR_BAJO = '#2dd36f';
const COLOR_MEDIO = '#ffc409';
const COLOR_ALTO = '#eb445a';

@Component({
  selector: 'app-panel-riesgo',
  standalone: true,
  imports: [CommonModule, FormsModule, IonicModule],
  templateUrl: './panel-riesgo.component.html',
  styleUrls: ['./panel-riesgo.component.scss'],
})
export class PanelRiesgoComponent implements OnInit, AfterViewInit {

  @Input() rol: 'docente' | 'director' = 'docente';

  @Output() riesgoAltoNuevo = new EventEmitter<number>();

  @ViewChild('donaRiesgo') donaRef!: ElementRef<HTMLCanvasElement>;
  private grafico: Chart | null = null;

  cargando = false;
  error = '';

  alertas: AlertaRiesgo[] = [];
  alertasFiltradas: AlertaRiesgo[] = [];

  cursos: Curso[] = [];

  filtroCurso: string = '';
  filtroNivel: '' | 'bajo' | 'medio' | 'alto' = '';
  filtroEstado: string = '';

  totalEstudiantesRiesgo = 0;
  totalAlto = 0;
  totalMedio = 0;
  totalBajo = 0;
  porcentajeResueltas = 0;

  constructor(
    private alertasService: AlertasService,
    private estudiantesService: EstudiantesService,
    private router: Router,
    private alertCtrl: AlertController,
    private modalCtrl: ModalController,
  ) {
    addIcons({ informationCircleOutline });
  }

  ngOnInit() {
    this.cargarCursos();
    this.cargarAlertas();
  }

  ngAfterViewInit() {
  }

  cargarCursos() {
    this.estudiantesService.obtenerCursos().subscribe({
      next: (resp) => (this.cursos = resp),
      error: () => {},
    });
  }

  cargarAlertas() {
    this.cargando = true;
    this.error = '';

    this.alertasService.obtenerAlertas({ curso: this.filtroCurso || undefined }).subscribe({
      next: (resp) => {
        this.alertas = resp.alertas || [];
        this.calcularKpis();
        this.aplicarFiltros();
        this.cargando = false;
        setTimeout(() => this.dibujarGrafico(), 0);
      },
      error: (err) => {
        console.error('Error al cargar alertas:', err);
        this.error = 'No se pudieron cargar las alertas.';
        this.cargando = false;
      },
    });
  }

  private calcularKpis() {
    this.totalAlto = this.alertas.filter((a) => a.nivel_riesgo === 'alto').length;
    this.totalMedio = this.alertas.filter((a) => a.nivel_riesgo === 'medio').length;
    this.totalBajo = this.alertas.filter((a) => a.nivel_riesgo === 'bajo').length;
    this.totalEstudiantesRiesgo = this.alertas.length;

    const resueltas = this.alertas.filter((a) => a.estado === 'resuelta').length;
    this.porcentajeResueltas = this.alertas.length
      ? Math.round((resueltas / this.alertas.length) * 100)
      : 0;

    const nuevasAlto = this.alertas.filter(
      (a) => a.nivel_riesgo === 'alto' && a.estado === 'nueva'
    ).length;
    this.riesgoAltoNuevo.emit(nuevasAlto);
  }

  aplicarFiltros() {
    this.alertasFiltradas = this.alertas.filter((a) => {
      if (this.filtroNivel && a.nivel_riesgo !== this.filtroNivel) return false;
      if (this.filtroEstado && a.estado !== this.filtroEstado) return false;
      return true;
    });
  }

  onCambioCurso() {
    this.cargarAlertas();
  }

  onCambioEstado() {
    this.aplicarFiltros();
  }

  filtrarPorNivel(nivel: '' | 'bajo' | 'medio' | 'alto') {
    this.filtroNivel = this.filtroNivel === nivel ? '' : nivel;
    this.aplicarFiltros();
    this.dibujarGrafico();
  }

  limpiarFiltros() {
    this.filtroNivel = '';
    this.filtroEstado = '';
    this.aplicarFiltros();
    this.dibujarGrafico();
  }

  private dibujarGrafico() {
    if (!this.donaRef) return;
    const ctx = this.donaRef.nativeElement.getContext('2d');
    if (!ctx) return;

    if (this.grafico) {
      this.grafico.destroy();
      this.grafico = null;
    }

    const opacidad = (nivel: string) =>
      !this.filtroNivel || this.filtroNivel === nivel ? 1 : 0.35;

    this.grafico = new Chart(ctx, {
      type: 'doughnut',
      data: {
        labels: ['Bajo', 'Medio', 'Alto'],
        datasets: [
          {
            data: [this.totalBajo, this.totalMedio, this.totalAlto],
            backgroundColor: [
              this.hexConAlpha(COLOR_BAJO, opacidad('bajo')),
              this.hexConAlpha(COLOR_MEDIO, opacidad('medio')),
              this.hexConAlpha(COLOR_ALTO, opacidad('alto')),
            ],
            borderWidth: 0,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: '65%',
        plugins: {
          legend: { position: 'bottom' },
        },
        onClick: (_evt, elementos) => {
          if (!elementos.length) return;
          const niveles: ('bajo' | 'medio' | 'alto')[] = ['bajo', 'medio', 'alto'];
          const nivelClic = niveles[elementos[0].index];
          this.filtrarPorNivel(nivelClic);
        },
      },
    });
  }

  private hexConAlpha(hex: string, alpha: number): string {
    const r = parseInt(hex.slice(1, 3), 16);
    const g = parseInt(hex.slice(3, 5), 16);
    const b = parseInt(hex.slice(5, 7), 16);
    return `rgba(${r},${g},${b},${alpha})`;
  }

  colorNivel(nivel: string): string {
    if (nivel === 'alto') return 'danger';
    if (nivel === 'medio') return 'warning';
    return 'success';
  }

  async verExplicabilidad(alerta: AlertaRiesgo) {
    const modal = await this.modalCtrl.create({
      component: ExplicabilidadModalComponent,
      componentProps: { alerta },
      breakpoints: [0, 0.6, 0.9],
      initialBreakpoint: 0.6,
    });
    await modal.present();
  }

  irDetalleAlertas() {
    this.router.navigate(['/alertas']);
  }
}