import { ChangeDetectionStrategy, Component, Input } from "@angular/core";
import type { AbstractControl } from "@angular/forms";
@Component({
  selector: "app-error-campo",
  changeDetection: ChangeDetectionStrategy.Default,
  template:
    '@if (control && control.invalid && (control.touched || enviado)) { <p class="error-campo" [id]="identificador" role="alert">{{ mensaje() }}</p> }',
})
export class ErrorCampo {
  @Input({ required: true }) control!: AbstractControl;
  @Input({ required: true }) identificador!: string;
  @Input() enviado = false;
  mensaje(): string {
    const errores = this.control.errors ?? {};
    if (errores["required"]) return "Este campo es obligatorio.";
    if (errores["texto"])
      return (
        "Escribe entre " +
        errores["texto"].minimo +
        " y " +
        errores["texto"].maximo +
        " caracteres, sin contar espacios al inicio o al final."
      );
    if (errores["rango"])
      return (
        "Escribe un número entre " +
        errores["rango"].minimo +
        " y " +
        errores["rango"].maximo +
        "."
      );
    if (errores["decimales"])
      return "Utiliza hasta " + errores["decimales"] + " decimales.";
    if (errores["fecha"]) return "Escribe una fecha y hora válidas.";
    if (errores["lote"]) return "Selecciona un lote con saldo disponible.";
    if (errores["producto"])
      return "Selecciona un producto activo del catálogo.";
    return "Revisa el valor de este campo.";
  }
}
