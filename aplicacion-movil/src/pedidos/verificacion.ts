import { ErrorApi } from '../../../compartido/api/respuestas.ts';
import type { MovimientoSurtido } from '../api/contrato';

export type MetodoVerificacion = 'camara' | 'manual';
export type Verificaciones = ReadonlyMap<number, MetodoVerificacion>;

export function identificadorLote(texto: string): number {
  const limpio = texto.trim();
  const id = Number(limpio);
  if (!/^[1-9]\d{0,9}$/.test(limpio) || !Number.isSafeInteger(id) || id > 4294967295) {
    throw new ErrorApi('Escribe un número de lote entero y mayor a cero.');
  }
  return id;
}

export function loteDeEtiqueta(texto: string): number {
  const coincidencia = /^SALO:LOTE:([1-9]\d{0,9})$/.exec(texto.trim());
  if (!coincidencia) throw new ErrorApi('Este QR no es una etiqueta de lote de SALO.');
  return identificadorLote(coincidencia[1]!);
}

export function comprobarLote(leido: number, esperado: number): void {
  if (leido !== esperado) {
    throw new ErrorApi(`La etiqueta corresponde al lote #${leido}. Para esta salida se necesita el lote #${esperado}.`);
  }
}

/** La comprobación identifica los lotes; FEFO y las cantidades permanecen en el servicio. */
export function lotesVerificados(plan: MovimientoSurtido[], comprobados: Verificaciones): boolean {
  const ids = plan.flatMap((m) => m.lotes.map((l) => l.loteId));
  return ids.length > 0 && ids.every((id) => comprobados.has(id));
}
