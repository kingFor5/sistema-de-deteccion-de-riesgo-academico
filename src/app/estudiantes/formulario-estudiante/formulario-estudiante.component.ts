import { Component, Input, OnInit, ViewChild, ElementRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import {
  IonButton,
  IonContent,
  IonItem,
  IonInput,
  IonLabel,
  IonText,
  IonSpinner,
  IonIcon,
  ModalController
} from '@ionic/angular/standalone';
import { EstudiantesService, Estudiante, Representante, Curso, Paralelo } from '../../servicios/estudiantes';
import { addIcons } from 'ionicons';
import {
  chevronBackOutline,
  chevronForwardOutline,
  checkmarkOutline,
  refreshOutline,
  closeOutline,
  personOutline,
  schoolOutline,
  manOutline,
  womanOutline,
  peopleOutline,
  heartOutline,
  createOutline
} from 'ionicons/icons';
import {
  fechaISOHaceAnios,
  fechaISOHoy,
  filtrarNombre,
  filtrarDocumento,
  filtrarTelefono,
  filtrarDocumentoRepresentante,
  limpiarEspacios,
  normalizarDocumento,
  soloFecha,
  validarNombre,
  validarNombreOpcional,
  validarCorreo,
  validarTelefono,
  validarDocumento,
  validarDocumentoRepresentante,
  validarFechaNacimientoEstudiante,
  validarFechaCampo
} from '../../utils/validaciones';

type Genero = 'Masculino' | 'Femenino';
type TipoPersona = 'padre' | 'madre' | 'representante';

interface PasoWizard {
  titulo: string;
  subtitulo: string;
  corto: string;
  icono: string;
}

@Component({
  selector: 'app-formulario-estudiante',
  templateUrl: './formulario-estudiante.component.html',
  styleUrls: ['./formulario-estudiante.component.scss'],
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    IonButton,
    IonContent,
    IonItem,
    IonInput,
    IonLabel,
    IonText,
    IonSpinner,
    IonIcon,
  ]
})
export class FormularioEstudianteComponent implements OnInit {

  @Input() estudiante: Estudiante | null = null;
  @Input() cursos: Curso[] = [];

  @ViewChild('lienzoFirma') lienzoFirmaRef!: ElementRef<HTMLCanvasElement>;

  paralelos: Paralelo[] = [];
  esEdicion = false;
  cargando = false;
  errores: { [key: string]: string } = {};

  pasos: PasoWizard[] = [
    { titulo: 'Datos del estudiante', subtitulo: 'Identificación y domicilio', corto: 'Estudiante', icono: 'person-outline' },
    { titulo: 'Información académica', subtitulo: 'Curso y paralelo', corto: 'Académica', icono: 'school-outline' },
    { titulo: 'Padre', subtitulo: 'Datos del padre (si aplica)', corto: 'Padre', icono: 'man-outline' },
    { titulo: 'Madre', subtitulo: 'Datos de la madre (si aplica)', corto: 'Madre', icono: 'woman-outline' },
    { titulo: 'Representante', subtitulo: 'Quien responde por el estudiante', corto: 'Representante', icono: 'people-outline' },
    { titulo: 'Salud y emergencia', subtitulo: 'Información relevante para DECE/enfermería', corto: 'Salud', icono: 'heart-outline' },
    { titulo: 'Autorización', subtitulo: 'Consentimiento del representante', corto: 'Firma', icono: 'create-outline' },
  ];
  pasoActual = 0;

  form: Estudiante = {
    nombres: '', apellidos: '', cedula: '', tipo_documento: 'Cédula',
    correo: '', telefono: '', telefono_convencional: '', fecha_nacimiento: '', direccion: '',
    lugar_nacimiento: '', provincia_nacimiento: '',
    nacionalidad: '', genero: undefined,
    id_curso: 0, id_paralelo: 0, estado: 'activo', codigo_externo: '',
    carnet_discapacidad: null, tipo_discapacidad: '', porcentaje_discapacidad: null,
    problemas_salud: '', emergencia_llamar_a: '',
    autorizacion_responsable_nombre: '', autorizacion_fecha: fechaISOHoy(),
    autorizacion_firma_base64: '',
  };

