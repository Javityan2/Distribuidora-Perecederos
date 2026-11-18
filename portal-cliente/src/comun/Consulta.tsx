import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { useConsulta } from "./useConsulta";

export function Cargando() {
  return (
    <div className="panel carga" role="status">
      <span className="carga-indicador" aria-hidden="true" />
      Cargando información…
    </div>
  );
}

export function NoEncontrado({
  titulo = "Página no encontrada",
}: {
  titulo?: string;
}) {
  return (
    <section className="panel">
      <h1>{titulo}</h1>
      <Link to="/">Volver al catálogo</Link>
    </section>
  );
}

export function Consulta<T>({
  ruta,
  children,
}: {
  ruta: string;
  children: (datos: T) => ReactNode;
}) {
  const { resultado, reintentar } = useConsulta<T>(ruta);
  if (!resultado) return <Cargando />;
  if ("error" in resultado) {
    if (resultado.error.estado === 404)
      return <NoEncontrado titulo="Información no encontrada" />;
    return (
      <div className="panel" role="alert">
        <p>{resultado.error.message}</p>
        <button onClick={reintentar}>Reintentar</button>
      </div>
    );
  }
  return children(resultado.data);
}
