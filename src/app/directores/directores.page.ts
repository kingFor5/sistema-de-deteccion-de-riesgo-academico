import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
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
import { DirectoresService, Director } from '../servicios/directores';
import { FormularioDirectorComponent } from './formulario-director/formulario-director.component';
import { addIcons } from 'ionicons';
import {
  addOutline, createOutline, mailOutline, searchOutline, powerOutline, alertCircleOutline,
  peopleOutline, shieldCheckmarkOutline
} from 'ionicons/icons';


import { CampanaNotificacionesComponent } from '../componentes/campana-notificaciones/campana-notificaciones.component';

@Component({
  selector: 'app-directores',
  templateUrl: './directores.page.html',
  styleUrls: ['./directores.page.scss'],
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
export class DirectoresPage implements OnInit {

  todos: Director[] = [];
  directores: Director[] = [];

  busqueda = '';
  filtroEstado = '';

  cargando = false;
  error = '';

  totalActivos = 0;
  totalInactivos = 0;

  acceso: Record<number, string> = {};

  constructor(
    private directoresService: DirectoresService,
    private modalCtrl: ModalController,
    private alertCtrl: AlertController
  ) {
    addIcons({
      'add-outline': addOutline,
      'create-outline': createOutline,
      'mail-outline': mailOutline,
      'search-outline': searchOutline,
      'power-outline': powerOutline,
      'alert-circle-outline': alertCircleOutline,
      'people-outline': peopleOutline,
      'shield-checkmark-outline': shieldCheckmarkOutline
    });
  }

  ngOnInit() {
    this.cargarDirectores();
  }

  cargarDirectores() {
    this.cargando = true;
    this.error = '';

    this.directoresService.obtenerDirectores({}).subscribe({
      next: (resp) => {
        this.todos = resp;
        this.recontar();
        this.aplicarFiltros();
        this.cargando = false;
      },
      error: (err) => {
        console.error('Error al cargar directores:', err);
        this.error = 'No se pudieron cargar los directores.';
        this.cargando = false;
      }
    });
  }

  private recontar() {
    this.totalActivos = this.todos.filter(d => d.estado === 'activo').length;
    this.totalInactivos = this.todos.length - this.totalActivos;
    this.acceso = {};
    for (const d of this.todos) {
      if (d.id_usuario) this.acceso[d.id_usuario] = this.textoAcceso(d.ultimo_acceso);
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

    this.directores = this.todos.filter(d =>
      (!this.filtroEstado || d.estado === this.filtroEstado) &&
      (!q || this.normalizar(`${d.nombre} ${d.apellido} ${d.correo}`).includes(q))
    );
  }

  filtrar() {
    this.aplicarFiltros();
  }

  limpiarFiltros() {
    this.busqueda = '';
    this.filtroEstado = '';
    this.aplicarFiltros();
  }

  get hayFiltros(): boolean {
    return !!(this.busqueda.trim() || this.filtroEstado);
  }

  iniciales(d: Director): string {
    return ((d.nombre?.trim()?.[0] || '') + (d.apellido?.trim()?.[0] || '')).toUpperCase() || '?';
  }

  porId(_: number, d: Director) { return d.id_usuario; }

  async abrirFormulario(director?: Director) {
    const modal = await this.modalCtrl.create({
      component: FormularioDirectorComponent,
      cssClass: 'modal-compacto',
      componentProps: {
        director: director || null
      }
    });

    await modal.present();

    const { data } = await modal.onWillDismiss();
    if (data?.guardado) {
      this.cargarDirectores();

      if (data?.emailSent === false) {
        const alert = await this.alertCtrl.create({
          header: 'Director creado',
          message: 'Se creó correctamente, pero no se pudo enviar el correo con la contraseña temporal (revisa la configuración SMTP).',
          buttons: ['Entendido']
        });
        await alert.present();
      }
    }
  }

  async cambiarEstado(director: Director) {
    if (!director.id_usuario) return;

    const nuevoEstado = director.estado === 'activo' ? 'inactivo' : 'activo';

    const alert = await this.alertCtrl.create({
      header: nuevoEstado === 'inactivo' ? 'Desactivar director' : 'Activar director',
      message: `¿Confirma cambiar el estado de ${director.nombre} ${director.apellido} a "${nuevoEstado}"?`,
      buttons: [
        { text: 'Cancelar', role: 'cancel' },
        {
          text: 'Confirmar',
          handler: () => {
            this.directoresService.cambiarEstado(director.id_usuario!, nuevoEstado).subscribe({
              next: () => this.cargarDirectores(),
              error: (err) => console.error('Error al cambiar estado:', err)
            });
          }
        }
      ]
    });

    await alert.present();
  }
}