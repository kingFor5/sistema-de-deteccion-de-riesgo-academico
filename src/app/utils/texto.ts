// Funciones de texto compartidas entre pantallas.

/** Pasa a minúsculas y quita tildes, para buscar sin importar acentos ni mayúsculas. */
export const sinTildes = (texto: string | null | undefined): string =>
  (texto || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

/** «Último acceso: hoy / ayer / hace N días / fecha», o «Aún no ha ingresado». */
export const textoAcceso = (fecha?: string | null): string => {
  if (!fecha) return 'Aún no ha ingresado';
  const f = new Date(fecha);
  if (isNaN(f.getTime())) return 'Aún no ha ingresado';
  const hoy = new Date(); hoy.setHours(0, 0, 0, 0);
  const dia = new Date(f); dia.setHours(0, 0, 0, 0);
  const dif = Math.round((hoy.getTime() - dia.getTime()) / 86400000);
  if (dif <= 0) return 'Último acceso: hoy';
  if (dif === 1) return 'Último acceso: ayer';
  if (dif < 30) return `Último acceso: hace ${dif} días`;
  return `Último acceso: ${f.toLocaleDateString('es-EC', { day: 'numeric', month: 'short', year: 'numeric' })}`;
};
