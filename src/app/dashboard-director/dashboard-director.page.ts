import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  IonContent, IonHeader, IonTitle, IonToolbar, IonButton, IonButtons, IonIcon,
  IonCard, IonCardHeader, IonCardTitle, IonCardContent, IonSpinner, IonText, 
  IonMenuButton, ToastController
} from '@ionic/angular/standalone';
import { Router, RouterModule } from '@angular/router';
import { Subscription } from 'rxjs';
import { AuthService } from '../servicios/auth';
import { NotificacionesService } from '../servicios/notificaciones';
import { WebsocketService } from '../servicios/websocket';
import { addIcons } from 'ionicons';
import {
  logOutOutline, notificationsOutline, barChartOutline, documentTextOutline, alertCircleOutline, statsChartOutline,
  calendarOutline, chevronForwardOutline, funnelOutline, informationCircleOutline,
} from 'ionicons/icons';
import { GraficoComponent } from '../componentes/grafico/grafico.component';
import { DashboardService, DashboardDirector } from '../servicios/dashboard';
import {
  ConfigGrafico, COLOR, totalNiveles, configDonaRiesgo, configEvolucion, configRiesgoParalelo,
  configRendimiento, configBarrasHorizontales, configAlertasEstado, configIntervenciones,
} from '../graficos/configuraciones';


import { CampanaNotificacionesComponent } from '../componentes/campana-notificaciones/campana-notificaciones.component';

@Component({
  selector: 'app-dashboard-director',
  templateUrl: './dashboard-director.page.html',
  styleUrls: ['./dashboard-director.page.scss', '../graficos/tarjetas-graficos.scss'],
  standalone: true,
  imports: [CampanaNotificacionesComponent, 
    IonMenuButton,IonText, IonSpinner, IonCardContent, IonCardTitle, IonCardHeader, IonCard,
    CommonModule, RouterModule,
    IonContent, IonHeader, IonTitle, IonToolbar, IonButton, IonButtons, IonIcon,
    GraficoComponent,
  ]
})
export class DashboardDirectorPage implements OnInit, OnDestroy {

  usuario: any;
  totalNotificacionesNoLeidas = 0;
  idUsuarioLogueado = 0;

  datos: DashboardDirector | null = null;
  cargandoDashboard = false;
  errorDashboard = '';

  filtroCurso: number | null = null;
  filtroParalelo: number | null = null;
  filtroParcial: '' | '1' | '2' | '3' = '';
  opcionesParalelo: { id_paralelo: number; etiqueta: string }[] = [];
  private suscripcionDashboard?: Subscription;
  cfgRiesgo: ConfigGrafico | null = null;
  cfgEvolucion: ConfigGrafico | null = null;
  cfgRiesgoParalelo: ConfigGrafico | null = null;
  cfgRendimiento: ConfigGrafico | null = null;
  cfgMaterias: ConfigGrafico | null = null;
  cfgAlertasEstado: ConfigGrafico | null = null;
  cfgIntervenciones: ConfigGrafico | null = null;
  altoRiesgoParalelo = 260;
  altoMaterias = 260;

  private suscripcionWs?: Subscription;

  /** Saludo según la hora del equipo del usuario. */
  get saludo(): string {
    const hora = new Date().getHours();
    if (hora < 12) return 'Buenos días';
    if (hora < 19) return 'Buenas tardes';
    return 'Buenas noches';
  }

  get primerNombre(): string {
    return String(this.usuario?.nombre ?? '').trim().split(/\s+/)[0] || '';
  }

  get iniciales(): string {
    const inicial = (texto: unknown) => String(texto ?? '').trim().charAt(0).toUpperCase();
    return `${inicial(this.usuario?.nombre)}${inicial(this.usuario?.apellido)}` || '?';
  }

  get fechaHoy(): string {
    const texto = new Date().toLocaleDateString('es-EC', { weekday: 'long', day: 'numeric', month: 'long' });
    return texto.charAt(0).toUpperCase() + texto.slice(1);
  }

