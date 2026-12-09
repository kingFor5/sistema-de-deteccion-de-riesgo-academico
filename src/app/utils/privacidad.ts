export const enmascararCorreo = (correo: string | null | undefined): string => {
  const texto = String(correo ?? '').trim().toLowerCase();
  const arroba = texto.lastIndexOf('@');
  if (arroba < 1) return '*****';

  const usuario = texto.slice(0, arroba);
  const dominio = texto.slice(arroba + 1);
  const visibles = usuario.length <= 2 ? 1 : 2;

  return `${usuario.slice(0, visibles)}*****@${dominio}`;
};