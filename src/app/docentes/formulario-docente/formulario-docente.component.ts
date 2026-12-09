import { Component, Input, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import {
  IonButton,
  IonContent,
  IonInput,
  IonSelect,
  IonSelectOption,
  IonSpinner,
  IonIcon,
  ModalController,
  AlertController,
  ToastController
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import {
  addOutline,
  closeOutline,
  openOutline,
  personOutline,
  idCardOutline,
  schoolOutline,
  mailOutline,
  checkmarkOutline,
  maleOutline,
  femaleOutline,
  alertCircleOutline,
  informationCircleOutline,
  shieldCheckmarkOutline,
  shieldOutline
} from 'ionicons/icons';
import { forkJoin, of } from 'rxjs';
import { DocentesService, Docente } from '../../servicios/docentes';
import { CatalogosService, CatalogoItem } from '../../servicios/catalogos';
import {
  TIPOS_DOCUMENTO,
  fechaISOHaceAnios,
  fechaISOHoy,
  filtrarNombre,
  filtrarDocumento,
  filtrarTelefono,
  filtrarRegistroSenescyt,
  validarRegistroSenescyt,
  limpiarEspacios,
  normalizarDocumento,
  validarNombre,
  validarCorreo,
  validarDocumento,
  validarFechaNacimiento,
  validarFechaIngreso,
  validarTelefono
} from '../../utils/validaciones';

type CampoTexto = 'nombre' | 'apellido';
type TipoCatalogo = 'titulo' | 'especialidad' | 'contrato';

@Component({
  selector: 'app-formulario-docente',
  templateUrl: './formulario-docente.component.html',
  styleUrls: ['./formulario-docente.component.scss'],
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    IonButton,
    IonContent,
    IonInput,
    IonSelect,
    IonSelectOption,
    IonSpinner,
    IonIcon
  ]
})
export class FormularioDocenteComponent implements OnInit {

  @Input() docente: Docente | null = null;
  @Input() alCambiarVerificacion?: () => void;

  readonly urlConsultaSenescyt = 'https://titulos-edusuperior.minedec.gob.ec/consulta-titulos-web/faces/vista/consulta/consulta.xhtml';

  readonly tiposDocumento = TIPOS_DOCUMENTO;
  readonly generos = ['Masculino', 'Femenino'];
  tiposContrato: CatalogoItem[] = [];

  readonly maxNacimiento = fechaISOHaceAnios(18);
  readonly minNacimiento = fechaISOHaceAnios(80);
  readonly hoy = fechaISOHoy();

  form: Docente = this.formularioVacio();

  titulos: CatalogoItem[] = [];
  especialidades: CatalogoItem[] = [];

  errores: { [key: string]: string } = {};
  cargando = false;
  cargandoDatos = true;
  esEdicion = false;

  verificado = false;
  verificadoPor: string | null = null;
  verificadoEn: string | null = null;
  verificando = false;
  private clave = { registro: '', cedula: '', tipo: '', titulo: null as number | null, nombre: '', apellido: '' };

  constructor(
    private docentesService: DocentesService,
    private catalogosService: CatalogosService,
    private modalCtrl: ModalController,
    private alertCtrl: AlertController,
    private toastCtrl: ToastController
  ) {
    addIcons({
      'add-outline': addOutline,
      'close-outline': closeOutline,
      'open-outline': openOutline,
      'shield-checkmark-outline': shieldCheckmarkOutline,
      'shield-outline': shieldOutline,
      'person-outline': personOutline,
      'id-card-outline': idCardOutline,
      'school-outline': schoolOutline,
      'mail-outline': mailOutline,
      'checkmark-outline': checkmarkOutline,
      'male-outline': maleOutline,
      'female-outline': femaleOutline,
      'alert-circle-outline': alertCircleOutline,
      'information-circle-outline': informationCircleOutline
    });
  }

  ngOnInit() {
    this.esEdicion = !!this.docente?.id_docente;

    forkJoin({
      titulos: this.catalogosService.listarTitulos(),
      especialidades: this.catalogosService.listarEspecialidades(),
      tiposContrato: this.catalogosService.listarTiposContrato(),
      ficha: this.esEdicion ? this.docentesService.obtenerDocente(this.docente!.id_docente!) : of(null)
    }).subscribe({
      next: ({ titulos, especialidades, tiposContrato, ficha }) => {
        this.titulos = titulos;
        this.especialidades = especialidades;
        this.tiposContrato = tiposContrato;
        if (ficha) {
          this.asegurarOpcion(this.titulos, ficha.id_titulo, ficha.titulo);
          this.asegurarOpcion(this.especialidades, ficha.id_especialidad, ficha.especialidad);
          this.asegurarOpcion(this.tiposContrato, ficha.id_tipo_contrato, ficha.tipo_contrato);
          this.form = {
            ...this.formularioVacio(),
            ...ficha,
            tipo_documento: ficha.tipo_documento || 'Cédula',
            cedula: ficha.cedula ?? '',
            genero: ficha.genero ?? '',
            telefono: ficha.telefono ?? '',
            direccion: ficha.direccion ?? '',
            registro_senescyt: ficha.registro_senescyt ?? '',
            id_tipo_contrato: ficha.id_tipo_contrato ?? null,
            fecha_nacimiento: ficha.fecha_nacimiento ?? '',
            fecha_ingreso: ficha.fecha_ingreso ?? ''
          };
          this.verificado = !!ficha.titulo_verificado;
          this.verificadoPor = ficha.titulo_verificado_por ?? null;
          this.verificadoEn = ficha.titulo_verificado_en ?? null;
          this.clave = {
            registro: this.form.registro_senescyt ?? '',
            cedula: this.form.cedula ?? '',
            tipo: this.form.tipo_documento ?? '',
            titulo: this.form.id_titulo ?? null,
            nombre: this.form.nombre ?? '',
            apellido: this.form.apellido ?? ''
          };
        }
        this.cargandoDatos = false;
      },
      error: (err) => {
        this.cargandoDatos = false;
        this.errores['general'] = err.error?.message || 'No se pudo cargar la información del formulario';
      }
    });
  }

  private asegurarOpcion(lista: CatalogoItem[], id: number | null | undefined, nombre: string | null | undefined) {
    if (!id || lista.some(x => x.id === id)) return;
    lista.push({ id, nombre: `${nombre ?? 'Opción'} (desactivado)` });
    lista.sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
  }

  private formularioVacio(): Docente {
    return {
      nombre: '',
      apellido: '',
      correo: '',
      tipo_documento: 'Cédula',
      cedula: '',
      fecha_nacimiento: '',
      genero: '',
      telefono: '',
      direccion: '',
      id_titulo: null,
      id_especialidad: null,
      registro_senescyt: '',
      id_tipo_contrato: null,
      fecha_ingreso: ''
    };
  }

  readonly pasos: { clave: 'personal' | 'profesional' | 'cuenta'; etiqueta: string; descripcion: string; campos: string[] }[] = [
    { clave: 'personal', etiqueta: 'Datos personales', descripcion: 'Identificación y contacto',
      campos: ['nombre', 'apellido', 'cedula', 'fecha_nacimiento', 'genero'] },
    { clave: 'profesional', etiqueta: 'Datos profesionales', descripcion: 'Título, especialidad y contratación',
      campos: ['id_titulo', 'id_especialidad'] },
    { clave: 'cuenta', etiqueta: 'Cuenta de acceso', descripcion: 'Correo y contraseña temporal',
      campos: ['correo'] }
  ];

  get nombreCompleto(): string {
    return limpiarEspacios(`${this.form.nombre ?? ''} ${this.form.apellido ?? ''}`);
  }

  get iniciales(): string {
    const n = limpiarEspacios(this.form.nombre).charAt(0);
    const a = limpiarEspacios(this.form.apellido).charAt(0);
    return `${n}${a}`.toLocaleUpperCase('es');
  }

  get resumenProfesional(): string {
    const titulo = this.titulos.find(t => t.id === this.form.id_titulo)?.nombre;
    const especialidad = this.especialidades.find(e => e.id === this.form.id_especialidad)?.nombre;
    return [titulo, especialidad].filter(Boolean).join(' · ');
  }

  private get camposRequeridos(): string[] {
    return this.pasos.reduce((todos, paso) => todos.concat(paso.campos), [] as string[]);
  }

  get camposFaltantes(): number {
    return this.camposRequeridos.filter(c => this.errorDe(c) !== null).length;
  }

  get progreso(): number {
    const total = this.camposRequeridos.length;
    return Math.round(((total - this.camposFaltantes) / total) * 100);
  }

  seccionCompleta(clave: string): boolean {
    const paso = this.pasos.find(p => p.clave === clave);
    return !!paso && paso.campos.every(c => this.errorDe(c) === null);
  }

  elegirGenero(genero: 'Masculino' | 'Femenino') {
    this.form.genero = genero;
    this.validarCampo('genero');
  }

  elegirTipoDocumento(tipo: 'Cédula' | 'Pasaporte') {
    if (this.form.tipo_documento === tipo) return;
    this.form.tipo_documento = tipo;
    this.alCambiarTipoDocumento();
  }

  irASeccion(clave: string) {
    document.getElementById(`seccion-${clave}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  private aplicarFiltro(ev: Event, filtro: (v: string) => string): string {
    const input = ev.target as { value?: string | null };
    const filtrado = filtro(String(input.value ?? ''));
    if (input.value !== filtrado) input.value = filtrado;
    return filtrado;
  }

  alEscribirNombre(campo: CampoTexto, ev: Event) {
    this.form[campo] = this.aplicarFiltro(ev, filtrarNombre);
    if (this.errores[campo]) this.validarCampo(campo);
  }

  alEscribirDocumento(ev: Event) {
    const tipo = this.form.tipo_documento || 'Cédula';
    this.form.cedula = this.aplicarFiltro(ev, v => filtrarDocumento(v, tipo));
    if (this.errores['cedula']) this.validarCampo('cedula');
  }

  alCambiarTipoDocumento() {
    this.form.cedula = '';
    delete this.errores['cedula'];
  }

  alEscribirTelefono(ev: Event) {
    this.form.telefono = this.aplicarFiltro(ev, filtrarTelefono);
    if (this.errores['telefono']) this.validarCampo('telefono');
  }

  alEscribirSenescyt(ev: Event) {
    this.form.registro_senescyt = this.aplicarFiltro(ev, filtrarRegistroSenescyt);
    if (this.errores['registro_senescyt']) this.validarCampo('registro_senescyt');
  }

  private errorDe(campo: string): string | null {
    const f = this.form;
    switch (campo) {
      case 'nombre': return validarNombre(f.nombre, 'El nombre');
      case 'apellido': return validarNombre(f.apellido, 'El apellido');
      case 'correo': return validarCorreo(f.correo);
      case 'cedula': {
        const tipo = f.tipo_documento || 'Cédula';
        return validarDocumento(tipo, normalizarDocumento(f.cedula, tipo));
      }
      case 'fecha_nacimiento': return validarFechaNacimiento(f.fecha_nacimiento);
      case 'genero': return f.genero ? null : 'Selecciona el género';
      case 'telefono': return validarTelefono(f.telefono);
      case 'direccion': return limpiarEspacios(f.direccion).length > 255 ? 'La dirección no puede superar los 255 caracteres' : null;
      case 'id_titulo': return f.id_titulo ? null : 'Selecciona el título académico';
      case 'id_especialidad': return f.id_especialidad ? null : 'Selecciona la especialidad';
      case 'registro_senescyt':
        return validarRegistroSenescyt(f.registro_senescyt);
      case 'fecha_ingreso': return validarFechaIngreso(f.fecha_ingreso);
      default: return null;
    }
  }

  validarCampo(campo: string) {
    const error = this.errorDe(campo);
    if (error) this.errores[campo] = error;
    else delete this.errores[campo];
  }

  validarFormulario(): boolean {
    const general = this.errores['general'];
    this.errores = {};

    const campos = [
      'nombre', 'apellido', 'cedula', 'fecha_nacimiento', 'genero', 'telefono', 'direccion',
      'id_titulo', 'id_especialidad', 'registro_senescyt', 'fecha_ingreso', 'correo'
    ];
    for (const campo of campos) this.validarCampo(campo);

    if (general && Object.keys(this.errores).length === 0) this.errores['general'] = general;
    return Object.keys(this.errores).length === 0;
  }

  private readonly opciones: Record<TipoCatalogo, {
    cabecera: string; ejemplo: string; maximo: number; agregada: string;
    crear: (nombre: string) => ReturnType<CatalogosService['crearTitulo']>;
  }> = {
    titulo: {
      cabecera: 'Nuevo título académico', ejemplo: 'Licenciado/a en Turismo', maximo: 150, agregada: 'Título agregado a la lista',
      crear: (n) => this.catalogosService.crearTitulo(n)
    },
    especialidad: {
      cabecera: 'Nueva especialidad', ejemplo: 'Robótica', maximo: 100, agregada: 'Especialidad agregada a la lista',
      crear: (n) => this.catalogosService.crearEspecialidad(n)
    },
    contrato: {
      cabecera: 'Nuevo tipo de contratación', ejemplo: 'Contrato por horas', maximo: 40, agregada: 'Tipo de contratación agregado a la lista',
      crear: (n) => this.catalogosService.crearTipoContrato(n)
    }
  };

  async agregarOpcion(tipo: TipoCatalogo) {
    const cfg = this.opciones[tipo];
    const alert = await this.alertCtrl.create({
      header: cfg.cabecera,
      message: 'Se agregará a la lista para poder elegirla también en los próximos registros.',
      inputs: [{
        name: 'nombre',
        type: 'text',
        placeholder: `Ej: ${cfg.ejemplo}`,
        attributes: { maxlength: cfg.maximo }
      }],
      buttons: [
        { text: 'Cancelar', role: 'cancel' },
        {
          text: 'Agregar',
          handler: (datos) => {
            this.guardarOpcion(tipo, String(datos?.nombre ?? ''));
            return true;
          }
        }
      ]
    });
    await alert.present();
  }

  private guardarOpcion(tipo: TipoCatalogo, nombre: string) {
    const cfg = this.opciones[tipo];
    cfg.crear(nombre).subscribe({
      next: (item) => {
        this.insertarYSeleccionar(tipo, item);
        this.mostrarMensaje(cfg.agregada, 'success');
      },
      error: (err) => {
        if (err.status === 409 && err.error?.existente) {
          if (err.error.existente.activo !== false) this.insertarYSeleccionar(tipo, err.error.existente);
          this.mostrarMensaje(err.error.message, 'medium');
          return;
        }
        this.mostrarMensaje(err.error?.message || 'No se pudo agregar la opción', 'danger');
      }
    });
  }

  private insertarYSeleccionar(tipo: TipoCatalogo, item: CatalogoItem) {
    const lista = tipo === 'titulo' ? this.titulos : tipo === 'especialidad' ? this.especialidades : this.tiposContrato;
    if (!lista.some(x => x.id === item.id)) {
      lista.push({ id: item.id, nombre: item.nombre });
      lista.sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
    }
    if (tipo === 'titulo') {
      this.form.id_titulo = item.id;
      this.validarCampo('id_titulo');
    } else if (tipo === 'especialidad') {
      this.form.id_especialidad = item.id;
      this.validarCampo('id_especialidad');
    } else {
      this.form.id_tipo_contrato = item.id;
    }
  }

  private async mostrarMensaje(mensaje: string, color: 'success' | 'medium' | 'danger', duracion = 3000) {
    const toast = await this.toastCtrl.create({ message: mensaje, duration: duracion, color, position: 'bottom' });
    await toast.present();
  }

  abrirConsultaSenescyt() {
    window.open(this.urlConsultaSenescyt, '_blank', 'noopener');
  }

  guardar() {
    if (!this.validarFormulario()) {
      return;
    }

    this.cargando = true;

    const operacion = this.esEdicion
      ? this.docentesService.actualizarDocente(this.docente!.id_docente!, this.form)
      : this.docentesService.crearDocente(this.form);

    operacion.subscribe({
      next: (respuesta) => {
        this.cargando = false;
        if (respuesta?.verificacion_restablecida) {
        }
        if (!this.esEdicion && respuesta?.emailSent === true) {
        }
        if (respuesta?.acceso_reenviado && respuesta?.emailSent !== false) {
        }
        this.modalCtrl.dismiss({
          guardado: true,
          emailSent: respuesta?.emailSent
        });
      },
      error: (err) => {
        this.cargando = false;
        const delServidor = err.error?.errores;
        if (delServidor && typeof delServidor === 'object') {
          this.errores = { ...delServidor };
        } else {
          this.errores = { general: err.error?.message || 'Error al guardar' };
        }
      }
    });
  }

  get cambiosSinGuardar(): boolean {
    const f = this.form;
    return (f.registro_senescyt ?? '') !== this.clave.registro ||
      (f.cedula ?? '') !== this.clave.cedula ||
      (f.tipo_documento ?? '') !== this.clave.tipo ||
      (f.id_titulo ?? null) !== this.clave.titulo ||
      (f.nombre ?? '') !== this.clave.nombre ||
      (f.apellido ?? '') !== this.clave.apellido;
  }

  get puedeMarcarVerificado(): boolean {
    return this.esEdicion && !this.verificado && !this.verificando && this.motivoNoVerificable === '';
  }

  get motivoNoVerificable(): string {
    if (this.cambiosSinGuardar) return 'Guarda primero los cambios (cédula, número de registro, título o nombre) para verificar lo que quedó guardado.';
    if (!this.form.cedula) return 'Falta la cédula del docente.';
    if (!this.form.registro_senescyt) return 'Falta el número de registro SENESCYT.';
    if (validarRegistroSenescyt(this.form.registro_senescyt)) return 'El número de registro tiene un formato inválido.';
    return '';
  }

  marcarVerificado() {
    if (!this.puedeMarcarVerificado || !this.docente?.id_docente) return;
    this.verificando = true;
    this.docentesService.verificarTitulo(this.docente.id_docente).subscribe({
      next: (r) => {
        this.verificado = r.titulo_verificado;
        this.verificadoPor = r.titulo_verificado_por;
        this.verificadoEn = r.titulo_verificado_en;
        this.verificando = false;
        this.alCambiarVerificacion?.();
        this.mostrarMensaje('Título marcado como verificado', 'success');
      },
      error: (err) => {
        this.verificando = false;
        this.mostrarMensaje(err.error?.message || 'No se pudo marcar el título como verificado', 'danger');
      }
    });
  }

  quitarVerificacion() {
    if (!this.docente?.id_docente || this.verificando) return;
    this.verificando = true;
    this.docentesService.quitarVerificacionTitulo(this.docente.id_docente).subscribe({
      next: (r) => {
        this.verificado = r.titulo_verificado;
        this.verificadoPor = r.titulo_verificado_por;
        this.verificadoEn = r.titulo_verificado_en;
        this.verificando = false;
        this.alCambiarVerificacion?.();
        this.mostrarMensaje('Se quitó la verificación del título', 'medium');
      },
      error: (err) => {
        this.verificando = false;
        this.mostrarMensaje(err.error?.message || 'No se pudo quitar la verificación', 'danger');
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

}