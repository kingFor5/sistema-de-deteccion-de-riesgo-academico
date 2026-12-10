import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import {
  IonContent,
  IonHeader,
  IonToolbar,
  IonTitle,
  IonButtons,
  IonMenuButton,
  IonButton,
  IonIcon,
  IonInput,
  IonSegment,
  IonSegmentButton,
  IonLabel,
  IonSpinner,
  IonBadge,
  AlertController,
  ModalController,
  ToastController
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { addOutline } from 'ionicons/icons';
import { CatalogosService, CatalogoGestion, TipoCatalogo } from '../servicios/catalogos';
import { FormularioCatalogoComponent } from './formulario-catalogo/formulario-catalogo.component';

import { CampanaNotificacionesComponent } from '../componentes/campana-notificaciones/campana-notificaciones.component';
interface PestanaCatalogo {
  clave: TipoCatalogo;
  etiqueta: string;
  singular: string;
  ejemplo: string;
  descripcion: string;
  fem?: boolean;
}

@Component({
  selector: 'app-catalogos',
  templateUrl: './catalogos.page.html',
  styleUrls: ['./catalogos.page.scss'],
  standalone: true,
  imports: [CampanaNotificacionesComponent, 
    CommonModule,
    FormsModule,
    IonContent,
    IonHeader,
    IonToolbar,
    IonTitle,
    IonButtons,
    IonMenuButton,
    IonButton,
    IonIcon,
    IonInput,
    IonSegment,
    IonSegmentButton,
    IonLabel,
    IonSpinner,
    IonBadge
  ]
})
export class CatalogosPage implements OnInit {

  readonly pestanas: PestanaCatalogo[] = [
    {
      clave: 'titulos', etiqueta: 'Títulos', singular: 'título', ejemplo: 'Licenciado/a en Turismo',
      descripcion: 'Títulos académicos que se eligen al registrar un docente.'
    },
    {
      clave: 'especialidades', etiqueta: 'Especialidades', singular: 'especialidad', ejemplo: 'Robótica', fem: true,
      descripcion: 'Áreas de especialidad que se eligen al registrar un docente.'
    },
    {
      clave: 'tipos-contrato', etiqueta: 'Contratación', singular: 'tipo de contratación', ejemplo: 'Contrato por horas',
      descripcion: 'Tipos de contratación del docente (es opcional al registrarlo).'
    },
    {
      clave: 'materias', etiqueta: 'Materias', singular: 'materia', ejemplo: 'Educación Física', fem: true,
      descripcion: 'Materias que se pueden asignar a los docentes. Solo se pueden elegir las que estén aquí y activas.'
    }
  ];

  tipo: TipoCatalogo = 'titulos';

  get lo(): string { return this.pestana?.fem ? 'la' : 'lo'; }
  get dondeSeOfrece(): string {
    return this.tipo === 'materias' ? 'al asignar materias a los docentes' : 'al registrar o editar docentes';
  }
  items: CatalogoGestion[] = [];
  filtro = '';
  cargando = false;
  error = '';

  constructor(
    private catalogos: CatalogosService,
    private alertCtrl: AlertController,
    private modalCtrl: ModalController,
    private toastCtrl: ToastController
  ) {
    addIcons({ 'add-outline': addOutline });
  }

  ngOnInit() {
    this.cargar();
  }

  get pestana(): PestanaCatalogo {
    return this.pestanas.find(p => p.clave === this.tipo)!;
  }

  private normalizar(texto: string): string {
    return texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  }

  get itemsFiltrados(): CatalogoGestion[] {
    const q = this.normalizar(this.filtro.trim());
    return q ? this.items.filter(i => this.normalizar(i.nombre).includes(q)) : this.items;
  }

  get totalActivos(): number {
    return this.items.filter(i => i.activo).length;
  }

  cambiarTipo(valor: string | number | undefined | null) {
    const nuevo = this.pestanas.find(p => p.clave === valor)?.clave;
    if (!nuevo || nuevo === this.tipo) return;
    this.tipo = nuevo;
    this.filtro = '';
    this.cargar();
  }

  cargar() {
    this.cargando = true;
    this.error = '';
    this.catalogos.listarGestion(this.tipo).subscribe({
      next: (items) => {
        this.items = items;
        this.cargando = false;
      },
      error: (err) => {
        this.items = [];
        this.cargando = false;
        this.error = err.error?.message || 'No se pudo cargar el catálogo.';
      }
    });
  }

  async agregar() {
    const p = this.pestana;
    const modal = await this.modalCtrl.create({
      component: FormularioCatalogoComponent,
      cssClass: 'modal-compacto',
      componentProps: {
        modo: 'nuevo',
        categoria: p.etiqueta,
        singular: p.singular,
        ejemplo: p.ejemplo,
        descripcion: p.descripcion,
        maxLen: this.maxLongitud,
        dondeSeOfrece: this.dondeSeOfrece,
        accion: (nombre: string) => this.catalogos.crear(this.tipo, nombre)
      }
    });
    await modal.present();
    const { role } = await modal.onWillDismiss();
    if (role === 'confirmar') {
      await this.mensaje('Agregado a la lista.', 'success');
      this.cargar();
    }
  }

  get maxLongitud(): number {
    return ({ 'titulos': 150, 'especialidades': 100, 'tipos-contrato': 40, 'materias': 100 } as Record<string, number>)[this.tipo] ?? 100;
  }

  async renombrar(item: CatalogoGestion) {
    const p = this.pestana;
    const modal = await this.modalCtrl.create({
      component: FormularioCatalogoComponent,
      cssClass: 'modal-compacto',
      componentProps: {
        modo: 'editar',
        categoria: p.etiqueta,
        singular: p.singular,
        ejemplo: p.ejemplo,
        valor: item.nombre,
        enUso: item.en_uso,
        pronombre: this.lo,
        maxLen: this.maxLongitud,
        accion: (nombre: string) => this.catalogos.actualizar(this.tipo, item.id, { nombre })
      }
    });
    await modal.present();
    const { role } = await modal.onWillDismiss();
    if (role === 'confirmar') {
      await this.mensaje('Nombre actualizado.', 'success');
      this.cargar();
    }
  }

  async alternarActivo(item: CatalogoGestion) {
    if (item.activo && item.en_uso > 0) {
      const alerta = await this.alertCtrl.create({
        header: 'Desactivar',
        message: `${item.en_uso} docente(s) ${this.lo} tienen y ${this.lo} conservarán. Solo dejará de ofrecerse ${this.dondeSeOfrece}.`,
        buttons: [
          { text: 'Cancelar', role: 'cancel' },
          { text: 'Desactivar', handler: () => { this.aplicarCambio(item, { activo: false }, 'Desactivado.'); return true; } }
        ]
      });
      await alerta.present();
      return;
    }
    this.aplicarCambio(item, { activo: !item.activo }, item.activo ? 'Desactivado.' : 'Activado.');
  }

  private aplicarCambio(item: CatalogoGestion, cambios: { nombre?: string; activo?: boolean }, exito: string) {
    this.catalogos.actualizar(this.tipo, item.id, cambios).subscribe({
      next: async () => {
        await this.mensaje(exito, 'success');
        this.cargar();
      },
      error: (err) => void this.mensaje(err.error?.message || 'No se pudo guardar el cambio.', 'danger')
    });
  }

  async eliminar(item: CatalogoGestion) {
    if (item.en_uso > 0) {
      await this.mensaje(`Está en uso: ${this.pestana.fem ? 'desactívala en lugar de eliminarla' : 'desactívalo en lugar de eliminarlo'}.`, 'medium');
      return;
    }
    const alerta = await this.alertCtrl.create({
      header: 'Eliminar',
      message: `¿Eliminar "${item.nombre}"? Nadie ${this.lo} usa, así que no afecta a ningún docente.`,
      buttons: [
        { text: 'Cancelar', role: 'cancel' },
        {
          text: 'Eliminar',
          role: 'destructive',
          handler: () => {
            this.catalogos.eliminar(this.tipo, item.id).subscribe({
              next: async () => {
                await this.mensaje('Eliminado.', 'success');
                this.cargar();
              },
              error: (err) => void this.mensaje(err.error?.message || 'No se pudo eliminar.', 'danger')
            });
            return true;
          }
        }
      ]
    });
    await alerta.present();
  }

  private async mensaje(texto: string, color: 'success' | 'medium' | 'danger') {
    const toast = await this.toastCtrl.create({ message: texto, duration: 3000, color, position: 'bottom' });
    await toast.present();
  }
}