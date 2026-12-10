import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IonicModule, ToastController } from '@ionic/angular';
import { PrediccionService, ResultadoRiesgo, OmitidoPrediccion, Trimestre } from '../servicios/prediccion';
import { CursosService, Curso, Paralelo } from '../servicios/cursos';
import { AuthService } from '../servicios/auth';
import { Router } from '@angular/router';
import { NivelVista, contarNiveles, etiquetaDeCelda, nivelVista, sinAbandono } from './preparar-tarjetas';
import { addIcons } from 'ionicons';
import { fechaISOHoy } from '../utils/validaciones';
import {
  analyticsOutline, searchOutline, downloadOutline, warningOutline, timeOutline, peopleOutline,
  lockClosedOutline, bookOutline, speedometerOutline, calendarOutline, alertCircleOutline,
  informationCircleOutline
} from 'ionicons/icons';

import { CampanaNotificacionesComponent } from '../componentes/campana-notificaciones/campana-notificaciones.component';
type FiltroNivel = 'todos' | 'alto' | 'medio' | 'bajo';

interface TarjetaRiesgo extends ResultadoRiesgo {
  clave: string;
  iniciales: string;
  posicion: number;
  factoresLista: string[];
  nivelVista: NivelVista;
  sinAbandono: boolean;
}

@Component({
  selector: 'app-riesgo',
  standalone: true,
  imports: [CampanaNotificacionesComponent, IonicModule, CommonModule],
  templateUrl: './riesgo.page.html',
  styleUrls: ['./riesgo.page.scss'],
})
export class RiesgoPage {

  resultados: ResultadoRiesgo[] = [];
  ordenados: TarjetaRiesgo[] = [];
  visibles: TarjetaRiesgo[] = [];

  cargandoBD = false;
  errorMsg = '';

  cursos: Curso[] = [];
  paralelos: Paralelo[] = [];
  idCursoSeleccionado: number | null = null;
  idParaleloSeleccionado: number | null = null;
  cargandoCursos = false;
  cargandoParalelos = false;

  trimestreSeleccionado: Trimestre | null = null;

  omitidos: OmitidoPrediccion[] = [];
  avisoCierre: { mensaje: string; pendientes: string[] } | null = null;

  total = 0;
  totalAlto = 0;
  totalMedio = 0;
  totalBajo = 0;
  esTercero = false;

  filtroNivel: FiltroNivel = 'todos';
  busqueda = '';
  resaltado: string | null = null;

  exportando = false;
  mostrandoGuardados = false;
  fechaUltimaGuardada: string | null = null;

  puedeGenerarPrediccion = false;

  constructor(
    private prediccionService: PrediccionService,
    private cursosService: CursosService,
    private authService: AuthService,
    private router: Router,
    private toastCtrl: ToastController,
  ) {
    addIcons({
      analyticsOutline, searchOutline, downloadOutline, warningOutline, timeOutline, peopleOutline,
      lockClosedOutline, bookOutline, speedometerOutline, calendarOutline, alertCircleOutline,
      informationCircleOutline
    });
    const rol = this.authService.obtenerRol();
    this.puedeGenerarPrediccion = rol === 'director';
    this.cargarCursos();
  }

  get nombreCurso(): string { return this.cursos.find(c => c.id_curso === this.idCursoSeleccionado)?.nombre_curso || ''; }
  get nombreParalelo(): string { return this.paralelos.find(p => p.id_paralelo === this.idParaleloSeleccionado)?.nombre_paralelo || ''; }

  get subtitulo(): string {
    if (this.nombreCurso && this.nombreParalelo) return `${this.nombreCurso} · Paralelo ${this.nombreParalelo}`;
    return this.puedeGenerarPrediccion
      ? 'Con las notas del trimestre, estima a qué estudiantes conviene acompañar primero para prevenir el abandono.'
      : 'Consulta qué estudiantes de tus cursos conviene acompañar primero. Los resultados los genera la dirección.';
  }

  get trimestreMostrado(): string {
    const tri = Array.from(new Set(this.resultados.map(r => r.trimestre).filter(Boolean))) as string[];
    if (tri.length === 0) return '';
    return tri.length === 1 ? `Trimestre ${tri[0]}` : `Trimestres ${tri.sort().join(' y ')}`;
  }

  private parte(n: number): number { return this.total ? (n * 100) / this.total : 0; }
  get anchoAlto(): number { return this.parte(this.totalAlto); }
  get anchoMedio(): number { return this.parte(this.totalMedio); }
  get anchoBajo(): number { return this.parte(this.totalBajo); }

  porcentaje(n: number): number { return this.total ? Math.round((n * 100) / this.total) : 0; }

  textoSiNo(valor: boolean | null | undefined): string {
    return valor === null || valor === undefined ? '—' : (valor ? 'Sí' : 'No');
  }

