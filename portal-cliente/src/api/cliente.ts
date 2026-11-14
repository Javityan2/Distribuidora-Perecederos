import axios from 'axios';
import { caducarSesion, leerCredencial } from '../sesion/credencial';

const baseURL = import.meta.env.VITE_API_URL?.trim();
const api = axios.create({ baseURL, timeout: 8000 });

export class ErrorApi extends Error {
  readonly estado?: number;

  constructor(mensaje: string, estado?: number) {
    super(mensaje);
    this.estado = estado;
  }
}

interface Sobre<T> {
  data: T;
}

interface Rechazo {
  error?: { codigo?: string; mensaje?: string | string[] };
}

async function solicitar<T>(ruta: string, datos?: object, signal?: AbortSignal) {
  if (!baseURL) throw new ErrorApi('El portal no tiene una dirección de servicio configurada.');
  const token = ruta.startsWith('/auth/login') || ruta.startsWith('/auth/registro')
    ? undefined
    : leerCredencial();
  try {
    const respuesta = await api.request<Sobre<T>>({
      method: datos ? 'POST' : 'GET',
      url: ruta,
      data: datos,
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      signal,
    });
    if (!respuesta.data || !Object.hasOwn(respuesta.data, 'data')) {
      throw new ErrorApi('El servicio devolvió una respuesta inesperada.');
    }
    return respuesta.data.data;
  } catch (error) {
    if (!axios.isAxiosError<Rechazo>(error) || axios.isCancel(error)) throw error;
    const estado = error.response?.status;
    if (estado === 401 && token) caducarSesion(token);
    const mensaje = error.response?.data?.error?.mensaje;
    if (estado === 401) {
      throw new ErrorApi(ruta === '/auth/login'
        ? 'El correo o la contraseña son incorrectos.'
        : 'Tu sesión terminó. Vuelve a iniciar sesión.', estado);
    }
    if (!estado) throw new ErrorApi('No se pudo conectar con el servicio. Intenta de nuevo.');
    if (estado === 403) throw new ErrorApi('No tienes permiso para consultar o realizar esta operación.', estado);
    if (estado === 404) throw new ErrorApi('No se encontró la información solicitada.', estado);
    if (estado === 409 && typeof mensaje === 'string') throw new ErrorApi(mensaje, estado);
    if (estado === 400) throw new ErrorApi('Revisa los datos e intenta de nuevo.', estado);
    throw new ErrorApi('El servicio no pudo completar la operación. Intenta de nuevo.', estado);
  }
}

export const consultar = <T>(ruta: string, signal?: AbortSignal) => solicitar<T>(ruta, undefined, signal);
export const enviar = <T>(ruta: string, datos: object) => solicitar<T>(ruta, datos);
