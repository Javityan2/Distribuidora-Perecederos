import {
  Component,
  DestroyRef,
  inject,
  signal,
  type OnInit,
} from "@angular/core";
import { CurrencyPipe, DecimalPipe } from "@angular/common";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";
import type { Subscription } from "rxjs";
import { ClienteApi } from "../api/cliente";
import type { TableroAlmacen } from "../api/contrato";
import { traducirError } from "../api/errores";

@Component({
  selector: "app-tablero",
  imports: [CurrencyPipe, DecimalPipe],
  templateUrl: "./tablero.html",
})
export class Tablero implements OnInit {
  private readonly api = inject(ClienteApi);
  private readonly destruir = inject(DestroyRef);
  private consulta?: Subscription;
  readonly cargando = signal(true);
  readonly error = signal("");
  readonly datos = signal<TableroAlmacen | null>(null);
  ngOnInit(): void {
    this.cargar();
  }
  cargar(): void {
    this.consulta?.unsubscribe();
    this.cargando.set(true);
    this.error.set("");
    this.consulta = this.api
      .consultar<TableroAlmacen>("/administracion/tablero")
      .pipe(takeUntilDestroyed(this.destruir))
      .subscribe({
        next: (datos) => {
          this.datos.set(datos);
          this.cargando.set(false);
        },
        error: (error: unknown) => {
          this.error.set(traducirError(error).message);
          this.cargando.set(false);
        },
      });
  }
  fecha(valor: string, conHora = false): string {
    return new Intl.DateTimeFormat("es-MX", {
      timeZone: "America/Hermosillo",
      dateStyle: "medium",
      ...(conHora ? { timeStyle: "short" as const } : {}),
    }).format(new Date(valor));
  }
  periodo(valor: string): string {
    return new Intl.DateTimeFormat("es-MX", {
      month: "long",
      year: "numeric",
      timeZone: "UTC",
    }).format(new Date(valor + "-01T12:00:00Z"));
  }
}