  private nuevaPersona(tipo: TipoPersona): Representante {
    return {
      tipo_representante: tipo, nombre_completo: '', documento_identidad: '', fecha_nacimiento: '', nacionalidad: '',
      vive: null, edad: null, escolaridad: '', ocupacion: '', estado_civil: '', correo: '', telefono: '',
      telefono_convencional: '', direccion: '', trabaja: null, direccion_trabajo: '', telefono_trabajo: '', parentesco: '',
    };
  }
  padre: Representante = this.nuevaPersona('padre');
  madre: Representante = this.nuevaPersona('madre');
  representante: Representante = this.nuevaPersona('representante');

  alternar(objeto: any, campo: string, valor: 0 | 1) {
    objeto[campo] = objeto[campo] === valor ? null : valor;
  }

  copiarARepresentante(origen: 'padre' | 'madre') {
    const o = this[origen];
    this.representante = {
      ...this.representante,
      nombre_completo: o.nombre_completo, documento_identidad: o.documento_identidad, escolaridad: o.escolaridad,
      ocupacion: o.ocupacion, estado_civil: o.estado_civil, correo: o.correo, telefono: o.telefono,
      telefono_convencional: o.telefono_convencional, direccion: o.direccion, trabaja: o.trabaja,
      direccion_trabajo: o.direccion_trabajo, telefono_trabajo: o.telefono_trabajo,
      parentesco: origen === 'padre' ? 'Padre' : 'Madre',
    };
    for (const campo of ['representante_nombre', 'representante_documento', 'representante_telefono', 'representante_convencional', 'representante_trabajo', 'representante_correo']) {
      delete this.errores[campo];
    }
  }

  private dibujando = false;
  private ultimoPunto: { x: number; y: number } | null = null;
  firmaVacia = true;

  modoFirma: 'dibujar' | 'escribir' = 'dibujar';
  nombreFirmaEscrita = '';

  cambiarModoFirma(modo: 'dibujar' | 'escribir') {
    this.modoFirma = modo;
    this.limpiarFirma();
    this.nombreFirmaEscrita = '';
  }

  constructor(
    private estudiantesService: EstudiantesService,
    private modalCtrl: ModalController
  ) {
    addIcons({
      chevronBackOutline, chevronForwardOutline, checkmarkOutline, refreshOutline, closeOutline,
      personOutline, schoolOutline, manOutline, womanOutline, peopleOutline,
      heartOutline, createOutline
    });
  }

  fichaCargada = false;

  get bloqueado(): boolean {
    return this.cargando || (this.esEdicion && !this.fichaCargada);
  }

  ngOnInit() {
    if (!this.estudiante) return;

    this.esEdicion = true;
    this.aplicarFicha(this.estudiante);

    const id = this.estudiante.id_estudiante;
    if (!id) { this.fichaCargada = true; return; }

    this.estudiantesService.obtenerEstudiante(id).subscribe({
      next: (ficha) => {
        this.aplicarFicha(ficha);
        this.fichaCargada = true;
      },
      error: (err) => {
        this.errores['general'] = err.error?.message || 'No se pudo cargar la ficha completa del estudiante. Cierra e intenta de nuevo.';
      }
    });
  }

  private aplicarFicha(ficha: Estudiante) {
    this.form = { ...this.form, ...ficha };
    this.form.fecha_nacimiento = soloFecha(this.form.fecha_nacimiento);
    if (this.form.autorizacion_fecha) this.form.autorizacion_fecha = soloFecha(this.form.autorizacion_fecha);
    this.cargarParalelos();

    const reps = ficha.representantes || [];
    for (const tipo of ['padre', 'madre', 'representante'] as TipoPersona[]) {
      const existente = reps.find(r => r.tipo_representante === tipo);
      if (!existente) continue;
      const completo = { ...this.nuevaPersona(tipo), ...existente };
      for (const campo of ['nombre_completo', 'documento_identidad', 'nacionalidad', 'escolaridad', 'ocupacion', 'estado_civil', 'correo', 'telefono', 'telefono_convencional', 'direccion', 'direccion_trabajo', 'telefono_trabajo', 'parentesco'] as const) {
        if (completo[campo] === null || completo[campo] === undefined) (completo as any)[campo] = '';
      }
      completo.fecha_nacimiento = completo.fecha_nacimiento ? soloFecha(completo.fecha_nacimiento) : '';
      this[tipo] = completo;
    }
    for (const campo of ['telefono_convencional', 'lugar_nacimiento', 'provincia_nacimiento', 'nacionalidad', 'tipo_discapacidad', 'problemas_salud', 'emergencia_llamar_a'] as const) {
      if (this.form[campo] === null || this.form[campo] === undefined) (this.form as any)[campo] = '';
    }
  }

