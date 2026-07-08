// frontend/src/app/alertas/alertas.page.ts
import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  IonicModule,
  AlertController,
  ToastController,
} from '@ionic/angular';
import { FormsModule } from '@angular/forms';
import { AlertasService, AlertaRiesgo } from '../servicios/alertas';

@Component({
  selector: 'app-alertas',
  standalone: true,
  imports: [IonicModule, CommonModule, FormsModule],
  templateUrl: './alertas.page.html',
  styleUrls: ['./alertas.page.scss'],
})
export class AlertasPage implements OnInit, OnDestroy {
  alertas: AlertaRiesgo[] = [];
  cargando = false;
  errorMsg = '';

  filtroNivel = '';
  filtroEstado = '';

  nuevasAlto = 0;
  private nuevasAltoAnterior = 0;

  totalCriticas = 0;
  totalAltas = 0;
  totalMedias = 0;

  // plazos de intervención
  proximasVencer = 0; // fecha_objetivo en próximos 7 días
  vencidas = 0;       // fecha_objetivo < hoy y no resuelta

  private intervaloRef?: any;
  private readonly UMBRAL_NOTIF_ALTAS = 1;

  // 👇 docente actual (guárdalo en localStorage al hacer login)
  idDocenteActual: number = Number(localStorage.getItem('id_docente') || 0);

  // Historial de acciones en memoria (por id_alerta)
  historialAcciones: Record<number, string[]> = {};

  constructor(
    private alertasService: AlertasService,
    private alertCtrl: AlertController,
    private toastCtrl: ToastController,
  ) {}

  ngOnInit() {
    this.cargarAlertas();
    this.intervaloRef = setInterval(() => {
      this.cargarAlertas(true);
    }, 60000);
  }

  ngOnDestroy(): void {
    if (this.intervaloRef) {
      clearInterval(this.intervaloRef);
    }
  }

