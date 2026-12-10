import type { Cliente, MovimientoSurtido, Pedido, Producto, Lote } from '../api/contrato';

const fechaFormato = new Intl.DateTimeFormat('es-MX', {
  day: 'numeric', month: 'short', year: 'numeric', timeZone: 'America/Hermosillo',
});
const moneda = new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' });
const numero = new Intl.NumberFormat('es-MX', { maximumFractionDigits: 3 });

export const cantidad = (valor: number) => numero.format(valor);
export const importe = (centavos: number) => moneda.format(centavos / 100);
export function fecha(valor: string) {
  const instante = new Date(valor);
  return Number.isNaN(instante.getTime()) ? 'Fecha no disponible' : fechaFormato.format(instante);
}
export const diaEntrega = (valor: string) => fecha(`${valor}T12:00:00-07:00`);
export const normalizar = (valor: string) => valor.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();

export function filtrarPedidos(pedidos: Pedido[], clientes: Cliente[], busqueda: string, pendientes: boolean) {
  const texto = normalizar(busqueda).replace(/^#/, '');
  const porCliente = new Map(clientes.map((c) => [c.id, c.nombre]));
  return pedidos.filter((p) => (!pendientes || p.estado === 'recibido') &&
    normalizar(`${p.id} ${porCliente.get(p.clienteId) ?? ''}`).includes(texto))
    .sort((a, b) => b.id - a.id);
}

/** Los nombres e importes confirmados prevalecen sobre el catálogo actual. */
export function filasMovimiento(pedido: Pedido, productos: Producto[], lotes: Lote[], movimientos: MovimientoSurtido[]) {
  return movimientos.flatMap((m) => m.lotes.map((salida) => {
    const confirmado = pedido.confirmacion?.renglones.find((r) => r.productoId === m.productoId);
    const producto = productos.find((p) => p.id === m.productoId);
    const lote = lotes.find((l) => l.id === salida.loteId && l.productoId === m.productoId);
    return {
      productoId: m.productoId,
      nombre: confirmado?.nombre ?? producto?.nombre ?? `Producto #${m.productoId}`,
      unidad: confirmado?.unidadMedida ?? producto?.unidadMedida ?? '',
      loteId: salida.loteId,
      cantidad: salida.cantidad,
      proveedor: lote?.proveedor ?? 'No registrado',
      caducidad: lote?.fechaCaducidad,
    };
  }));
}