  get edadCalculada(): number | null {
    if (!this.form.fecha_nacimiento) return null;
    const nacimiento = new Date(this.form.fecha_nacimiento);
    if (isNaN(nacimiento.getTime())) return null;

    const hoy = new Date();
    let edad = hoy.getFullYear() - nacimiento.getFullYear();
    const aunNoCumple = hoy.getMonth() < nacimiento.getMonth() ||
      (hoy.getMonth() === nacimiento.getMonth() && hoy.getDate() < nacimiento.getDate());
    if (aunNoCumple) edad--;

    return edad >= 0 ? edad : null;
  }

  get nombreCompleto(): string {
    return limpiarEspacios(`${this.form.nombres ?? ''} ${this.form.apellidos ?? ''}`);
  }

  get iniciales(): string {
    const n = limpiarEspacios(this.form.nombres).charAt(0);
    const a = limpiarEspacios(this.form.apellidos).charAt(0);
    return `${n}${a}`.toLocaleUpperCase('es');
  }

  get resumenAcademico(): string {
    const curso = this.cursos.find(c => c.id_curso === this.form.id_curso)?.nombre_curso;
    const paralelo = this.paralelos.find(p => p.id_paralelo === this.form.id_paralelo)?.nombre_paralelo;
    return [curso, paralelo ? `Paralelo ${paralelo}` : ''].filter(Boolean).join(' · ');
  }

  get porcentajePaso(): number {
    return Math.round(((this.pasoActual + 1) / this.pasos.length) * 100);
  }

  get estadoPie(): string {
    if (this.puedeGuardarYa) return this.esUltimoPaso ? 'Todo listo para completar la matrícula' : 'Datos obligatorios completos';
    return this.pasoActual <= 1 ? 'Completa los datos obligatorios (*)' : 'Aún faltan datos obligatorios en los dos primeros pasos';
  }

  private centrarPasoActivo() {
    if (typeof document === 'undefined') return;
    setTimeout(() => {
      document.getElementById(`paso-btn-${this.pasoActual}`)
        ?.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
    }, 40);
  }

  cargarParalelos() {
    if (!this.form.id_curso) return;
    this.estudiantesService.obtenerParalelosPorCurso(this.form.id_curso).subscribe({
      next: (paralelos) => { this.paralelos = paralelos; },
      error: (err) => console.error('Error al cargar paralelos:', err),
    });
  }

  onCursoChange(idCurso: number) {
    if (this.form.id_curso === idCurso) return;
    this.form.id_curso = idCurso;
    this.form.id_paralelo = 0;
    this.cargarParalelos();
  }

  onParaleloChange(idParalelo: number) {
    this.form.id_paralelo = idParalelo;
  }

  get esUltimoPaso(): boolean {
    return this.pasoActual === this.pasos.length - 1;
  }

  get puedeGuardarYa(): boolean {
    return !this.errorDe('nombres') &&
      !this.errorDe('apellidos') &&
      !this.errorDe('cedula') &&
      !this.errorDe('fecha_nacimiento') &&
      !!this.form.genero &&
      !!this.form.id_curso &&
      !!this.form.id_paralelo;
  }

  private validarPaso(paso: number): { [key: string]: string } {
    const errores: { [key: string]: string } = {};
    for (const campo of this.camposPorPaso[paso] ?? []) {
      const error = this.errorDe(campo);
      if (error) errores[campo] = error;
    }
    return errores;
  }

