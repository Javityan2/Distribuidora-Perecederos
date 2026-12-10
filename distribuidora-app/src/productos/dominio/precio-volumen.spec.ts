import { describe, expect, it } from '@jest/globals';
import { calcularPrecioVolumen } from './precio-volumen';
import { preparar } from '../../escenarios';

describe('Precio por volumen', () => {
  it('aplica el umbral por producto y admite cantidades con tres decimales', () => {
    expect(calcularPrecioVolumen(180, 9.999).descuentoPorcentaje).toBe(0);
    expect(calcularPrecioVolumen(180, 10)).toEqual({
      precioListaCentavos: 18000,
      descuentoPorcentaje: 5,
      descuentoCentavos: 9000,
      precioUnitarioCentavos: 17100,
      subtotalCentavos: 171000,
    });
    expect(calcularPrecioVolumen(180, 2).subtotalCentavos).toBe(36000);
  });

  it('redondea primero el precio unitario para que coincida con el subtotal', () => {
    expect(calcularPrecioVolumen(28.75, 10.001)).toMatchObject({
      precioUnitarioCentavos: 2731,
      subtotalCentavos: 27313,
    });
  });

  it('agrupa renglones y conserva el precio confirmado después de cambiar el catálogo', async () => {
    const { servicio, repo } = preparar();
    const pedido = await servicio.confirmarPedido(1, {
      fechaEntrega: '2026-10-20',
      lineas: [
        { productoId: 1, cantidad: 5 },
        { productoId: 1, cantidad: 5 },
      ],
    });
    expect(pedido.confirmacion?.renglones).toHaveLength(1);
    expect(pedido.confirmacion?.totalCentavos).toBe(171000);
    const producto = await repo.buscarProducto(1);
    if (producto)
      await repo.actualizarProducto({ ...producto, precioBase: 999 });
    expect((await repo.buscarPedido(pedido.id))?.confirmacion).toEqual(
      pedido.confirmacion,
    );
  });

  it('no combina cantidades de productos distintos para alcanzar el umbral', async () => {
    const { servicio, repo } = preparar();
    const segundo = await repo.crearProducto({
      nombre: 'Huevos',
      presentacion: 'Caja',
      unidadMedida: 'caja',
      precioBase: 48,
      stockMinimo: 0,
    });
    await servicio.registrarLote({
      productoId: segundo.id,
      proveedor: 'Prueba',
      cantidadDisponible: 20,
      fechaIngreso: new Date('2026-10-19'),
      fechaCaducidad: new Date('2026-10-30'),
    });
    const pedido = await servicio.confirmarPedido(1, {
      fechaEntrega: '2026-10-20',
      lineas: [
        { productoId: 1, cantidad: 5 },
        { productoId: segundo.id, cantidad: 5 },
      ],
    });
    expect(
      pedido.confirmacion?.renglones.map((r) => r.descuentoPorcentaje),
    ).toEqual([0, 0]);
    expect(pedido.confirmacion?.totalCentavos).toBe(114000);
  });
});
