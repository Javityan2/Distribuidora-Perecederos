import type { ClienteApi } from '../api/cliente';
import type { Cliente, Lote, MovimientoSurtido, Pedido, Producto } from '../api/contrato';
import { ErrorApi } from '../../../compartido/api/respuestas.ts';
import { lotesVerificados } from './verificacion.ts';
import type { Verificaciones } from './verificacion';

export interface DatosListado {
  pedidos: Pedido[];
  clientes: Cliente[];
}

export interface DatosPedido {
  pedido: Pedido;
  cliente: Cliente | undefined;
  productos: Producto[];
  lotes: Lote[];
  movimientos: MovimientoSurtido[];
}

export async function consultarListado(api: ClienteApi, signal: AbortSignal): Promise<DatosListado> {
  const [pedidos, clientes] = await Promise.all([
    api.consultar<Pedido[]>('/pedidos', signal),
    api.consultar<Cliente[]>('/administracion/clientes', signal),
  ]);
  return { pedidos, clientes };
}

export async function consultarDetalle(api: ClienteApi, id: number, signal: AbortSignal): Promise<DatosPedido> {
  const pedido = await api.consultar<Pedido>(`/pedidos/${id}`, signal);
  const [clientes, productos, lotes, movimientos] = await Promise.all([
    api.consultar<Cliente[]>('/administracion/clientes', signal),
    api.consultar<Producto[]>('/administracion/productos', signal),
    api.consultar<Lote[]>('/administracion/lotes', signal),
    pedido.estado === 'recibido' ? Promise.resolve([] as MovimientoSurtido[])
      : api.consultar<MovimientoSurtido[]>(`/pedidos/${id}/surtidos`, signal),
  ]);
  return { pedido, cliente: clientes.find((c) => c.id === pedido.clienteId), productos, lotes, movimientos };
}

export async function consultarPrevision(api: ClienteApi, pedido: Pedido, signal: AbortSignal) {
  if (!pedido.confirmacion || pedido.estado !== 'recibido') {
    throw new ErrorApi('La revisión móvil requiere un pedido recibido con renglones confirmados.');
  }
  const movimientos = await api.enviar<MovimientoSurtido[]>(`/pedidos/${pedido.id}/prevision-surtido`, { lineas: [] }, signal);
  const lotes = await api.consultar<Lote[]>('/administracion/lotes', signal);
  return { movimientos, lotes };
}

export async function confirmarSurtido(
  api: ClienteApi,
  pedido: Pedido,
  movimientos: MovimientoSurtido[],
  verificados: Verificaciones,
): Promise<MovimientoSurtido[]> {
  if (pedido.estado !== 'recibido' || !pedido.confirmacion || !lotesVerificados(movimientos, verificados)) {
    throw new ErrorApi('Comprueba todos los lotes de la propuesta vigente antes de confirmar.');
  }
  return api.enviar<MovimientoSurtido[]>(`/pedidos/${pedido.id}/surtidos`, {
    lineas: [],
    prevision: movimientos.map(({ productoId, lotes }) => ({ productoId, lotes })),
  });
}
