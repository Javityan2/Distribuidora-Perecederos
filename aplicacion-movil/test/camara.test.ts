import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { PermissionResponse } from 'expo';
import { revisarCamara, RevisionActual } from '../src/pedidos/estado-camara.ts';

const concedido = { granted: true, status: 'granted', canAskAgain: true, expires: 'never' } as PermissionResponse;
const denegado = { granted: false, status: 'denied', canAskAgain: false, expires: 'never' } as PermissionResponse;
const disponible = async () => true;

test('Android reconoce el permiso denegado sin ejecutar la comprobación exclusiva de web', async () => {
  let disponibilidadConsultada = false;
  const resultado = await revisarCamara('android', async () => denegado, async () => {
    disponibilidadConsultada = true;
    throw new Error('Método no disponible en Android');
  });
  assert.equal(resultado.estado, 'denegado');
  assert.equal(resultado.permiso?.canAskAgain, false);
  assert.equal(disponibilidadConsultada, false);
});

test('Android con permiso pasa al montaje nativo aunque isAvailableAsync no exista', async () => {
  const resultado = await revisarCamara('android', async () => concedido, async () => {
    throw new Error('Método no disponible en Android');
  });
  assert.equal(resultado.estado, 'vista');
});

test('web detecta un aparato sin cámara y los errores mantienen la alternativa de fallo', async () => {
  assert.equal((await revisarCamara('web', async () => concedido, async () => false)).estado, 'no-disponible');
  assert.equal((await revisarCamara('android', async () => { throw new Error('Error nativo'); }, disponible)).estado, 'fallo');
  const inicial = { ...denegado, status: 'undetermined', canAskAgain: true } as PermissionResponse;
  assert.equal((await revisarCamara('android', async () => inicial, disponible)).estado, 'permiso');
});

test('un permiso anterior o un error de un montaje cerrado no reemplazan la revisión actual', async () => {
  const revision = new RevisionActual();
  let resolver: ((permiso: PermissionResponse) => void) | undefined;
  const primera = revision.iniciar();
  const lenta = revisarCamara('android', () => new Promise((resolve) => { resolver = resolve; }), disponible);
  const segunda = revision.iniciar();
  const actual = await revisarCamara('android', async () => denegado, disponible);
  assert.equal(actual.estado, 'denegado');
  assert.ok(resolver);
  resolver(concedido);
  await lenta;
  assert.equal(revision.vigente(primera), false);
  assert.equal(revision.vigente(segunda), true);
  revision.cancelar();
  assert.equal(revision.vigente(segunda), false);
});
