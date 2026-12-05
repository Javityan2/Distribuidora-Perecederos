import type { ValidatorFn } from "@angular/forms";
import { fechaIngreso, horaSonora } from "./formatos";
export function texto(minimo: number, maximo: number): ValidatorFn {
  return (control) =>
    typeof control.value === "string" &&
    control.value.trim().length >= minimo &&
    control.value.trim().length <= maximo
      ? null
      : { texto: { minimo, maximo } };
}
export function decimal(
  decimales: number,
  minimo: number,
  maximo: number,
): ValidatorFn {
  return (control) => {
    const valor: unknown = control.value;
    if (valor === null || valor === "") return { required: true };
    if (
      typeof valor !== "number" ||
      !Number.isFinite(valor) ||
      valor < minimo ||
      valor > maximo
    )
      return { rango: { minimo, maximo } };
    const factor = 10 ** decimales;
    return Math.abs(valor - Math.round(valor * factor) / factor) >
      Number.EPSILON * Math.max(1, Math.abs(valor)) * 2
      ? { decimales }
      : null;
  };
}
export const fechaValida: ValidatorFn = (control) => {
  const valor: unknown = control.value;
  if (
    typeof valor !== "string" ||
    !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(valor)
  )
    return { fecha: true };
  const fecha = fechaIngreso(valor);
  return Number.isFinite(fecha.getTime()) &&
    Number(valor.slice(0, 4)) >= 1000 &&
    horaSonora(fecha) === valor
    ? null
    : { fecha: true };
};
export const fechasLote: ValidatorFn = (grupo) => {
  const ingreso = grupo.get("fechaIngreso");
  const caducidad = grupo.get("fechaCaducidad");
  if (!ingreso?.valid || !caducidad?.valid) return null;
  if (fechaIngreso(caducidad.value).getTime() <= Date.now())
    return { caducado: true };
  return fechaIngreso(caducidad.value) <= fechaIngreso(ingreso.value)
    ? { ordenFechas: true }
    : null;
};
