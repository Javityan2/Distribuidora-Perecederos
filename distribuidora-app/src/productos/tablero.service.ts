import { Inject, Injectable } from '@nestjs/common';
import { INVENTARIO_REPOSITORY, CATALOGO_REPOSITORY } from './productos.tokens';
import type { InventarioRepository } from './dominio/inventario.repository';
import type { CatalogoRepository } from './dominio/catalogo.repository';
import type { Lote, MovimientoSurtido } from './dominio/entidades';
import { calcularTablero } from './dominio/tablero';
import { LoteNoEncontradoError } from './dominio/errores';

@Injectable()
export class TableroService {
  constructor(
    @Inject(INVENTARIO_REPOSITORY)
    private readonly inventario: InventarioRepository,
    @Inject(CATALOGO_REPOSITORY) private readonly catalogo: CatalogoRepository,
  ) {}

  listarLotes() {
    return this.inventario.enTransaccion(async () => {
      const productos = await this.inventario.listarProductos();
      const resultado: (Lote & {
        nombreProducto: string;
        unidadMedida: string;
      })[] = [];
      for (const producto of productos) {
        const lotes = await this.inventario.listarLotesProducto(producto.id);
        resultado.push(
          ...lotes.map((lote) => ({
            ...lote,
            nombreProducto: producto.nombre,
            unidadMedida: producto.unidadMedida,
          })),
        );
      }
      return resultado.sort(
        (a, b) =>
          a.fechaCaducidad.getTime() - b.fechaCaducidad.getTime() ||
          a.id - b.id,
      );
    });
  }

  async buscarLote(id: number) {
    const lote = await this.inventario.buscarLote(id);
    if (!lote) throw new LoteNoEncontradoError(id);
    return lote;
  }

  consultar() {
    return this.inventario.enTransaccion(async () => {
      const ahora = new Date();
      const productos = await this.inventario.listarProductos();
      const pedidos = await this.catalogo.listarPedidos();
      const mermas = await this.catalogo.listarMermas();
      const lotes: Lote[] = [];
      const surtidos: MovimientoSurtido[] = [];
      for (const producto of productos)
        lotes.push(...(await this.inventario.listarLotesProducto(producto.id)));
      for (const pedido of pedidos.filter((p) => p.estado !== 'recibido'))
        surtidos.push(...(await this.catalogo.listarSurtidosPedido(pedido.id)));
      return calcularTablero(
        { productos, pedidos, mermas, lotes, surtidos },
        ahora,
      );
    });
  }
}
