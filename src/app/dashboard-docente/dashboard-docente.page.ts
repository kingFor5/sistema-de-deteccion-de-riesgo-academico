import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IonicModule, ToastController, AlertController } from '@ionic/angular';
import { ModalController } from '@ionic/angular/standalone';
import { Router, RouterModule } from '@angular/router';
import { Subscription } from 'rxjs';
import { NotificacionesService } from '../servicios/notificaciones';
import { AuthService } from '../servicios/auth';
import { SeguimientoService, botonesResultado, esResultadoEstudiante } from '../servicios/seguimiento';
import { WebsocketService } from '../servicios/websocket';
import { AlertasService } from '../servicios/alertas';
import { SeguimientoCasoComponent } from '../alertas/seguimiento-caso/seguimiento-caso.component';
import { DashboardService, PanelDocente, EstudiantePanel, GrupoDocente } from '../servicios/dashboard';

import { CampanaNotificacionesComponent } from '../componentes/campana-notificaciones/campana-notificaciones.component';
import { addIcons } from 'ionicons';
import { bulbOutline, barChartOutline, analyticsOutline, alertCircleOutline } from 'ionicons/icons';
type Nivel = 'alto' | 'medio' | 'bajo' | 'academico' | 'sin';
type Foco = 'alto' | 'cerca' | 'bajaron' | 'faltas' | `bin${number}`;

interface Fila extends EstudiantePanel {
  nota: number | null;
  caida: number;
  nivel: Nivel;
  bajasTotales: number;
  prioridad: number;
  /** Quién debería apoyar: el docente en su materia o el tutor (va mal en varias). */
  apoyo: 'mio' | 'tutor' | null;
}

const BINS: { desde: number; hasta: number; etiqueta: string }[] = [
  { desde: 0, hasta: 5, etiqueta: 'Menos de 5' },
  { desde: 5, hasta: 6, etiqueta: '5 a 5,99' },
  { desde: 6, hasta: 7, etiqueta: '6 a 6,99' },
  { desde: 7, hasta: 8, etiqueta: '7 a 7,99' },
  { desde: 8, hasta: 9, etiqueta: '8 a 8,99' },
  { desde: 9, hasta: 10.01, etiqueta: '9 a 10' },
];
const NOTA_MIN_EJE = 3;
const ETIQUETA_NIVEL: Record<Nivel, string> = { alto: 'Alto', medio: 'Medio', bajo: 'Bajo', academico: 'Académico', sin: 'Sin predicción' };

@Component({
  selector: 'app-dashboard-docente',
  standalone: true,
  imports: [CampanaNotificacionesComponent, IonicModule, CommonModule, RouterModule],
  templateUrl: './dashboard-docente.page.html',
  styleUrls: ['./dashboard-docente.page.scss'],
})
export class DashboardDocentePage implements OnInit, OnDestroy {
  nombreDocente = 'Docente';
  totalNotificacionesNoLeidas = 0;
  idUsuarioLogueado = 0;
  totalIntervencionesPendientes = 0;
  totalIntervencionesVencidas = 0;

  panel: PanelDocente | null = null;
  cargando = false;
  error = '';
  guardando = false;

  foco: Foco | null = null;
  selId: number | null = null;
  hoverId: number | null = null;
  vistaElegida: 'cambio' | 'comparar' = 'cambio';
  vista: 'cambio' | 'comparar' = 'comparar';

  materiasDocente: { id_asignatura: number; nombre_asignatura: string }[] = [];
  paralelosDeMateria: GrupoDocente[] = [];
  filas: Fila[] = [];
  kpis: { clave: Foco; titulo: string; valor: string; nota: string; clase: string }[] = [];
  bins: { n: number; etiqueta: string; alto: number; clase: string; tooltip: string }[] = [];
  puntos: { id: number; x: number; y: number; nivel: Nivel; tooltip: string }[] = [];
  lista: Fila[] = [];
  sel: Fila | null = null;
  motivos: string[] = [];
  promedio = '';
  /** Frase que resume el reparto de notas. */
  lecturaNotas = '';
  /** Pestaña de gráficos abierta. */
  grafico: 'notas' | 'detalle' = 'notas';

  private suscripcionWs?: Subscription;
  private primeraVista = true;

