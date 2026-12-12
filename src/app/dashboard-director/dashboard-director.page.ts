import { Component, OnInit, OnDestroy } from '@angular/core';
import { mostrarAvisoNotificacion } from '../utils/avisos';
import { CommonModule } from '@angular/common';
import {
  IonContent, IonHeader, IonTitle, IonToolbar, IonButton, IonButtons, IonIcon,
  IonSpinner, IonText, IonMenuButton, ToastController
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
  peopleOutline, warningOutline, alertOutline, folderOpenOutline, arrowUpOutline, arrowDownOutline,
  removeOutline, checkmarkCircleOutline, timeOutline, schoolOutline, bulbOutline, handLeftOutline,
} from 'ionicons/icons';
import { DashboardService, DashboardDirector, CasoAtencion, RiesgoTercero } from '../servicios/dashboard';

type Pestana = 'riesgo' | 'rendimiento' | 'gestion';
type Tono = 'bien' | 'medio' | 'mal';

interface Comparacion { texto: string; sube: boolean | null; }
interface FilaNivel { nivel: 'alto' | 'medio' | 'bajo'; etiqueta: string; n: number; pct: number; antes: number | null; }
interface FilaParalelo { etiqueta: string; curso: string; paralelo: string; alto: number; medio: number; bajo: number; total: number; pAlto: number; pMedio: number; pBajo: number; pRiesgo: number; }
interface FilaBarra { etiqueta: string; valor: number; texto: string; ancho: number; tono: Tono; }
interface Paso { titulo: string; n: number; detalle: string; tono: 'neutro' | 'aviso' | 'info' | 'bien'; estado?: string; }

import { CampanaNotificacionesComponent } from '../componentes/campana-notificaciones/campana-notificaciones.component';

@Component({
  selector: 'app-dashboard-director',
  templateUrl: './dashboard-director.page.html',
  styleUrls: ['./dashboard-director.page.scss', '../graficos/tarjetas-graficos.scss'],
  standalone: true,
  imports: [CampanaNotificacionesComponent, 
    IonMenuButton, IonText, IonSpinner,
    CommonModule, RouterModule,
    IonContent, IonHeader, IonTitle, IonToolbar, IonButton, IonButtons, IonIcon,
  ]
})
export class DashboardDirectorPage implements OnInit, OnDestroy {

  usuario: any;
  idUsuarioLogueado = 0;

  datos: DashboardDirector | null = null;
  cargandoDashboard = false;
  errorDashboard = '';

  filtroCurso: number | null = null;
  filtroParalelo: number | null = null;
  filtroParcial: '' | '1' | '2' | '3' = '';
  opcionesParalelo: { id_paralelo: number; etiqueta: string }[] = [];
  private suscripcionDashboard?: Subscription;

  /** Pestaña de gráficos abierta. */
  pestana: Pestana = 'riesgo';

  // Datos ya preparados para mostrar (se recalculan cada vez que llega el panel).
  compAlto: Comparacion | null = null;
  compMedio: Comparacion | null = null;
  trimestreAnterior = '';
  niveles: FilaNivel[] = [];
  totalNiveles = 0;
  paralelos: FilaParalelo[] = [];
  promedios: FilaBarra[] = [];
  asistencias: FilaBarra[] = [];
  materias: FilaBarra[] = [];
  pasos: Paso[] = [];
  intervenciones: Paso[] = [];
  atencion: CasoAtencion[] = [];
  tercero: RiesgoTercero[] = [];
  terceroConPrediccion = 0;

  lecturaNiveles = '';
  lecturaParalelos = '';
  lecturaPromedios = '';
  lecturaAsistencia = '';
  lecturaMaterias = '';
  lecturaGestion = '';

