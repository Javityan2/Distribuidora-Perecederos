import axios from "axios";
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

const mensajesConflicto = new Map<string, string>([
  ["ProductoInactivoError", "Este producto ya no está disponible. Retíralo del pedido y consulta el catálogo actualizado."],
  [
    "InventarioInsuficienteError",
    "La existencia no alcanza para completar el pedido en la fecha elegida. Reduce la cantidad o cambia la fecha.",
  ],
  [
    "StockMinimoComprometidoError",
    "La cantidad supera lo disponible para reservar. Reduce la cantidad del pedido.",
  ],
  [
    "CantidadInvalidaError",
    "Escribe una cantidad mayor a cero y de hasta tres decimales.",
  ],
  [
    "FechaEntregaInvalidaError",
    "Elige una fecha de entrega válida a partir de hoy.",
  ],
  [
    "ImportePedidoInvalidoError",
    "El importe del pedido supera el máximo permitido. Reduce las cantidades.",
  ],
  [
    "ProductoCaducadoError",
    "El producto ya no está vigente para esta operación. Actualiza la disponibilidad.",
  ],
  [
    "PedidoYaSurtidoError",
    "El pedido ya fue surtido. Consulta su estado actualizado.",
  ],
  [
    "EstadoPedidoInvalidoError",
    "El pedido debe estar surtido para enviarlo y en ruta para marcarlo como entregado.",
  ],
  [
    "FechaInvalidaError",
    "Revisa las fechas. La caducidad debe ser posterior al ingreso.",
  ],
  [
    "UsuarioInactivoError",
    "La cuenta está inactiva y no puede realizar esta operación.",
  ],
  ["REGISTRO_DUPLICADO", "Ya existe un registro con esos datos."],
  [
    "CONFLICTO_DATOS",
    "Los datos cambiaron durante la operación. Actualiza y revisa el pedido antes de volver a intentarlo.",
  ],
]);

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
  error?: { codigo?: string };
}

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
    if (!respuesta.data || !Object.hasOwn(respuesta.data, "data")) {
      throw new ErrorApi("El servicio devolvió una respuesta inesperada.");
    }
    return respuesta.data.data;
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
    if (estado === 401) {
      throw new ErrorApi(
        ruta === "/auth/login"
          ? "El correo o la contraseña son incorrectos."
          : "Tu sesión terminó. Vuelve a iniciar sesión.",
        estado,
      );
    }
    if (!estado)
      throw new ErrorApi(
        "No se pudo conectar con el servicio. Intenta de nuevo.",
      );
    if (estado === 403)
      throw new ErrorApi(
        "No tienes permiso para consultar o realizar esta operación.",
        estado,
      );
    if (estado === 404)
      throw new ErrorApi("No se encontró la información solicitada.", estado);
    if (estado === 409) {
      const codigo = error.response?.data?.error?.codigo;
      const mensaje =
        mensajesConflicto.get(codigo ?? "") ??
        "No se pudo completar la operación con los datos actuales. Actualiza y revisa el pedido.";
      throw new ErrorApi(mensaje, estado);
    }
    if (estado === 400)
      throw new ErrorApi("Revisa los datos e intenta de nuevo.", estado);
    throw new ErrorApi(
      "El servicio no pudo completar la operación. Intenta de nuevo.",
      estado,
    );
  }
}

export const consultar = <T>(ruta: string, signal?: AbortSignal) =>
  solicitar<T>(ruta, undefined, signal);
export const enviar = <T>(ruta: string, datos: object) =>
  solicitar<T>(ruta, datos);
