import { useEffect, useState } from 'react';
import { consultar, ErrorApi } from '../api/cliente';

type Resultado<T> = { data: T } | { error: ErrorApi };

export function useConsulta<T>(ruta: string) {
  const [intento, setIntento] = useState(0);
  const [consulta, setConsulta] = useState<{ clave: string; resultado: Resultado<T> }>();
  const clave = `${ruta}:${intento}`;

  useEffect(() => {
    const controlador = new AbortController();
    consultar<T>(ruta, controlador.signal)
      .then((data) => {
        if (!controlador.signal.aborted) setConsulta({ clave, resultado: { data } });
      })
      .catch((error: unknown) => {
        if (controlador.signal.aborted) return;
        const fallo = error instanceof ErrorApi ? error : new ErrorApi('No se pudo obtener la información.');
        setConsulta({ clave, resultado: { error: fallo } });
      });
    return () => controlador.abort();
  }, [clave, ruta]);

  return {
    resultado: consulta?.clave === clave ? consulta.resultado : undefined,
    reintentar: () => setIntento((actual) => actual + 1),
  };
}
