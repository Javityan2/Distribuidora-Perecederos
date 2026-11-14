export type { Producto } from '../../../distribuidora-app/src/productos/dominio/entidades';
export type { Usuario } from '../../../distribuidora-app/src/usuarios/dominio/entidades';
export type { Credencial, Credenciales } from '../../../distribuidora-app/src/usuarios/dominio/contrato-sesion';
export type { ProductoPortal } from '../../../distribuidora-app/src/productos/dominio/producto-portal';
import type { Pedido as PedidoDominio } from '../../../distribuidora-app/src/productos/dominio/entidades';
export type Pedido = Omit<PedidoDominio, 'fecha'> & { fecha: string };
export type { LineaPedido } from '../../../distribuidora-app/src/productos/dominio/entidades';
export type { ConfirmacionPedido } from '../../../distribuidora-app/src/productos/dominio/pedido-portal';
export type { RegistroCliente } from '../../../distribuidora-app/src/usuarios/dominio/contrato-sesion';
