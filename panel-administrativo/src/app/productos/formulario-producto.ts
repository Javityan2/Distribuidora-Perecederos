import { Component, DestroyRef, inject, signal } from "@angular/core";
import { FormBuilder, ReactiveFormsModule, Validators } from "@angular/forms";
import { ActivatedRoute, Router, RouterLink } from "@angular/router";
import { takeUntilDestroyed, toSignal } from "@angular/core/rxjs-interop";
import { firstValueFrom, of, tap, throwError } from "rxjs";
import type { NuevoProducto, Producto } from "../api/contrato";
import { CONFIGURACION } from "../api/configuracion";
import { ErrorApi, traducirError } from "../api/errores";
import { Consulta } from "../comun/consulta";
import { ErrorConsulta } from "../comun/error-consulta";
import { ErrorCampo } from "../comun/error-campo";
import { FormularioConCambios } from "../comun/formulario-con-cambios";
import { AvisosService } from "../comun/avisos.service";
import { decimal, texto } from "../comun/validaciones";
import { idPositivo } from "../comun/formatos";
import { ProductosService } from "./productos.service";
import { CATEGORIAS, IMAGENES } from "./catalogo";
@Component({
  selector: "app-formulario-producto",
  imports: [ReactiveFormsModule, RouterLink, ErrorConsulta, ErrorCampo],
  templateUrl: "./formulario-producto.html",
})
export class FormularioProducto extends FormularioConCambios {
  private readonly productos = inject(ProductosService);
  private readonly ruta = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly fb = inject(FormBuilder);
  private readonly avisos = inject(AvisosService);
  readonly configuracion = inject(CONFIGURACION);
  readonly esNuevo = this.ruta.snapshot.data["nuevo"] === true;
  readonly consulta = new Consulta<Producto | null>(inject(DestroyRef));
  readonly id = signal<number | null>(null);
  override readonly guardando = signal(false);
  readonly enviado = signal(false);
  readonly error = signal("");
  readonly imagenFallida = signal(false);
  readonly imagenes = IMAGENES;
  readonly formulario = this.fb.group({
    nombre: this.fb.nonNullable.control("", [texto(2, 120)]),
    presentacion: this.fb.nonNullable.control("", [texto(1, 100)]),
    categoria: this.fb.nonNullable.control("", [texto(1, 80)]),
    unidadMedida: this.fb.nonNullable.control<Producto["unidadMedida"]>("kg", [
      Validators.required,
      Validators.pattern(/^(kg|pieza|caja)$/),
    ]),
    precioBase: this.fb.control<number | null>(null, [
      decimal(2, 0, 9999999999.99),
    ]),
    stockMinimo: this.fb.control<number | null>(null, [
      decimal(3, 0, 999999999.999),
    ]),
    imagen: this.fb.nonNullable.control("", [
      Validators.maxLength(255),
      Validators.pattern(
        /^\/imagenes\/(?:[a-z0-9_-]+\/)*[a-z0-9_-]+\.(?:jpg|jpeg|png|webp)$/i,
      ),
    ]),
  });
  readonly imagenActual = toSignal(
    this.formulario.controls.imagen.valueChanges,
    { initialValue: "" },
  );
  get categorias(): string[] {
    return [
      ...new Set(
        [...CATEGORIAS, this.consulta.datos()?.categoria ?? ""].filter(Boolean),
      ),
    ];
  }
  get imagenPersonalizada(): string | null {
    const imagen = this.consulta.datos()?.imagen;
    return imagen && !this.imagenes.some((i) => i.valor === imagen)
      ? imagen
      : null;
  }
  constructor() {
    super();
    this.ruta.paramMap
      .pipe(takeUntilDestroyed())
      .subscribe(() => this.cargar());
  }
  override cambiosPendientes(): boolean {
    return this.formulario.dirty;
  }
  invalido(campo: keyof typeof this.formulario.controls): boolean {
    const c = this.formulario.controls[campo];
    return c.invalid && (c.touched || this.enviado());
  }
  cargar(): void {
    this.error.set("");
    this.enviado.set(false);
    this.imagenFallida.set(false);
    if (this.esNuevo) {
      this.consulta.cargar(of(null));
      return;
    }
    const id = idPositivo(this.ruta.snapshot.paramMap.get("id"));
    this.id.set(id);
    this.consulta.cargar(
      id
        ? this.productos.buscar(id).pipe(
            tap((p) =>
              this.formulario.reset({
                nombre: p.nombre,
                presentacion: p.presentacion,
                categoria: p.categoria ?? "",
                unidadMedida: p.unidadMedida,
                precioBase: p.precioBase,
                stockMinimo: p.stockMinimo,
                imagen: p.imagen ?? "",
              }),
            ),
          )
        : throwError(() => new ErrorApi("El producto no existe.", 404)),
    );
  }
  async guardar(): Promise<void> {
    if (this.guardando()) return;
    this.enviado.set(true);
    this.error.set("");
    this.formulario.markAllAsTouched();
    if (this.formulario.invalid) return;
    const v = this.formulario.getRawValue();
    const datos: NuevoProducto = {
      nombre: v.nombre.trim(),
      presentacion: v.presentacion.trim(),
      categoria: v.categoria.trim(),
      unidadMedida: v.unidadMedida,
      precioBase: v.precioBase!,
      stockMinimo: v.stockMinimo!,
      imagen: v.imagen || null,
    };
    const token = this.sesion.tokenActual();
    this.guardando.set(true);
    try {
      const p = await firstValueFrom(
        this.esNuevo
          ? this.productos.crear(datos)
          : this.productos.actualizar(this.id()!, datos),
      );
      if (this.sesion.tokenActual() !== token) return;
      this.formulario.markAsPristine();
      await this.router.navigate(["/productos", p.id]);
      this.avisos.mensaje.set(
        this.esNuevo
          ? "Producto registrado. Su existencia se incorpora mediante lotes."
          : "Producto actualizado.",
      );
    } catch (error) {
      this.error.set(traducirError(error).message);
    } finally {
      this.guardando.set(false);
    }
  }
}
