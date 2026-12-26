/** Cuánto tiempo queda cada estudio en el portal desde que se sube. */
export const MESES_DISPONIBLE = 3;

export function fechaVencimiento(subidoEl: string) {
  const fecha = new Date(subidoEl);
  fecha.setMonth(fecha.getMonth() + MESES_DISPONIBLE);
  return fecha;
}
