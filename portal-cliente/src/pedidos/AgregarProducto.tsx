import { useId, useState } from 'react';
import type { SubmitEvent } from 'react';
import type { ProductoPortal } from '../api/contrato';
import { useBorrador } from './borrador';
import { validarCantidad } from './formato';

export function AgregarProducto({ producto }: { producto: ProductoPortal }) {
  const id = useId();
  const cambiar = useBorrador((borrador) => borrador.cambiar);
  const anterior = useBorrador((borrador) => borrador.lineas.find((linea) => linea.productoId === producto.id)?.cantidad);
  const [error, setError] = useState('');
  const [aviso, setAviso] = useState('');

  function agregar(evento: SubmitEvent<HTMLFormElement>) {
    evento.preventDefault();
    const cantidad = String(new FormData(evento.currentTarget).get('cantidad') ?? '');
    const mensaje = validarCantidad(cantidad, producto.cantidadDisponible);
    setError(mensaje);
    setAviso('');
    if (mensaje) return;
    cambiar(producto.id, Number(cantidad));
    setAviso('Cantidad guardada en tu pedido.');
  }

  if (producto.cantidadDisponible <= 0) return null;
  return (
    <form noValidate onSubmit={agregar}>
      <label htmlFor={id}>Cantidad total en el pedido ({producto.unidadMedida})</label>
      <input id={id} name="cantidad" type="number" step="0.001" min="0.001" max={producto.cantidadDisponible}
        defaultValue={anterior ?? Math.min(1, producto.cantidadDisponible)}
        aria-invalid={!!error} aria-describedby={error ? `${id}-error` : undefined}
        onChange={() => { setError(''); setAviso(''); }} />
      {error && <p id={`${id}-error`} className="error-campo" role="alert">{error}</p>}
      <button>{anterior ? 'Actualizar cantidad' : 'Agregar al pedido'}</button>
      {aviso && <p role="status">{aviso}</p>}
    </form>
  );
}
