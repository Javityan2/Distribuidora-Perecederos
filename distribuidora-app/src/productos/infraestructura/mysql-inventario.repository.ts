import type { CatalogoRepository } from '../dominio/catalogo.repository';
import type { NuevoProducto } from '../dominio/entidades';
import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';
import type { Producto } from '../dominio/entidades';
import { ProductoOrmEntity } from './producto.orm-entity';
import type { Lote, NuevoLote } from '../dominio/entidades';
import {
  LoteNoEncontradoError,
  ProductoNoEncontradoError,
} from '../dominio/errores';
import { LoteOrmEntity } from './lote.orm-entity';
import type { Pedido, NuevoPedido } from '../dominio/entidades';
import { PedidoNoEncontradoError } from '../dominio/errores';
import { PedidoOrmEntity } from './pedido.orm-entity';
import type { Merma, MovimientoSurtido } from '../dominio/entidades';
import { MermaOrmEntity } from './merma.orm-entity';
import { MovimientoSurtidoOrmEntity } from './movimiento-surtido.orm-entity';
import { SurtidoLoteOrmEntity } from './surtido-lote.orm-entity';
import { AsyncLocalStorage } from 'node:async_hooks';
import type { EntityManager } from 'typeorm';
import type { InventarioRepository } from '../dominio/inventario.repository';

