import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink, ActivatedRoute } from '@angular/router';
import { Subscription } from 'rxjs';
import { filtrosDesdeUrl } from '../graficos/filtros-alertas';
import {
  IonicModule,
  AlertController,
  ToastController,
  ModalController,
  ActionSheetController,
} from '@ionic/angular';
import { addIcons } from 'ionicons';
import {
  trendingUpOutline, trendingDownOutline, removeOutline, timeOutline, arrowUpCircleOutline,
  checkmarkCircleOutline, closeOutline, arrowBackOutline, documentOutline, warningOutline,
  ellipsisHorizontalOutline, searchOutline,
} from 'ionicons/icons';
import { FormsModule } from '@angular/forms';
import { AlertasService, AlertaRiesgo, BannerMetricas, TarjetaCurso, CorreoAlertaEnviado } from '../servicios/alertas';
import { AuthService } from '../servicios/auth';
import { DocentesService } from '../servicios/docentes';
import { SeguimientoCasoComponent } from './seguimiento-caso/seguimiento-caso.component';
import { TendenciaRiesgoComponent } from './tendencia-riesgo/tendencia-riesgo.component';
import { SimuladorRiesgoComponent } from './simulador-riesgo/simulador-riesgo.component';
import { FichaRiesgoComponent } from '../componentes/ficha-riesgo/ficha-riesgo.component';


import { CampanaNotificacionesComponent } from '../componentes/campana-notificaciones/campana-notificaciones.component';

@Component({
  selector: 'app-alertas',
  standalone: true,
  imports: [CampanaNotificacionesComponent,  IonicModule, CommonModule, FormsModule, RouterLink],
  templateUrl: './alertas.page.html',
  styleUrls: ['./alertas.page.scss'],
})
export class AlertasPage implements OnInit, OnDestroy {
  alertas: AlertaRiesgo[] = [];
  cargando = false;
  errorMsg = '';

  filtroNivel = '';
  filtroEstado = '';
  filtroCurso = '';
  filtroParalelo = '';
  private suscripcionUrl?: Subscription;
  filtroNotificacion = '';

  vistaActual: 'alertas' | 'porCurso' | 'historialCorreos' = 'alertas';

  banner: BannerMetricas | null = null;
  cargandoBanner = false;

  tarjetasCurso: TarjetaCurso[] = [];
  cargandoTarjetas = false;

  tarjetasOrdenadas: TarjetaCurso[] = [];
  ordenTarjetas: 'gravedad' | 'curso' = 'gravedad';
  resumenSemaforo = { rojo: 0, amarillo: 0, verde: 0 };
  vinoDePorCurso = false;

  correosEnviados: CorreoAlertaEnviado[] = [];
  cargandoCorreos = false;
  filtroEstadoEnvio = '';
  filtroTipoDestinatario = '';

  nuevasAlto = 0;
  private nuevasAltoAnterior = 0;

  totalCriticas = 0;
  totalAltas = 0;
  totalMedias = 0;
  totalBajas = 0;

  readonly tamanoPagina = 20;
  textoBusqueda = '';
  orden: 'prioridad' | 'reciente' | 'plazo' | 'nombre' = 'prioridad';
  limiteVisible = 20;
  alertasVisibles: AlertaRiesgo[] = [];
  totalCoincidencias = 0;
  private primeraCarga = true;

  proximasVencer = 0;
  vencidas = 0;

  private intervaloRef?: any;
  private readonly UMBRAL_NOTIF_ALTAS = 1;

  idDocenteActual: number | null = null;
  esDirector = false;

  constructor(
    private alertasService: AlertasService,
    private authService: AuthService,
    private docentesService: DocentesService,
    private alertCtrl: AlertController,
    private toastCtrl: ToastController,
    private modalCtrl: ModalController,
    private route: ActivatedRoute,
    private actionSheetCtrl: ActionSheetController,
  ) {
    addIcons({
      trendingUpOutline, trendingDownOutline, removeOutline, timeOutline, arrowUpCircleOutline,
      checkmarkCircleOutline, closeOutline, arrowBackOutline, documentOutline, warningOutline,
      ellipsisHorizontalOutline, searchOutline,
    });
    this.idDocenteActual = this.authService.obtenerIdDocente();
    this.esDirector = this.authService.obtenerRol() === 'director';
  }

