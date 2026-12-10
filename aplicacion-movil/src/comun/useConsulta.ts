import { useEffect, useRef, useState } from 'react';
import { mensajeError } from '../sesion/ProveedorSesion';
import { ErrorApi } from '../../../compartido/api/respuestas';

export type EstadoConsulta<T> =
  | { tipo: 'cargando' }
  | { tipo: 'listo'; datos: T }
  | { tipo: 'error'; mensaje: string; noEncontrado: boolean };

export function useConsulta<T>(cargar: (signal: AbortSignal) => Promise<T>) {
  const [estado, setEstado] = useState<EstadoConsulta<T>>({ tipo: 'cargando' });
  const [revision, setRevision] = useState(0);
  const pendiente = useRef<AbortController | null>(null);

  useEffect(() => {
    const controlador = new AbortController();
    pendiente.current = controlador;
    setEstado({ tipo: 'cargando' });
    void cargar(controlador.signal).then((datos) => {
      if (!controlador.signal.aborted) setEstado({ tipo: 'listo', datos });
    }).catch((error: unknown) => {
      if (!controlador.signal.aborted) {
        setEstado({ tipo: 'error', mensaje: mensajeError(error), noEncontrado: error instanceof ErrorApi && error.estado === 404 });
      }
    });
    return () => controlador.abort();
  }, [cargar, revision]);

  function recargar() {
    pendiente.current?.abort();
    setEstado({ tipo: 'cargando' });
    setRevision((valor) => valor + 1);
  }

  return { estado, recargar };
}
