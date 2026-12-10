import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import {
  IonHeader,
  IonToolbar,
  IonTitle,
  IonButtons,
  IonMenuButton,
  IonContent,
  IonIcon} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import {
  checkmarkCircleOutline, closeCircleOutline, shieldCheckmarkOutline, searchOutline, refreshOutline,
  alertCircleOutline, locationOutline, timeOutline
} from 'ionicons/icons';
import { AuthService, RegistroAcceso } from '../servicios/auth';

import { CampanaNotificacionesComponent } from '../componentes/campana-notificaciones/campana-notificaciones.component';
type FiltroResultado = '' | '0' | '1';

interface GrupoDia {
  titulo: string;
  items: RegistroAcceso[];
}

@Component({
  selector: 'app-auditoria-accesos',
  templateUrl: './auditoria-accesos.page.html',
  styleUrls: ['./auditoria-accesos.page.scss'],
  standalone: true,
  imports: [CampanaNotificacionesComponent,  
    CommonModule,
    FormsModule,
    IonHeader,
    IonToolbar,
    IonTitle,
    IonButtons,
    IonMenuButton,
    IonContent,
    IonIcon
  ]
})
export class AuditoriaAccesosPage implements OnInit {

  todos: RegistroAcceso[] = [];
  grupos: GrupoDia[] = [];
  visibles = 0;

  cargando = false;
  error = '';
  filtroTexto = '';
  filtroExitoso: FiltroResultado = '';

  totalExitosos = 0;
  totalFallidos = 0;
  fallidosHoy = 0;

  constructor(private authService: AuthService) {
    addIcons({
      'checkmark-circle-outline': checkmarkCircleOutline,
      'close-circle-outline': closeCircleOutline,
      'shield-checkmark-outline': shieldCheckmarkOutline,
      'search-outline': searchOutline,
      'refresh-outline': refreshOutline,
      'alert-circle-outline': alertCircleOutline,
      'location-outline': locationOutline,
      'time-outline': timeOutline
    });
  }

  ngOnInit() {
    this.cargar();
  }

  cargar() {
    this.cargando = true;
    this.error = '';

    this.authService.obtenerRegistroAccesos().subscribe({
      next: (resp) => {
        this.todos = resp.registros || [];
        this.recontar();
        this.reagrupar();
        this.cargando = false;
      },
      error: (err) => {
        console.error('Error al cargar el registro de accesos:', err);
        this.error = 'No se pudo cargar el registro de accesos.';
        this.cargando = false;
      }
    });
  }

  private recontar() {
    const hoy = new Date().toDateString();
    this.totalExitosos = this.todos.filter(r => !!r.exitoso).length;
    this.totalFallidos = this.todos.length - this.totalExitosos;
    this.fallidosHoy = this.todos.filter(r => !r.exitoso && new Date(r.fecha_hora).toDateString() === hoy).length;
  }

  private normalizar(t: string): string {
    return (t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  }

  private reagrupar() {
    const q = this.normalizar(this.filtroTexto.trim());

    const lista = this.todos.filter(r =>
      (this.filtroExitoso === '' || String(r.exitoso ? 1 : 0) === this.filtroExitoso) &&
      (!q || this.normalizar(`${r.correo_intentado} ${r.nombre || ''} ${r.apellido || ''}`).includes(q))
    );

    const hoy = new Date(); hoy.setHours(0, 0, 0, 0);
    const mapa = new Map<string, RegistroAcceso[]>();

    for (const r of lista) {
      const f = new Date(r.fecha_hora);
      const dia = new Date(f); dia.setHours(0, 0, 0, 0);
      const dif = Math.round((hoy.getTime() - dia.getTime()) / 86400000);
      const titulo = dif <= 0 ? 'Hoy' : dif === 1 ? 'Ayer'
        : f.toLocaleDateString('es-EC', { weekday: 'long', day: 'numeric', month: 'long' });
      if (!mapa.has(titulo)) mapa.set(titulo, []);
      mapa.get(titulo)!.push(r);
    }

    this.grupos = Array.from(mapa.entries()).map(([titulo, items]) => ({ titulo, items }));
    this.visibles = lista.length;
  }

  cambiarFiltroExitoso(valor: FiltroResultado) {
    this.filtroExitoso = valor;
    this.reagrupar();
  }

  buscar() {
    this.reagrupar();
  }

  limpiar() {
    this.filtroTexto = '';
    this.filtroExitoso = '';
    this.reagrupar();
  }

  get hayFiltros(): boolean {
    return !!(this.filtroTexto.trim() || this.filtroExitoso);
  }

  iniciales(r: RegistroAcceso): string {
    if (r.nombre || r.apellido) {
      return ((r.nombre?.trim()?.[0] || '') + (r.apellido?.trim()?.[0] || '')).toUpperCase();
    }
    return (r.correo_intentado?.[0] || '?').toUpperCase();
  }

  hora(fecha: string): string {
    const f = new Date(fecha);
    return isNaN(f.getTime()) ? '' : f.toLocaleTimeString('es-EC', { hour: '2-digit', minute: '2-digit' });
  }

  porId(_: number, r: RegistroAcceso) { return r.id_acceso; }
}