export type { Credencial, Credenciales } from '../../../distribuidora-app/src/usuarios/dominio/contrato-sesion';
export type { Usuario } from '../../../distribuidora-app/src/usuarios/dominio/entidades';
import type { Pedido as PedidoDominio, Lote as LoteDominio } from '../../../distribuidora-app/src/productos/dominio/entidades';
import type { Usuario } from '../../../distribuidora-app/src/usuarios/dominio/entidades';
export type { EstadoPedido, MovimientoSurtido, Producto } from '../../../distribuidora-app/src/productos/dominio/entidades';

export type Pedido = Omit<PedidoDominio, 'fecha'> & { fecha: string };
export type Lote = Omit<LoteDominio, 'fechaIngreso' | 'fechaCaducidad'> & {
  fechaIngreso: string;
  fechaCaducidad: string;
};
export type Cliente = Pick<Usuario, 'id' | 'nombre' | 'correo' | 'activo'>;