@Injectable()
export class MysqlInventarioRepository
  implements InventarioRepository, CatalogoRepository
{
  constructor(private readonly dataSource: DataSource) {}

  private get manager(): EntityManager {
    return this.contexto.getStore() ?? this.dataSource.manager;
  }

  private readonly contexto = new AsyncLocalStorage<EntityManager>();

  private convertirProducto(registro: ProductoOrmEntity): Producto {
    return {
      id: registro.id,
      nombre: registro.nombre,
      activo: registro.activo,
      presentacion: registro.presentacion,
      categoria: registro.categoria,
      ...(registro.imagen ? { imagen: registro.imagen } : {}),
      unidadMedida: registro.unidadMedida,
      precioBase: Number(registro.precioBase),
      stockMinimo: Number(registro.stockMinimo),
    };
  }

  async crearProducto(datos: NuevoProducto): Promise<Producto> {
    const repo = this.manager.getRepository(ProductoOrmEntity);
    return this.convertirProducto(
      await repo.save(
        repo.create({
          ...datos,
          precioBase: String(datos.precioBase),
          stockMinimo: String(datos.stockMinimo),
        }),
      ),
    );
  }
  async listarPedidos(clienteId?: number): Promise<Pedido[]> {
    const registros = await this.manager.getRepository(PedidoOrmEntity).find({
      where: clienteId === undefined ? {} : { clienteId },
      order: { id: 'DESC' },
    });
    return registros.map((registro) => this.convertirPedido(registro));
  }
  async actualizarProducto(producto: Producto): Promise<Producto> {
    const repo = this.manager.getRepository(ProductoOrmEntity);
    const registro = await repo.findOneBy({ id: producto.id });
    if (!registro) throw new ProductoNoEncontradoError(producto.id);
    repo.merge(registro, {
      ...producto,
      precioBase: String(producto.precioBase),
      stockMinimo: String(producto.stockMinimo),
    });
    return this.convertirProducto(await repo.save(registro));
  }

  async listarSurtidosPedido(pedidoId: number): Promise<MovimientoSurtido[]> {
    const registros = await this.manager
      .getRepository(MovimientoSurtidoOrmEntity)
      .find({ where: { pedidoId }, order: { id: 'ASC' } });
    const resultado: MovimientoSurtido[] = [];
    for (const movimiento of registros) {
      const lotes = await this.manager
        .getRepository(SurtidoLoteOrmEntity)
        .find({
          where: { movimientoId: movimiento.id },
          order: { loteId: 'ASC' },
        });
      resultado.push({
        pedidoId,
        productoId: movimiento.productoId,
        lotes: lotes.map((lote) => ({
          loteId: lote.loteId,
          cantidad: Number(lote.cantidad),
        })),
      });
    }
    return resultado;
  }
  async buscarMerma(id: number): Promise<Merma | null> {
    const registro = await this.manager
      .getRepository(MermaOrmEntity)
      .findOneBy({ id });
    return registro
      ? { ...registro, cantidad: Number(registro.cantidad) }
      : null;
  }
  async listarMermas(): Promise<Merma[]> {
    return (
      await this.manager
        .getRepository(MermaOrmEntity)
        .find({ order: { id: 'DESC' } })
    ).map((registro) => ({ ...registro, cantidad: Number(registro.cantidad) }));
  }

  async listarProductos(): Promise<Producto[]> {
    const registros = await this.manager
      .getRepository(ProductoOrmEntity)
      .find({ order: { id: 'ASC' } });

    return registros.map((registro) => this.convertirProducto(registro));
  }

  async buscarProducto(productoId: number): Promise<Producto | null> {
    const registro = await this.manager
      .getRepository(ProductoOrmEntity)
      .findOneBy({ id: productoId });

    return registro ? this.convertirProducto(registro) : null;
  }

  private convertirLote(registro: LoteOrmEntity): Lote {
    return {
      id: registro.id,
      productoId: registro.productoId,
      proveedor: registro.proveedor,
      ...(registro.costoUnitario === null
        ? {}
        : { costoUnitario: Number(registro.costoUnitario) }),
      cantidadDisponible: Number(registro.cantidadDisponible),
      fechaIngreso: registro.fechaIngreso,
      fechaCaducidad: registro.fechaCaducidad,
    };
  }

  async listarLotesProducto(productoId: number): Promise<Lote[]> {
    const registros = await this.manager.getRepository(LoteOrmEntity).find({
      where: { productoId },
      order: { fechaCaducidad: 'ASC', id: 'ASC' },
    });

    return registros.map((registro) => this.convertirLote(registro));
  }

  async buscarLote(loteId: number): Promise<Lote | null> {
    const registro = await this.manager
      .getRepository(LoteOrmEntity)
      .findOneBy({ id: loteId });

    return registro ? this.convertirLote(registro) : null;
  }

  async crearLote(datos: NuevoLote): Promise<Lote> {
    const repositorio = this.manager.getRepository(LoteOrmEntity);

    const registro = repositorio.create({
      ...datos,
      cantidadDisponible: String(datos.cantidadDisponible),
      costoUnitario:
        datos.costoUnitario === undefined ? null : String(datos.costoUnitario),
    });

    const guardado = await repositorio.save(registro);

    return this.convertirLote(guardado);
  }

  async actualizarLote(lote: Lote): Promise<Lote> {
    const repositorio = this.manager.getRepository(LoteOrmEntity);

    const registro = await repositorio.findOneBy({ id: lote.id });

    if (!registro) {
      throw new LoteNoEncontradoError(lote.id);
    }

    repositorio.merge(registro, {
      ...lote,
      cantidadDisponible: String(lote.cantidadDisponible),
      costoUnitario:
        lote.costoUnitario === undefined ? null : String(lote.costoUnitario),
    });

    const guardado = await repositorio.save(registro);

    return this.convertirLote(guardado);
  }

  private convertirPedido(registro: PedidoOrmEntity): Pedido {
    return {
      id: registro.id,
      clienteId: registro.clienteId,
      fecha: registro.fecha,
      estado: registro.estado,
      ...(registro.confirmacion ? { confirmacion: registro.confirmacion } : {}),
    };
  }

  async crearPedido(datos: NuevoPedido): Promise<Pedido> {
    const repositorio = this.manager.getRepository(PedidoOrmEntity);

    const registro = repositorio.create({
      clienteId: datos.clienteId,
      confirmacion: datos.confirmacion ?? null,
      fecha: new Date(),
      estado: 'recibido',
    });

    const guardado = await repositorio.save(registro);

    return this.convertirPedido(guardado);
  }

  async listarPedidosConReserva(): Promise<Pedido[]> {
    const registros = await this.manager
      .getRepository(PedidoOrmEntity)
      .createQueryBuilder('pedido')
      .where('pedido.estado = :estado AND pedido.confirmacion IS NOT NULL', {
        estado: 'recibido',
      })
      .getMany();
    return registros.map((registro) => this.convertirPedido(registro));
  }

  async buscarPedido(pedidoId: number): Promise<Pedido | null> {
    const registro = await this.manager
      .getRepository(PedidoOrmEntity)
      .findOneBy({ id: pedidoId });

    return registro ? this.convertirPedido(registro) : null;
  }

  async actualizarPedido(pedido: Pedido): Promise<Pedido> {
    const repositorio = this.manager.getRepository(PedidoOrmEntity);

    const registro = await repositorio.findOneBy({ id: pedido.id });

    if (!registro) {
      throw new PedidoNoEncontradoError(pedido.id);
    }

    repositorio.merge(registro, pedido);

    const guardado = await repositorio.save(registro);

    return this.convertirPedido(guardado);
  }

  async registrarMerma(datos: Omit<Merma, 'id'>): Promise<Merma> {
    const repositorio = this.manager.getRepository(MermaOrmEntity);

    const registro = repositorio.create({
      ...datos,
      cantidad: String(datos.cantidad),
    });

    const guardado = await repositorio.save(registro);

    return {
      id: guardado.id,
      loteId: guardado.loteId,
      cantidad: Number(guardado.cantidad),
      motivo: guardado.motivo,
      fecha: guardado.fecha,
    };
  }

  async registrarSurtido(movimiento: MovimientoSurtido): Promise<void> {
    const movimientos = this.manager.getRepository(MovimientoSurtidoOrmEntity);

    const registro = movimientos.create({
      pedidoId: movimiento.pedidoId,
      productoId: movimiento.productoId,
    });

    const guardado = await movimientos.save(registro);

    const detalles = this.manager.getRepository(SurtidoLoteOrmEntity);

    const registros = movimiento.lotes.map((lote) =>
      detalles.create({
        movimientoId: guardado.id,
        loteId: lote.loteId,
        cantidad: String(lote.cantidad),
      }),
    );

    await detalles.save(registros);
  }
  async enTransaccion<T>(operacion: () => Promise<T>): Promise<T> {
    if (this.contexto.getStore()) {
      return operacion();
    }

    return this.dataSource.transaction('SERIALIZABLE', async (manager) => {
      return this.contexto.run(manager, operacion);
    });
  }
}
