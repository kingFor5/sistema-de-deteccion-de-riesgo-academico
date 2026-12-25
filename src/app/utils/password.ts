export const PASSWORD_MIN = 8;
export const PASSWORD_MAX = 64;
const BYTES_MAX = 72;

export interface ContextoPassword {
  correo?: string | null;
  nombre?: string | null;
  apellido?: string | null;
  passwordActual?: string | null;
}

export interface ReglaPassword {
  clave: string;
  texto: string;
  error: string;
  cumple: boolean;
}

export interface EvaluacionPassword {
  valida: boolean;
  fuerza: number;
  etiqueta: string;
  reglas: ReglaPassword[];
  faltantes: string[];
}

export const ETIQUETAS_FUERZA = ['', 'Débil', 'Regular', 'Buena', 'Fuerte'];

const COMUNES = new Set([
  'password', 'password1', 'password123', 'passw0rd', 'contrasena', 'contrasena1', 'contrasena123',
  'admin', 'admin123', 'administrador', 'administrador1', 'qwerty', 'qwerty123', 'qwertyuiop',
  'abc123', 'abcd1234', 'letmein', 'welcome', 'welcome1', 'bienvenido', 'iloveyou', 'monkey',
  'dragon', 'master', 'login', 'princess', 'sunshine', 'football', 'baseball', 'superman',
  'colegio', 'colegio123', 'docente', 'docente123', 'estudiante', 'estudiante123', 'director',
  'director123', 'usuario', 'usuario123', 'clave', 'clave123', 'ecuador', 'ecuador123', 'guayaquil',
  '12345678', '123456789', '1234567890', '87654321', '11111111', '00000000', 'asdfghjkl', 'zxcvbnm'
]);

const PALABRAS_OBVIAS = [
  'password', 'contrasena', 'admin', 'qwerty', 'colegio', 'docente', 'estudiante',
  'letmein', 'welcome', 'bienvenido', 'iloveyou', '12345', 'abcde'
];

const FILAS_TECLADO = ['qwertyuiop', 'asdfghjkl', 'zxcvbnm', '1234567890', 'qazwsxedc'];

const LEET: Record<string, string> = { '@': 'a', '4': 'a', '3': 'e', '1': 'i', '!': 'i', '0': 'o', '$': 's', '5': 's', '7': 't' };

