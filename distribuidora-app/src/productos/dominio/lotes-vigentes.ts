import type { Lote } from './entidades';

export function loteVigenteHasta(lote: Lote, fecha: Date): boolean {
  return lote.fechaCaducidad > fecha;
}

export function lotesVigentes(lotes: Lote[], fecha: Date): Lote[] {
  return lotes
    .filter(
      (lote) =>
        lote.fechaIngreso <= fecha &&
        lote.fechaCaducidad > fecha &&
        lote.cantidadDisponible > 0,
    )
    .sort(
      (a, b) =>
        a.fechaCaducidad.getTime() - b.fechaCaducidad.getTime() || a.id - b.id,
    );
}

export function existenciaEnMilesimas(lotes: Lote[]): number {
  return lotes.reduce(
    (total, lote) => total + Math.round(lote.cantidadDisponible * 1000),
    0,
  );
}