  constructor(
    private router: Router,
    private toastCtrl: ToastController,
    private modalCtrl: ModalController,
    private alertCtrl: AlertController,
    private notiService: NotificacionesService,
    private authService: AuthService,
    private seguimientoService: SeguimientoService,
    private wsService: WebsocketService,
    private alertasService: AlertasService,
    private dashboardService: DashboardService,
  ) {
    addIcons({ bulbOutline, barChartOutline, analyticsOutline, alertCircleOutline });
  }

  ngOnInit() {
    const usuarioGuardado = localStorage.getItem('usuario');
    if (!usuarioGuardado) { this.router.navigate(['/login']); return; }
    const usuario = JSON.parse(usuarioGuardado);
    this.idUsuarioLogueado = usuario.id_usuario;
    this.nombreDocente = `${usuario.nombre} ${usuario.apellido}`;

    this.cargarNotificacionesNoLeidas();
    this.cargarResumenIntervenciones();
    this.cargarPanel();

    this.suscripcionWs = this.wsService.nuevaNotificacion$.subscribe(async (noti) => {
      this.cargarNotificacionesNoLeidas();
      const toast = await this.toastCtrl.create({
        message: `🔔 ${noti.titulo}`, duration: 4000, position: 'top',
        color: noti.prioridad === 'critica' ? 'danger' : 'warning',
      });
      await toast.present();
    });
  }

  ngOnDestroy() { this.suscripcionWs?.unsubscribe(); }

  ionViewWillEnter() {
    if (this.primeraVista) { this.primeraVista = false; return; }
    this.cargarNotificacionesNoLeidas();
    this.cargarResumenIntervenciones();
    this.cargarPanel(this.panel?.grupo ?? undefined, this.panel?.parcial);
  }

  cargarPanel(grupo?: GrupoDocente, parcial?: '1' | '2') {
    this.cargando = true;
    this.error = '';
    this.dashboardService.obtenerPanelDocente(grupo ? {
      id_asignatura: grupo.id_asignatura, id_curso: grupo.id_curso, id_paralelo: grupo.id_paralelo, parcial,
    } : {}).subscribe({
      next: (p) => { this.panel = p; this.cargando = false; this.recalcular(); },
      error: (err) => {
        this.cargando = false;
        this.error = err?.error?.message || 'No se pudo cargar el panel.';
      },
    });
  }

  cargarResumenIntervenciones() {
    this.seguimientoService.obtenerPanelIntervenciones().subscribe({
      next: (r) => { this.totalIntervencionesPendientes = r.pendientes; this.totalIntervencionesVencidas = r.vencidas; },
      error: (err) => console.error('Error al cargar resumen de intervenciones', err),
    });
  }

  cargarNotificacionesNoLeidas() {
    this.notiService.obtenerNotificaciones(this.idUsuarioLogueado, true).subscribe({
      next: (r) => { this.totalNotificacionesNoLeidas = (r.notificaciones || []).length; },
      error: (err) => console.error('Error al obtener notificaciones no leídas', err),
    });
  }

  get esT2(): boolean { return this.panel?.parcial === '2'; }
  get esTutor(): boolean { return !!this.panel?.grupo?.es_tutor; }
  get hayPrediccion(): boolean { return (this.panel?.estudiantes ?? []).some((e) => e.con_prediccion); }

  etiquetaGrupo(g: GrupoDocente): string {
    return `${g.nombre_asignatura} · ${g.nombre_curso} ${g.nombre_paralelo}`;
  }
  esGrupoActual(g: GrupoDocente): boolean {
    const a = this.panel?.grupo;
    return !!a && a.id_asignatura === g.id_asignatura && a.id_curso === g.id_curso && a.id_paralelo === g.id_paralelo;
  }
  elegirMateria(idAsignatura: number) {
    const grupos = (this.panel?.grupos ?? []).filter((g) => g.id_asignatura === idAsignatura);
    const actual = this.panel?.grupo;
    const destino = grupos.find((g) => g.id_curso === actual?.id_curso && g.id_paralelo === actual?.id_paralelo) ?? grupos[0];
    if (!destino) return;
    this.foco = null; this.selId = null;
    this.cargarPanel(destino, this.panel?.parcial);
  }
  elegirGrupo(valor: string) {
    const g = this.panel?.grupos[Number(valor)];
    if (!g) return;
    this.foco = null; this.selId = null;
    this.cargarPanel(g, this.panel?.parcial);
  }
  elegirParcial(p: '1' | '2') {
    if (!this.panel?.grupo || this.panel.parcial === p) return;
    this.foco = null; this.selId = null;
    this.cargarPanel(this.panel.grupo, p);
  }
  elegirFoco(f: Foco) {
    if (f === 'bajaron' && !this.esT2) return;
    this.foco = this.foco === f ? null : f;
    this.selId = null;
    this.recalcular();
  }
  elegirVista(v: 'cambio' | 'comparar') { this.vistaElegida = v; this.hoverId = null; this.recalcular(); }
  quitarFoco() { this.foco = null; this.recalcular(); }
  elegirEstudiante(id: number) { this.selId = id; this.recalcular(); }