  private cargarCursos() {
    this.cargandoCursos = true;
    this.cursosService.listarCursos().subscribe({
      next: (cursos) => {
        this.cursos = cursos;
        this.cargandoCursos = false;
      },
      error: (err) => {
        console.error('Error al cargar cursos:', err);
        this.cargandoCursos = false;
      },
    });
  }

  seleccionarCurso(idCurso: number) {
    if (this.idCursoSeleccionado === idCurso) return;
    this.idCursoSeleccionado = idCurso;
    this.paralelos = [];
    this.idParaleloSeleccionado = null;
    this.limpiarResultados();

    this.cargandoParalelos = true;
    this.cursosService.listarParalelos(idCurso).subscribe({
      next: (paralelos) => {
        this.paralelos = paralelos;
        this.cargandoParalelos = false;
      },
      error: (err) => {
        console.error('Error al cargar paralelos:', err);
        this.cargandoParalelos = false;
      },
    });
  }

  seleccionarParalelo(idParalelo: number) {
    this.idParaleloSeleccionado = idParalelo;
    this.cargarUltimosGuardados();
  }

  seleccionarTrimestre(trimestre: Trimestre) {
    this.trimestreSeleccionado = trimestre;
    this.avisoCierre = null;
  }

  private limpiarResultados() {
    this.resultados = [];
    this.ordenados = [];
    this.visibles = [];
    this.total = this.totalAlto = this.totalMedio = this.totalBajo = 0;
    this.filtroNivel = 'todos';
    this.busqueda = '';
    this.resaltado = null;
    this.mostrandoGuardados = false;
    this.fechaUltimaGuardada = null;
    this.omitidos = [];
    this.avisoCierre = null;
  }

  private cargarUltimosGuardados() {
    if (!this.idCursoSeleccionado || !this.idParaleloSeleccionado) return;

    this.limpiarResultados();

    this.prediccionService
      .obtenerUltimosResultados(this.idCursoSeleccionado, this.idParaleloSeleccionado)
      .subscribe({
        next: (resp) => {
          this.resultados = resp.resultados || [];
          this.calcularEstadisticas();
          this.mostrandoGuardados = this.resultados.length > 0;
          this.fechaUltimaGuardada = resp.fecha_ultima;
        },
        error: (err) => console.error('Error al cargar los últimos resultados guardados:', err),
      });
  }

  predecirConDatosActuales() {
    this.errorMsg = '';
    this.avisoCierre = null;

    if (!this.idCursoSeleccionado || !this.idParaleloSeleccionado || !this.trimestreSeleccionado) {
      this.toastCtrl.create({
        message: 'Selecciona el curso, el paralelo y el trimestre antes de predecir.',
        duration: 2500,
        color: 'warning',
      }).then(t => t.present());
      return;
    }

    const trimestre = this.trimestreSeleccionado;
    this.cargandoBD = true;

    this.prediccionService.predecirDesdeBD(this.idCursoSeleccionado, this.idParaleloSeleccionado, trimestre).subscribe({
      next: async (resp) => {
        this.resultados = resp.resultados || [];
        this.omitidos = resp.noEncontrados || [];
        this.mostrandoGuardados = false;
        this.fechaUltimaGuardada = null;
        this.filtroNivel = 'todos';
        this.busqueda = '';
        this.cargandoBD = false;
        this.calcularEstadisticas();

        await this.mostrarResumenNotificacion(trimestre);
      },
      error: async (err) => {
        this.cargandoBD = false;
        console.error('Error al predecir desde la plataforma:', err);
        const pendientes: { nombre_asignatura: string }[] = err.error?.pendientes || [];

        if (err.status === 409 && pendientes.length) {
          this.avisoCierre = {
            mensaje: err.error?.message || `El trimestre ${trimestre} aún no está cerrado en todas las materias.`,
            pendientes: pendientes.map(p => p.nombre_asignatura),
          };
          return;
        }

        const toast = await this.toastCtrl.create({
          message: err.error?.message || 'No se pudo generar la predicción con los datos actuales.',
          duration: 4500,
          color: 'danger',
        });
        await toast.present();
      },
    });
  }

  private calcularEstadisticas() {
    const conteo = contarNiveles(this.resultados);
    this.total = conteo.total;
    this.totalAlto = conteo.alto;
    this.totalMedio = conteo.medio;
    this.totalBajo = conteo.bajo;
    this.esTercero = conteo.esTercero;

    const porPrioridad = [...this.resultados].sort((a, b) => (Number(b.prob_riesgo) || 0) - (Number(a.prob_riesgo) || 0));
    const posiciones = new Map<ResultadoRiesgo, number>(porPrioridad.map((r, i) => [r, i + 1]));

    const orden: Record<string, number> = { alto: 0, medio: 1, bajo: 2 };
    this.ordenados = this.resultados
      .map((r, i): TarjetaRiesgo => ({
        ...r,
        clave: `${r.student_id ?? 'est'}-${i}`,
        iniciales: this.inicialesDe(r),
        posicion: posiciones.get(r) ?? 0,
        factoresLista: (r.explicacion || '').split(/\s\/\s|;|\n/).map(f => f.trim()).filter(Boolean),
        nivelVista: nivelVista(r),
        sinAbandono: sinAbandono(r),
      }))
      .sort((a, b) =>
        (orden[a.nivelVista] ?? 3) - (orden[b.nivelVista] ?? 3) || a.posicion - b.posicion);

    this.aplicarFiltros();
  }