  ngOnInit() {
    this.suscripcionUrl = this.route.queryParams.subscribe((params) => {
      const filtros = filtrosDesdeUrl(params);
      this.filtroNivel = filtros.nivel;
      this.filtroEstado = filtros.estado;
      this.filtroCurso = filtros.curso;
      this.filtroParalelo = filtros.paralelo;
      if (filtros.buscar) this.textoBusqueda = filtros.buscar;
      this.vinoDePorCurso = false;
      this.vistaActual = 'alertas';
      this.cargarAlertas();
    });
    this.cargarBanner();
  }

  ionViewWillEnter() {
    this.iniciarActualizacion();
  }

  ionViewWillLeave() {
    this.detenerActualizacion();
  }

  ngOnDestroy(): void {
    this.suscripcionUrl?.unsubscribe();
    this.detenerActualizacion();
  }

  private iniciarActualizacion() {
    if (this.intervaloRef) return;
    this.intervaloRef = setInterval(() => {
      if (!document.hidden) this.cargarAlertas(true);
    }, 60000);
  }

  private detenerActualizacion() {
    if (this.intervaloRef) {
      clearInterval(this.intervaloRef);
      this.intervaloRef = undefined;
    }
  }

  cargarAlertas(desdeIntervalo: boolean = false) {
    this.cargando = !desdeIntervalo;
    if (!desdeIntervalo) this.limiteVisible = this.tamanoPagina;
    if (!desdeIntervalo) this.errorMsg = '';

    this.alertasService
      .obtenerAlertas({
        nivel: this.filtroNivel || undefined,
        estado: this.filtroEstado || undefined,
        curso: this.filtroCurso || undefined,
        paralelo: this.filtroParalelo || undefined,
        notificacion: this.filtroNotificacion || undefined,
      })
      .subscribe({
        next: async (resp) => {
          this.alertas = (resp.alertas || []).map((a) => this.normalizarAlerta(a));
          this.cargando = false;

          const nuevasAltoActual = this.alertas.filter(
            (a) => a.nivel_riesgo === 'alto' && a.estado === 'nueva'
          ).length;

          this.nuevasAlto = nuevasAltoActual;

          this.calcularResumenPrioridades();
          this.calcularPlazos();
          this.aplicarBusquedaYOrden();

          const aumento = nuevasAltoActual > this.nuevasAltoAnterior;
          if (nuevasAltoActual >= this.UMBRAL_NOTIF_ALTAS && (this.primeraCarga || (desdeIntervalo && aumento))) {
            await this.mostrarToastAltas();
          }

          this.nuevasAltoAnterior = nuevasAltoActual;
          this.primeraCarga = false;
        },
        error: (err) => {
          console.error(err);
          if (!desdeIntervalo) {
            this.errorMsg = 'Error al cargar las alertas.';
          }
          this.cargando = false;
        },
      });
  }

  private normalizarAlerta(a: AlertaRiesgo): AlertaRiesgo {
    const numero = (v: unknown): number | undefined =>
      v === null || v === undefined || v === '' || Number.isNaN(Number(v)) ? undefined : Number(v);

    return {
      ...a,
      probabilidad: numero(a.probabilidad) ?? 0,
      promedio_general: numero(a.promedio_general),
      porcentaje_asistencia: numero(a.porcentaje_asistencia),
    };
  }

  private prioridad(alerta: AlertaRiesgo): 'critica' | 'alta' | 'media' | 'baja' {
    const p = alerta.probabilidad || 0;

    if (alerta.nivel_riesgo === 'bajo') return 'baja';
    if (alerta.nivel_riesgo === 'alto' && p >= 0.8) return 'critica';
    if (alerta.nivel_riesgo === 'alto') return 'alta';
    if (alerta.nivel_riesgo === 'medio' && p >= 0.7) return 'alta';
    return 'media';
  }

  prioridadColor(alerta: AlertaRiesgo): string {
    const pr = this.prioridad(alerta);
    if (pr === 'critica') return 'danger';
    if (pr === 'alta') return 'warning';
    if (pr === 'baja') return 'success';
    return 'medium';
  }

  prioridadLabel(alerta: AlertaRiesgo): string {
    const pr = this.prioridad(alerta);
    if (pr === 'critica') return 'Crítica';
    if (pr === 'alta') return 'Alta';
    if (pr === 'baja') return 'Baja';
    return 'Media';
  }