  cargarAlertas(desdeIntervalo: boolean = false) {
    this.cargando = !desdeIntervalo;
    if (!desdeIntervalo) this.errorMsg = '';

    this.alertasService
      .obtenerAlertas({
        nivel: this.filtroNivel || undefined,
        estado: this.filtroEstado || undefined,
      })
      .subscribe({
        next: async (resp) => {
          this.alertas = resp.alertas || [];
          this.cargando = false;

          const nuevasAltoActual = this.alertas.filter(
            (a) => a.nivel_riesgo === 'alto' && a.estado === 'nueva'
          ).length;

          this.nuevasAlto = nuevasAltoActual;

          this.calcularResumenPrioridades();
          this.calcularPlazos();

          if (
            nuevasAltoActual >= this.UMBRAL_NOTIF_ALTAS &&
            nuevasAltoActual > this.nuevasAltoAnterior
          ) {
            await this.mostrarToastAltas();
          }

          this.nuevasAltoAnterior = nuevasAltoActual;

          // 🔔 Notificaciones inteligentes básicas
          if (this.proximasVencer > 0) {
            const t = await this.toastCtrl.create({
              message: `${this.proximasVencer} intervención(es) próximas a vencer.`,
              duration: 3000,
              color: 'warning',
              position: 'top',
            });
            await t.present();
          }

          if (this.vencidas > 0) {
            const t2 = await this.toastCtrl.create({
              message: `${this.vencidas} intervención(es) vencidas. Atención requerida.`,
              duration: 3000,
              color: 'danger',
              position: 'top',
            });
            await t2.present();
          }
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

  // semáforo de prioridad
  private prioridad(alerta: AlertaRiesgo): 'critica' | 'alta' | 'media' {
    const p = alerta.probabilidad || 0;

    if (alerta.nivel_riesgo === 'alto' && p >= 0.8) return 'critica';
    if (alerta.nivel_riesgo === 'alto') return 'alta';
    if (alerta.nivel_riesgo === 'medio' && p >= 0.7) return 'alta';
    return 'media';
  }

  prioridadColor(alerta: AlertaRiesgo): string {
    const pr = this.prioridad(alerta);
    if (pr === 'critica') return 'danger';
    if (pr === 'alta') return 'warning';
    return 'medium';
  }

  prioridadLabel(alerta: AlertaRiesgo): string {
    const pr = this.prioridad(alerta);
    if (pr === 'critica') return 'ALERTA TEMPRANA CRÍTICA';
    if (pr === 'alta') return 'ALERTA TEMPRANA ALTA';
    return 'Alerta media';
  }

  // 🔍 Explicación tipo "IA" (usa factores si vienen del backend, si no arma una explicación por reglas)
  generarExplicacion(alerta: AlertaRiesgo): string {
    if (alerta.factores && alerta.factores.trim().length > 0) {
      return alerta.factores;
    }

    const motivos: string[] = [];

    if (alerta.porcentaje_asistencia !== undefined && alerta.porcentaje_asistencia < 80) {
      motivos.push(`asistencia baja (${alerta.porcentaje_asistencia}%)`);
    }

    if (alerta.promedio_general !== undefined && alerta.promedio_general < 7) {
      motivos.push(`promedio académico bajo (${alerta.promedio_general.toFixed(2)})`);
    }

    if (alerta.materias_bajas) {
      motivos.push(`materias críticas: ${alerta.materias_bajas}`);
    }

    if (!motivos.length) {
      return 'El modelo detecta un riesgo elevado, aunque no se identifican factores específicos en los datos visibles.';
    }

    return `El riesgo se explica principalmente por ${motivos.join('; ')}.`;
  }

  // Recomendación de acción según prioridad/nivel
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

    for (const a of this.alertas) {
      const pr = this.prioridad(a);
      if (pr === 'critica') this.totalCriticas++;
      else if (pr === 'alta') this.totalAltas++;
      else this.totalMedias++;
    }
  }

  // calcula próximas y vencidas por fecha_objetivo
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
      },
      error: (err) => {
        console.error(err);
        this.errorMsg = 'No se pudo actualizar el estado.';
      },
    });
  }

  // Asignar responsable (docente actual) + fecha objetivo
  async abrirAsignar(alerta: AlertaRiesgo) {
    const alert = await this.alertCtrl.create({
      header: 'Asignar responsable y fecha',
      message: this.idDocenteActual
        ? 'Se asignará automáticamente el docente actual como responsable.'
        : 'No se encontró el docente actual, solo se actualizará la fecha objetivo.',
      inputs: [
        {
          name: 'fechaObjetivo',
          type: 'date',
          placeholder: 'Fecha objetivo',
          value: alerta.fecha_objetivo ? alerta.fecha_objetivo.substring(0, 10) : '',
        },
      ],
      buttons: [
        { text: 'Cancelar', role: 'cancel' },
        {
          text: 'Guardar',
          handler: (data) => {
            const fechaObj = data.fechaObjetivo || undefined;

            if (!this.idDocenteActual) {
              this.errorMsg = 'No se encontró el docente actual en localStorage.';
              return false;
            }

            this.errorMsg = '';
            this.alertasService
              .asignarResponsable(alerta.id_alerta, this.idDocenteActual, fechaObj)
              .subscribe({
                next: () => {
                  alerta.id_docente_responsable = this.idDocenteActual;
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

  // =====================================
  //   ACCIONES RÁPIDAS + HISTORIAL
  // =====================================

  // abrir menú de acciones rápidas
  async abrirAcciones(alerta: AlertaRiesgo) {
    const alert = await this.alertCtrl.create({
      header: 'Acciones rápidas',
      message: `Estudiante: <strong>${alerta.nombres} ${alerta.apellidos}</strong>`,
      buttons: [
        {
          text: 'Registrar acción',
          handler: () => this.registrarAccion(alerta),
        },
        {
          text: 'Programar intervención',
          handler: () => this.programarIntervencion(alerta),
        },
        { text: 'Cerrar', role: 'cancel' },
      ],
    });

    await alert.present();
  }

  private agregarHistorial(idAlerta: number, texto: string) {
    if (!this.historialAcciones[idAlerta]) {
      this.historialAcciones[idAlerta] = [];
    }
    const fecha = new Date();
    const marca = fecha.toLocaleString();
    this.historialAcciones[idAlerta].push(`[${marca}] ${texto}`);
  }

  async registrarAccion(alerta: AlertaRiesgo) {
    const alert = await this.alertCtrl.create({
      header: 'Registrar acción',
      inputs: [
        {
          name: 'accion',
          type: 'textarea',
          placeholder: 'Ej: Llamé al representante y acordamos reunión para la próxima semana.',
        },
      ],
      buttons: [
        { text: 'Cancelar', role: 'cancel' },
        {
          text: 'Guardar',
          handler: (data) => {
            if (!data.accion || !data.accion.trim()) {
              return false;
            }
            this.agregarHistorial(alerta.id_alerta, data.accion.trim());
            this.toastCtrl.create({
              message: 'Acción registrada (por ahora solo en memoria).',
              duration: 2000,
              position: 'bottom',
            }).then(t => t.present());
            return true;
          },
        },
      ],
    });

    await alert.present();
  }

  async programarIntervencion(alerta: AlertaRiesgo) {
    const alert = await this.alertCtrl.create({
      header: 'Programar intervención',
      inputs: [
        {
          name: 'fecha',
          type: 'date',
          value: alerta.fecha_objetivo ? alerta.fecha_objetivo.substring(0, 10) : '',
        },
      ],
      buttons: [
        { text: 'Cancelar', role: 'cancel' },
        {
          text: 'Guardar',
          handler: (data) => {
            if (!data.fecha) return false;

            // Solo actualizamos en el frontend; para guardar en BD podrías reutilizar asignarResponsable o crear endpoint aparte
            alerta.fecha_objetivo = data.fecha;
            this.calcularPlazos();
            this.agregarHistorial(alerta.id_alerta, `Se programó intervención para el ${data.fecha}.`);

            this.toastCtrl.create({
              message: `Intervención programada para ${data.fecha}.`,
              duration: 2000,
              position: 'bottom',
            }).then(t => t.present());

            return true;
          },
        },
      ],
    });

    await alert.present();
  }
}
