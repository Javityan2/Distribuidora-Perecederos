/** Contrato de respuestas HTTP común al portal y a la aplicación móvil. */
export class ErrorApi extends Error {
  readonly estado?: number;

  constructor(mensaje: string, estado?: number) {
    super(mensaje);
    this.name = "ErrorApi";
    this.estado = estado;
  }
}

export interface Sobre<T> {
  data: T;
}

export interface Rechazo {
  error?: { codigo?: string };
}

export function extraerDatos<T>(sobre: Sobre<T>): T {
  if (!sobre || !Object.hasOwn(sobre, "data")) {
    throw new ErrorApi("El servicio devolvió una respuesta inesperada.");
  }
  return sobre.data;
}

const conflictos = new Map<string, string>([
  ["ProductoInactivoError", "Este producto ya no está disponible. Retíralo del pedido y consulta el catálogo actualizado."],
  ["InventarioInsuficienteError", "La existencia no alcanza para completar el pedido en la fecha elegida. Reduce la cantidad o cambia la fecha."],
  ["StockMinimoComprometidoError", "La cantidad supera lo disponible para reservar. Reduce la cantidad del pedido."],
  ["CantidadInvalidaError", "Escribe una cantidad mayor a cero y de hasta tres decimales."],
  ["FechaEntregaInvalidaError", "Elige una fecha de entrega válida a partir de hoy."],
  ["ImportePedidoInvalidoError", "El importe del pedido supera el máximo permitido. Reduce las cantidades."],
  ["ProductoCaducadoError", "El producto ya no está vigente para esta operación. Actualiza la disponibilidad."],
  ["PedidoYaSurtidoError", "El pedido ya fue surtido. Consulta su estado actualizado."],
  ["EstadoPedidoInvalidoError", "El pedido debe estar surtido para enviarlo y en ruta para marcarlo como entregado."],
  ["FechaInvalidaError", "Revisa las fechas. La caducidad debe ser posterior al ingreso."],
  ["UsuarioInactivoError", "La cuenta está inactiva y no puede realizar esta operación."],
  ["REGISTRO_DUPLICADO", "Ya existe un registro con esos datos."],
  ["CONFLICTO_DATOS", "Los datos cambiaron durante la operación. Actualiza y revisa el pedido antes de volver a intentarlo."],
]);

export function traducirRechazo(
  estado: number | undefined,
  ruta: string,
  codigo?: string,
): ErrorApi {
  if (estado === 401) {
    return new ErrorApi(
      ruta === "/auth/login"
        ? "El correo o la contraseña son incorrectos."
        : "Tu sesión terminó. Vuelve a iniciar sesión.",
      estado,
    );
  }
  if (!estado) return new ErrorApi("No se pudo conectar con el servicio. Intenta de nuevo.");
  if (estado === 403) return new ErrorApi("No tienes permiso para consultar o realizar esta operación.", estado);
  if (estado === 404) return new ErrorApi("No se encontró la información solicitada.", estado);
  if (estado === 409) {
    return new ErrorApi(
      conflictos.get(codigo ?? "") ?? "No se pudo completar la operación con los datos actuales. Actualiza y revisa el pedido.",
      estado,
    );
  }
  if (estado === 400) return new ErrorApi("Revisa los datos e intenta de nuevo.", estado);
  return new ErrorApi("El servicio no pudo completar la operación. Intenta de nuevo.", estado);
}