  constructor(
    private authService: AuthService,
    private router: Router,
    private notiService: NotificacionesService,
    private wsService: WebsocketService,
    private toastCtrl: ToastController,
    private dashboardService: DashboardService,
  ) {
    addIcons({
      notificationsOutline, logOutOutline, alertCircleOutline, barChartOutline, documentTextOutline, statsChartOutline,
      calendarOutline, chevronForwardOutline, funnelOutline, informationCircleOutline,
    });
  }

  ngOnInit() {
    this.usuario = this.authService.obtenerUsuario();
    this.idUsuarioLogueado = this.usuario?.id_usuario ?? 0;
    this.cargarNotificacionesNoLeidas();
    this.cargarDashboard();

    this.suscripcionWs = this.wsService.nuevaNotificacion$.subscribe(async (noti) => {
      this.cargarNotificacionesNoLeidas();
      const toast = await this.toastCtrl.create({
        message: `🔔 ${noti.titulo}`,
        duration: 4000,
        color: noti.prioridad === 'critica' ? 'danger' : 'warning',
        position: 'top',
      });
      await toast.present();
    });
  }

  ngOnDestroy() {
    this.suscripcionWs?.unsubscribe();
    this.suscripcionDashboard?.unsubscribe();
  }

  private primeraVista = true;

  ionViewWillEnter() {
    if (this.primeraVista) { this.primeraVista = false; return; }
    this.cargarNotificacionesNoLeidas();
    this.cargarDashboard();
  }

  cargarNotificacionesNoLeidas() {
    if (!this.idUsuarioLogueado) {
      this.totalNotificacionesNoLeidas = 0;
      return;
    }

    this.notiService.obtenerNotificaciones(this.idUsuarioLogueado, true).subscribe({
      next: (resp) => {
        this.totalNotificacionesNoLeidas = (resp.notificaciones || []).length;
      },
      error: (err) => console.error('Error al obtener notificaciones no leídas en director', err),
    });
  }

  cargarDashboard(forzar = false) {
    if (this.cargandoDashboard && !forzar) return;

    this.suscripcionDashboard?.unsubscribe();
    this.cargandoDashboard = true;
    this.errorDashboard = '';

    this.suscripcionDashboard = this.dashboardService
      .obtenerDashboardDirector({
        id_curso: this.filtroCurso,
        id_paralelo: this.filtroParalelo,
        parcial: this.filtroParcial || null,
      })
      .subscribe({
        next: (d) => {
          this.datos = d;
          this.actualizarOpciones();
          this.armarGraficos(d);
          this.cargandoDashboard = false;
        },
        error: (err) => {
          console.error('Error al cargar el dashboard de dirección', err);
          this.errorDashboard = err.error?.message || 'No se pudo cargar el panel institucional. Intenta de nuevo.';
          this.cargandoDashboard = false;
        },
      });
  }

  get hayFiltros(): boolean {
    return this.filtroCurso !== null || this.filtroParalelo !== null || this.filtroParcial !== '';
  }

  private actualizarOpciones() {
    const cursos = this.datos?.opciones.cursos ?? [];
    const visibles = this.filtroCurso ? cursos.filter((c) => c.id_curso === this.filtroCurso) : cursos;
    const lista: { id_paralelo: number; etiqueta: string }[] = [];
    for (const c of visibles) {
      for (const p of c.paralelos) {
        lista.push({ id_paralelo: p.id_paralelo, etiqueta: `${c.nombre_curso} ${p.nombre_paralelo}` });
      }
    }
    this.opcionesParalelo = lista;
  }

  cambiarCurso(valor: string) {
    this.filtroCurso = valor ? Number(valor) : null;

    const cursos = this.datos?.opciones.cursos ?? [];
    const curso = cursos.find((c) => c.id_curso === this.filtroCurso);
    if (curso && this.filtroParalelo !== null && !curso.paralelos.some((p) => p.id_paralelo === this.filtroParalelo)) {
      this.filtroParalelo = null;
    }

    this.actualizarOpciones();
    this.cargarDashboard(true);
  }