  generarExplicacion(alerta: AlertaRiesgo): string {
    if (alerta.factores && alerta.factores.trim().length > 0) {
      return alerta.factores;
    }

    const motivos: string[] = [];

    if (alerta.promedio_general !== undefined && alerta.promedio_general < 7) {
      motivos.push(`promedio académico bajo (${Number(alerta.promedio_general).toFixed(2)})`);
    }

    if (alerta.materias_bajas) {
      motivos.push(`materias críticas: ${alerta.materias_bajas}`);
    }

    if (!motivos.length) {
      return 'El modelo detecta un riesgo elevado, aunque no se identifican factores específicos en los datos visibles.';
    }

    return `El riesgo se explica principalmente por ${motivos.join('; ')}.`;
  }

  recomendacion(alerta: AlertaRiesgo): string {
    const pr = this.prioridad(alerta);

    if (pr === 'critica') {
      return 'Contactar de inmediato al estudiante y a la familia, y coordinar intervención con DECE esta semana.';
    }
    if (pr === 'alta') {
      return 'Programar tutoría individual, revisar plan de apoyo académico y monitorear semanalmente.';
    }
    return 'Mantener seguimiento periódico, reforzar hábitos de estudio y comunicación positiva con el estudiante.';
  }

  private calcularResumenPrioridades() {
    this.totalCriticas = 0;
    this.totalAltas = 0;
    this.totalMedias = 0;
    this.totalBajas = 0;

    for (const a of this.alertas) {
      const pr = this.prioridad(a);
      if (pr === 'critica') this.totalCriticas++;
      else if (pr === 'alta') this.totalAltas++;
      else if (pr === 'media') this.totalMedias++;
      else this.totalBajas++;
    }
  }

  private calcularPlazos() {
    this.proximasVencer = 0;
    this.vencidas = 0;

    const hoy = new Date();
    const limite = new Date();
    limite.setDate(hoy.getDate() + 7);

    for (const a of this.alertas) {
      if (!a.fecha_objetivo) continue;
      if (a.estado === 'resuelta') continue;

      const f = new Date(a.fecha_objetivo);

      if (f < hoy) {
        this.vencidas++;
      } else if (f >= hoy && f <= limite) {
        this.proximasVencer++;
      }
    }
  }

  private sinTildes(texto: string): string {
    return texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
  }

  cambiarBusqueda(valor: string) {
    this.textoBusqueda = valor;
    this.limiteVisible = this.tamanoPagina;
    this.aplicarBusquedaYOrden();
  }

  cambiarOrden(valor: string) {
    this.orden = valor as typeof this.orden;
    this.limiteVisible = this.tamanoPagina;
    this.aplicarBusquedaYOrden();
  }

  mostrarMas() {
    this.limiteVisible += this.tamanoPagina;
    this.aplicarBusquedaYOrden();
  }

  get restantes(): number {
    return Math.max(0, this.totalCoincidencias - this.alertasVisibles.length);
  }

  trackAlerta(_indice: number, a: AlertaRiesgo) {
    return a.id_alerta;
  }

  private aplicarBusquedaYOrden() {
    const palabras = this.sinTildes(this.textoBusqueda).split(/\s+/).filter(Boolean);
    let lista = [...this.alertas];

    if (palabras.length > 0) {
      lista = lista.filter((a) => {
        const texto = this.sinTildes(`${a.nombres} ${a.apellidos} ${a.nombre_curso} ${a.nombre_paralelo}`);
        return palabras.every((p) => texto.includes(p));
      });
    }

    lista.sort((a, b) => this.comparar(a, b));

    this.totalCoincidencias = lista.length;
    this.alertasVisibles = lista.slice(0, this.limiteVisible);
  }

  private comparar(a: AlertaRiesgo, b: AlertaRiesgo): number {
    const rango = { critica: 0, alta: 1, media: 2, baja: 3 };

    if (this.orden === 'reciente') {
      return new Date(b.fecha_generada).getTime() - new Date(a.fecha_generada).getTime();
    }

    if (this.orden === 'nombre') {
      return `${a.apellidos} ${a.nombres}`.localeCompare(`${b.apellidos} ${b.nombres}`, 'es');
    }

    if (this.orden === 'plazo') {
      const dia = (x: AlertaRiesgo) => (x.estado === 'resuelta' || !x.fecha_objetivo ? null : this.diaCivil(x.fecha_objetivo));
      const da = dia(a), db = dia(b);
      if (da === null && db === null) return 0;
      if (da === null) return 1;
      if (db === null) return -1;
      return da - db;
    }

    const resueltaA = a.estado === 'resuelta' ? 1 : 0;
    const resueltaB = b.estado === 'resuelta' ? 1 : 0;
    return (resueltaA - resueltaB)
      || (rango[this.prioridad(a)] - rango[this.prioridad(b)])
      || ((b.probabilidad || 0) - (a.probabilidad || 0));
  }

