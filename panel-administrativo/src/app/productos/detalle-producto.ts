import { Component, DestroyRef, inject, signal } from "@angular/core";
import { CurrencyPipe, DecimalPipe } from "@angular/common";
import { ActivatedRoute, RouterLink } from "@angular/router";
import { forkJoin, firstValueFrom, throwError } from "rxjs";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";
import type { Producto, Lote } from "../api/contrato";
import { ErrorApi, traducirError } from "../api/errores";
import { Consulta } from "../comun/consulta";
import { ErrorConsulta } from "../comun/error-consulta";
import { ProductosService } from "./productos.service";
import { SesionService } from "../sesion/sesion.service";
import { CONFIGURACION } from "../api/configuracion";
import { fechaSonora, idPositivo } from "../comun/formatos";
import { AvisosService } from "../comun/avisos.service";
@Component({
  selector: "app-detalle-producto",
  imports: [RouterLink, CurrencyPipe, DecimalPipe, ErrorConsulta],
  templateUrl: "./detalle-producto.html",
})
export class DetalleProducto {
  private readonly productos = inject(ProductosService);
  private readonly ruta = inject(ActivatedRoute);
  readonly sesion = inject(SesionService);
  readonly configuracion = inject(CONFIGURACION);
  private readonly avisos = inject(AvisosService);
  readonly consulta = new Consulta<{ producto: Producto; lotes: Lote[] }>(
    inject(DestroyRef),
  );
  readonly ocupado = signal(false);
  readonly error = signal("");
  readonly fecha = fechaSonora;
  imagenFallida = signal(false);
  constructor() {
    this.ruta.paramMap
      .pipe(takeUntilDestroyed())
      .subscribe(() => this.cargar());
  }
  cargar(): void {
    this.error.set("");
    this.imagenFallida.set(false);
    const id = idPositivo(this.ruta.snapshot.paramMap.get("id"));
    this.consulta.cargar(
      id
        ? forkJoin({
            producto: this.productos.buscar(id),
            lotes: this.productos.lotes(id),
          })
        : throwError(() => new ErrorApi("El producto no existe.", 404)),
    );
  }
  async cambiarEstado(): Promise<void> {
    const p = this.consulta.datos()?.producto;
    if (!p || this.ocupado()) return;
    const activar = p.activo === false;
    if (
      !window.confirm(
        (activar ? "¿Reactivar " : "¿Desactivar ") +
          p.nombre +
          "?" +
          (activar
            ? ""
            : " Dejará de aparecer en el portal y no admitirá nuevos ingresos ni pedidos. Su historial se conserva."),
      )
    )
      return;
    const token = this.sesion.tokenActual();
    this.ocupado.set(true);
    this.error.set("");
    try {
      const actualizado = await firstValueFrom(
        this.productos.cambiarEstado(p.id, activar),
      );
      if (this.sesion.tokenActual() !== token) return;
      this.consulta.datos.update((d) =>
        d ? { ...d, producto: actualizado } : null,
      );
      this.avisos.mensaje.set(
        activar
          ? "Producto reactivado."
          : "Producto desactivado. Se conserva su historial.",
      );
    } catch (error) {
      this.error.set(traducirError(error).message);
    } finally {
      this.ocupado.set(false);
    }
  }
}
