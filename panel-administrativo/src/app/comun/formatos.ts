export function normalizar(texto: string): string {
  return texto
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase("es")
    .trim();
}
export function idPositivo(valor: string | null): number | null {
  if (!valor || !/^[1-9]\d*$/.test(valor)) return null;
  const id = Number(valor);
  return Number.isSafeInteger(id) && id <= 4294967295 ? id : null;
}
export function fechaSonora(valor: string): string {
  return new Intl.DateTimeFormat("es-MX", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "America/Hermosillo",
  }).format(new Date(valor));
}
export function horaSonora(fecha = new Date()): string {
  return new Date(fecha.getTime() - 7 * 3600000).toISOString().slice(0, 16);
}
export function fechaIngreso(valor: string): Date {
  return new Date(valor + ":00-07:00");
}

export function fechaComercial(valor: string): string {
  return horaSonora(new Date(valor)).slice(0, 10);
}
export function diaEntrega(valor: string): string {
  return new Intl.DateTimeFormat("es-MX", {
    dateStyle: "medium",
    timeZone: "America/Hermosillo",
  }).format(new Date(valor + "T12:00:00-07:00"));
}
export function importeMerma(
  cantidad: number,
  costo: number | undefined,
): string | null {
  if (
    costo === undefined ||
    !Number.isFinite(cantidad) ||
    !Number.isFinite(costo) ||
    cantidad < 0 ||
    costo < 0
  )
    return null;
  const centavos =
    (BigInt(Math.round(cantidad * 1000)) * BigInt(Math.round(costo * 100)) +
      500n) /
    1000n;
  return (
    (centavos / 100n).toString() +
    "." +
    (centavos % 100n).toString().padStart(2, "0")
  );
}
