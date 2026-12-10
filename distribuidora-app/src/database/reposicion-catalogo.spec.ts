import { describe, expect, it } from '@jest/globals';
import { planearReposicion } from './reposicion-catalogo';
import type { Lote, Producto } from '../productos/dominio/entidades';

const ahora = new Date('2026-12-10T19:00:00Z');
const producto: Producto = {
  id: 1,
  nombre: 'Res',
  precioBase: 180,
  presentacion: 'A granel',
  unidadMedida: 'kg',
  stockMinimo: 5,
};
const vencido: Lote = {
  id: 1,
  productoId: 1,
  proveedor: 'Histórico',
  cantidadDisponible: 20,
  fechaIngreso: new Date('2026-11-01'),
  fechaCaducidad: new Date('2026-12-01'),
};

describe('Reposición del catálogo de demostración', () => {
  it('añade dos lotes vigentes sin alterar los vencidos ni inventar costos', () => {
    const copia = structuredClone(vencido);
    const nuevos = planearReposicion(producto, [vencido], [], ahora);
    expect(nuevos.map((lote) => lote.cantidadDisponible)).toEqual([10, 10]);
    expect(nuevos.every((lote) => lote.fechaCaducidad > ahora)).toBe(true);
    expect(nuevos[0].costoUnitario).toBeUndefined();
    expect(vencido).toEqual(copia);
  });
  it('no duplica la reposición del día aunque se consuman sus existencias', () => {
    const lotes = planearReposicion(producto, [], [], ahora).map((lote, i) => ({
      ...lote,
      id: i + 2,
      cantidadDisponible: 0,
    }));
    expect(planearReposicion(producto, lotes, [], ahora)).toEqual([]);
  });
  it('respeta productos inactivos y existencias suficientes', () => {
    expect(
      planearReposicion({ ...producto, activo: false }, [], [], ahora),
    ).toEqual([]);
    expect(
      planearReposicion(
        producto,
        [{ ...vencido, fechaCaducidad: new Date('2026-12-30') }],
        [],
        ahora,
      ),
    ).toEqual([]);
  });
});
