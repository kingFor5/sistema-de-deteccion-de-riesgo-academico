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
  IonSpinner,
  AlertController,
  ModalController,
  ToastController
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import {
  addOutline, schoolOutline, ribbonOutline, documentTextOutline, bookOutline, searchOutline,
  createOutline, eyeOffOutline, eyeOutline, trashOutline, lockClosedOutline, peopleOutline,
} from 'ionicons/icons';
import { forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { CatalogosService, CatalogoGestion, TipoCatalogo } from '../servicios/catalogos';
import { FormularioCatalogoComponent } from './formulario-catalogo/formulario-catalogo.component';

import { CampanaNotificacionesComponent } from '../componentes/campana-notificaciones/campana-notificaciones.component';
interface PestanaCatalogo {
  clave: TipoCatalogo;
  etiqueta: string;
  singular: string;
  ejemplo: string;
  descripcion: string;
  titulo: string;
  icono: string;
  fem?: boolean;
}

type FiltroEstado = 'todas' | 'uso' | 'sinuso' | 'inactivas';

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
    IonSpinner
  ]
})
export class CatalogosPage implements OnInit {

  readonly pestanas: PestanaCatalogo[] = [
    {
      clave: 'titulos', etiqueta: 'Títulos', singular: 'título', ejemplo: 'Licenciado/a en Turismo',
      titulo: 'Títulos académicos', icono: 'school-outline',
      descripcion: 'Títulos académicos que se eligen al registrar un docente.'
    },
    {
      clave: 'especialidades', etiqueta: 'Especialidades', singular: 'especialidad', ejemplo: 'Robótica', fem: true,
      titulo: 'Áreas de especialidad', icono: 'ribbon-outline',
      descripcion: 'Áreas de especialidad que se eligen al registrar un docente.'
    },
    {
      clave: 'tipos-contrato', etiqueta: 'Contratación', singular: 'tipo de contratación', ejemplo: 'Contrato por horas',
      titulo: 'Tipos de contratación', icono: 'document-text-outline',
      descripcion: 'Tipos de contratación del docente (es opcional al registrarlo).'
    },
    {
      clave: 'materias', etiqueta: 'Materias', singular: 'materia', ejemplo: 'Educación Física', fem: true,
      titulo: 'Materias del colegio', icono: 'book-outline',
      descripcion: 'Materias que se pueden asignar a los docentes. Solo se pueden elegir las que estén aquí y activas.'
    }
  ];

  tipo: TipoCatalogo = 'titulos';

  get lo(): string { return this.pestana?.fem ? 'la' : 'lo'; }
  get dondeSeOfrece(): string {
    return this.tipo === 'materias' ? 'al asignar materias a los docentes' : 'al registrar o editar docentes';
  }
  items: CatalogoGestion[] = [];
  /** Lista que se muestra: se recalcula solo cuando cambian los datos o los filtros. */
  visibles: CatalogoGestion[] = [];
  filtroEstado: FiltroEstado = 'todas';
  conteo = { todas: 0, uso: 0, sinuso: 0, inactivas: 0 };
  /** Contador de cada pestaña: total de opciones y cuántas están en uso. */
  resumenes: Partial<Record<TipoCatalogo, { total: number; enUso: number }>> = {};
  private _filtro = '';
  get filtro(): string { return this._filtro; }
  set filtro(v: string) { this._filtro = v ?? ''; this.aplicarFiltros(); }
  cargando = false;
  error = '';

  constructor(
    private catalogos: CatalogosService,
    private alertCtrl: AlertController,
    private modalCtrl: ModalController,
    private toastCtrl: ToastController
  ) {
    addIcons({
      'add-outline': addOutline, 'school-outline': schoolOutline, 'ribbon-outline': ribbonOutline,
      'document-text-outline': documentTextOutline, 'book-outline': bookOutline, 'search-outline': searchOutline,
      'create-outline': createOutline, 'eye-off-outline': eyeOffOutline, 'eye-outline': eyeOutline,
      'trash-outline': trashOutline, 'lock-closed-outline': lockClosedOutline, 'people-outline': peopleOutline,
    });
  }

  ngOnInit() {
    this.cargar();
    this.cargarResumenes();
  }

