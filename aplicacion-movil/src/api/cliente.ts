import axios from 'axios';
import { ErrorApi, extraerDatos, traducirRechazo } from '../../../compartido/api/respuestas.ts';
import type { Rechazo, Sobre } from '../../../compartido/api/respuestas.ts';

export function crearCliente(
  direccion: string,
  leerToken: () => string | null,
  caducar: (token: string) => void,
) {
  const api = axios.create({ baseURL: direccion, timeout: 10000 });
  api.interceptors.request.use((config) => {
    const token = leerToken();
    if (token && config.url !== '/auth/login') {
      config.headers.set('Authorization', `Bearer ${token}`);
    }
    return config;
  });

  async function solicitar<T>(ruta: string, datos?: object, signal?: AbortSignal): Promise<T> {
    try {
      const respuesta = await api.request<Sobre<T>>({
        method: datos === undefined ? 'GET' : 'POST',
        url: ruta,
        data: datos,
        signal,
      });
      return extraerDatos(respuesta.data);
    } catch (error) {
      if (!axios.isAxiosError<Rechazo>(error) || axios.isCancel(error)) throw error;
      const estado = error.response?.status;
      const autorizacion = axios.AxiosHeaders.from(error.config?.headers).get('Authorization');
      if (estado === 401 && typeof autorizacion === 'string' && autorizacion.startsWith('Bearer ')) {
        caducar(autorizacion.slice(7));
      }
      const codigo = error.response?.data?.error?.codigo;
      if (estado === 409 && codigo === 'PrevisionSurtidoDesactualizadaError') {
        throw new ErrorApi('Los lotes o las cantidades cambiaron. Actualiza el pedido y revisa nuevamente la propuesta y sus etiquetas.', estado);
      }
      if (estado === 409 && ['InventarioInsuficienteError', 'StockMinimoComprometidoError'].includes(codigo ?? '')) {
        throw new ErrorApi('La existencia vigente no permite surtir este pedido. Actualiza la consulta y revisa el inventario en el panel.', estado);
      }
      throw traducirRechazo(estado, ruta, error.response?.data?.error?.codigo);
    }
  }

  return {
    consultar: <T>(ruta: string, signal?: AbortSignal) => solicitar<T>(ruta, undefined, signal),
    enviar: <T>(ruta: string, datos: object, signal?: AbortSignal) => solicitar<T>(ruta, datos, signal),
  };
}

export type ClienteApi = ReturnType<typeof crearCliente>;
