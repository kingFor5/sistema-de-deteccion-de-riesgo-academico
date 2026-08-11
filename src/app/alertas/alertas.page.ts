// frontend/src/app/alertas/alertas.page.ts
import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  IonicModule,
  AlertController,
  ToastController,
  ModalController,
} from '@ionic/angular';
import { FormsModule } from '@angular/forms';
import { AlertasService, AlertaRiesgo } from '../servicios/alertas';
import { AuthService } from '../servicios/auth';
import { DocentesService } from '../servicios/docentes';
import { SeguimientoCasoComponent } from './seguimiento-caso/seguimiento-caso.component';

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

  // Id del docente logueado (si el usuario actual es docente), obtenido
  // del objeto real de sesión — antes se leía una llave 'id_docente' que
  // nunca se guardaba, así que "asignar responsable" nunca funcionaba.
  idDocenteActual: number | null = null;
  esAdmin = false;

  constructor(
    private alertasService: AlertasService,
    private authService: AuthService,
    private docentesService: DocentesService,
    private alertCtrl: AlertController,
    private toastCtrl: ToastController,
    private modalCtrl: ModalController,
  ) {
    this.idDocenteActual = this.authService.obtenerIdDocente();
    this.esAdmin = this.authService.obtenerRol() === 'administrador';
  }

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

  // Asignar responsable (elegido de una lista real de docentes) + fecha objetivo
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
          // Preseleccionar: el responsable ya asignado, o si no hay ninguno
          // y el usuario logueado es docente, se preselecciona a sí mismo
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

  // =====================================
  //   SEGUIMIENTO DE CASO (Módulo 8)
  // =====================================

  async abrirSeguimiento(alerta: AlertaRiesgo) {
    const modal = await this.modalCtrl.create({
      component: SeguimientoCasoComponent,
      componentProps: { alerta }
    });

    await modal.present();
    await modal.onWillDismiss();

    // El caso pudo haberse cerrado (lo que cambia el estado de la alerta
    // a 'resuelta') o haber pasado a 'en seguimiento' al iniciarlo, así
    // que recargamos la bandeja para reflejarlo.
    this.cargarAlertas(true);
  }
}