import type {
  Merma,
  MovimientoSurtido,
  NuevoProducto,
  Pedido,
  Producto,
} from './entidades';

/** Operaciones de catálogo y consulta que complementan el contrato de inventario. */
export interface CatalogoRepository {
  crearProducto(datos: NuevoProducto): Promise<Producto>;
  actualizarProducto(producto: Producto): Promise<Producto>;
  listarSurtidosPedido(pedidoId: number): Promise<MovimientoSurtido[]>;
  listarPedidos(clienteId?: number): Promise<Pedido[]>;
  listarMermas(): Promise<Merma[]>;
  buscarMerma(id: number): Promise<Merma | null>;
}