  private readonly camposPorPaso: { [paso: number]: string[] } = {
    0: ['nombres', 'apellidos', 'cedula', 'fecha_nacimiento', 'genero', 'nacionalidad', 'correo', 'telefono', 'telefono_convencional'],
    1: ['id_curso', 'id_paralelo'],
    2: ['padre_nombre', 'padre_documento', 'padre_telefono', 'padre_convencional', 'padre_trabajo', 'padre_correo', 'padre_edad'],
    3: ['madre_nombre', 'madre_documento', 'madre_telefono', 'madre_convencional', 'madre_trabajo', 'madre_correo', 'madre_edad'],
    4: ['representante_nombre', 'representante_documento', 'representante_telefono', 'representante_convencional', 'representante_trabajo', 'representante_correo', 'representante_fecha'],
    5: ['porcentaje_discapacidad'],
    6: ['autorizacion_responsable_nombre', 'autorizacion_fecha'],
  };
  private readonly PASOS_CON_REGLAS = [0, 1, 2, 3, 4, 5, 6];

  private errorFijo(valor: string | null | undefined, etiqueta: string): string | null {
    const v = String(valor ?? '').replace(/[\s()-]/g, '');
    if (!v) return null;
    if (/^\d{7}$/.test(v)) return null;
    const error = validarTelefono(v);
    return error ? `${etiqueta}: ${error}` : null;
  }

  private errorDe(campo: string): string | null {
    const f = this.form;
    switch (campo) {
      case 'nombres': return validarNombre(f.nombres, 'Los nombres', true);
      case 'apellidos': return validarNombre(f.apellidos, 'Los apellidos', true);
      case 'cedula': {
        if (this.esEdicion) return null;
        const tipo = f.tipo_documento || 'Cédula';
        return validarDocumento(tipo, normalizarDocumento(f.cedula, tipo));
      }
      case 'fecha_nacimiento': return validarFechaNacimientoEstudiante(f.fecha_nacimiento);
      case 'genero': return f.genero ? null : 'Selecciona el sexo';
      case 'nacionalidad':
        return limpiarEspacios(f.nacionalidad) === '' ? null : validarNombre(f.nacionalidad, 'La nacionalidad');
      case 'correo': return f.correo ? validarCorreo(f.correo) : null;
      case 'telefono': return validarTelefono(f.telefono);
      case 'telefono_convencional': return this.errorFijo(f.telefono_convencional, 'Teléfono convencional');
      case 'id_curso': return f.id_curso ? null : 'Selecciona un curso';
      case 'id_paralelo': return f.id_paralelo ? null : 'Selecciona un paralelo';
      case 'porcentaje_discapacidad': {
        const v = f.porcentaje_discapacidad as any;
        if (v === null || v === undefined || v === '') return null;
        const n = Number(v);
        return Number.isInteger(n) && n >= 0 && n <= 100 ? null : 'El porcentaje debe ser un número entero entre 0 y 100';
      }
      case 'autorizacion_responsable_nombre':
        return validarNombreOpcional(f.autorizacion_responsable_nombre, 'El nombre del responsable');
      case 'autorizacion_fecha':
        return validarFechaCampo(f.autorizacion_fecha, 'Fecha de la autorización', { noFutura: true, desde: '2000-01-01' });
    }

    const rep = campo.match(/^(padre|madre|representante)_(nombre|documento|telefono|convencional|trabajo|correo|edad|fecha)$/);
    if (rep) {
      const tipo = rep[1] as TipoPersona;
      const r = this[tipo];
      const de = { padre: 'del padre', madre: 'de la madre', representante: 'del representante' }[tipo];
      switch (rep[2]) {
        case 'nombre': return validarNombreOpcional(r.nombre_completo, `El nombre ${de}`);
        case 'documento': return validarDocumentoRepresentante(r.documento_identidad);
        case 'telefono': {
          const errorTel = validarTelefono(r.telefono);
          return errorTel ? `Teléfono ${de}: ${errorTel}` : null;
        }
        case 'convencional': return this.errorFijo(r.telefono_convencional, `Teléfono convencional ${de}`);
        case 'trabajo': return this.errorFijo(r.telefono_trabajo, `Teléfono del trabajo ${de}`);
        case 'correo': return r.correo ? validarCorreo(r.correo) : null;
        case 'fecha': return validarFechaCampo(r.fecha_nacimiento, `Fecha de nacimiento ${de}`, { noFutura: true, desde: '1920-01-01' });
        case 'edad': {
          const v = r.edad as any;
          if (v === null || v === undefined || v === '') return null;
          const n = Number(v);
          return Number.isInteger(n) && n >= 0 && n <= 120 ? null : `La edad ${de} debe estar entre 0 y 120`;
        }
      }
    }
    return null;
  }

