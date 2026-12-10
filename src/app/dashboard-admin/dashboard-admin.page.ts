import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ToastController } from '@ionic/angular';
import {
  IonContent, IonHeader, IonTitle, IonToolbar, IonButton, IonButtons, IonIcon, IonSpinner, IonMenuButton, IonText,
} from '@ionic/angular/standalone';
import { Router, RouterModule } from '@angular/router';
import { Subscription } from 'rxjs';
import { AuthService } from '../servicios/auth';
import { DashboardService, MetricasAdmin } from '../servicios/dashboard';
import { NotificacionesService } from '../servicios/notificaciones';
import { WebsocketService } from '../servicios/websocket';
import { addIcons } from 'ionicons';
import {
  logOutOutline,
  peopleOutline,
  schoolOutline,
  alertCircleOutline,
  notificationsOutline,
  bookOutline,
  settingsOutline,
  statsChartOutline,
  documentTextOutline,
  archiveOutline,
  listOutline,
  calendarOutline,
  shieldCheckmarkOutline,
  pulseOutline,
  businessOutline,
  hardwareChipOutline,
  checkmarkCircle,
  alertCircle,
  checkmarkDoneOutline,
  warningOutline,
  chevronForwardOutline,
  personCircleOutline,
  trashOutline,
  idCardOutline,
  keyOutline,
} from 'ionicons/icons';

interface Tarea { texto: string; ayuda: string; pendiente: boolean; boton?: string; accion?: () => void; }
interface Modulo { titulo: string; detalle: string; icono: string; ir: () => void; }


import { CampanaNotificacionesComponent } from '../componentes/campana-notificaciones/campana-notificaciones.component';

@Component({
  selector: 'app-dashboard-admin',
  templateUrl: './dashboard-admin.page.html',
  styleUrls: ['./dashboard-admin.page.scss'],
  standalone: true,
  imports: [
    CampanaNotificacionesComponent, CommonModule, RouterModule,
    IonContent, IonHeader, IonTitle, IonToolbar, IonButton, IonButtons, IonIcon, IonSpinner, IonMenuButton, IonText,
  ]
})
export class DashboardAdminPage implements OnInit, OnDestroy {

  usuario: any;
  metricas: MetricasAdmin | null = null;
  cargando = false;
  error = '';
  totalNotificacionesNoLeidas = 0;
  idUsuarioLogueado = 0;

  private suscripcionWs?: Subscription;

  /** Módulos agrupados por tema, para encontrarlos más rápido. */
  readonly grupos: { titulo: string; modulos: Modulo[] }[] = [
    { titulo: 'Personas', modulos: [
      { titulo: 'Estudiantes', detalle: 'Matrícula y fichas', icono: 'school-outline', ir: () => this.irEstudiantes() },
      { titulo: 'Docentes', detalle: 'Registro, materias y asignaciones', icono: 'people-outline', ir: () => this.irDocentes() },
      { titulo: 'Directores', detalle: 'Cuentas de dirección', icono: 'person-circle-outline', ir: () => this.irDirectores() },
    ] },
    { titulo: 'Organización del año', modulos: [
      { titulo: 'Cursos y tutores', detalle: 'Paralelos, tutores y trimestres cerrados', icono: 'business-outline', ir: () => this.irCursos() },
      { titulo: 'Año lectivo', detalle: 'Cierre del año y apertura del siguiente', icono: 'calendar-outline', ir: () => this.irAnioLectivo() },
      { titulo: 'Catálogos', detalle: 'Títulos, especialidades y contratos', icono: 'list-outline', ir: () => this.irCatalogos() },
    ] },
    { titulo: 'Control y seguridad', modulos: [
      { titulo: 'Supervisión de notas', detalle: 'Consultar hojas y reabrir trimestres', icono: 'document-text-outline', ir: () => this.irSupervisionNotas() },
      { titulo: 'Auditoría de sesiones', detalle: 'Quién ingresó al sistema y cuándo', icono: 'shield-checkmark-outline', ir: () => this.irAuditoria() },
      { titulo: 'Depuración de casos', detalle: 'Solicitudes enviadas al director', icono: 'trash-outline', ir: () => this.irDepuracion() },
    ] },
  ];

  get saludo(): string {
    const hora = new Date().getHours();
    return hora < 12 ? 'Buenos días' : hora < 19 ? 'Buenas tardes' : 'Buenas noches';
  }

  get primerNombre(): string {
    return String(this.usuario?.nombre ?? '').trim().split(/\s+/)[0] || '';
  }

  get iniciales(): string {
    const inicial = (t: unknown) => String(t ?? '').trim().charAt(0).toUpperCase();
    return `${inicial(this.usuario?.nombre)}${inicial(this.usuario?.apellido)}` || '?';
  }

  get fechaHoy(): string {
    const t = new Date().toLocaleDateString('es-EC', { weekday: 'long', day: 'numeric', month: 'long' });
    return t.charAt(0).toUpperCase() + t.slice(1);
  }

  /** Lista de revisión. Se calcula una sola vez al llegar las métricas: si se recalculara en cada
   *  ciclo de dibujo, Angular recrearía los iconos y entraría en un bucle sin fin. */
  tareas: Tarea[] = [];
  pendientes = 0;
  alDia = 0;