  /** Pide las 4 listas una vez para mostrar el contador de cada pestaña. */
  private cargarResumenes() {
    const otras = this.pestanas.filter(p => p.clave !== this.tipo);
    forkJoin(otras.map(p => this.catalogos.listarGestion(p.clave).pipe(catchError(() => of(null))))).subscribe(listas => {
      listas.forEach((lista, i) => { if (lista) this.resumenes[otras[i].clave] = this.resumir(lista); });
    });
  }

  private resumir(lista: CatalogoGestion[]) {
    return { total: lista.length, enUso: lista.filter(i => i.en_uso > 0).length };
  }

  iniciales(nombre: string): string {
    const palabras = nombre.replace(/[()/.]/g, ' ').split(/\s+/).filter(w => w.length > 1);
    const ini = palabras.length >= 2 ? palabras[0][0] + palabras[1][0] : (palabras[0] ?? nombre).slice(0, 2);
    return ini.toUpperCase();
  }

  textoUso(i: CatalogoGestion): string {
    if (!i.activo) return i.en_uso > 0 ? `Oculto en los formularios · ${i.en_uso === 1 ? 'lo conserva 1 docente' : 'lo conservan ' + i.en_uso + ' docentes'}` : 'Oculto en los formularios';
    if (i.en_uso === 0) return `Ningún docente ${this.lo} usa todavía`;
    return i.en_uso === 1 ? `${this.pestana.fem ? 'La' : 'Lo'} usa 1 docente` : `${this.pestana.fem ? 'La' : 'Lo'} usan ${i.en_uso} docentes`;
  }

  elegirEstado(f: FiltroEstado) {
    this.filtroEstado = f;
    this.aplicarFiltros();
  }

  private aplicarFiltros() {
    const q = this.normalizar(this._filtro.trim());
    const base = q ? this.items.filter(i => this.normalizar(i.nombre).includes(q)) : this.items;
    this.conteo = {
      todas: base.length,
      uso: base.filter(i => i.en_uso > 0).length,
      sinuso: base.filter(i => i.en_uso === 0).length,
      inactivas: base.filter(i => !i.activo).length,
    };
    const f = this.filtroEstado;
    this.visibles = base
      .filter(i => f === 'todas' || (f === 'uso' && i.en_uso > 0) || (f === 'sinuso' && i.en_uso === 0) || (f === 'inactivas' && !i.activo))
      .sort((a, b) => (Number(b.activo) - Number(a.activo)) || ((b.en_uso > 0 ? 1 : 0) - (a.en_uso > 0 ? 1 : 0)) || a.nombre.localeCompare(b.nombre, 'es'));
  }

  get pestana(): PestanaCatalogo {
    return this.pestanas.find(p => p.clave === this.tipo)!;
  }

  private normalizar(texto: string): string {
    return texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  }

  cambiarTipo(valor: string | number | undefined | null) {
    const nuevo = this.pestanas.find(p => p.clave === valor)?.clave;
    if (!nuevo || nuevo === this.tipo) return;
    this.tipo = nuevo;
    this.filtroEstado = 'todas';
    this.filtro = '';
    this.cargar();
  }

  cargar() {
    this.cargando = true;
    this.error = '';
    this.catalogos.listarGestion(this.tipo).subscribe({
      next: (items) => {
        this.items = items;
        this.resumenes[this.tipo] = this.resumir(items);
        this.aplicarFiltros();
        this.cargando = false;
      },
      error: (err) => {
        this.items = [];
        this.aplicarFiltros();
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
      const n = item.en_uso;
      const quienes = n === 1 ? `1 docente ${this.lo} tiene y ${this.lo} conservará` : `${n} docentes ${this.lo} tienen y ${this.lo} conservarán`;
      const alerta = await this.alertCtrl.create({
        header: `¿Desactivar «${item.nombre}»?`,
        message: `${quienes}. Solo dejará de ofrecerse ${this.dondeSeOfrece}. Puedes volver a activar${this.lo} cuando quieras.`,
        buttons: [
          { text: 'Cancelar', role: 'cancel' },
          { text: 'Desactivar', cssClass: 'alerta-boton--aviso', handler: () => { this.aplicarCambio(item, { activo: false }, 'Desactivado.'); return true; } }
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
      header: `¿Eliminar «${item.nombre}»?`,
      message: `Ningún docente ${this.lo} usa, así que no afecta a nadie. Esta acción no se puede deshacer.`,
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