  validarCampo(campo: string) {
    const error = this.errorDe(campo);
    if (error) this.errores[campo] = error;
    else delete this.errores[campo];
  }

  limpiarError(campo: string) {
    if (this.errores[campo]) this.validarCampo(campo);
  }

  readonly filtroNombre = (v: string) => filtrarNombre(v);
  readonly filtroTelefono = (v: string) => filtrarTelefono(v);
  readonly filtroDocRepresentante = (v: string) => filtrarDocumentoRepresentante(v);
  readonly filtroCedula = (v: string) => filtrarDocumento(v, this.form.tipo_documento || 'Cédula');

  readonly minNacimiento = fechaISOHaceAnios(30);
  readonly maxNacimiento = fechaISOHoy();

  filtrarEn(ev: Event, filtro: (v: string) => string): string {
    const input = ev.target as { value?: string | null };
    const filtrado = filtro(String(input.value ?? ''));
    if (input.value !== filtrado) input.value = filtrado;
    return filtrado;
  }

  cambiarTipoDocumento(tipo: 'Cédula' | 'Pasaporte') {
    if (this.form.tipo_documento === tipo) return;
    this.form.tipo_documento = tipo;
    this.form.cedula = '';
    delete this.errores['cedula'];
  }

  validarPasoActual(): boolean {
    this.errores = this.validarPaso(this.pasoActual);
    return Object.keys(this.errores).length === 0;
  }

  private validarDatosObligatorios(): boolean {
    this.errores = this.PASOS_CON_REGLAS.reduce(
      (acc, paso) => ({ ...acc, ...this.validarPaso(paso) }),
      {} as { [key: string]: string }
    );
    return Object.keys(this.errores).length === 0;
  }

  siguiente() {
    if (!this.validarPasoActual()) return;
    if (!this.esUltimoPaso) this.pasoActual++;
    this.centrarPasoActivo();
  }

  anterior() {
    this.errores = {};
    if (this.pasoActual > 0) this.pasoActual--;
    this.centrarPasoActivo();
  }

  irAlPaso(indice: number) {
    if (indice <= this.pasoActual || (this.form.id_curso && this.form.id_paralelo)) {
      this.pasoActual = indice;
      this.centrarPasoActivo();
    }
  }

  private obtenerPosicion(evento: MouseEvent | TouchEvent, canvas: HTMLCanvasElement) {
    const rect = canvas.getBoundingClientRect();
    const punto = 'touches' in evento ? evento.touches[0] : evento;
    const escalaX = canvas.width / rect.width;
    const escalaY = canvas.height / rect.height;
    return {
      x: (punto.clientX - rect.left) * escalaX,
      y: (punto.clientY - rect.top) * escalaY
    };
  }

  iniciarDibujo(evento: MouseEvent | TouchEvent) {
    evento.preventDefault();
    this.dibujando = true;
    this.ultimoPunto = this.obtenerPosicion(evento, this.lienzoFirmaRef.nativeElement);
  }

  dibujar(evento: MouseEvent | TouchEvent) {
    if (!this.dibujando) return;
    evento.preventDefault();

    const canvas = this.lienzoFirmaRef.nativeElement;
    const ctx = canvas.getContext('2d');
    if (!ctx || !this.ultimoPunto) return;

    const puntoActual = this.obtenerPosicion(evento, canvas);

    ctx.strokeStyle = '#0B132B';
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(this.ultimoPunto.x, this.ultimoPunto.y);
    const puntoMedioX = (this.ultimoPunto.x + puntoActual.x) / 2;
    const puntoMedioY = (this.ultimoPunto.y + puntoActual.y) / 2;
    ctx.quadraticCurveTo(this.ultimoPunto.x, this.ultimoPunto.y, puntoMedioX, puntoMedioY);
    ctx.stroke();

    this.ultimoPunto = puntoActual;
    this.firmaVacia = false;
  }