  private armarTareas(m: MetricasAdmin): Tarea[] {
    const plural = (n: number, uno: string, varios: string) => (n === 1 ? uno : varios);
    const ficha = m.docentes.sinFichaCompleta;
    const materias = m.docentes.sinMaterias;
    const tutores = m.cursos.paralelosSinTutor;
    const depur = m.depuraciones.pendientes;
    return [
      ficha > 0
        ? { texto: `${ficha} ${plural(ficha, 'docente con la ficha', 'docentes con la ficha')} por completar`, ayuda: 'Falta cédula y datos profesionales.', pendiente: true, boton: 'Completar', accion: () => this.completarFichas() }
        : { texto: 'Las fichas de los docentes están completas', ayuda: 'Cédula y datos profesionales registrados.', pendiente: false },
      materias > 0
        ? { texto: `${materias} ${plural(materias, 'docente', 'docentes')} sin materias asignadas`, ayuda: 'No podrán registrar calificaciones ni asistencia.', pendiente: true, boton: 'Asignar', accion: () => this.asignarMaterias() }
        : { texto: 'Todos los docentes tienen materias', ayuda: 'Pueden registrar calificaciones y asistencia.', pendiente: false },
      tutores > 0
        ? { texto: `${tutores} ${plural(tutores, 'paralelo', 'paralelos')} sin tutor`, ayuda: 'El tutor recibe los avisos de riesgo de su paralelo.', pendiente: true, boton: 'Asignar', accion: () => this.asignarTutores() }
        : { texto: 'Todos los paralelos tienen tutor', ayuda: 'Los avisos de riesgo llegan a alguien.', pendiente: false },
      depur > 0
        ? { texto: `${depur} ${plural(depur, 'depuración espera', 'depuraciones esperan')} respuesta del director`, ayuda: 'Solicitudes para retirar casos que no corresponden.', pendiente: true, boton: 'Ver', accion: () => this.irDepuracion() }
        : { texto: 'Sin depuraciones esperando al director', ayuda: 'No hay solicitudes pendientes.', pendiente: false },
      m.servicioPrediccion.activo
        ? { texto: 'El servicio de predicción funciona', ayuda: `${m.servicioPrediccion.modelos} modelos cargados.`, pendiente: false }
        : { texto: 'El servicio de predicción no responde', ayuda: 'No se generarán predicciones hasta que vuelva a funcionar.', pendiente: true },
    ];
  }


  constructor(
    private authService: AuthService,
    private dashboardService: DashboardService,
    private router: Router,
    private notificacionesService: NotificacionesService,
    private wsService: WebsocketService,
    private toastCtrl: ToastController,
  ) {
    addIcons({
      logOutOutline,
      peopleOutline,
      schoolOutline,
      alertCircleOutline,
      notificationsOutline,
      bookOutline,
      settingsOutline,
      statsChartOutline,
      documentTextOutline,
      archiveOutline,
      listOutline,
      calendarOutline,
      shieldCheckmarkOutline,
      pulseOutline,
      businessOutline, hardwareChipOutline, checkmarkCircle, alertCircle, checkmarkDoneOutline, warningOutline,
      chevronForwardOutline, personCircleOutline, trashOutline, idCardOutline, keyOutline,
    });
  }

  ngOnInit() {
    this.usuario = this.authService.obtenerUsuario();
    this.idUsuarioLogueado = this.usuario?.id_usuario ?? 0;
    this.cargarNotificacionesPendientes();
    this.cargarMetricas();

    this.suscripcionWs = this.wsService.nuevaNotificacion$.subscribe(async (noti) => {
      this.cargarNotificacionesPendientes();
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
  }

  private primeraVista = true;

  ionViewWillEnter() {
    if (this.primeraVista) { this.primeraVista = false; return; }
    this.cargarNotificacionesPendientes();
    this.cargarMetricas();
  }

  cargarNotificacionesPendientes() {
    if (!this.idUsuarioLogueado) {
      this.totalNotificacionesNoLeidas = 0;
      return;
    }

    this.notificacionesService.obtenerNotificaciones(this.idUsuarioLogueado, true).subscribe({
      next: (resp) => {
        this.totalNotificacionesNoLeidas = (resp.notificaciones || []).length;
      },
      error: () => {
        this.totalNotificacionesNoLeidas = 0;
      },
    });
  }

  cargarMetricas() {
    this.cargando = true;
    this.error = '';

    this.dashboardService.obtenerMetricasAdmin().subscribe({
      next: (resp) => {
        this.metricas = resp;
        this.tareas = this.armarTareas(resp);
        this.pendientes = this.tareas.filter((t) => t.pendiente).length;
        this.alDia = this.tareas.length - this.pendientes;
        this.cargando = false;
      },
      error: (err) => {
        console.error('Error al cargar métricas de admin:', err);
        this.error = 'No se pudieron cargar las métricas del sistema.';
        this.cargando = false;
      }
    });
  }

  irEstudiantes() {
    this.router.navigate(['/estudiantes']);
  }

  irNotificaciones() {
    this.router.navigate(['/notificaciones']);
  }

  irCursos() {
    this.router.navigate(['/cursos']);
  }

  completarFichas() {
    this.router.navigate(['/docentes'], { queryParams: { pendiente: 'ficha', accion: 'completar' } });
  }

  asignarMaterias() {
    this.router.navigate(['/docentes'], { queryParams: { pendiente: 'materias', accion: 'materias' } });
  }

  asignarTutores() {
    this.router.navigate(['/cursos'], { queryParams: { accion: 'tutor' } });
  }

  irDocentes() {
    this.router.navigate(['/docentes']);
  }

  irDirectores() {
    this.router.navigate(['/directores']);
  }

  irCatalogos() {
    this.router.navigate(['/catalogos']);
  }

  irDepuracion() {
    this.router.navigate(['/depuracion-casos']);
  }

  irAnioLectivo() {
    this.router.navigate(['/anio-lectivo']);
  }

  irSupervisionNotas() {
    this.router.navigate(['/hoja-calificaciones']);
  }

  irAuditoria() {
    this.router.navigate(['/auditoria-accesos']);
  }

  cerrarSesion() {
    this.authService.cerrarSesion();
    this.router.navigate(['/login']);
  }

}