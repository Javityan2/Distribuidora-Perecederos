import type { Lote, Pedido } from './entidades';
import { loteVigenteHasta, lotesVigentes } from './lotes-vigentes';
import { finDiaSonora } from './pedido-portal';

export function descontarReservas(
  lotes: Lote[],
  pedidos: Pedido[],
  productoId: number,
  ahora: Date,
): Lote[] {
  const libres = lotesVigentes(lotes, ahora).map((lote) => ({ ...lote }));
  const reservas = pedidos
    .flatMap((pedido) => {
      const datos = pedido.confirmacion;
      if (!datos) return [];
      const linea = datos.renglones.find(
        (renglon) => renglon.productoId === productoId,
      );
      return linea
        ? [
            {
              hasta: finDiaSonora(datos.fechaEntrega),
              cantidad: linea.cantidad,
            },
          ]
        : [];
    })
    .sort((a, b) => b.hasta.getTime() - a.hasta.getTime());

  for (const reserva of reservas) {
    let pendiente = Math.round(reserva.cantidad * 1000);
    const elegibles = libres.filter((lote) =>
      loteVigenteHasta(lote, reserva.hasta),
    );
    // Si una merma afectó la reserva, la existencia vigente restante sigue comprometida.
    const lotesReserva = [
      ...elegibles,
      ...libres.filter((lote) => !loteVigenteHasta(lote, reserva.hasta)),
    ];
    for (const lote of lotesReserva) {
      if (!pendiente) break;
      const existencia = Math.round(lote.cantidadDisponible * 1000);
      const descontado = Math.min(existencia, pendiente);
      lote.cantidadDisponible = (existencia - descontado) / 1000;
      pendiente -= descontado;
    }
  }
  return libres.filter((lote) => lote.cantidadDisponible > 0);
}
