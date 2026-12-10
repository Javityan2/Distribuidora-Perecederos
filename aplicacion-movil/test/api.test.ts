import assert from 'node:assert/strict';
import { test } from 'node:test';
import axios, { AxiosError } from 'axios';
import { extraerDatos, ErrorApi, traducirRechazo } from '../../compartido/api/respuestas.ts';
import { normalizarDireccion } from '../src/api/configuracion.ts';
import { crearCliente } from '../src/api/cliente.ts';

test('la configuración admite la API de red y rechaza direcciones locales o con credenciales', () => {
  assert.equal(normalizarDireccion(' http://192.168.1.100:3000/ '), 'http://192.168.1.100:3000');
  assert.equal(normalizarDireccion('https://salo.example.com/api/'), 'https://salo.example.com/api');
  for (const url of ['localhost', 'http://localhost:3000', 'http://127.0.0.1:3000', 'http://[::1]:3000',
    'http://0.0.0.0:3000', 'https://usuario:clave@example.com', 'file:///archivo', 'https://example.com?token=secreto']) {
    assert.throws(() => normalizarDireccion(url), ErrorApi);
  }
});

test('el contrato conserva respuestas vacías válidas y rechaza un sobre inesperado', () => {
  assert.deepEqual(extraerDatos({ data: [] }), []);
  assert.equal(extraerDatos({ data: null }), null);
  assert.throws(() => extraerDatos({} as { data: never }), ErrorApi);
});

test('los conflictos se interpretan por código y distinguen acceso de sesión vencida', () => {
  assert.equal(traducirRechazo(409, '/pedidos/1/surtidos', 'PedidoYaSurtidoError').message,
    'El pedido ya fue surtido. Consulta su estado actualizado.');
  assert.match(traducirRechazo(401, '/auth/login').message, /incorrectos/);
  assert.match(traducirRechazo(401, '/auth/perfil').message, /sesión terminó/);
  assert.equal(traducirRechazo(403, '/auth/perfil').estado, 403);
});

test('el cliente agrega Bearer automáticamente, omite login y notifica el token que recibió 401', async () => {
  const anterior = axios.defaults.adapter;
  const recibidas: { ruta?: string; autorizacion: unknown }[] = [];
  let responderRechazo: (() => void) | undefined;
  axios.defaults.adapter = async (config) => {
    recibidas.push({ ruta: config.url, autorizacion: config.headers.get('Authorization') });
    const respuesta = { config, status: 200, statusText: 'OK', headers: {}, data: { data: { id: 1 } } as unknown };
    if (config.url === '/rechazo') {
      await new Promise<void>((resolve) => { responderRechazo = resolve; });
      respuesta.status = 401;
      respuesta.data = { data: null, error: { codigo: 'HTTP_401' } };
      throw new AxiosError('Sesión vencida', 'ERR_BAD_REQUEST', config, undefined, respuesta);
    }
    if (config.url === '/malformada') respuesta.data = { message: 'sin sobre' };
    return respuesta;
  };
  try {
  let token = 'credencial-anterior';
  const vencidas: string[] = [];
  const api = crearCliente('https://salo.example.com', () => token, (enviado) => { vencidas.push(enviado); });
  assert.deepEqual(await api.enviar('/auth/login', { correo: 'personal@example.com', password: 'prueba' }), { id: 1 });
  assert.equal(recibidas.at(-1)?.autorizacion, undefined);
  await api.consultar('/auth/perfil');
  assert.equal(recibidas.at(-1)?.autorizacion, 'Bearer credencial-anterior');
  const rechazo = api.consultar('/rechazo');
  const verificacion = assert.rejects(rechazo, (error: unknown) => error instanceof ErrorApi && error.estado === 401);
  await new Promise<void>((resolve) => setImmediate(resolve));
  token = 'credencial-actual';
  assert.ok(responderRechazo);
  responderRechazo();
  await verificacion;
  assert.deepEqual(vencidas, ['credencial-anterior']);
  await api.consultar('/auth/perfil');
  assert.equal(recibidas.at(-1)?.autorizacion, 'Bearer credencial-actual');
  await assert.rejects(api.consultar('/malformada'), /respuesta inesperada/);
  } finally {
    axios.defaults.adapter = anterior;
  }
});
