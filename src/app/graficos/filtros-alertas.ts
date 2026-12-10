export interface FiltrosAlertasUrl {
  nivel: string;
  estado: string;
  curso: string;
  paralelo: string;
  /** Texto para la búsqueda (por ejemplo, el nombre de un estudiante). */
  buscar: string;
}

export const NIVELES_VALIDOS = ['bajo', 'medio', 'alto', 'casos'];
export const ESTADOS_VALIDOS = ['nueva', 'en seguimiento', 'resuelta'];

const texto = (valor: unknown, largoMaximo = 60): string =>
  typeof valor === 'string' ? valor.trim().slice(0, largoMaximo) : '';

export const filtrosDesdeUrl = (params: Record<string, unknown>): FiltrosAlertasUrl => {
  const nivel = texto(params['nivel']).toLowerCase();
  const estado = texto(params['estado']).toLowerCase();

  return {
    nivel: NIVELES_VALIDOS.includes(nivel) ? nivel : '',
    estado: ESTADOS_VALIDOS.includes(estado) ? estado : '',
    curso: texto(params['curso']),
    paralelo: texto(params['paralelo']),
    buscar: texto(params['buscar'], 80),
  };
};