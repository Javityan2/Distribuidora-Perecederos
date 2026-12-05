import { describe, expect, it } from '@jest/globals';
import { ProductosService } from './productos.service';
import { InventarioService } from './dominio/inventario.service';
import { InMemoryInventarioRepository } from './infraestructura/in-memory-inventario.repository';
import { calcularTablero } from './dominio/tablero';
import type { Lote, Producto } from './dominio/entidades';

const ahora = new Date('2026-12-04T19:00:00Z');
const producto: Producto = {
  id: 1,
  nombre: 'Res',
  presentacion: 'Granel',
  unidadMedida: 'kg',
  precioBase: 180,
  stockMinimo: 5,
};
function lote(id: number, cantidad: number, caducidad: string): Lote {
  return {
    id,
    productoId: 1,
    proveedor: 'Proveedor',
    cantidadDisponible: cantidad,
    fechaIngreso: new Date('2026-12-01T19:00:00Z'),
    fechaCaducidad: new Date(caducidad),
  };
}
function preparar() {
  const repo = new InMemoryInventarioRepository(
    [producto],
    [lote(1, 10, '2026-12-10T19:00:00Z'), lote(2, 10, '2026-12-08T19:00:00Z')],
    () => ahora,
  );
  return {
    repo,
    catalogo: new ProductosService(repo, repo),
    inventario: new InventarioService(repo, () => ahora),
  };
}

