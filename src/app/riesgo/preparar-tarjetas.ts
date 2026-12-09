import type { ResultadoRiesgo } from '../servicios/prediccion';

export type NivelVista = 'alto' | 'medio' | 'bajo';

type CamposAbandono = Pick<ResultadoRiesgo, 'abandono_aplica' | 'nivel_riesgo'>;

export const sinAbandono = (r: CamposAbandono): boolean =>
  r.abandono_aplica === false || r.nivel_riesgo === null || r.nivel_riesgo === undefined;

export const nivelVista = (r: CamposAbandono & Pick<ResultadoRiesgo, 'en_riesgo_academico'>): NivelVista => {
  if (sinAbandono(r)) return r.en_riesgo_academico ? 'alto' : 'bajo';
  return r.nivel_riesgo === 'alto' || r.nivel_riesgo === 'medio' ? r.nivel_riesgo : 'bajo';
};

export interface ConteoNiveles { total: number; alto: number; medio: number; bajo: number; esTercero: boolean; }

export const contarNiveles = (resultados: ResultadoRiesgo[]): ConteoNiveles => {
  const niveles = resultados.map(nivelVista);
  return {
    total: resultados.length,
    alto: niveles.filter((n) => n === 'alto').length,
    medio: niveles.filter((n) => n === 'medio').length,
    bajo: niveles.filter((n) => n === 'bajo').length,
    esTercero: resultados.length > 0 && resultados.every(sinAbandono),
  };
};

export const etiquetaDeCelda = (nombre: string, r: CamposAbandono & Pick<ResultadoRiesgo, 'en_riesgo_academico'>): string =>
  sinAbandono(r)
    ? `${nombre} — ${r.en_riesgo_academico ? 'riesgo académico al cierre del año' : 'sin señales de riesgo académico'} (abandono: no aplica)`
    : `${nombre} — riesgo ${r.nivel_riesgo}`;