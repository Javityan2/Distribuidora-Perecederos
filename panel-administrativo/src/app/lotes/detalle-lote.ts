import { Component, DestroyRef, inject } from "@angular/core";
import { CurrencyPipe, DecimalPipe } from "@angular/common";
import { ActivatedRoute, RouterLink } from "@angular/router";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";
import { switchMap, map, throwError } from "rxjs";
import type { Lote, Producto } from "../api/contrato";
import { LotesService } from "./lotes.service";
import { ProductosService } from "../productos/productos.service";
import { Consulta } from "../comun/consulta";
import { ErrorConsulta } from "../comun/error-consulta";
import { ErrorApi } from "../api/errores";
import { fechaSonora, idPositivo } from "../comun/formatos";
import { estadoLote } from "./estado-lote";
@Component({
  selector: "app-detalle-lote",
  imports: [RouterLink, CurrencyPipe, DecimalPipe, ErrorConsulta],
  templateUrl: "./detalle-lote.html",
})
export class DetalleLote {
  private readonly lotes = inject(LotesService);
  private readonly productos = inject(ProductosService);
  private readonly ruta = inject(ActivatedRoute);
  readonly consulta = new Consulta<{ lote: Lote; producto: Producto }>(
    inject(DestroyRef),
  );
  readonly fecha = fechaSonora;
  readonly estadoLote = estadoLote;
  constructor() {
    this.ruta.paramMap
      .pipe(takeUntilDestroyed())
      .subscribe(() => this.cargar());
  }
  cargar(): void {
    const id = idPositivo(this.ruta.snapshot.paramMap.get("id"));
    this.consulta.cargar(
      id
        ? this.lotes
            .buscar(id)
            .pipe(
              switchMap((lote) =>
                this.productos
                  .buscar(lote.productoId)
                  .pipe(map((producto) => ({ lote, producto }))),
              ),
            )
        : throwError(() => new ErrorApi("El lote no existe.", 404)),
    );
  }
}
