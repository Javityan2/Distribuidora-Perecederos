import type { LineaPedido, Producto } from './entidades';

export interface ConfirmacionPedido {
  fechaEntrega: string;
  lineas: LineaPedido[];
}

export interface RenglonPedido extends LineaPedido {
  nombre: string;
  unidadMedida: Producto['unidadMedida'];
  precioListaCentavos?: number;
  descuentoPorcentaje?: number;
  descuentoCentavos?: number;
  precioUnitarioCentavos: number;
  subtotalCentavos: number;
}

export interface DatosPedidoConfirmado {
  fechaEntrega: string;
  renglones: RenglonPedido[];
  totalCentavos: number;
}

export function fechaLocalSonora(fecha: Date): string {
  return new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'America/Hermosillo',
  }).format(fecha);
}

export function finDiaSonora(dia: string): Date {
  return new Date(`${dia}T23:59:59.999-07:00`);
}