describe('Administración del almacén', () => {
  it('consulta una merma registrada y rechaza un identificador inexistente', async () => {
    const { inventario, catalogo } = preparar();
    const merma = await inventario.registrarMerma({
      loteId: 1,
      cantidad: 1.25,
      motivo: 'daño',
    });
    expect(await catalogo.buscarMerma(merma.id)).toEqual(merma);
    await expect(catalogo.buscarMerma(999999)).rejects.toThrow(
      'No existe la merma',
    );
  });

  it('permite retirar la imagen de referencia sin perder los datos comerciales', async () => {
    const { catalogo } = preparar();
    await catalogo.actualizar(1, {
      ...producto,
      imagen: '/imagenes/productos/bistec-res.jpg',
    });
    expect((await catalogo.buscar(1)).imagen).toBe(
      '/imagenes/productos/bistec-res.jpg',
    );
    await catalogo.actualizar(1, { ...producto, imagen: null });
    expect(await catalogo.buscar(1)).toMatchObject({
      id: 1,
      nombre: producto.nombre,
      precioBase: producto.precioBase,
      imagen: null,
    });
  });

  it('desactiva sin perder existencias ni pedidos confirmados y permite reactivar', async () => {
    const { repo, catalogo, inventario } = preparar();
    const pedido = await inventario.confirmarPedido(1, {
      fechaEntrega: '2026-12-05',
      lineas: [{ productoId: 1, cantidad: 12 }],
    });
    await catalogo.cambiarActivo(1, false);
    expect(await catalogo.listar()).toEqual([]);
    expect(await catalogo.listarDisponibles()).toEqual([]);
    await expect(catalogo.buscar(1)).rejects.toThrow('No existe');
    expect((await catalogo.buscarAdministrativo(1)).activo).toBe(false);
    expect(await catalogo.listarLotes(1)).toHaveLength(2);
    await expect(
      inventario.confirmarPedido(1, {
        fechaEntrega: '2026-12-05',
        lineas: [{ productoId: 1, cantidad: 1 }],
      }),
    ).rejects.toThrow('desactivado');
    await expect(
      inventario.registrarLote({
        ...lote(3, 10, '2026-12-10T19:00:00Z'),
        productoId: 1,
      }),
    ).rejects.toThrow('desactivado');
    await inventario.surtirPedido(pedido.id, []);
    expect((await repo.buscarPedido(pedido.id))?.estado).toBe('surtido');
    expect((await repo.buscarLote(2))?.cantidadDisponible).toBe(0);
    expect((await repo.buscarLote(1))?.cantidadDisponible).toBe(8);
    await catalogo.cambiarActivo(1, true);
    expect(await catalogo.listar()).toHaveLength(1);
  });

  it('edita precio y nombre, protege la unidad histórica y devuelve no encontrado', async () => {
    const { catalogo } = preparar();
    expect(
      await catalogo.actualizar(1, {
        ...producto,
        nombre: 'Res nacional',
        precioBase: 195,
      }),
    ).toMatchObject({ id: 1, nombre: 'Res nacional', precioBase: 195 });
    await expect(
      catalogo.actualizar(1, { ...producto, unidadMedida: 'caja' }),
    ).rejects.toThrow('unidad de medida');
    expect((await catalogo.buscar(1)).unidadMedida).toBe('kg');
    await expect(catalogo.cambiarActivo(999, false)).rejects.toThrow(
      'No existe',
    );
    await expect(catalogo.actualizar(999, producto)).rejects.toThrow(
      'No existe',
    );
  });

  it('previsualiza FEFO sin descontar y confirma desde la existencia vigente', async () => {
    const { repo, inventario } = preparar();
    const pedido = await inventario.confirmarPedido(1, {
      fechaEntrega: '2026-12-05',
      lineas: [{ productoId: 1, cantidad: 12 }],
    });
    const antes = await repo.listarLotesProducto(1);
    const prevision = await inventario.previsualizarSurtido(pedido.id, []);
    expect(prevision[0].lotes).toEqual([
      { loteId: 2, cantidad: 10 },
      { loteId: 1, cantidad: 2 },
    ]);
    expect(await repo.listarLotesProducto(1)).toEqual(antes);
    expect(await repo.listarSurtidosPedido(pedido.id)).toEqual([]);
    expect((await repo.buscarPedido(pedido.id))?.estado).toBe('recibido');
    expect(await inventario.surtirPedido(pedido.id, [])).toEqual(prevision);
    expect(await repo.listarSurtidosPedido(pedido.id)).toEqual(prevision);
    await expect(
      inventario.previsualizarSurtido(pedido.id, []),
    ).rejects.toThrow('ya fue surtido');
  });

  it('rechaza un surtido cuya reserva fue afectada por una merma sin descontar más lotes', async () => {
    const { repo, inventario } = preparar();
    const pedido = await inventario.confirmarPedido(1, {
      fechaEntrega: '2026-12-05',
      lineas: [{ productoId: 1, cantidad: 12 }],
    });
    await inventario.previsualizarSurtido(pedido.id, []);
    await inventario.registrarMerma({ loteId: 2, cantidad: 6, motivo: 'daño' });
    const antes = await repo.listarLotesProducto(1);
    await expect(inventario.surtirPedido(pedido.id, [])).rejects.toThrow(
      'stock mínimo',
    );
    expect(await repo.listarLotesProducto(1)).toEqual(antes);
    expect((await repo.buscarPedido(pedido.id))?.estado).toBe('recibido');
    expect(await repo.listarSurtidosPedido(pedido.id)).toEqual([]);
  });

  it('exige revisar de nuevo una propuesta FEFO que cambió aunque todavía alcance el inventario', async () => {
    const { repo, inventario } = preparar();
    const pedido = await inventario.confirmarPedido(1, {
      fechaEntrega: '2026-12-05',
      lineas: [{ productoId: 1, cantidad: 12 }],
    });
    const prevision = await inventario.previsualizarSurtido(pedido.id, []);
    await inventario.registrarMerma({ loteId: 2, cantidad: 1, motivo: 'daño' });
    const antes = await repo.listarLotesProducto(1);
    await expect(
      inventario.surtirPedido(pedido.id, [], prevision),
    ).rejects.toThrow('Los lotes o cantidades cambiaron');
    expect(await repo.listarLotesProducto(1)).toEqual(antes);
    expect(await repo.listarSurtidosPedido(pedido.id)).toEqual([]);
    expect((await repo.buscarPedido(pedido.id))?.estado).toBe('recibido');
    const actualizada = await inventario.previsualizarSurtido(pedido.id, []);
    expect(actualizada[0].lotes).toEqual([
      { loteId: 2, cantidad: 9 },
      { loteId: 1, cantidad: 3 },
    ]);
    expect(await inventario.surtirPedido(pedido.id, [], actualizada)).toEqual(
      actualizada,
    );
  });

  it('conserva costos válidos y rechaza importes inválidos en el dominio', async () => {
    const { inventario } = preparar();
    const datos = lote(3, 10, '2026-12-10T19:00:00Z');
    for (const costoUnitario of [-1, NaN, Infinity, 1.234, 10000000000]) {
      await expect(
        inventario.registrarLote({ ...datos, costoUnitario }),
      ).rejects.toThrow('costo unitario');
    }
    expect(
      await inventario.registrarLote({ ...datos, costoUnitario: 120.25 }),
    ).toMatchObject({ costoUnitario: 120.25 });
  });

  it('calcula mínimos, semana de Sonora, pérdidas conocidas y ranking sin mezclar unidades', () => {
    const limite = lote(1, 2, '2026-12-07T06:59:59.999Z'); // Domingo en Sonora.
    const fuera = lote(2, 10, '2026-12-07T07:00:00Z');
    fuera.productoId = 2;
    const vencido = lote(3, 3, '2026-12-04T18:00:00Z');
    const sinCosto = lote(4, 0, '2026-12-10T19:00:00Z');
    limite.costoUnitario = 12.34;
    const tablero = calcularTablero(
      {
        productos: [
          producto,
          { ...producto, id: 2, nombre: 'Huevos', unidadMedida: 'caja' },
        ],
        lotes: [limite, fuera, vencido, sinCosto],
        pedidos: [{ id: 1, clienteId: 1, estado: 'recibido', fecha: ahora }],
        mermas: [
          { id: 1, loteId: 1, cantidad: 1.125, motivo: 'daño', fecha: ahora },
          { id: 2, loteId: 4, cantidad: 1, motivo: 'faltante', fecha: ahora },
          {
            id: 3,
            loteId: 1,
            cantidad: 99,
            motivo: 'daño',
            fecha: new Date('2026-12-01T06:59:00Z'),
          },
        ],
        surtidos: [
          { pedidoId: 2, productoId: 1, lotes: [{ loteId: 1, cantidad: 0.5 }] },
          { pedidoId: 3, productoId: 1, lotes: [{ loteId: 1, cantidad: 0.5 }] },
          { pedidoId: 4, productoId: 2, lotes: [{ loteId: 2, cantidad: 100 }] },
        ],
      },
      ahora,
    );
    expect(tablero.productosBajoMinimo).toEqual([
      expect.objectContaining({ productoId: 1, existenciaVigente: 2 }),
    ]);
    expect(tablero.lotesPorCaducar.map((l) => l.id)).toEqual([1]);
    expect(tablero.lotesCaducados.map((l) => l.id)).toEqual([3]);
    expect(tablero.mermaMes).toMatchObject({
      periodo: '2026-12',
      valorConocido: '13.88',
      registros: 2,
      registrosSinCosto: 1,
    });
    expect(tablero.pedidosPendientes).toBe(1);
    expect(tablero.productosMasVendidos[0]).toMatchObject({
      productoId: 1,
      pedidos: 2,
      cantidad: 1,
    });
  });
});
