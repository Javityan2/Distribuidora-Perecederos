import axios from "axios";
import { ErrorApi, extraerDatos, traducirRechazo } from "../../../compartido/api/respuestas";
import type { Sobre, Rechazo } from "../../../compartido/api/respuestas";
export { ErrorApi } from "../../../compartido/api/respuestas";
import { caducarSesion, leerCredencial } from "../sesion/credencial";

const baseURL = import.meta.env.VITE_API_URL?.trim();
const api = axios.create({ baseURL, timeout: 8000 });

api.interceptors.request.use((config) => {
  const esAcceso = ["/auth/login", "/auth/registro"].includes(config.url ?? "");
  const token = leerCredencial();
  if (token && !esAcceso)
    config.headers.set("Authorization", `Bearer ${token}`);
  return config;
});

async function solicitar<T>(
  ruta: string,
  datos?: object,
  signal?: AbortSignal,
) {
  if (!baseURL)
    throw new ErrorApi(
      "El portal no tiene una dirección de servicio configurada.",
    );
  try {
    const respuesta = await api.request<Sobre<T>>({
      method: datos ? "POST" : "GET",
      url: ruta,
      data: datos,
      signal,
    });
    return extraerDatos(respuesta.data);
  } catch (error) {
    if (!axios.isAxiosError<Rechazo>(error) || axios.isCancel(error))
      throw error;
    const estado = error.response?.status;
    const autorizacion = axios.AxiosHeaders.from(error.config?.headers).get(
      "Authorization",
    );
    if (
      estado === 401 &&
      typeof autorizacion === "string" &&
      autorizacion.startsWith("Bearer ")
    ) {
      caducarSesion(autorizacion.slice(7));
    }
    throw traducirRechazo(estado, ruta, error.response?.data?.error?.codigo);
  }
}

export const consultar = <T>(ruta: string, signal?: AbortSignal) =>
  solicitar<T>(ruta, undefined, signal);
export const enviar = <T>(ruta: string, datos: object) =>
  solicitar<T>(ruta, datos);
