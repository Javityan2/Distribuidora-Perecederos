import { ErrorApi } from '../../../compartido/api/respuestas.ts';

export const direccionInicial = process.env.EXPO_PUBLIC_API_URL?.trim() ?? '';

export function normalizarDireccion(valor: string): string {
  try {
    const url = new URL(valor.trim());
    if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password || url.search || url.hash) {
      throw new Error('Dirección no admitida');
    }
    if (['localhost', '127.0.0.1', '[::1]', '0.0.0.0'].includes(url.hostname.toLowerCase())) {
      throw new ErrorApi('En el teléfono, usa la dirección IP de la computadora que ejecuta el servicio.');
    }
    return url.toString().replace(/\/+$/, '');
  } catch (error) {
    if (error instanceof ErrorApi) throw error;
    throw new ErrorApi('Escribe una dirección HTTP o HTTPS válida, por ejemplo http://192.168.1.100:3000.');
  }
}
