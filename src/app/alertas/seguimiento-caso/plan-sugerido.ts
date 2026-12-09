import type { AccionSugerida } from '../../servicios/alertas';

export interface BorradorPlan {
  planResponsable: number | null;
  planTipoAccion: string;
  planFechaLimite: string;
  planObservaciones: string;
}

export const aplicarSugerencia = (
  actual: BorradorPlan,
  sugerencia: AccionSugerida | null | undefined,
  tiposValidos: string[],
  idsResponsablesDisponibles: number[],
): { borrador: BorradorPlan; aplicada: boolean; responsableAplicado: boolean } => {
  const sinTocar = actual.planResponsable === null && !actual.planFechaLimite && !actual.planObservaciones;
  if (!sugerencia || !sinTocar || !tiposValidos.includes(sugerencia.tipo_accion)) {
    return { borrador: actual, aplicada: false, responsableAplicado: false };
  }
  const idSugerido = sugerencia.id_usuario_responsable;
  const responsableAplicado = idSugerido !== null && idSugerido !== undefined && idsResponsablesDisponibles.includes(idSugerido);
  return {
    borrador: {
      planTipoAccion: sugerencia.tipo_accion,
      planFechaLimite: sugerencia.fecha_limite,
      planObservaciones: sugerencia.observaciones,
      planResponsable: responsableAplicado ? (idSugerido as number) : null,
    },
    aplicada: true,
    responsableAplicado,
  };
};

export const textoSugerencia = (
  sugerencia: AccionSugerida,
  protocoloEtiqueta: string | null | undefined,
  responsableAplicado: boolean,
): string =>
  `Sugerido según ${protocoloEtiqueta || 'el protocolo recomendado'}: ${sugerencia.tipo_etiqueta}` +
  `${responsableAplicado ? `, con ${sugerencia.motivo_responsable || 'el responsable del caso'}` : ''}. Puedes cambiar cualquier dato antes de asignar.`;