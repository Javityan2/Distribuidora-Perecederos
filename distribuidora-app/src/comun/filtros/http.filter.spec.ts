import { describe, expect, it, jest } from '@jest/globals';
import type { ArgumentsHost } from '@nestjs/common';
import { HttpErrorFilter } from './http.filter';
import { MermaNoEncontradaError } from '../../productos/dominio/errores';

describe('Traducción HTTP de errores de consulta', () => {
  it('responde 404 para una merma que no existe y conserva su código de dominio', () => {
    const respuesta = { status: jest.fn(), json: jest.fn() };
    respuesta.status.mockReturnValue(respuesta);
    const contexto = {
      getRequest: () => ({ path: '/mermas/999', peticionId: 'consulta-merma' }),
      getResponse: () => respuesta,
    };
    const host = { switchToHttp: () => contexto } as unknown as ArgumentsHost;
    new HttpErrorFilter().catch(new MermaNoEncontradaError(999), host);
    expect(respuesta.status).toHaveBeenCalledWith(404);
    expect(respuesta.json).toHaveBeenCalledWith(
      expect.objectContaining({
        data: null,
        error: {
          codigo: 'MermaNoEncontradaError',
          mensaje: 'No existe la merma 999',
        },
        meta: expect.objectContaining({
          statusCode: 404,
          requestId: 'consulta-merma',
        }),
      }),
    );
  });
});