  private nivelDe(e: EstudiantePanel): Nivel {
    if (e.nivel_riesgo) return e.nivel_riesgo;
    if (e.riesgo_academico) return 'academico';
    return e.con_prediccion ? 'bajo' : 'sin';
  }

  private cumple(f: Foco, e: Fila): boolean {
    if (f === 'alto') return e.nivel === 'alto';
    if (f === 'cerca') return e.nota !== null && e.nota >= 6 && e.nota < 7;
    if (f === 'bajaron') return this.esT2 && e.caida >= 1;
    if (f === 'faltas') return e.faltas_recientes >= 3;
    const b = BINS[Number(f.slice(3))];
    return !!b && e.nota !== null && e.nota >= b.desde && e.nota < b.hasta;
  }

  recalcular() {
    const p = this.panel;
    if (!p) return;
    const t2 = p.parcial === '2';
    const vistas = new Map<number, string>();
    for (const g of p.grupos) if (!vistas.has(g.id_asignatura)) vistas.set(g.id_asignatura, g.nombre_asignatura);
    this.materiasDocente = [...vistas].map(([id_asignatura, nombre_asignatura]) => ({ id_asignatura, nombre_asignatura }));
    this.paralelosDeMateria = p.grupos.filter((g) => g.id_asignatura === p.grupo?.id_asignatura);

    const peso: Record<Nivel, number> = { alto: 3, medio: 2, academico: 2, bajo: 1, sin: 0 };

    this.filas = p.estudiantes.map((e) => {
      const nota = t2 ? e.nota_t2 : e.nota_t1;
      const caida = t2 && e.nota_t1 !== null && e.nota_t2 !== null ? e.nota_t1 - e.nota_t2 : 0;
      const bajasTotales = e.materias.filter((m) => { const v = t2 ? m.t2 : m.t1; return v !== null && v < 7; }).length;
      const nivel = this.nivelDe(e);
      const bajaEnMia = nota !== null && nota < 7;
      const apoyo: Fila['apoyo'] = bajasTotales >= 2 ? 'tutor' : bajaEnMia ? 'mio' : null;
      return { ...e, nota, caida, nivel, bajasTotales, apoyo, prioridad: peso[nivel] * 100 + (10 - (nota ?? 10)) * 5 + e.faltas_recientes };
    });

    const n = (f: Foco) => this.filas.filter((e) => this.cumple(f, e)).length;
    this.kpis = [
      { clave: 'alto', titulo: 'En riesgo alto', valor: String(n('alto')), nota: 'toca para ver quiénes', clase: 'kpi__valor--alto' },
      { clave: 'cerca', titulo: 'Pueden aprobar con apoyo', valor: String(n('cerca')), nota: 'nota entre 6,00 y 6,99', clase: 'kpi__valor--medio' },
      { clave: 'bajaron', titulo: 'Bajaron 1 punto o más', valor: t2 ? String(n('bajaron')) : '—', nota: t2 ? 'del T1 al T2' : 'disponible al cierre del T2', clase: '' },
      { clave: 'faltas', titulo: 'Faltan con frecuencia', valor: String(n('faltas')), nota: '3 o más faltas en 2 semanas', clase: '' },
    ];

    const conteos = BINS.map((_, i) => n(`bin${i}`));
    const max = Math.max(1, ...conteos);
    this.bins = BINS.map((b, i) => ({
      n: conteos[i], etiqueta: b.etiqueta,
      alto: Math.max(2, Math.round(conteos[i] / max * 170)),
      clase: b.hasta <= 6 ? 'barra--alto' : b.hasta <= 7 ? 'barra--medio' : 'barra--neutra',
      tooltip: `${conteos[i]} estudiantes con nota ${b.etiqueta.toLowerCase()}`,
    }));

    const escala = (v: number) => (Math.min(10, Math.max(NOTA_MIN_EJE, v)) - NOTA_MIN_EJE) / (10 - NOTA_MIN_EJE) * 100;
    this.vista = t2 ? this.vistaElegida : 'comparar';
    const desplazar = (i: number, k: number) => ((i * k) % 7 - 3) * 0.4;
    if (this.vista === 'cambio') {
      this.puntos = this.filas
        .filter((e) => e.nota_t1 !== null && e.nota_t2 !== null)
        .map((e, i) => ({
          id: e.id_estudiante, x: escala(e.nota_t1!) + desplazar(i, 37), y: escala(e.nota_t2!) + desplazar(i, 53), nivel: e.nivel,
          tooltip: `${e.nombre}: T1 ${this.coma(e.nota_t1)} → T2 ${this.coma(e.nota_t2)} · ${ETIQUETA_NIVEL[e.nivel].toLowerCase()}`,
        }));
    } else {
      const idMateria = p.grupo?.id_asignatura;
      this.puntos = this.filas
        .map((e, i) => {
          const otras = e.materias.filter((m) => m.id_asignatura !== idMateria).map((m) => (t2 ? m.t2 : m.t1)).filter((v): v is number => v !== null);
          const promOtras = otras.length ? otras.reduce((a, v) => a + v, 0) / otras.length : null;
          return { e, i, promOtras };
        })
        .filter((q) => q.e.nota !== null && q.promOtras !== null)
        .map(({ e, i, promOtras }) => ({
          id: e.id_estudiante, x: escala(promOtras!) + desplazar(i, 37), y: escala(e.nota!) + desplazar(i, 53), nivel: e.nivel,
          tooltip: `${e.nombre}: tu materia ${this.coma(e.nota)} · promedio en las otras ${this.coma(promOtras)} · ${ETIQUETA_NIVEL[e.nivel].toLowerCase()}`,
        }));
    }

    const conNota = this.filas.filter((e) => e.nota !== null);
    this.promedio = conNota.length ? this.coma(conNota.reduce((a, e) => a + (e.nota as number), 0) / conNota.length) : '—';
    const bajo7 = conNota.filter((e) => (e.nota as number) < 7).length;
    const cerca = n('cerca');
    this.lecturaNotas = conNota.length === 0 ? ''
      : bajo7 === 0
        ? `Todos tus ${conNota.length} estudiantes tienen 7 o más. Promedio del curso: ${this.promedio}.`
        : `${bajo7} de ${conNota.length} estudiantes (${Math.round(100 * bajo7 / conNota.length)} %) tienen menos de 7`
          + (cerca > 0 ? `; ${cerca} ${cerca === 1 ? 'está' : 'están'} entre 6 y 6,99 y ${cerca === 1 ? 'puede' : 'pueden'} aprobar con apoyo.` : '.');
    const sinNota = this.filas.length - conNota.length;
    if (sinNota > 0 && this.lecturaNotas) this.lecturaNotas += ` ${sinNota} ${sinNota === 1 ? 'estudiante aún no tiene' : 'estudiantes aún no tienen'} nota.`;

    // Sin filtro: los que están en riesgo y también los que van bajo 7 en tu materia.
    const base = this.foco
      ? this.filas.filter((e) => this.cumple(this.foco as Foco, e))
      : this.filas.filter((e) => ['alto', 'medio', 'academico'].includes(e.nivel) || (e.nota !== null && e.nota < 7));
    this.lista = [...base].sort((a, b) => b.prioridad - a.prioridad);

    const elegido = this.filas.find((e) => e.id_estudiante === this.selId);
    this.sel = elegido ?? this.lista[0] ?? null;
    this.motivos = this.sel ? this.motivosDe(this.sel) : [];
  }