  readonly UMBRAL_NOTA = 7;
  readonly UMBRAL_ASISTENCIA = 85;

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
      peopleOutline, warningOutline, alertOutline, folderOpenOutline, arrowUpOutline, arrowDownOutline,
      removeOutline, checkmarkCircleOutline, timeOutline, schoolOutline, bulbOutline, handLeftOutline,
    });
  }

  ngOnInit() {
    this.usuario = this.authService.obtenerUsuario();
    this.idUsuarioLogueado = this.usuario?.id_usuario ?? 0;
    this.cargarDashboard();

    this.suscripcionWs = this.wsService.nuevaNotificacion$.subscribe((noti) => mostrarAvisoNotificacion(this.toastCtrl, noti));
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
    this.notiService.refrescarNoLeidas();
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
          this.preparar(d);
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

  /** Convierte la respuesta del backend en filas listas para mostrar, con su frase de lectura. */
  private preparar(d: DashboardDirector) {
    const pct = (n: number, total: number) => (total > 0 ? Math.round((100 * n) / total) : 0);
    const num = (n: number, dec = 1) => n.toLocaleString('es-EC', { minimumFractionDigits: dec, maximumFractionDigits: dec });

    // Comparación con el trimestre anterior (solo si hay dos cortes registrados).
    const evo = d.evolucion_riesgo;
    const previo = evo.length >= 2 ? evo[evo.length - 2] : null;
    const actual = evo.length >= 1 ? evo[evo.length - 1] : null;
    this.trimestreAnterior = previo ? `T${previo.trimestre}` : '';
    const comparar = (ahora: number | undefined, antes: number | undefined): Comparacion | null => {
      if (ahora === undefined || antes === undefined || !previo) return null;
      const dif = ahora - antes;
      if (dif === 0) return { texto: `igual que en el ${this.trimestreAnterior}`, sube: null };
      return { texto: `${dif > 0 ? '+' : '−'}${Math.abs(dif)} desde el ${this.trimestreAnterior}`, sube: dif > 0 };
    };
    this.compAlto = comparar(actual?.alto, previo?.alto);
    this.compMedio = comparar(actual?.medio, previo?.medio);

    // Niveles de riesgo.
    const dr = d.distribucion_riesgo;
    this.totalNiveles = dr.alto + dr.medio + dr.bajo;
    this.niveles = ([
      ['alto', 'Riesgo alto', dr.alto, previo?.alto],
      ['medio', 'Riesgo medio', dr.medio, previo?.medio],
      ['bajo', 'Riesgo bajo', dr.bajo, previo?.bajo],
    ] as const).map(([nivel, etiqueta, n, antes]) => ({ nivel, etiqueta, n, pct: pct(n, this.totalNiveles), antes: antes ?? null }));
    const enRiesgo = dr.alto + dr.medio;
    this.lecturaNiveles = this.totalNiveles === 0 ? ''
      : `${enRiesgo} de cada ${this.totalNiveles} estudiantes evaluados (${pct(enRiesgo, this.totalNiveles)} %) necesitan algún acompañamiento.`;

    // Paralelos ordenados de mayor a menor proporción de riesgo.
    this.paralelos = d.riesgo_por_paralelo
      .map((f) => {
        const total = f.alto + f.medio + f.bajo;
        return {
          etiqueta: `${f.nombre_curso} ${f.nombre_paralelo}`, curso: f.nombre_curso, paralelo: f.nombre_paralelo,
          alto: f.alto, medio: f.medio, bajo: f.bajo, total,
          pAlto: pct(f.alto, total), pMedio: pct(f.medio, total), pBajo: 100 - pct(f.alto, total) - pct(f.medio, total),
          pRiesgo: pct(f.alto + f.medio, total),
        };
      })
      .filter((f) => f.total > 0)
      .sort((a, b) => b.pRiesgo - a.pRiesgo || b.alto - a.alto);
    const primero = this.paralelos[0];
    this.lecturaParalelos = primero
      ? `${primero.etiqueta} es el paralelo con más estudiantes en riesgo: ${primero.alto + primero.medio} de ${primero.total} (${primero.pRiesgo} %).`
      : '';

    // Promedio por paralelo (sobre 10, aprueba desde 7).
    const rend = d.rendimiento_por_paralelo;
    this.promedios = rend.filter((f) => f.promedio !== null)
      .map((f) => {
        const v = Number(f.promedio);
        return { etiqueta: `${f.nombre_curso} ${f.nombre_paralelo}`, valor: v, texto: num(v, 2), ancho: Math.min(100, v * 10),
          tono: (v < this.UMBRAL_NOTA ? 'mal' : v < 8 ? 'medio' : 'bien') as Tono };
      })
      .sort((a, b) => a.valor - b.valor);
    const bajoSiete = this.promedios.filter((f) => f.valor < this.UMBRAL_NOTA).length;
    this.lecturaPromedios = this.promedios.length === 0 ? ''
      : bajoSiete > 0
        ? `${bajoSiete} ${bajoSiete === 1 ? 'paralelo tiene' : 'paralelos tienen'} promedio menor a 7. El más bajo es ${this.promedios[0].etiqueta} (${this.promedios[0].texto}).`
        : `Todos los paralelos aprueban en promedio. El más bajo es ${this.promedios[0].etiqueta} (${this.promedios[0].texto}).`;

    // Asistencia por paralelo (referencia: 85 %).
    this.asistencias = rend.filter((f) => f.asistencia_pct !== null)
      .map((f) => {
        const v = Number(f.asistencia_pct);
        return { etiqueta: `${f.nombre_curso} ${f.nombre_paralelo}`, valor: v, texto: `${num(v, 1)} %`, ancho: Math.min(100, v),
          tono: (v < 80 ? 'mal' : v < this.UMBRAL_ASISTENCIA ? 'medio' : 'bien') as Tono };
      })
      .sort((a, b) => a.valor - b.valor);
    const bajaAsist = this.asistencias.filter((f) => f.valor < this.UMBRAL_ASISTENCIA).length;
    this.lecturaAsistencia = this.asistencias.length === 0 ? ''
      : bajaAsist > 0
        ? `${bajaAsist} ${bajaAsist === 1 ? 'paralelo está' : 'paralelos están'} por debajo del 85 % de asistencia.`
        : `Todos los paralelos superan el 85 % de asistencia. El más bajo es ${this.asistencias[0].etiqueta} (${this.asistencias[0].texto}).`;

    // Materias con más estudiantes con nota menor a 7.
    const maxMat = Math.max(1, ...d.materias_reprobadas.map((f) => f.estudiantes));
    this.materias = d.materias_reprobadas.map((f, i) => ({
      etiqueta: f.materia, valor: f.estudiantes, texto: String(f.estudiantes), ancho: (100 * f.estudiantes) / maxMat,
      tono: (i === 0 ? 'mal' : 'medio') as Tono,
    }));
    this.lecturaMaterias = this.materias.length
      ? `${this.materias[0].etiqueta} es la materia con más estudiantes con alguna nota menor a 7 (${this.materias[0].valor}).`
      : '';

    // Atención de casos, como una fila de pasos.
    const ae = d.gestion_casos.alertas_por_estado;
    const totalCasos = ae.nueva + ae['en seguimiento'] + ae.resuelta;
    this.pasos = [
      { titulo: 'Casos detectados', n: totalCasos, detalle: 'riesgo alto o medio', tono: 'neutro' },
      { titulo: 'Esperan ser tomados', n: ae.nueva, detalle: 'nadie los ha asumido', tono: ae.nueva > 0 ? 'aviso' : 'neutro', estado: 'nueva' },
      { titulo: 'En seguimiento', n: ae['en seguimiento'], detalle: 'un docente los atiende', tono: 'info', estado: 'en seguimiento' },
      { titulo: 'Resueltos', n: ae.resuelta, detalle: 'caso cerrado', tono: 'bien', estado: 'resuelta' },
    ];
    const ie = d.gestion_casos.intervenciones_por_estado;
    this.intervenciones = [
      { titulo: 'Sugeridas por decidir', n: ie.sugerida, detalle: 'el sistema las propuso', tono: ie.sugerida > 0 ? 'aviso' : 'neutro' },
      { titulo: 'Pendientes', n: ie.pendiente, detalle: 'aceptadas, por hacer', tono: 'info' },
      { titulo: 'Vencidas', n: ie.vencida, detalle: 'pasó su plazo', tono: ie.vencida > 0 ? 'aviso' : 'neutro' },
      { titulo: 'Completadas', n: ie.completada, detalle: 'ya se realizaron', tono: 'bien' },
    ];
    this.lecturaGestion = totalCasos === 0 ? ''
      : ae.nueva === totalCasos
        ? `Ningún caso ha sido tomado todavía: los ${ae.nueva} esperan que un docente o el director los asuma.`
        : `${pct(ae['en seguimiento'] + ae.resuelta, totalCasos)} % de los casos ya están en seguimiento o resueltos.`;

    this.atencion = d.atencion ?? [];
    this.tercero = d.tercero_bachillerato?.en_riesgo ?? [];
    this.terceroConPrediccion = d.tercero_bachillerato?.con_prediccion ?? 0;
  }

  elegirPestana(p: Pestana) { this.pestana = p; }

  /** Texto corto con el motivo principal del caso. */
  motivoCaso(c: CasoAtencion): string {
    const partes: string[] = [];
    if (c.materias_bajas > 0) partes.push(`${c.materias_bajas} ${c.materias_bajas === 1 ? 'materia' : 'materias'} bajo 7`);
    if (c.promedio !== null) partes.push(`promedio ${c.promedio.toLocaleString('es-EC', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`);
    return partes.join(' · ');
  }

  /** Motivo del riesgo de reprobar de un estudiante de 3.º. */
  motivoTercero(t: RiesgoTercero): string {
    const partes: string[] = [];
    if (t.materias_bajas) partes.push(`${t.materias_bajas} ${t.materias_bajas === 1 ? 'materia' : 'materias'} bajo 7`);
    if (t.promedio !== null) partes.push(`promedio ${t.promedio.toLocaleString('es-EC', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`);
    return partes.join(' · ');
  }

  textoPrioridad(t: RiesgoTercero): string {
    const p = t.prioridad === null ? '—' : t.prioridad.toLocaleString('es-EC', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    return `Prioridad ${p}${t.trimestre ? ' · T' + t.trimestre : ''}`;
  }

  /** Cuánto lleva esperando el caso, en palabras. */
  esperaCaso(c: CasoAtencion): string {
    if (c.estado === 'en seguimiento') return 'En seguimiento';
    if (c.horas === null) return 'Sin atender';
    if (c.horas < 24) return `Sin atender · ${c.horas} h`;
    const dias = Math.floor(c.horas / 24);
    return `Sin atender · ${dias} ${dias === 1 ? 'día' : 'días'}`;
  }

  verCaso(c: CasoAtencion) {
    this.router.navigate(['/alertas'], {
      queryParams: { buscar: c.estudiante, curso: c.nombre_curso, paralelo: c.nombre_paralelo },
    });
  }

  verTodosLosCasos() {
    this.irAlertasFiltradas({ nivel: 'casos', ...this.contextoFiltro() });
  }

  verNivel(nivel: string) {
    this.irAlertasFiltradas({ nivel, ...this.contextoFiltro() });
  }

  verParalelo(f: FilaParalelo, nivel: string) {
    this.irAlertasFiltradas({ curso: f.curso, paralelo: f.paralelo, nivel });
  }

  verEstado(estado?: string) {
    if (!estado) { this.verTodosLosCasos(); return; }
    this.irAlertasFiltradas({ estado, ...(estado === 'nueva' ? { nivel: 'casos' } : {}), ...this.contextoFiltro() });
  }

  irIntervenciones() { this.router.navigate(['/panel-intervenciones']); }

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