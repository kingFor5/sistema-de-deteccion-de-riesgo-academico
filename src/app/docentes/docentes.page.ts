import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { FormsModule } from '@angular/forms';
import {
  IonContent,
  IonHeader,
  IonTitle,
  IonToolbar,
  IonButtons,
  IonIcon,
  ModalController,
  AlertController,
  IonMenuButton
} from '@ionic/angular/standalone';
import { DocentesService, Docente } from '../servicios/docentes';
import { FormularioDocenteComponent } from './formulario-docente/formulario-docente.component';
import { MateriasDocenteComponent } from './materias-docente/materias-docente.component';
import { addIcons } from 'ionicons';
import {
  addOutline, createOutline, bookOutline, mailOutline, peopleOutline, searchOutline, powerOutline,
  alertCircleOutline, warningOutline, ribbonOutline, idCardOutline, checkmarkCircleOutline,
  informationCircleOutline, arrowBackOutline, shieldCheckmarkOutline, shieldOutline
} from 'ionicons/icons';

import { CampanaNotificacionesComponent } from '../componentes/campana-notificaciones/campana-notificaciones.component';
type FiltroPendiente = '' | 'ficha' | 'materias' | 'verificar';

@Component({
  selector: 'app-docentes',
  templateUrl: './docentes.page.html',
  styleUrls: ['./docentes.page.scss'],
  standalone: true,
  imports: [CampanaNotificacionesComponent,  IonMenuButton, CommonModule,
    FormsModule,
    IonContent,
    IonHeader,
    IonTitle,
    IonToolbar,
    IonButtons,
    IonIcon
  ]
})
export class DocentesPage implements OnInit {

  todos: Docente[] = [];
  docentes: Docente[] = [];

  busqueda = '';
  filtroEstado = '';
  filtroPendiente: FiltroPendiente = '';

  cargando = false;
  error = '';

  totalActivos = 0;
  totalInactivos = 0;
  totalFichaIncompleta = 0;
  totalSinMaterias = 0;
  totalSinVerificar = 0;
  totalMaterias = 0;

  acceso: Record<number, string> = {};

  viaPanel: '' | 'ficha' | 'materias' = '';
  private accionInicial: 'completar' | 'materias' | null = null;

  constructor(
    private docentesService: DocentesService,
    private modalCtrl: ModalController,
    private alertCtrl: AlertController,
    private route: ActivatedRoute,
    private router: Router
  ) {
    addIcons({
      'shield-checkmark-outline': shieldCheckmarkOutline,
      'shield-outline': shieldOutline,
      'add-outline': addOutline,
      'create-outline': createOutline,
      'book-outline': bookOutline,
      'mail-outline': mailOutline,
      'people-outline': peopleOutline,
      'search-outline': searchOutline,
      'power-outline': powerOutline,
      'alert-circle-outline': alertCircleOutline,
      'warning-outline': warningOutline,
      'ribbon-outline': ribbonOutline,
      'id-card-outline': idCardOutline,
      'checkmark-circle-outline': checkmarkCircleOutline,
      'information-circle-outline': informationCircleOutline,
      'arrow-back-outline': arrowBackOutline
    });
  }

  ngOnInit() {
    const qp = this.route.snapshot.queryParamMap;
    const pendiente = qp.get('pendiente');
    const accion = qp.get('accion');
    if ((pendiente === 'ficha' || pendiente === 'materias') && (accion === 'completar' || accion === 'materias')) {
      this.filtroPendiente = pendiente;
      this.viaPanel = pendiente;
      this.accionInicial = accion;
    }
    this.cargarDocentes();
  }

  get pendientesRestantes(): number {
    return this.viaPanel === 'ficha' ? this.totalFichaIncompleta : this.totalSinMaterias;
  }

  volverAlPanel() {
    this.router.navigate(['/dashboard-admin']);
  }

  private procesarAccionInicial() {
    if (!this.accionInicial) return;
    const accion = this.accionInicial;
    this.accionInicial = null;

    this.router.navigate([], { queryParams: { pendiente: null, accion: null }, queryParamsHandling: 'merge', replaceUrl: true });

    const primero = this.docentes[0];
    if (!primero) return;
    if (accion === 'completar') this.abrirFormulario(primero);
    else this.abrirMaterias(primero);
  }

  cargarDocentes() {
    this.cargando = true;
    this.error = '';

    this.docentesService.obtenerDocentes({}).subscribe({
      next: (resp) => {
        this.todos = resp;
        this.recontar();
        this.aplicarFiltros();
        this.cargando = false;
        this.procesarAccionInicial();
      },
      error: (err) => {
        console.error('Error al cargar docentes:', err);
        this.error = 'No se pudieron cargar los docentes.';
        this.cargando = false;
      }
    });
  }