  private motivosDe(e: Fila): string[] {
    const m: string[] = [];
    const materia = this.panel?.grupo?.nombre_asignatura ?? 'tu materia';
    if (e.nota !== null && e.nota < 7) m.push(`Tiene ${this.coma(e.nota)} en ${materia}, bajo el 7.`);
    if (e.bajasTotales > (e.nota !== null && e.nota < 7 ? 1 : 0)) m.push(`Está bajo 7 en ${e.bajasTotales} materias en total.`);
    if (this.esT2 && e.caida >= 0.5) m.push(`Bajó ${this.coma(e.caida)} puntos del T1 al T2 en tu materia.`);
    if (e.faltas_recientes >= 3) m.push(`Faltó ${e.faltas_recientes} veces a tus clases en las dos últimas semanas.`);
    if (e.comportamiento !== null && e.comportamiento <= 2) m.push(`Comportamiento ${e.comportamiento === 2 ? 'D (mejorable)' : 'E (insatisfactorio)'} en tu materia.`);
    if (e.nivel === 'academico') m.push('En 3.º de BGU el sistema estima el riesgo académico; no calcula abandono.');
    if (!m.length) m.push('No muestra señales de riesgo en este corte.');
    return m;
  }

  textoEstadoCaso(e: Fila): { texto: string; clase: string } {
    const c = e.caso;
    if (!c) return { texto: 'Sin caso abierto', clase: 'estado--neutro' };
    if (c.estado === 'resuelta') return { texto: 'Caso cerrado', clase: 'estado--bien' };
    if (c.vencidas > 0) return { texto: `${c.vencidas} intervención(es) con plazo vencido`, clase: 'estado--alto' };
    if (c.pendientes > 0) return { texto: `Intervención pendiente · vence el ${this.fecha(c.proximo_plazo)}`, clase: 'estado--medio' };
    if (c.ultima_accion) return { texto: `En seguimiento · última acción el ${this.fecha(c.ultima_accion)}`, clase: 'estado--bien' };
    return { texto: 'Sin intervención planificada', clase: 'estado--alto' };
  }

