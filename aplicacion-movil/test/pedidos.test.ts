import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { ClienteApi } from '../src/api/cliente';
import type { Cliente, Pedido, Producto, Lote, MovimientoSurtido } from '../src/api/contrato';
import { confirmarSurtido, consultarDetalle, consultarListado, consultarPrevision } from '../src/pedidos/pedidos.service.ts';
import { filtrarPedidos, filasMovimiento } from '../src/pedidos/presentacion.ts';

const pedido: Pedido = {
  id: 7, clienteId: 2, fecha: '2026-12-10T18:00:00.000Z', estado: 'recibido',
  confirmacion: {
    fechaEntrega: '2026-12-11', totalCentavos: 240000,
    renglones: [{ productoId: 3, cantidad: 12, nombre: 'Res confirmada', unidadMedida: 'kg',
      precioUnitarioCentavos: 20000, subtotalCentavos: 240000 }],
  },
};
const clientes: Cliente[] = [{ id: 2, nombre: 'Restaurante Sánchez', correo: 'restaurante@example.com', activo: true }];
const productos: Producto[] = [{ id: 3, nombre: 'Nombre actual', unidadMedida: 'kg', presentacion: 'A granel', precioBase: 250, stockMinimo: 2 }];
const lotes: Lote[] = [
  { id: 4, productoId: 3, cantidadDisponible: 8, proveedor: 'Proveedor A', fechaIngreso: '2026-12-01T12:00:00.000Z', fechaCaducidad: '2026-12-15T12:00:00.000Z' },
  { id: 5, productoId: 3, cantidadDisponible: 10, proveedor: 'Proveedor B', fechaIngreso: '2026-12-01T12:00:00.000Z', fechaCaducidad: '2026-12-20T12:00:00.000Z' },
];
const movimientos: MovimientoSurtido[] = [{ pedidoId: 7, productoId: 3, lotes: [{ loteId: 4, cantidad: 8 }, { loteId: 5, cantidad: 4 }] }];

function servicio(p: Pedido = pedido) {
  const llamadas: { metodo: string; ruta: string; datos?: object }[] = [];
  const respuestas = new Map<string, unknown>([
    ['/pedidos', [p]], ['/pedidos/7', p], ['/administracion/clientes', clientes],
    ['/administracion/productos', productos], ['/administracion/lotes', lotes], ['/pedidos/7/surtidos', movimientos],
  ]);
  const api: ClienteApi = {
    async consultar<T>(ruta: string) {
      llamadas.push({ metodo: 'GET', ruta });
      if (!respuestas.has(ruta)) throw new Error(`Ruta inesperada: ${ruta}`);
      return respuestas.get(ruta) as T;
    },
    async enviar<T>(ruta: string, datos: object) {
      llamadas.push({ metodo: 'POST', ruta, datos });
      assert.equal(ruta, '/pedidos/7/prevision-surtido');
      return movimientos as T;
    },
  };
  return { api, llamadas };
}

test('el listado busca por identificador y nombre sin acentos y distingue pendientes de historial', () => {
  const surtido: Pedido = { ...pedido, id: 8, estado: 'surtido' };
  const anterior: Pedido = { id: 9, clienteId: 2, fecha: pedido.fecha, estado: 'recibido' };
  assert.deepEqual(filtrarPedidos([pedido, surtido, anterior], clientes, 'sanchez', true).map((p) => p.id), [9, 7]);
  assert.deepEqual(filtrarPedidos([pedido, surtido], clientes, '#8', false).map((p) => p.id), [8]);
  assert.equal(filtrarPedidos([pedido, surtido], clientes, '#8', true).length, 0);
  assert.equal(filtrarPedidos([pedido], clientes, 'inexistente', false).length, 0);
});

test('consultar un pedido recibido no solicita ni modifica movimientos de surtido', async () => {
  const { api, llamadas } = servicio();
  const signal = new AbortController().signal;
  const lista = await consultarListado(api, signal);
  assert.equal(lista.pedidos[0]?.id, 7);
  const detalle = await consultarDetalle(api, 7, signal);
  assert.equal(detalle.cliente?.nombre, 'Restaurante Sánchez');
  assert.deepEqual(detalle.movimientos, []);
  assert.ok(llamadas.every((l) => l.metodo === 'GET'));
  assert.ok(!llamadas.some((l) => l.ruta.endsWith('/surtidos')));
});

test('la propuesta utiliza los renglones guardados por el servicio y solo llama al endpoint de lectura', async () => {
  const { api, llamadas } = servicio();
  const plan = await consultarPrevision(api, pedido, new AbortController().signal);
  assert.deepEqual(plan.movimientos, movimientos);
  assert.deepEqual(llamadas, [
    { metodo: 'POST', ruta: '/pedidos/7/prevision-surtido', datos: { lineas: [] } },
    { metodo: 'GET', ruta: '/administracion/lotes' },
  ]);
  const filas = filasMovimiento(pedido, productos, plan.lotes, plan.movimientos);
  assert.deepEqual(filas.map((f) => [f.loteId, f.cantidad]), [[4, 8], [5, 4]]);
  assert.equal(filas[0]?.nombre, 'Res confirmada');
  assert.equal(filas[0]?.proveedor, 'Proveedor A');
  assert.equal(pedido.confirmacion?.renglones[0]?.precioUnitarioCentavos, 20000);
});

test('el historial muestra los movimientos reales y no inventa renglones para pedidos anteriores', async () => {
  const antiguo: Pedido = { id: 7, clienteId: 2, fecha: pedido.fecha, estado: 'surtido' };
  const { api, llamadas } = servicio(antiguo);
  const detalle = await consultarDetalle(api, 7, new AbortController().signal);
  assert.deepEqual(detalle.movimientos, movimientos);
  assert.ok(llamadas.some((l) => l.metodo === 'GET' && l.ruta === '/pedidos/7/surtidos'));
  assert.equal(detalle.pedido.confirmacion, undefined);
  await assert.rejects(consultarPrevision(api, antiguo, new AbortController().signal), /renglones confirmados/);
  assert.ok(!llamadas.some((l) => l.metodo === 'POST'));
});

test('confirmar exige todos los lotes y envía exactamente el plan revisado sin recalcular FEFO', async () => {
  const { api, llamadas } = servicio();
  await assert.rejects(confirmarSurtido(api, pedido, movimientos, new Map([[4, 'camara']])), /Comprueba todos/);
  assert.equal(llamadas.length, 0);
  const enviados: { ruta: string; datos: object }[] = [];
  const escritura: ClienteApi = { ...api, async enviar<T>(ruta: string, datos: object) {
    enviados.push({ ruta, datos });
    return movimientos as T;
  } };
  assert.deepEqual(await confirmarSurtido(escritura, pedido, movimientos, new Map([[4, 'camara'], [5, 'manual']])), movimientos);
  assert.deepEqual(enviados, [{ ruta: '/pedidos/7/surtidos', datos: {
    lineas: [], prevision: [{ productoId: 3, lotes: [{ loteId: 4, cantidad: 8 }, { loteId: 5, cantidad: 4 }] }],
  } }]);
  await assert.rejects(confirmarSurtido(escritura, { ...pedido, estado: 'surtido' }, movimientos,
    new Map([[4, 'camara'], [5, 'manual']])), /Comprueba todos/);
  assert.equal(enviados.length, 1);
});
