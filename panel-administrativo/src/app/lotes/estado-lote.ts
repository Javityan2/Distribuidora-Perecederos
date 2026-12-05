import type { Lote } from "../api/contrato";
export function estadoLote(lote: Lote, ahora = Date.now()): string {
  if (lote.cantidadDisponible <= 0) return "Sin saldo";
  if (new Date(lote.fechaCaducidad).getTime() <= ahora) return "Caducado";
  if (new Date(lote.fechaIngreso).getTime() > ahora) return "Ingreso futuro";
  return "Vigente";
}