  textoRefuerzo(e: Fila): string {
    const materia = this.panel?.grupo?.nombre_asignatura ?? '';
    if (!e.sugerencia) return 'Sin refuerzos sugeridos en este corte para esta materia.';
    const estado = { por_decidir: 'sin respuesta todavía', aceptada: 'aceptado, pendiente de realizar', realizada: 'realizado', descartada: 'descartado' }[e.sugerencia.estado];
    return `Refuerzo de ${materia} sugerido al docente de la materia: ${estado}.`;
  }

  parteDelDocente(codigo: string): string {
    const materia = this.panel?.grupo?.nombre_asignatura ?? 'tu materia';
    if (codigo.includes('A')) return `Tu parte: refuerzo o nivelación en ${materia}.`;
    return 'Este caso lo atienden el tutor y el DECE. Si observas faltas o cambios de conducta en tu clase, regístralo como refuerzo.';
  }

  async decidir(e: Fila, decision: 'aceptar' | 'descartar') {
    if (!e.sugerencia || this.guardando) return;
    let motivo: string | undefined;
    if (decision === 'descartar') {
      const alerta = await this.alertCtrl.create({
        header: 'Descartar sugerencia',
        message: 'Indica brevemente por qué no aplica. El tutor verá este motivo.',
        inputs: [{ name: 'motivo', type: 'textarea', placeholder: 'Motivo' }],
        buttons: [{ text: 'Cancelar', role: 'cancel' }, { text: 'Descartar', role: 'confirm' }],
      });
      await alerta.present();
      const { role, data } = await alerta.onDidDismiss();
      if (role !== 'confirm') return;
      motivo = (data?.values?.motivo || '').trim() || undefined;
    }
    this.guardando = true;
    this.seguimientoService.decidirSugerencia(e.sugerencia.id_accion, decision, motivo).subscribe({
      next: async () => {
        this.guardando = false;
        await this.aviso(decision === 'aceptar' ? 'Refuerzo aceptado: quedó como intervención pendiente.' : 'Sugerencia descartada.', 'success');
        this.cargarPanel(this.panel?.grupo ?? undefined, this.panel?.parcial);
        this.cargarResumenIntervenciones();
      },
      error: async (err) => {
        this.guardando = false;
        await this.aviso(err?.error?.message || 'No se pudo guardar la decisión.', 'danger');
      },
    });
  }
  async registrarRefuerzo(e: Fila) {
    if (!e.caso || this.guardando) return;
    const materia = this.panel?.grupo?.nombre_asignatura ?? 'tu materia';
    const dialogo = await this.alertCtrl.create({
      header: `Refuerzo de ${materia}`,
      subHeader: e.nombre,
      message: 'Describe brevemente qué hiciste y elige cómo respondió el estudiante. Quedará registrado en el caso que lleva el tutor.',
      inputs: [{ name: 'detalle', type: 'textarea', placeholder: 'Ej.: clase de refuerzo sobre ecuaciones el 4 de diciembre' }],
      buttons: botonesResultado(),
      cssClass: 'dialogo-resultado',
    });
    await dialogo.present();
    const { role, data } = await dialogo.onDidDismiss();
    if (!esResultadoEstudiante(role)) return;
    const detalle = (data?.values?.detalle || '').trim();
    if (!detalle) { await this.aviso('Escribe qué refuerzo hiciste.', 'warning'); return; }

    const texto = `Refuerzo de ${materia}: ${detalle}`;
    const pendiente = e.sugerencia?.estado === 'aceptada' ? e.sugerencia.id_accion : null;
    const peticion = pendiente
      ? this.seguimientoService.completarAccion(pendiente, texto, role)
      : this.seguimientoService.registrarAccion(e.caso.id_alerta, 'tutoria_academica', texto, null, role);
    this.guardando = true;
    peticion.subscribe({
      next: async () => {
        this.guardando = false;
        await this.aviso('Refuerzo registrado en el caso.', 'success');
        this.cargarPanel(this.panel?.grupo ?? undefined, this.panel?.parcial);
        this.cargarResumenIntervenciones();
      },
      error: async (err) => {
        this.guardando = false;
        await this.aviso(err?.error?.message || 'No se pudo registrar el refuerzo.', 'danger');
      },
    });
  }