const normalizar = (texto: unknown): string =>
  String(texto ?? '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[@43!105$7]/g, (c) => LEET[c] ?? c);

const sinTildes = (texto: unknown): string =>
  String(texto ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

const bytes = (texto: string): number => new TextEncoder().encode(texto).length;

const tieneSecuencia = (password: string): boolean => {
  const s = sinTildes(password);
  for (let i = 0; i + 3 < s.length; i++) {
    const trozo = s.slice(i, i + 4);
    if (!/^[a-z0-9]{4}$/.test(trozo)) continue;

    const codigos = [...trozo].map((c) => c.codePointAt(0) as number);
    const asciende = codigos.every((c, k) => k === 0 || c === codigos[k - 1] + 1);
    const desciende = codigos.every((c, k) => k === 0 || c === codigos[k - 1] - 1);
    if (asciende || desciende) return true;

    for (const fila of FILAS_TECLADO) {
      if (fila.includes(trozo) || [...fila].reverse().join('').includes(trozo)) return true;
    }
  }
  return false;
};

const esComun = (password: string): boolean => {
  const n = normalizar(password);
  if (COMUNES.has(n)) return true;
  return PALABRAS_OBVIAS.some((palabra) => n.includes(palabra));
};

const datosPersonales = (ctx: ContextoPassword = {}): string[] => {
  const trozos = new Set<string>();
  const agregar = (valor: unknown) => {
    const base = sinTildes(valor);
    if (base.length >= 3) trozos.add(base.replace(/[^a-z0-9]/g, ''));
    for (const parte of base.split(/[^a-z0-9]+/)) if (parte.length >= 3) trozos.add(parte);
  };
  agregar(String(ctx.correo ?? '').split('@')[0]);
  agregar(ctx.nombre);
  agregar(ctx.apellido);
  trozos.delete('');
  return [...trozos];
};

const contienePersonales = (password: string, ctx: ContextoPassword): boolean => {
  const n = normalizar(password);
  return datosPersonales(ctx).some((t) => n.includes(normalizar(t)) || sinTildes(password).includes(t));
};

interface DefinicionRegla {
  clave: string;
  texto: string;
  error: string | ((p: string) => string);
  aplica?: (ctx: ContextoPassword) => boolean;
  prueba: (p: string, ctx: ContextoPassword) => boolean;
}

const REGLAS: DefinicionRegla[] = [
  { clave: 'longitud', texto: `Mínimo ${PASSWORD_MIN} caracteres`,
    error: (p) => (p.length > PASSWORD_MAX || bytes(p) > BYTES_MAX
      ? `No puede superar los ${PASSWORD_MAX} caracteres`
      : `Debe tener al menos ${PASSWORD_MIN} caracteres`),
    prueba: (p) => p.length >= PASSWORD_MIN && p.length <= PASSWORD_MAX && bytes(p) <= BYTES_MAX },
  { clave: 'mayuscula', texto: 'Una letra mayúscula (A-Z)', error: 'Agrega una letra mayúscula', prueba: (p) => /\p{Lu}/u.test(p) },
  { clave: 'minuscula', texto: 'Una letra minúscula (a-z)', error: 'Agrega una letra minúscula', prueba: (p) => /\p{Ll}/u.test(p) },
  { clave: 'numero', texto: 'Un número (0-9)', error: 'Agrega un número', prueba: (p) => /\p{Nd}/u.test(p) },
  { clave: 'simbolo', texto: 'Un símbolo (por ejemplo ! @ # $ % & *)', error: 'Agrega un símbolo (por ejemplo ! @ # $ % & *)', prueba: (p) => /[^\p{L}\p{N}\s]/u.test(p) },
  { clave: 'sin_espacios', texto: 'Sin espacios', error: 'Quita los espacios', prueba: (p) => !/\s/u.test(p) },
  { clave: 'sin_repeticion', texto: 'Sin 3 caracteres iguales seguidos (aaa, 111)',
    error: 'Evita repetir el mismo carácter 3 veces seguidas',
    prueba: (p) => !/(.)\1\1/iu.test(p) },
  { clave: 'sin_secuencia', texto: 'Sin secuencias obvias (1234, abcd, qwer)', error: 'Evita secuencias obvias como 1234, abcd o qwer', prueba: (p) => !tieneSecuencia(p) },
  { clave: 'no_comun', texto: 'No es una contraseña común (password, admin, 12345…)',
    error: 'No uses una contraseña común ni palabras obvias (password, admin, 12345…)', prueba: (p) => !esComun(p) },

  { clave: 'sin_datos_personales', texto: 'No incluye tu nombre ni tu correo',
    error: 'No uses tu nombre ni tu correo',
    aplica: (ctx) => datosPersonales(ctx).length > 0,
    prueba: (p, ctx) => !contienePersonales(p, ctx) },
  { clave: 'distinta_actual', texto: 'Es diferente a tu contraseña actual',
    error: 'Debe ser diferente a tu contraseña actual',
    aplica: (ctx) => typeof ctx.passwordActual === 'string' && ctx.passwordActual.length > 0,
    prueba: (p, ctx) => p !== ctx.passwordActual }
];

export const evaluarPassword = (password: string | null | undefined, ctx: ContextoPassword = {}): EvaluacionPassword => {
  const p = String(password ?? '');
  const reglas: ReglaPassword[] = REGLAS
    .filter((r) => !r.aplica || r.aplica(ctx))
    .map((r) => ({ clave: r.clave, texto: r.texto, error: typeof r.error === 'function' ? r.error(p) : r.error, cumple: p.length > 0 && r.prueba(p, ctx) }));

  const cumplidas = reglas.filter((r) => r.cumple).length;
  const valida = p.length > 0 && cumplidas === reglas.length;

  let fuerza = 0;
  if (p.length > 0) {
    if (valida) fuerza = p.length >= 12 && new Set(p).size >= 8 ? 4 : 3;
    else fuerza = p.length < PASSWORD_MIN || cumplidas / reglas.length < 0.7 ? 1 : 2;
  }

  return {
    valida,
    fuerza,
    etiqueta: ETIQUETAS_FUERZA[fuerza],
    reglas,
    faltantes: reglas.filter((r) => !r.cumple).map((r) => r.error)
  };
};