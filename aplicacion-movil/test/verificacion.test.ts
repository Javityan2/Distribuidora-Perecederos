import assert from 'node:assert/strict';
import { test } from 'node:test';
import { comprobarLote, identificadorLote, loteDeEtiqueta, lotesVerificados } from '../src/pedidos/verificacion.ts';
import type { MovimientoSurtido } from '../src/api/contrato';

const plan: MovimientoSurtido[] = [{ pedidoId: 8, productoId: 1, lotes: [{ loteId: 6, cantidad: 8 }, { loteId: 7, cantidad: 4 }] }];

test('el lector acepta exclusivamente etiquetas de SALO con un ID de lote válido', () => {
  assert.equal(loteDeEtiqueta('SALO:LOTE:6'), 6);
  assert.equal(loteDeEtiqueta(' SALO:LOTE:4294967295 '), 4294967295);
  for (const texto of ['6', 'https://example.com/6', '{"loteId":6}', 'SALO:LOTE:0', 'SALO:LOTE:-6',
    'SALO:LOTE:6.2', 'SALO:LOTE:6x', 'SALO:LOTE:4294967296', 'SALO:LOTE:06']) {
    assert.throws(() => loteDeEtiqueta(texto));
  }
});

test('la alternativa manual exige un ID entero y rechaza un lote distinto del esperado', () => {
  assert.equal(identificadorLote(' 6 '), 6);
  for (const texto of ['', '0', '-1', '6.5', '6kg', '1e2', '4294967296']) assert.throws(() => identificadorLote(texto));
  assert.doesNotThrow(() => comprobarLote(6, 6));
  assert.throws(() => comprobarLote(7, 6), /corresponde al lote #7.*necesita el lote #6/);
});

test('un plan necesita todos sus lotes y admite la alternativa manual sin aceptar verificaciones ajenas', () => {
  assert.equal(lotesVerificados(plan, new Map([[6, 'camara']])), false);
  assert.equal(lotesVerificados(plan, new Map([[6, 'camara'], [7, 'manual']])), true);
  assert.equal(lotesVerificados(plan, new Map([[8, 'manual']])), false);
  assert.equal(lotesVerificados([], new Map()), false);
});
