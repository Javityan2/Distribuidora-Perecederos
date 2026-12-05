export type { Usuario } from "../../../../distribuidora-app/src/usuarios/dominio/entidades";
export type {
  Credencial,
  Credenciales,
} from "../../../../distribuidora-app/src/usuarios/dominio/contrato-sesion";
import type { calcularTablero } from "../../../../distribuidora-app/src/productos/dominio/tablero";

type Serializado<T> = T extends Date
  ? string
  : T extends readonly (infer U)[]
    ? Serializado<U>[]
    : T extends object
      ? { [K in keyof T]: Serializado<T[K]> }
      : T;
export type TableroAlmacen = Serializado<ReturnType<typeof calcularTablero>>;
export interface Sobre<T> {
  data: T;
}

export type {
  Producto,
  NuevoProducto,
} from "../../../../distribuidora-app/src/productos/dominio/entidades";
import type { Lote as LoteDominio } from "../../../../distribuidora-app/src/productos/dominio/entidades";
export type Lote = Serializado<LoteDominio>;
export type LoteAlmacen = Lote & {
  nombreProducto: string;
  unidadMedida: string;
};
export type NuevoLote = Omit<Lote, "id">;

import type {
  Merma as MermaDominio,
  Pedido as PedidoDominio,
} from "../../../../distribuidora-app/src/productos/dominio/entidades";
import type { Usuario as UsuarioDominio } from "../../../../distribuidora-app/src/usuarios/dominio/entidades";
export type {
  EstadoPedido,
  MotivoMerma,
  MovimientoSurtido,
  LineaPedido,
} from "../../../../distribuidora-app/src/productos/dominio/entidades";
export type Merma = Serializado<MermaDominio>;
export type NuevaMerma = Omit<Merma, "id" | "fecha">;
export type Pedido = Serializado<PedidoDominio>;
export type Cliente = Pick<
  UsuarioDominio,
  "id" | "nombre" | "correo" | "activo"
>;