  async abrirMasAcciones(alerta: AlertaRiesgo) {
    const hoja = await this.actionSheetCtrl.create({
      header: `${alerta.nombres} ${alerta.apellidos}`,
      subHeader: 'Más acciones del caso',
      buttons: [
        { text: 'Asignar responsable', handler: () => { void this.abrirAsignar(alerta); } },
        { text: 'Seguimiento del caso', handler: () => { void this.abrirSeguimiento(alerta); } },
        { text: 'Tendencia de riesgo', handler: () => { void this.abrirTendencia(alerta); } },
        { text: 'Simular / protocolo', handler: () => { void this.abrirSimulador(alerta); } },
        { text: 'Cancelar', role: 'cancel' },
      ],
    });

    await hoja.present();
  }

  private partesDia(valor: string): { y: number; m: number; d: number } | null {
    const r = /^(\d{4})-(\d{2})-(\d{2})/.exec(valor);
    return r ? { y: Number(r[1]), m: Number(r[2]), d: Number(r[3]) } : null;
  }

  private diaCivil(valor: string): number | null {
    const f = this.partesDia(valor);
    return f ? Date.UTC(f.y, f.m - 1, f.d) : null;
  }

  infoPlazo(alerta: AlertaRiesgo, ahora: Date = new Date()): { texto: string; vencido: boolean } | null {
    if (alerta.estado === 'resuelta' || !alerta.fecha_objetivo) return null;

    const f = this.partesDia(alerta.fecha_objetivo);
    if (!f) return null;

    const fecha = `${String(f.d).padStart(2, '0')}/${String(f.m).padStart(2, '0')}/${f.y}`;
    const hoy = Date.UTC(ahora.getFullYear(), ahora.getMonth(), ahora.getDate());
    const dias = Math.round((Date.UTC(f.y, f.m - 1, f.d) - hoy) / 86400000);

    if (dias < 0) return { texto: `Plazo vencido hace ${-dias} ${-dias === 1 ? 'día' : 'días'} (${fecha})`, vencido: true };
    if (dias === 0) return { texto: `El plazo vence hoy (${fecha})`, vencido: false };
    return { texto: `Plazo: en ${dias} ${dias === 1 ? 'día' : 'días'} (${fecha})`, vencido: false };
  }

  protocoloTexto(alerta: AlertaRiesgo): string {
    return alerta.protocolo_texto || this.recomendacion(alerta);
  }

  protocoloEtiqueta(alerta: AlertaRiesgo): string {
    return alerta.protocolo_etiqueta || '';
  }

  private protocoloParaFicha(alerta: AlertaRiesgo): string {
    return alerta.protocolo_etiqueta && alerta.protocolo_texto
      ? `${alerta.protocolo_etiqueta}. ${alerta.protocolo_texto}`
      : this.protocoloTexto(alerta);
  }

  colorNivel(nivel: string): string {
    switch (nivel) {
      case 'alto': return 'danger';
      case 'medio': return 'warning';
      default: return 'success';
    }
  }

  cambiarEstado(alerta: AlertaRiesgo, nuevoEstado: string) {
    this.errorMsg = '';
    this.alertasService.actualizarEstado(alerta.id_alerta, nuevoEstado).subscribe({
      next: () => {
        alerta.estado = nuevoEstado as any;

        const nuevasAltoActual = this.alertas.filter(
          (a) => a.nivel_riesgo === 'alto' && a.estado === 'nueva'
        ).length;

        this.nuevasAlto = nuevasAltoActual;
        this.nuevasAltoAnterior = nuevasAltoActual;
        this.calcularResumenPrioridades();
        this.calcularPlazos();
        this.aplicarBusquedaYOrden();
      },
      error: (err) => {
        console.error(err);
        this.errorMsg = 'No se pudo actualizar el estado.';
      },
    });
  }

