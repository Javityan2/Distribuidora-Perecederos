import { HttpErrorResponse } from "@angular/common/http";

export class ErrorApi extends Error {
  constructor(
    mensaje: string,
    readonly estado?: number,
    readonly codigo?: string,
  ) {
    super(mensaje);
  }
}
const conflictos = new Map<string, string>([
  [
    "InventarioInsuficienteError",
    "Las existencias no alcanzan para completar la operación. Actualiza el inventario o revisa las cantidades.",
  ],
  [
    "StockMinimoComprometidoError",
    "El surtido dejaría menos del stock mínimo. Registra un ingreso antes de continuar.",
  ],
  [
    "CantidadInvalidaError",
    "La cantidad debe ser mayor a cero y tener hasta tres decimales.",
  ],
  [
    "ProductoCaducadoError",
    "El lote ya está caducado y no puede ingresarse ni venderse.",
  ],
  [
    "ProductoInactivoError",
    "El producto está desactivado. Reactívalo antes de registrar nuevas entradas.",
  ],
  [
    "UnidadProductoInvalidaError",
    "La unidad de medida no puede cambiar porque el producto ya tiene historial.",
  ],
  [
    "CostoInvalidoError",
    "El costo debe ser no negativo y tener hasta dos decimales.",
  ],
  [
    "PedidoYaSurtidoError",
    "El pedido ya fue surtido. Consulta el estado actualizado.",
  ],
  [
    "PrevisionSurtidoDesactualizadaError",
    "Los lotes o cantidades cambiaron. Revisa nuevamente la propuesta antes de confirmar.",
  ],
  [
    "EstadoPedidoInvalidoError",
    "El pedido debe estar surtido para enviarlo y en ruta para entregarlo.",
  ],
  [
    "FechaInvalidaError",
    "La fecha de caducidad debe ser posterior al ingreso.",
  ],
  [
    "FechaEntregaInvalidaError",
    "La fecha de entrega debe ser válida y no anterior a hoy.",
  ],
  ["REGISTRO_DUPLICADO", "Ya existe un registro con esos datos."],
  [
    "CONFLICTO_DATOS",
    "Los datos cambiaron durante la operación. Actualiza la consulta antes de continuar.",
  ],
]);
export function traducirError(error: unknown): ErrorApi {
  if (error instanceof ErrorApi) return error;
  if (!(error instanceof HttpErrorResponse))
    return new ErrorApi("No se pudo completar la operación. Intenta de nuevo.");
  const cuerpo: unknown = error.error;
  const detalle =
    cuerpo && typeof cuerpo === "object" && "error" in cuerpo
      ? cuerpo.error
      : null;
  const codigo =
    detalle &&
    typeof detalle === "object" &&
    "codigo" in detalle &&
    typeof detalle.codigo === "string"
      ? detalle.codigo
      : undefined;
  const mensajes: Record<number, string> = {
    0: "No se pudo conectar con el servicio. Comprueba la conexión e intenta de nuevo.",
    400: "Revisa los campos del formulario. Hay datos que no son válidos.",
    401: "El correo o la contraseña no son correctos, o la cuenta está inactiva.",
    403: "Tu cuenta no tiene permiso para realizar esta operación.",
    404: "El registro solicitado no existe.",
    409:
      conflictos.get(codigo ?? "") ??
      "La operación entra en conflicto con los datos actuales. Actualiza la consulta e intenta de nuevo.",
  };
  return new ErrorApi(
    mensajes[error.status] ??
      "El servicio no pudo completar la operación. Intenta de nuevo.",
    error.status,
    codigo,
  );
}
