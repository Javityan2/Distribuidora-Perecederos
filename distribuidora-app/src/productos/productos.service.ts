import { Inject, Injectable } from '@nestjs/common';
import type { InventarioRepository } from './dominio/inventario.repository';
import type { CatalogoRepository } from './dominio/catalogo.repository';
import { descontarReservas } from './dominio/disponibilidad';
import { existenciaEnMilesimas } from './dominio/lotes-vigentes';
import type { ProductoPortal } from './dominio/producto-portal';
import type { NuevoProducto, Pedido, Producto } from './dominio/entidades';
import {
  ProductoNoEncontradoError,
  MermaNoEncontradaError,
  UnidadProductoInvalidaError,
} from './dominio/errores';
import { INVENTARIO_REPOSITORY, CATALOGO_REPOSITORY } from './productos.tokens';

@Injectable()
export class ProductosService {
  constructor(
    @Inject(INVENTARIO_REPOSITORY)
    private readonly inventario: InventarioRepository,
    @Inject(CATALOGO_REPOSITORY) private readonly catalogo: CatalogoRepository,
  ) {}
  async listar() {
    return (await this.inventario.listarProductos()).filter(
      (p) => p.activo !== false,
    );
  }
  async listarDisponibles() {
    return this.inventario.enTransaccion(async () => {
      const fecha = new Date();
      const productos = await this.inventario.listarProductos();
      const reservas = await this.inventario.listarPedidosConReserva();
      const catalogo: ProductoPortal[] = [];
      for (const producto of productos) {
        if (producto.activo === false) continue;
        const resumen = await this.resumir(producto, fecha, reservas);
        if (resumen.cantidadDisponible > 0) catalogo.push(resumen);
      }
      return catalogo;
    });
  }

  async disponibilidad(id: number) {
    return this.inventario.enTransaccion(async () => {
      const producto = await this.buscar(id);
      const reservas = await this.inventario.listarPedidosConReserva();
      return this.resumir(producto, new Date(), reservas);
    });
  }

  private async resumir(
    producto: Producto,
    fecha: Date,
    reservas: Pedido[],
  ): Promise<ProductoPortal> {
    const lotes = descontarReservas(
      await this.inventario.listarLotesProducto(producto.id),
      reservas,
      producto.id,
      fecha,
    );
    const minimo = Math.round(producto.stockMinimo * 1000);
    const cantidadDisponible =
      Math.max(0, existenciaEnMilesimas(lotes) - minimo) / 1000;
    return {
      id: producto.id,
      nombre: producto.nombre,
      presentacion: producto.presentacion,
      unidadMedida: producto.unidadMedida,
      precioBase: producto.precioBase,
      categoria: producto.categoria ?? 'Sin categoría',
      ...(producto.imagen ? { imagen: producto.imagen } : {}),
      cantidadDisponible,
      frescuraHasta:
        cantidadDisponible > 0 ? lotes[0].fechaCaducidad.toISOString() : null,
    };
  }

  async buscar(id: number) {
    const producto = await this.inventario.buscarProducto(id);
    if (!producto || producto.activo === false)
      throw new ProductoNoEncontradoError(id);
    return producto;
  }
  crear(datos: NuevoProducto) {
    return this.catalogo.crearProducto({ ...datos, activo: true });
  }

  async buscarAdministrativo(id: number) {
    const producto = await this.inventario.buscarProducto(id);
    if (!producto) throw new ProductoNoEncontradoError(id);
    return producto;
  }

  listarAdministrativos() {
    return this.inventario.listarProductos();
  }

  actualizar(id: number, datos: NuevoProducto) {
    return this.inventario.enTransaccion(async () => {
      const anterior = await this.buscarAdministrativo(id);
      if (anterior.unidadMedida !== datos.unidadMedida) {
        const lotes = await this.inventario.listarLotesProducto(id);
        const pedidos = await this.catalogo.listarPedidos();
        if (
          lotes.length ||
          pedidos.some((p) =>
            p.confirmacion?.renglones.some((r) => r.productoId === id),
          )
        )
          throw new UnidadProductoInvalidaError();
      }
      return this.catalogo.actualizarProducto({
        ...anterior,
        ...datos,
        id,
        activo: anterior.activo !== false,
      });
    });
  }

  cambiarActivo(id: number, activo: boolean) {
    return this.inventario.enTransaccion(async () => {
      const producto = await this.buscarAdministrativo(id);
      return this.catalogo.actualizarProducto({ ...producto, activo });
    });
  }
  async listarLotes(id: number) {
    await this.buscarAdministrativo(id);
    return this.inventario.listarLotesProducto(id);
  }
  async buscarMerma(id: number) {
    const merma = await this.catalogo.buscarMerma(id);
    if (!merma) throw new MermaNoEncontradaError(id);
    return merma;
  }
  listarMermas() {
    return this.catalogo.listarMermas();
  }
}