  abrirCaso(e: Fila) {
    const g = this.panel?.grupo;
    if (!e.caso || !g) return;
    this.alertasService.obtenerAlertas({ curso: g.nombre_curso, paralelo: g.nombre_paralelo }).subscribe({
      next: async (r) => {
        const alerta = (r.alertas || []).find((a) => a.id_alerta === e.caso!.id_alerta);
        if (!alerta) { await this.aviso('No se encontró el caso de este estudiante.', 'warning'); return; }
        const modal = await this.modalCtrl.create({ component: SeguimientoCasoComponent, componentProps: { alerta } });
        await modal.present();
        await modal.onWillDismiss();
        this.cargarPanel(this.panel?.grupo ?? undefined, this.panel?.parcial);
        this.cargarResumenIntervenciones();
      },
      error: async () => { await this.aviso('No se pudo abrir el caso.', 'danger'); },
    });
  }

  coma(v: number | null | undefined): string {
    return v === null || v === undefined ? '—' : v.toFixed(2).replace('.', ',');
  }
  fecha(iso: string | null): string {
    if (!iso) return '—';
    const [a, m, d] = iso.split('-');
    return `${d}/${m}/${a}`;
  }
  etiquetaNivel(n: Nivel): string { return ETIQUETA_NIVEL[n]; }
  elegirGrafico(g: 'notas' | 'detalle') { this.grafico = g; this.hoverId = null; }
  textoApoyo(a: Fila['apoyo']): string { return a === 'mio' ? 'Refuerzo tuyo' : a === 'tutor' ? 'Caso del tutor' : ''; }
  ayudaApoyo(a: Fila['apoyo']): string {
    return a === 'mio' ? 'Va bajo 7 solo en tu materia: un refuerzo tuyo puede bastar.'
      : a === 'tutor' ? 'Va bajo 7 en varias materias: lo coordina el tutor del paralelo.' : '';
  }
  porId(_: number, x: { id_estudiante?: number; id?: number; id_asignatura?: number }): number { return x.id_estudiante ?? x.id ?? x.id_asignatura ?? 0; }
  notaEnCorte(m: { t1: number | null; t2: number | null }): number | null { return this.esT2 ? m.t2 : m.t1; }
  tooltipActual(): { texto: string; x: number; y: number } | null {
    const p = this.puntos.find((q) => q.id === this.hoverId);
    return p ? { texto: p.tooltip, x: p.x, y: p.y } : null;
  }

  private async aviso(message: string, color: string) {
    const t = await this.toastCtrl.create({ message, duration: 2500, color, position: 'top' });
    await t.present();
  }

  irNotificaciones() { this.router.navigate(['/notificaciones']); }
  irPanelIntervenciones() { this.router.navigate(['/panel-intervenciones']); }
  irCalificaciones() { this.router.navigate(['/hoja-calificaciones']); }
  irAsistencia() { this.router.navigate(['/asistencia']); }
  cerrarSesion() { this.authService.cerrarSesion(); this.router.navigate(['/login']); }
}