  cambiarParalelo(valor: string) {
    this.filtroParalelo = valor ? Number(valor) : null;

    if (this.filtroParalelo !== null) {
      const cursos = this.datos?.opciones.cursos ?? [];
      const dueno = cursos.find((c) => c.paralelos.some((p) => p.id_paralelo === this.filtroParalelo));
      this.filtroCurso = dueno ? dueno.id_curso : this.filtroCurso;
    }

    this.actualizarOpciones();
    this.cargarDashboard(true);
  }

  cambiarParcial(valor: string) {
    this.filtroParcial = (valor as '' | '1' | '2' | '3') || '';
    this.cargarDashboard(true);
  }

  limpiarFiltros() {
    this.filtroCurso = null;
    this.filtroParalelo = null;
    this.filtroParcial = '';
    this.actualizarOpciones();
    this.cargarDashboard(true);
  }

  private contextoFiltro(): { curso?: string; paralelo?: string } {
    const cursos = this.datos?.opciones.cursos ?? [];
    const curso = cursos.find((c) => c.id_curso === this.filtroCurso);
    const paralelo = curso?.paralelos.find((p) => p.id_paralelo === this.filtroParalelo);
    return {
      ...(curso ? { curso: curso.nombre_curso } : {}),
      ...(paralelo ? { paralelo: paralelo.nombre_paralelo } : {}),
    };
  }

  private armarGraficos(d: DashboardDirector) {
    this.cfgRiesgo = totalNiveles(d.distribucion_riesgo) > 0
      ? configDonaRiesgo(d.distribucion_riesgo, (nivel) => this.irAlertasFiltradas({ nivel, ...this.contextoFiltro() }))
      : null;

    this.cfgEvolucion = d.evolucion_riesgo.length > 0 ? configEvolucion(d.evolucion_riesgo) : null;

    const riesgoPar = d.riesgo_por_paralelo.filter((f) => f.alto + f.medio + f.bajo > 0);
    this.cfgRiesgoParalelo = riesgoPar.length > 0
      ? configRiesgoParalelo(riesgoPar, (curso, paralelo, nivel) => this.irAlertasFiltradas({ curso, paralelo, nivel }))
      : null;
    this.altoRiesgoParalelo = Math.max(240, riesgoPar.length * 40 + 90);

    const rend = d.rendimiento_por_paralelo.filter((f) => f.promedio !== null || f.asistencia_pct !== null);
    this.cfgRendimiento = rend.length > 0 ? configRendimiento(rend) : null;

    this.cfgMaterias = d.materias_reprobadas.length > 0
      ? configBarrasHorizontales(
          d.materias_reprobadas.map((f) => f.materia),
          d.materias_reprobadas.map((f) => f.estudiantes),
          COLOR.dorado,
          'Estudiantes con alguna nota menor a 7')
      : null;
    this.altoMaterias = Math.max(240, d.materias_reprobadas.length * 40 + 60);

    const ae = d.gestion_casos.alertas_por_estado;
    this.cfgAlertasEstado = ae.nueva + ae['en seguimiento'] + ae.resuelta > 0
      ? configAlertasEstado(ae, (estado) => this.irAlertasFiltradas({
        estado,
        // «Nuevas» abre solo riesgo alto y medio, igual que el número del panel.
        ...(estado === 'nueva' ? { nivel: 'casos' } : {}),
        ...this.contextoFiltro(),
      }))
      : null;

    const ie = d.gestion_casos.intervenciones_por_estado;
    this.cfgIntervenciones = ie.sugerida + ie.pendiente + ie.completada + ie.vencida > 0 ? configIntervenciones(ie) : null;
  }

  irAlertas() { this.router.navigate(['/alertas']); }

  private irAlertasFiltradas(filtros: { nivel?: string; estado?: string; curso?: string; paralelo?: string }) {
    this.router.navigate(['/alertas'], { queryParams: filtros });
  }
  irNotificaciones() { this.router.navigate(['/notificaciones']); }
  irReporteAsistencia() { this.router.navigate(['/reportes'], { queryParams: { tipo: 'asistencia' } }); }
  irReportes() { this.router.navigate(['/reportes']); }
  irDashboardKpis() { this.router.navigate(['/dashboard-kpis']); }

  cerrarSesion() {
    this.authService.cerrarSesion();
    this.router.navigate(['/login']);
  }
}