  terminarDibujo() {
    this.dibujando = false;
    this.ultimoPunto = null;
  }

  limpiarFirma() {
    const canvas = this.lienzoFirmaRef?.nativeElement;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    ctx?.clearRect(0, 0, canvas.width, canvas.height);
    this.firmaVacia = true;
    this.form.autorizacion_firma_base64 = '';
  }

  private generarImagenFirmaEscrita(): string {
    const canvas = document.createElement('canvas');
    canvas.width = 600;
    canvas.height = 200;
    const ctx = canvas.getContext('2d');
    if (!ctx) return '';

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#0B132B';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    let tamano = 58;
    ctx.font = `${tamano}px 'Brush Script MT', 'Segoe Script', cursive`;
    while (ctx.measureText(this.nombreFirmaEscrita.trim()).width > canvas.width - 40 && tamano > 24) {
      tamano -= 2;
      ctx.font = `${tamano}px 'Brush Script MT', 'Segoe Script', cursive`;
    }

    ctx.fillText(this.nombreFirmaEscrita.trim(), canvas.width / 2, canvas.height / 2);
    return canvas.toDataURL('image/png');
  }

  private capturarFirma() {
    if (this.modoFirma === 'escribir') {
      if (this.nombreFirmaEscrita.trim()) {
        this.form.autorizacion_firma_base64 = this.generarImagenFirmaEscrita();
      }
      return;
    }

    const canvas = this.lienzoFirmaRef?.nativeElement;
    if (canvas && !this.firmaVacia) {
      this.form.autorizacion_firma_base64 = canvas.toDataURL('image/png');
    }
  }

  guardar() {
    if (this.bloqueado) return;

    if (!this.validarDatosObligatorios()) {
      const pasoConError = this.PASOS_CON_REGLAS.find(
        paso => (this.camposPorPaso[paso] ?? []).some(campo => this.errores[campo])
      );
      if (pasoConError !== undefined) this.pasoActual = pasoConError;
      return;
    }

    this.capturarFirma();

    const representantes: Representante[] = [];
    if (this.padre.nombre_completo?.trim()) representantes.push(this.padre);
    if (this.madre.nombre_completo?.trim()) representantes.push(this.madre);
    if (this.representante.nombre_completo?.trim()) representantes.push(this.representante);

    const { id_estudiante, nombre_curso, nombre_paralelo, repitencia_previa, id_anio_lectivo_actualizacion, fecha_actualizacion, ...editable } = this.form as any;
    if (editable.porcentaje_discapacidad === '') editable.porcentaje_discapacidad = null;
    const payload: Estudiante = { ...editable, representantes };

    this.cargando = true;

    const operacion = this.esEdicion
      ? this.estudiantesService.actualizarEstudiante(this.estudiante!.id_estudiante!, payload)
      : this.estudiantesService.crearEstudiante(payload);

    operacion.subscribe({
      next: () => {
        this.cargando = false;
        this.modalCtrl.dismiss({ guardado: true });
      },
      error: (err) => {
        this.cargando = false;
        const lista = err.error?.errores;
        const faltantes = err.error?.faltantes;
        let errorMsg = err.error?.message || 'Error al guardar la matrícula';
        if (Array.isArray(lista) && lista.length > 0) errorMsg = lista.join(' · ');
        else if (Array.isArray(faltantes) && faltantes.length > 0) errorMsg = `${errorMsg}: ${faltantes.join(', ')}`;
        this.errores['general'] = errorMsg;
      }
    });
  }

  cerrar() {
    this.modalCtrl.dismiss();
  }

  tieneError(campo: string): boolean {
    return !!this.errores[campo];
  }

  obtenerError(campo: string): string {
    return this.errores[campo] || '';
  }

  seleccionarGenero(valor: Genero) { this.form.genero = valor; }
}