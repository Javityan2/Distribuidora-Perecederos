import { calcularPrecioVolumen } from "../../../distribuidora-app/src/productos/dominio/precio-volumen";
export { calcularPrecioVolumen };
const moneda = new Intl.NumberFormat("es-MX", {
  style: "currency",
  currency: "MXN",
});
const fechaPedido = new Intl.DateTimeFormat("es-MX", {
  dateStyle: "medium",
  timeZone: "America/Hermosillo",
});
export const importe = (centavos: number) => moneda.format(centavos / 100);
export const fechaRegistro = (valor: string) =>
  fechaPedido.format(new Date(valor));
export const fechaEntrega = (valor: string) =>
  fechaPedido.format(new Date(`${valor}T12:00:00-07:00`));
export const hoy = () =>
  new Intl.DateTimeFormat("sv-SE", { timeZone: "America/Hermosillo" }).format(
    new Date(),
  );

export function subtotal(precio: number, cantidad: number) {
  return calcularPrecioVolumen(precio, cantidad).subtotalCentavos;
}

export function validarCantidad(valor: string, maximo: number) {
  if (!/^\d+(?:\.\d{1,3})?$/.test(valor) || Number(valor) <= 0)
    return "Escribe una cantidad positiva de hasta tres decimales.";
  return Number(valor) > maximo ? `La cantidad disponible es ${maximo}.` : "";
}
