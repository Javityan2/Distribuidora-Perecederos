import { InjectionToken } from "@angular/core";

export interface Configuracion {
  apiUrl: string;
  portalUrl: string;
}
export const CONFIGURACION = new InjectionToken<Configuracion>("CONFIGURACION");

export async function cargarConfiguracion(): Promise<Configuracion> {
  const respuesta = await fetch("/configuracion.json", {
    cache: "no-store",
    credentials: "omit",
  });
  if (!respuesta.ok)
    throw new Error("No se pudo leer la configuración del panel.");
  const datos: unknown = await respuesta.json();
  if (
    !datos ||
    typeof datos !== "object" ||
    !("apiUrl" in datos) ||
    !("portalUrl" in datos)
  )
    throw new Error("La configuración del panel está incompleta.");
  return {
    apiUrl: validarUrl(datos.apiUrl),
    portalUrl: validarUrl(datos.portalUrl),
  };
}
function validarUrl(valor: unknown): string {
  if (typeof valor !== "string")
    throw new Error("La dirección del servicio no es válida.");
  const url = new URL(valor);
  if (
    !["http:", "https:"].includes(url.protocol) ||
    url.username ||
    url.password ||
    url.search ||
    url.hash
  )
    throw new Error("La dirección del servicio no es válida.");
  return url.href.replace(/\/$/, "");
}
