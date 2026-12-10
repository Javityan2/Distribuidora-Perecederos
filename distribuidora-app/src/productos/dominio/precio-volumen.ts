export const DESCUENTO_VOLUMEN = { cantidadMinima: 10, porcentaje: 5 } as const;

// El precio neto se redondea a centavos antes de multiplicar por la cantidad.
// Esta misma regla permite anticipar el importe en el portal.
export function calcularPrecioVolumen(precioBase: number, cantidad: number) {
  const precioListaCentavos = Math.round(precioBase * 100);
  const milesimas = Math.round(cantidad * 1000);
  const descuentoPorcentaje =
    milesimas >= DESCUENTO_VOLUMEN.cantidadMinima * 1000
      ? DESCUENTO_VOLUMEN.porcentaje
      : 0;
  const precioUnitarioCentavos = Number(
    (BigInt(precioListaCentavos) * BigInt(100 - descuentoPorcentaje) + 50n) /
      100n,
  );
  const multiplicar = (centavos: number) =>
    Number((BigInt(centavos) * BigInt(milesimas) + 500n) / 1000n);
  const subtotalCentavos = multiplicar(precioUnitarioCentavos);
  return {
    precioListaCentavos,
    descuentoPorcentaje,
    descuentoCentavos: multiplicar(precioListaCentavos) - subtotalCentavos,
    precioUnitarioCentavos,
    subtotalCentavos,
  };
}
