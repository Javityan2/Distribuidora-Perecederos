import { DestroyRef, signal } from "@angular/core";
import type { Observable, Subscription } from "rxjs";
import { ErrorApi, traducirError } from "../api/errores";
export class Consulta<T> {
  readonly cargando = signal(true);
  readonly datos = signal<T | null>(null);
  readonly error = signal<ErrorApi | null>(null);
  private peticion?: Subscription;
  constructor(destruir: DestroyRef) {
    destruir.onDestroy(() => this.peticion?.unsubscribe());
  }
  cancelar(): void {
    this.peticion?.unsubscribe();
    this.cargando.set(false);
  }
  cargar(operacion: Observable<T>): void {
    this.peticion?.unsubscribe();
    this.error.set(null);
    this.cargando.set(true);
    this.peticion = operacion.subscribe({
      next: (datos) => {
        this.datos.set(datos);
        this.cargando.set(false);
      },
      error: (error: unknown) => {
        this.error.set(traducirError(error));
        this.cargando.set(false);
      },
    });
  }
}
