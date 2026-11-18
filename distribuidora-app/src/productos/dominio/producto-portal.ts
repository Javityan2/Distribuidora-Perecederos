import type { Producto } from './entidades';

export interface ProductoPortal extends Pick<
  Producto,
  'id' | 'nombre' | 'presentacion' | 'unidadMedida' | 'precioBase' | 'imagen'
> {
  categoria: string;
  cantidadDisponible: number;
  frescuraHasta: string | null;
}
