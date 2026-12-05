import { Component, EventEmitter, Input, Output } from "@angular/core";
import { RouterLink } from "@angular/router";
import type { ErrorApi } from "../api/errores";
@Component({
  selector: "app-error-consulta",
  imports: [RouterLink],
  templateUrl: "./error-consulta.html",
})
export class ErrorConsulta {
  @Input() error: ErrorApi | null = null;
  @Input() volver = "/productos";
  @Output() reintentar = new EventEmitter<void>();
}
