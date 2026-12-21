
export const REGEX_NOMBRE = /^\p{L}+(?:[ '’-]\p{L}+)*$/u;
export const REGEX_CORREO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const TIPOS_DOCUMENTO = ['Cédula', 'Pasaporte'] as const;
export type TipoDocumento = typeof TIPOS_DOCUMENTO[number];

export const limpiarEspacios = (valor: string | null | undefined): string =>
  String(valor ?? '').replace(/\s+/g, ' ').trim();

export const filtrarNombre = (valor: string): string =>
  valor.replace(/[^\p{L} '’-]/gu, '').replace(/^[ '’-]+/, '').replace(/ {2,}/g, ' ').slice(0, 60);

export const filtrarDocumento = (valor: string, tipo: string): string =>
  tipo === 'Pasaporte'
    ? valor.replace(/[^A-Za-z0-9]/g, '').toUpperCase().slice(0, 15)
    : valor.replace(/\D/g, '').slice(0, 10);

export const filtrarTelefono = (valor: string): string =>
  valor.replace(/[^\d+ ]/g, '').slice(0, 16);

export const filtrarRegistroSenescyt = (valor: string): string =>
  valor.replace(/[^0-9-]/g, '').replace(/-{2,}/g, '-').slice(0, 17);

export const REGEX_REGISTRO_SENESCYT = /^\d{4}-(\d{4}-\d{7}|\d{2}-\d{6})$/;

export const validarRegistroSenescyt = (valor: string | null | undefined): string | null => {
  const v = (valor ?? '').trim();
  if (!v) return null;
  return REGEX_REGISTRO_SENESCYT.test(v)
    ? null
    : 'Número de registro inválido. Formato: 1005-2012-1234567 (4-4-7 dígitos) o 1005-12-123456 (4-2-6 dígitos)';
};
export const validarNombre = (valor: string | null | undefined, etiqueta = 'El nombre', plural = false): string | null => {
  const texto = limpiarEspacios(valor);
  const v = (singular: string, pl: string) => (plural ? pl : singular);
  if (!texto) return `${etiqueta} ${v('es requerido', 'son requeridos')}`;
  if (texto.length < 2) return `${etiqueta} ${v('debe', 'deben')} tener al menos 2 letras`;
  if (texto.length > 60) return `${etiqueta} ${v('no puede', 'no pueden')} superar los 60 caracteres`;
  if (!REGEX_NOMBRE.test(texto)) return `${etiqueta} ${v('solo puede', 'solo pueden')} contener letras (sin números ni símbolos)`;
  return null;
};

export const validarNombreOpcional = (valor: string | null | undefined, etiqueta: string, plural = false): string | null =>
  limpiarEspacios(valor) === '' ? null : validarNombre(valor, etiqueta, plural);

export const validarCorreo = (valor: string | null | undefined): string | null => {
  const correo = String(valor ?? '').trim().toLowerCase();
  if (!correo) return 'El correo es requerido';
  if (correo.length > 150) return 'El correo no puede superar los 150 caracteres';
  if (!REGEX_CORREO.test(correo)) return 'El correo no tiene un formato válido';
  return null;
};

export const validarCedulaEcuatoriana = (cedula: string): boolean => {
  if (!/^\d{10}$/.test(cedula)) return false;

  const provincia = Number(cedula.slice(0, 2));
  if (!((provincia >= 1 && provincia <= 24) || provincia === 30)) return false;
  if (Number(cedula[2]) >= 6) return false;

  const coeficientes = [2, 1, 2, 1, 2, 1, 2, 1, 2];
  let suma = 0;
  for (let i = 0; i < 9; i++) {
    let producto = Number(cedula[i]) * coeficientes[i];
    if (producto > 9) producto -= 9;
    suma += producto;
  }
  return (10 - (suma % 10)) % 10 === Number(cedula[9]);
};

export const normalizarDocumento = (valor: string | null | undefined, tipo: string): string => {
  const texto = String(valor ?? '').replace(/[\s-]/g, '');
  return tipo === 'Pasaporte' ? texto.toUpperCase() : texto;
};

export const validarDocumento = (tipo: string, numero: string): string | null => {
  if (!numero) return tipo === 'Pasaporte' ? 'El pasaporte es requerido' : 'La cédula es requerida';
  if (tipo === 'Pasaporte') {
    return /^[A-Z0-9]{5,15}$/.test(numero) ? null : 'El pasaporte debe tener entre 5 y 15 letras o números';
  }
  if (!/^\d{10}$/.test(numero)) return 'La cédula debe tener exactamente 10 dígitos';
  if (!validarCedulaEcuatoriana(numero)) return 'La cédula ingresada no es válida';
  return null;
};

export const validarTelefono = (valor: string | null | undefined): string | null => {
  const tel = String(valor ?? '').replace(/[\s()-]/g, '');
  if (!tel) return null;
  return /^(09\d{8}|0[2-7]\d{7}|\+\d{7,15})$/.test(tel)
    ? null
    : 'Teléfono inválido (celular: 09XXXXXXXX, convencional: 0X XXXXXXX)';
};

export const fechaISOLocal = (f: Date): string => {
  const mm = String(f.getMonth() + 1).padStart(2, '0');
  const dd = String(f.getDate()).padStart(2, '0');
  return `${f.getFullYear()}-${mm}-${dd}`;
};

export const fechaISOHoy = (): string => fechaISOLocal(new Date());

export const fechaISOHaceAnios = (anios: number): string => {
  const f = new Date();
  f.setFullYear(f.getFullYear() - anios);
  return fechaISOLocal(f);
};

const edadEnAnios = (fechaISO: string): number => {
  const [a, m, d] = fechaISO.split('-').map(Number);
  const hoy = new Date();
  let edad = hoy.getFullYear() - a;
  if (hoy.getMonth() + 1 < m || (hoy.getMonth() + 1 === m && hoy.getDate() < d)) edad--;
  return edad;
};

/**
 * Fecha real del calendario en formato AAAA-MM-DD. Rechaza días que no existen (30/02, 31/04)
 * y años fuera de 1900-2100, que suelen ser errores de tipeo.
 */
export const esFechaReal = (valor: string | null | undefined): boolean => {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(valor ?? ''));
  if (!m) return false;
  const [anio, mes, dia] = m.slice(1).map(Number);
  if (anio < 1900 || anio > 2100 || mes < 1 || mes > 12 || dia < 1) return false;
  const bisiesto = (anio % 4 === 0 && anio % 100 !== 0) || anio % 400 === 0;
  return dia <= [31, bisiesto ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][mes - 1];
};

/**
 * Revisa una fecha opcional de un formulario. Devuelve el mensaje de error o null.
 * Un campo type="date" con una fecha imposible queda vacío: por eso `requerida` avisa también ese caso.
 */
export const validarFechaCampo = (
  valor: string | null | undefined,
  etiqueta: string,
  opciones: { requerida?: boolean; noFutura?: boolean; noPasada?: boolean; desde?: string } = {}
): string | null => {
  const f = soloFecha(valor);
  if (!f) return opciones.requerida ? `${etiqueta}: elige una fecha válida del calendario` : null;
  if (!esFechaReal(f)) return `${etiqueta}: la fecha no es válida`;
  const hoy = fechaISOHoy();
  if (opciones.noFutura && f > hoy) return `${etiqueta}: no puede ser una fecha futura`;
  if (opciones.noPasada && f < hoy) return `${etiqueta}: no puede ser una fecha pasada`;
  if (opciones.desde && f < opciones.desde) return `${etiqueta}: revisa el año (es anterior a ${opciones.desde.slice(0, 4)})`;
  return null;
};

const esFechaISO = (valor: string): boolean => esFechaReal(valor);

export const validarFechaNacimiento = (valor: string | null | undefined): string | null => {
  if (!valor) return 'La fecha de nacimiento es requerida';
  if (!esFechaISO(valor)) return 'Fecha de nacimiento inválida';
  const edad = edadEnAnios(valor);
  if (edad < 18) return 'El docente debe ser mayor de 18 años';
  if (edad > 80) return 'Revisa la fecha de nacimiento (edad mayor a 80 años)';
  return null;
};

export const validarFechaIngreso = (valor: string | null | undefined): string | null => {
  if (!valor) return null;
  if (!esFechaISO(valor)) return 'Fecha de ingreso inválida';
  if (valor > fechaISOHoy()) return 'La fecha de ingreso no puede ser futura';
  if (valor < '1950-01-01') return 'Revisa la fecha de ingreso (es anterior a 1950)';
  return null;
};

export const soloFecha = (valor: string | null | undefined): string => String(valor ?? '').slice(0, 10);

export const validarFechaNacimientoEstudiante = (valor: string | null | undefined): string | null => {
  const fecha = soloFecha(valor);
  if (!fecha) return 'La fecha de nacimiento es requerida';
  if (!esFechaISO(fecha)) return 'Fecha de nacimiento inválida';
  if (fecha > fechaISOHoy()) return 'La fecha de nacimiento no puede ser futura';
  const edad = edadEnAnios(fecha);
  if (edad < 3) return 'Revisa la fecha de nacimiento (el estudiante tendría menos de 3 años)';
  if (edad > 30) return 'Revisa la fecha de nacimiento (el estudiante tendría más de 30 años)';
  return null;
};

export const filtrarDocumentoRepresentante = (valor: string): string =>
  valor.replace(/[^A-Za-z0-9]/g, '').toUpperCase().slice(0, 15);

export const validarDocumentoRepresentante = (valor: string | null | undefined): string | null => {
  const doc = String(valor ?? '').replace(/[\s-]/g, '').toUpperCase();
  if (!doc) return null;
  if (/^\d+$/.test(doc)) {
    return validarCedulaEcuatoriana(doc) ? null : 'El documento del representante no es una cédula válida';
  }
  return /^[A-Z0-9]{5,15}$/.test(doc) ? null : 'El documento del representante solo puede tener letras y números (5 a 15)';
};