  async abrirAsignar(alerta: AlertaRiesgo) {
    this.docentesService.obtenerDocentes({ estado: 'activo' }).subscribe({
      next: async (docentes) => {
        if (docentes.length === 0) {
          this.errorMsg = 'No hay docentes activos disponibles para asignar.';
          return;
        }

        const inputsDocentes = docentes.map((d) => ({
          name: 'id_docente_responsable',
          type: 'radio' as const,
          label: `${d.nombre} ${d.apellido}`.trim(),
          value: d.id_docente,
          checked:
            alerta.id_docente_responsable
              ? d.id_docente === alerta.id_docente_responsable
              : d.id_docente === this.idDocenteActual,
        }));

        const alert = await this.alertCtrl.create({
          header: 'Asignar responsable',
          message: 'Selecciona el docente responsable de esta intervención:',
          inputs: [
            ...inputsDocentes,
            {
              name: 'fechaObjetivo',
              type: 'date',
              value: alerta.fecha_objetivo ? alerta.fecha_objetivo.substring(0, 10) : '',
            },
          ],
          buttons: [
            { text: 'Cancelar', role: 'cancel' },
            {
              text: 'Guardar',
              handler: (data) => {
                const idDocenteElegido = Number(data.id_docente_responsable);
                const fechaObj = data.fechaObjetivo || undefined;

                if (!idDocenteElegido) {
                  this.errorMsg = 'Debes seleccionar un docente responsable.';
                  return false;
                }

                this.errorMsg = '';
                this.alertasService
                  .asignarResponsable(alerta.id_alerta, idDocenteElegido, fechaObj)
                  .subscribe({
                    next: () => {
                      alerta.id_docente_responsable = idDocenteElegido;
                      alerta.fecha_objetivo = fechaObj;
                      this.calcularPlazos();
                    },
                    error: (err) => {
                      console.error(err);
                      this.errorMsg = 'No se pudo asignar el responsable.';
                    },
                  });

                return true;
              },
            },
          ],
        });

        await alert.present();
      },
      error: (err) => {
        console.error('Error al cargar docentes:', err);
        this.errorMsg = 'No se pudo cargar la lista de docentes.';
      }
    });
  }

  private async mostrarToastAltas() {
    const toast = await this.toastCtrl.create({
      message: `Nuevas ALERTAS TEMPRANAS: ${this.nuevasAlto} estudiante(s) con riesgo ALTO en estado NUEVA.`,
      duration: 5000,
      position: 'top',
      color: 'danger',
      buttons: [
        {
          text: 'Ver solo altos',
          handler: () => this.verAltasNuevas(),
        },
      ],
    });

    await toast.present();
  }

  verAltasNuevas() {
    this.filtroNivel = 'alto';
    this.filtroEstado = 'nueva';
    this.cargarAlertas();
  }

  async abrirSeguimiento(alerta: AlertaRiesgo) {
    const modal = await this.modalCtrl.create({
      component: SeguimientoCasoComponent,
      componentProps: { alerta }
    });

    await modal.present();
    await modal.onWillDismiss();

    this.cargarAlertas(true);
  }

  async abrirTendencia(alerta: AlertaRiesgo) {
    const modal = await this.modalCtrl.create({
      component: TendenciaRiesgoComponent,
      componentProps: { alerta }
    });

    await modal.present();
  }

  async abrirSimulador(alerta: AlertaRiesgo) {
    const modal = await this.modalCtrl.create({
      component: SimuladorRiesgoComponent,
      componentProps: { alerta }
    });

    await modal.present();
  }

  quitarFiltroCursoParalelo() {
    this.filtroCurso = '';
    this.filtroParalelo = '';
    this.vinoDePorCurso = false;
    this.cargarAlertas();
  }

  cambiarVista(vista: 'alertas' | 'porCurso' | 'historialCorreos') {
    this.vistaActual = vista;
    if (vista === 'porCurso') {
      this.cargarTarjetasPorCurso();
    }
    if (vista === 'historialCorreos' && this.correosEnviados.length === 0) {
      this.cargarHistorialCorreos();
    }
  }

  cargarBanner() {
    this.cargandoBanner = true;
    this.alertasService.obtenerBanner().subscribe({
      next: (resp) => {
        this.banner = resp;
        this.cargandoBanner = false;
      },
      error: (err) => {
        console.error('Error al cargar el banner:', err);
        this.cargandoBanner = false;
      }
    });
  }

  cargarTarjetasPorCurso() {
    this.cargandoTarjetas = true;
    this.alertasService.obtenerTarjetasPorCurso().subscribe({
      next: (resp) => {
        this.tarjetasCurso = resp;
        this.ordenarTarjetas();
        this.cargandoTarjetas = false;
      },
      error: (err) => {
        console.error('Error al cargar tarjetas por curso:', err);
        this.cargandoTarjetas = false;
      }
    });
  }

