import { Component, DestroyRef, inject } from "@angular/core";
import { CurrencyPipe, DecimalPipe } from "@angular/common";
import { ActivatedRoute, RouterLink } from "@angular/router";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";
import { map, switchMap, throwError } from "rxjs";
import type { Merma, Lote, Producto } from "../api/contrato";
import { ErrorApi } from "../api/errores";
import { Consulta } from "../comun/consulta";
import { ErrorConsulta } from "../comun/error-consulta";
import { fechaSonora, idPositivo, importeMerma } from "../comun/formatos";
import { MermasService } from "./mermas.service";
import { LotesService } from "../lotes/lotes.service";
import { ProductosService } from "../productos/productos.service";
@Component({
  selector: "app-detalle-merma",
  imports: [RouterLink, CurrencyPipe, DecimalPipe, ErrorConsulta],
  templateUrl: "./detalle-merma.html",
})
export class DetalleMerma {
  private readonly mermas = inject(MermasService);
  private readonly lotes = inject(LotesService);
  private readonly productos = inject(ProductosService);
  private readonly ruta = inject(ActivatedRoute);
  readonly consulta = new Consulta<{
    merma: Merma;
    lote: Lote;
    producto: Producto;
    valor: string | null;
  }>(inject(DestroyRef));
  readonly fecha = fechaSonora;
  constructor() {
    this.ruta.paramMap
      .pipe(takeUntilDestroyed())
      .subscribe(() => this.cargar());
  }
  cargar(): void {
    const id = idPositivo(this.ruta.snapshot.paramMap.get("id"));
    this.consulta.cargar(
      id
        ? this.mermas
            .buscar(id)
            .pipe(
              switchMap((merma) =>
                this.lotes
                  .buscar(merma.loteId)
                  .pipe(
                    switchMap((lote) =>
                      this.productos
                        .buscar(lote.productoId)
                        .pipe(
                          map((producto) => ({
                            merma,
                            lote,
                            producto,
                            valor: importeMerma(
                              merma.cantidad,
                              lote.costoUnitario,
                            ),
                          })),
                        ),
                    ),
                  ),
              ),
            )
        : throwError(() => new ErrorApi("La merma no existe.", 404)),
    );
  }
}