  private recontar() {
    this.totalActivos = this.todos.filter(d => d.estado === 'activo').length;
    this.totalInactivos = this.todos.length - this.totalActivos;
    this.totalFichaIncompleta = this.todos.filter(d => !d.cedula).length;
    this.totalSinMaterias = this.todos.filter(d => !d.total_materias).length;
    this.totalSinVerificar = this.todos.filter(d => !d.titulo_verificado).length;
    this.totalMaterias = this.todos.reduce((a, d) => a + (d.total_materias || 0), 0);
    this.acceso = {};
    for (const d of this.todos) {
      if (d.id_docente) this.acceso[d.id_docente] = this.textoAcceso(d.ultimo_acceso);
    }
  }

  private textoAcceso(fecha?: string | null): string {
    if (!fecha) return 'Aún no ha ingresado';
    const f = new Date(fecha);
    if (isNaN(f.getTime())) return 'Aún no ha ingresado';
    const hoy = new Date(); hoy.setHours(0, 0, 0, 0);
    const dia = new Date(f); dia.setHours(0, 0, 0, 0);
    const dif = Math.round((hoy.getTime() - dia.getTime()) / 86400000);
    if (dif <= 0) return 'Último acceso: hoy';
    if (dif === 1) return 'Último acceso: ayer';
    if (dif < 30) return `Último acceso: hace ${dif} días`;
    return `Último acceso: ${f.toLocaleDateString('es-EC', { day: 'numeric', month: 'short', year: 'numeric' })}`;
  }

  private normalizar(t: string): string {
    return (t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  }

  aplicarFiltros() {
    const q = this.normalizar(this.busqueda.trim());

    this.docentes = this.todos.filter(d =>
      (!this.filtroEstado || d.estado === this.filtroEstado) &&
      (this.filtroPendiente !== 'ficha' || !d.cedula) &&
      (this.filtroPendiente !== 'materias' || !d.total_materias) &&
      (this.filtroPendiente !== 'verificar' || !d.titulo_verificado) &&
      (!q || this.normalizar(`${d.nombre} ${d.apellido} ${d.cedula || ''} ${d.correo} ${d.titulo || ''} ${d.especialidad || ''}`).includes(q))
    );
  }

  filtrar() {
    this.aplicarFiltros();
  }

  limpiarFiltros() {
    this.busqueda = '';
    this.filtroEstado = '';
    this.filtroPendiente = '';
    this.aplicarFiltros();
  }

  get hayFiltros(): boolean {
    return !!(this.busqueda.trim() || this.filtroEstado || this.filtroPendiente);
  }

  iniciales(d: Docente): string {
    return ((d.nombre?.trim()?.[0] || '') + (d.apellido?.trim()?.[0] || '')).toUpperCase() || '?';
  }

  porId(_: number, d: Docente) { return d.id_docente; }

  async abrirFormulario(docente?: Docente) {
    const modal = await this.modalCtrl.create({
      component: FormularioDocenteComponent,
      cssClass: 'modal-ficha',
      componentProps: {
        docente: docente || null,
        alCambiarVerificacion: () => this.cargarDocentes()
      }
    });

    await modal.present();

    const { data } = await modal.onWillDismiss();
    if (data?.guardado) {
      this.cargarDocentes();

      if (data?.emailSent === false) {
        const alert = await this.alertCtrl.create({
          header: 'Docente creado',
          message: 'El docente se creó correctamente, pero no se pudo enviar el correo con la contraseña temporal (revisa la configuración SMTP).',
          buttons: ['Entendido']
        });
        await alert.present();
      }
    }
  }

  async abrirMaterias(docente: Docente) {
    const modal = await this.modalCtrl.create({
      component: MateriasDocenteComponent,
      cssClass: 'modal-materias',
      componentProps: {
        docente
      }
    });

    await modal.present();
    await modal.onWillDismiss();

    this.cargarDocentes();
  }

  async cambiarEstado(docente: Docente) {
    if (!docente.id_docente) return;

    const nuevoEstado = docente.estado === 'activo' ? 'inactivo' : 'activo';

    const alert = await this.alertCtrl.create({
      header: nuevoEstado === 'inactivo' ? 'Desactivar docente' : 'Activar docente',
      message: `¿Confirma cambiar el estado de ${docente.nombre} ${docente.apellido} a "${nuevoEstado}"?`,
      buttons: [
        { text: 'Cancelar', role: 'cancel' },
        {
          text: 'Confirmar',
          handler: () => {
            this.docentesService.cambiarEstado(docente.id_docente!, nuevoEstado).subscribe({
              next: () => this.cargarDocentes(),
              error: (err) => console.error('Error al cambiar estado:', err)
            });
          }
        }
      ]
    });

    await alert.present();
  }
}