  private ordenarTarjetas() {
    const copia = [...this.tarjetasCurso];

    if (this.ordenTarjetas === 'gravedad') {
      copia.sort((a, b) =>
        b.porcentaje_alto - a.porcentaje_alto ||
        b.porcentaje_medio - a.porcentaje_medio ||
        b.en_riesgo_alto - a.en_riesgo_alto);
    }

    this.tarjetasOrdenadas = copia;

    this.resumenSemaforo = { rojo: 0, amarillo: 0, verde: 0 };
    for (const t of this.tarjetasCurso) {
      const clase = this.claseSemaforoCurso(t);
      if (clase === 'semaforo-rojo') this.resumenSemaforo.rojo++;
      else if (clase === 'semaforo-amarillo') this.resumenSemaforo.amarillo++;
      else this.resumenSemaforo.verde++;
    }
  }

  cambiarOrdenTarjetas(orden: 'gravedad' | 'curso') {
    this.ordenTarjetas = orden;
    this.ordenarTarjetas();
  }

  trackTarjeta(_indice: number, t: TarjetaCurso) {
    return t.id_paralelo;
  }

  etiquetaSemaforo(t: TarjetaCurso): string {
    const clase = this.claseSemaforoCurso(t);
    if (clase === 'semaforo-rojo') return 'Crítico';
    if (clase === 'semaforo-amarillo') return 'En atención';
    return 'Estable';
  }

  anchoTramo(valor: number, t: TarjetaCurso): number {
    return t.total_estudiantes > 0 ? (valor / t.total_estudiantes) * 100 : 0;
  }

  anchoResto(t: TarjetaCurso): number {
    const usados = t.en_riesgo_alto + t.en_riesgo_medio + t.en_riesgo_bajo;
    return t.total_estudiantes > 0 ? Math.max(0, ((t.total_estudiantes - usados) / t.total_estudiantes) * 100) : 100;
  }

  verAlertasDelCurso(t: TarjetaCurso) {
    this.filtroNivel = '';
    this.filtroEstado = '';
    this.filtroNotificacion = '';
    this.filtroCurso = t.nombre_curso;
    this.filtroParalelo = t.nombre_paralelo;
    this.vinoDePorCurso = true;
    this.vistaActual = 'alertas';
    this.cargarAlertas();
  }

  volverAPorCurso() {
    this.quitarFiltroCursoParalelo();
    this.cambiarVista('porCurso');
  }

  claseSemaforoCurso(tarjeta: TarjetaCurso): string {
    if (tarjeta.porcentaje_alto >= 15) return 'semaforo-rojo';
    if (tarjeta.porcentaje_alto > 0 || tarjeta.porcentaje_medio >= 15) return 'semaforo-amarillo';
    return 'semaforo-verde';
  }

  cargarHistorialCorreos() {
    this.cargandoCorreos = true;
    this.alertasService.obtenerHistorialCorreos({
      estado_envio: this.filtroEstadoEnvio || undefined,
      tipo_destinatario: this.filtroTipoDestinatario || undefined,
      curso: this.filtroCurso || undefined,
    }).subscribe({
      next: (resp) => {
        this.correosEnviados = resp.correos || [];
        this.cargandoCorreos = false;
      },
      error: (err) => {
        console.error('Error al cargar historial de correos:', err);
        this.cargandoCorreos = false;
      }
    });
  }

  async verFicha(alerta: AlertaRiesgo) {
    const modal = await this.modalCtrl.create({
      component: FichaRiesgoComponent,
      componentProps: {
        alerta,
        explicacion: this.generarExplicacion(alerta),
        protocolo: this.protocoloParaFicha(alerta),
      },
    });

    await modal.present();

    const { role } = await modal.onWillDismiss();
    if (role === 'acta') this.generarActaRemision(alerta);
  }

  generarActaRemision(datos: { id_alerta: number; nombres: string; apellidos: string }) {
    this.alertasService.descargarActaRemision(datos.id_alerta).subscribe({
      next: (blob) => {
        const url = window.URL.createObjectURL(blob);
        const enlace = document.createElement('a');
        enlace.href = url;
        enlace.download = `acta_remision_${datos.apellidos}_${datos.nombres}.pdf`.replace(/\s+/g, '_');
        enlace.click();
        window.URL.revokeObjectURL(url);
      },
      error: async (err) => {
        console.error('Error al generar el acta:', err);
        const toast = await this.toastCtrl.create({
          message: 'No se pudo generar el acta de remisión.',
          duration: 2500,
          color: 'danger'
        });
        await toast.present();
      }
    });
  }

}