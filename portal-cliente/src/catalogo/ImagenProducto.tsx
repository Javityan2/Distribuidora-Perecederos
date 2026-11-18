import { useState } from "react";
import type { ProductoPortal } from "../api/contrato";

export function ImagenProducto({ producto }: { producto: ProductoPortal }) {
  const [fallida, setFallida] = useState<string>();
  const esRes = /\bres\b/i.test(`${producto.categoria} ${producto.nombre}`);
  const ruta =
    producto.imagen ??
    (esRes ? "/imagenes/carnes-refrigeradas.png" : undefined);
  if (!ruta || fallida === ruta) {
    return (
      <div className="imagen-producto sin-fotografia">
        <span>Fotografía no disponible</span>
      </div>
    );
  }
  return (
    <div className="imagen-producto">
      <img
        src={ruta}
        alt={producto.nombre}
        loading="lazy"
        onError={() => setFallida(ruta)}
      />
      <span>Imagen de referencia</span>
    </div>
  );
}
