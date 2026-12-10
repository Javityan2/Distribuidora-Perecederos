import type {
  Lote,
  NuevoLote,
  Pedido,
  Producto,
} from '../productos/dominio/entidades';
import { descontarReservas } from '../productos/dominio/disponibilidad';
import { existenciaEnMilesimas } from '../productos/dominio/lotes-vigentes';
import { fechaLocalSonora } from '../productos/dominio/pedido-portal';

// Reposición de demostración: no modifica saldos, costos ni fechas históricos.
export function planearReposicion(
  producto: Producto,
  lotes: Lote[],
  reservas: Pedido[],
  ahora: Date,
): NuevoLote[] {
  if (producto.activo === false) return [];
  const disponible =
    existenciaEnMilesimas(
      descontarReservas(lotes, reservas, producto.id, ahora),
    ) - Math.round(producto.stockMinimo * 1000);
  if (disponible >= 10000) return [];
  const costo = [...lotes]
    .filter((lote) => lote.costoUnitario !== undefined)
    .sort(
      (a, b) => b.fechaIngreso.getTime() - a.fechaIngreso.getTime(),
    )[0]?.costoUnitario;
  return [7, 14].flatMap((dias) => {
    const proveedor = `DEMO-SALO-${fechaLocalSonora(ahora)}-${dias}`;
    if (lotes.some((lote) => lote.proveedor === proveedor)) return [];
    return [
      {
        productoId: producto.id,
        proveedor,
        cantidadDisponible: 10,
        costoUnitario: costo,
        fechaIngreso: ahora,
        fechaCaducidad: new Date(ahora.getTime() + dias * 86400000),
      },
    ];
  });
}
