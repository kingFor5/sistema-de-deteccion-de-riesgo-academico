import { Component, OnDestroy, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IonicModule } from '@ionic/angular';
import { Subscription } from 'rxjs';
import { PrediccionService, RespuestaKpis, EfectividadTipo } from '../servicios/prediccion';
import { TIPOS_ACCION } from '../servicios/seguimiento';
import { GraficoComponent } from '../componentes/grafico/grafico.component';
import {
  ConfigGrafico,
  configTiempoRespuesta,
  configAvanceCasos,
  configIntervencionesResponsable,
} from '../graficos/configuraciones';
import { addIcons } from 'ionicons';
import {
  alarmOutline, arrowUpCircleOutline, briefcaseOutline, bulbOutline, checkmarkDoneOutline, clipboardOutline,
  folderOpenOutline, funnelOutline, hourglassOutline, informationCircleOutline, peopleOutline,
  personAddOutline, ribbonOutline, timeOutline, trendingUpOutline,
} from 'ionicons/icons';


import { CampanaNotificacionesComponent } from '../componentes/campana-notificaciones/campana-notificaciones.component';

@Component({
  selector: 'app-dashboard-kpis',
  standalone: true,
  imports: [CampanaNotificacionesComponent, IonicModule, CommonModule, GraficoComponent],
  templateUrl: './dashboard-kpis.page.html',
  styleUrls: ['./dashboard-kpis.page.scss', '../graficos/tarjetas-graficos.scss'],
})
export class DashboardKpisPage implements OnInit, OnDestroy {
  datos: RespuestaKpis | null = null;
  cargando = false;
  errorMsg = '';

  cfgTiempo: ConfigGrafico | null = null;
  cfgAvance: ConfigGrafico | null = null;
  cfgIntervenciones: ConfigGrafico | null = null;
  altoTiempo = 240;
  altoIntervenciones = 240;

  private suscripcion?: Subscription;

  constructor(private prediccionService: PrediccionService) {
    addIcons({
      alarmOutline, arrowUpCircleOutline, briefcaseOutline, bulbOutline, checkmarkDoneOutline, clipboardOutline,
      folderOpenOutline, funnelOutline, hourglassOutline, informationCircleOutline, peopleOutline,
      personAddOutline, ribbonOutline, timeOutline, trendingUpOutline,
    });
  }

  ngOnInit() {
    this.cargarKpis();
  }

  ionViewWillEnter() {
    if (this.datos) this.cargarKpis();
  }

  /** Nombre legible del tipo de intervención. */
  etiquetaTipo(valor: string): string {
    return TIPOS_ACCION.find((t) => t.value === valor)?.label ?? valor;
  }

  /** Ancho (en %) de cada tramo de la barra de efectividad. */
  anchoTramo(fila: EfectividadTipo, parte: number): number {
    return fila.total > 0 ? (parte / fila.total) * 100 : 0;
  }

  ngOnDestroy() {
    this.suscripcion?.unsubscribe();
  }

  cargarKpis() {
    if (this.cargando) return;

    this.cargando = true;
    this.errorMsg = '';

    this.suscripcion = this.prediccionService.obtenerKpis().subscribe({
      next: (resp) => {
        this.datos = resp;
        this.armarGraficos(resp);
        this.cargando = false;
      },
      error: (err) => {
        console.error('Error al cargar KPIs:', err);
        this.errorMsg = err.error?.message || 'No se pudieron cargar los indicadores ejecutivos.';
        this.cargando = false;
      },
    });
  }

  private armarGraficos(d: RespuestaKpis) {
    const docentes = d.tiempo_respuesta.por_docente;
    this.cfgTiempo = docentes.length > 0 ? configTiempoRespuesta(docentes, d.umbral_escalamiento_horas) : null;
    this.altoTiempo = Math.max(220, docentes.length * 38 + 80);

    this.cfgAvance = d.gestion.casos > 0 ? configAvanceCasos(d.gestion) : null;

    const responsables = d.intervenciones_por_responsable;
    this.cfgIntervenciones = responsables.length > 0 ? configIntervencionesResponsable(responsables) : null;
    this.altoIntervenciones = Math.max(220, responsables.length * 38 + 100);
  }

  porcentaje(valor: number | null): string {
    return valor === null ? 'Sin datos' : `${valor}%`;
  }

  horas(valor: number | null): string {
    return valor === null ? '—' : `${valor} h`;
  }

  notaEficacia(): string {
    const g = this.datos?.gestion;
    if (!g || g.resueltos === 0) return 'Aún no hay casos resueltos';
    return `${g.con_mejora} de ${g.resueltos} casos resueltos mejoraron`;
  }

  notaCobertura(): string {
    const g = this.datos?.gestion;
    if (!g || g.casos === 0) return 'Aún no hay casos';
    return `${g.con_accion} de ${g.casos} casos tienen al menos una acción`;
  }
}