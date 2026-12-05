import { Directive, HostListener, inject } from "@angular/core";
import type { CanDeactivateFn } from "@angular/router";
import { SesionService } from "../sesion/sesion.service";
@Directive()
export abstract class FormularioConCambios {
  readonly sesion = inject(SesionService);
  abstract cambiosPendientes(): boolean;
  abstract readonly guardando: () => boolean;
  @HostListener("window:beforeunload", ["$event"])
  avisoAlCerrar(evento: BeforeUnloadEvent): void {
    if (this.sesion.tokenActual() && this.cambiosPendientes()) {
      evento.preventDefault();
      evento.returnValue = "";
    }
  }
}
export const cambiosGuard: CanDeactivateFn<FormularioConCambios> = (
  formulario,
) => {
  if (
    !inject(SesionService).tokenActual() ||
    !formulario ||
    !formulario.cambiosPendientes()
  )
    return true;
  if (formulario.guardando()) return false;
  return window.confirm(
    "Hay cambios sin guardar. ¿Quieres salir y descartarlos?",
  );
};