  private normalizar(t: string): string {
    return (t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  }

  private inicialesDe(r: ResultadoRiesgo): string {
    const palabras = (r.nombres || r.student_id || '?').trim().split(/\s+/);
    return ((palabras[0]?.[0] || '') + (palabras[1]?.[0] || '')).toUpperCase() || '?';
  }

  aplicarFiltros() {
    const q = this.normalizar(this.busqueda.trim());
    this.visibles = this.ordenados.filter(t =>
      (this.filtroNivel === 'todos' || t.nivelVista === this.filtroNivel) &&
      (!q || this.normalizar(t.nombres || '').includes(q)));
  }

  cambiarFiltro(nivel: FiltroNivel) {
    this.filtroNivel = nivel;
    this.aplicarFiltros();
  }

  alBuscar(texto: string) {
    this.busqueda = texto;
    this.aplicarFiltros();
  }

  claseNivel(nivel: string | null | undefined): string {
    switch (nivel) {
      case 'alto': return 'alto';
      case 'medio': return 'medio';
      default: return 'bajo';
    }
  }

  etiquetaCelda(t: TarjetaRiesgo): string {
    return etiquetaDeCelda(t.nombres || t.student_id || 'Estudiante', t);
  }

  irAEstudiante(t: TarjetaRiesgo) {
    if (!this.visibles.includes(t)) {
      this.filtroNivel = 'todos';
      this.busqueda = '';
      this.aplicarFiltros();
    }
    this.resaltado = t.clave;
    setTimeout(() => {
      document.getElementById('est-' + t.clave)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 60);
    setTimeout(() => { if (this.resaltado === t.clave) this.resaltado = null; }, 2200);
  }

  irAlertas() {
    this.router.navigate(['/alertas']);
  }

  private async mostrarResumenNotificacion(trimestre: Trimestre) {
    let mensaje = '';
    if (this.total === 0) {
      mensaje = 'Ningún estudiante tenía notas suficientes para predecir en este curso/paralelo.';
    } else {
      mensaje = this.esTercero
        ? `Trimestre ${trimestre}: se procesaron ${this.total} estudiantes de 3.º (egresan: no se estima abandono). ` +
          `Con riesgo académico al cierre del año: ${this.totalAlto}.`
        : `Trimestre ${trimestre}: se procesaron ${this.total} estudiantes. ` +
          `Alto: ${this.totalAlto}, Medio: ${this.totalMedio}, Bajo: ${this.totalBajo}.`;
      if (this.omitidos.length > 0) {
        mensaje += ` ${this.omitidos.length} sin predicción (ver detalle abajo).`;
      }
    }

    const toast = await this.toastCtrl.create({
      message: mensaje,
      duration: 4500,
      position: 'bottom',
      buttons: [
        {
          text: 'Ver alertas',
          handler: () => this.irAlertas(),
        }
      ]
    });
    await toast.present();
  }

  exportarResultados() {
    this.exportando = true;

    this.prediccionService.exportarUltimoLote(this.idCursoSeleccionado, this.idParaleloSeleccionado).subscribe({
      next: (blob) => {
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = this.nombreArchivoExportacion();
        a.click();
        window.URL.revokeObjectURL(url);
        this.exportando = false;
      },
      error: async (err) => {
        console.error('Error al exportar:', err);
        this.exportando = false;
        const toast = await this.toastCtrl.create({
          message: await this.mensajeDeError(err, 'No se pudo exportar el archivo.'),
          duration: 3000,
          color: 'danger',
        });
        await toast.present();
      },
    });
  }

  private nombreArchivoExportacion(): string {
    const limpiar = (t: string) =>
      t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^A-Za-z0-9]+/g, '_').replace(/^_|_$/g, '');
    const curso = this.cursos.find((c) => c.id_curso === this.idCursoSeleccionado);
    const paralelo = this.paralelos.find((p) => p.id_paralelo === this.idParaleloSeleccionado);
    const partes = [
      'prediccion_riesgo',
      curso && limpiar(curso.nombre_curso),
      paralelo && limpiar(paralelo.nombre_paralelo),
      fechaISOHoy(),
    ].filter(Boolean);
    return `${partes.join('_')}.xlsx`;
  }

  private async mensajeDeError(err: any, porDefecto: string): Promise<string> {
    try {
      const cuerpo = err?.error instanceof Blob ? JSON.parse(await err.error.text()) : err?.error;
      return cuerpo?.message || porDefecto;
    } catch {
      return porDefecto;
    }
  }
}