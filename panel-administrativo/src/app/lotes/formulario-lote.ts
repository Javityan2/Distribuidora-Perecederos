import {
  Component,
  computed,
  DestroyRef,
  inject,
  signal,
  type OnInit,
} from "@angular/core";
import { FormBuilder, ReactiveFormsModule, Validators } from "@angular/forms";
import { ActivatedRoute, Router, RouterLink } from "@angular/router";
import { toSignal } from "@angular/core/rxjs-interop";
import { firstValueFrom, tap } from "rxjs";
import type { Producto, NuevoLote } from "../api/contrato";
import { traducirError } from "../api/errores";
import { Consulta } from "../comun/consulta";
import { ErrorConsulta } from "../comun/error-consulta";
import { ErrorCampo } from "../comun/error-campo";
import { FormularioConCambios } from "../comun/formulario-con-cambios";
import { AvisosService } from "../comun/avisos.service";
import { decimal, texto, fechaValida, fechasLote } from "../comun/validaciones";
import { fechaIngreso, horaSonora, idPositivo } from "../comun/formatos";
import { ProductosService } from "../productos/productos.service";
import { LotesService } from "./lotes.service";
@Component({
  selector: "app-formulario-lote",
  imports: [ReactiveFormsModule, RouterLink, ErrorConsulta, ErrorCampo],
  templateUrl: "./formulario-lote.html",
})
export class FormularioLote extends FormularioConCambios implements OnInit {
  private readonly productos = inject(ProductosService);
  private readonly lotes = inject(LotesService);
  private readonly ruta = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly fb = inject(FormBuilder);
  private readonly avisos = inject(AvisosService);
  readonly consulta = new Consulta<Producto[]>(inject(DestroyRef));
  override readonly guardando = signal(false);
  readonly enviado = signal(false);
  readonly error = signal("");
  readonly formulario = this.fb.group(
    {
      productoId: this.fb.control<number | null>(null, [Validators.required]),
      proveedor: this.fb.nonNullable.control("", [texto(1, 150)]),
      cantidadDisponible: this.fb.control<number | null>(null, [
        decimal(3, 0.001, 999999999.999),
      ]),
      costoUnitario: this.fb.control<number | null>(null, [
        decimal(2, 0, 9999999999.99),
      ]),
      fechaIngreso: this.fb.nonNullable.control(horaSonora(), [fechaValida]),
      fechaCaducidad: this.fb.nonNullable.control("", [fechaValida]),
    },
    { validators: [fechasLote] },
  );
  readonly productoId = toSignal(
    this.formulario.controls.productoId.valueChanges,
    { initialValue: null },
  );
  readonly activos = computed(() =>
    (this.consulta.datos() ?? [])
      .filter((p) => p.activo !== false)
      .sort((a, b) => a.nombre.localeCompare(b.nombre, "es")),
  );
  readonly elegido = computed(() =>
    this.activos().find((p) => p.id === this.productoId()),
  );
  ngOnInit(): void {
    this.cargar();
  }
  override cambiosPendientes(): boolean {
    return this.formulario.dirty;
  }
  invalido(campo: keyof typeof this.formulario.controls): boolean {
    const c = this.formulario.controls[campo];
    return c.invalid && (c.touched || this.enviado());
  }
  errorFechas(): boolean {
    return (
      (this.formulario.hasError("ordenFechas") ||
        this.formulario.hasError("caducado")) &&
      (this.formulario.controls.fechaCaducidad.touched || this.enviado())
    );
  }
  cargar(): void {
    this.consulta.cargar(
      this.productos.listar().pipe(
        tap((productos) => {
          const campo = this.formulario.controls.productoId;
          campo.setValidators([
            Validators.required,
            (c) =>
              productos.some((p) => p.activo !== false && p.id === c.value)
                ? null
                : { producto: true },
          ]);
          if (campo.value === null) {
            const id = idPositivo(
              this.ruta.snapshot.queryParamMap.get("producto"),
            );
            if (id) campo.setValue(id);
          }
          campo.updateValueAndValidity();
        }),
      ),
    );
  }
  async guardar(): Promise<void> {
    if (this.guardando()) return;
    this.enviado.set(true);
    this.error.set("");
    this.formulario.markAllAsTouched();
    this.formulario.updateValueAndValidity();
    if (this.formulario.invalid) return;
    const v = this.formulario.getRawValue();
    const producto = this.elegido();
    if (!producto) return;
    if (
      !window.confirm(
        "¿Registrar " +
          v.cantidadDisponible +
          " " +
          producto.unidadMedida +
          " de " +
          producto.nombre +
          "? El ingreso quedará en el historial del inventario.",
      )
    )
      return;
    const datos: NuevoLote = {
      productoId: v.productoId!,
      proveedor: v.proveedor.trim(),
      cantidadDisponible: v.cantidadDisponible!,
      costoUnitario: v.costoUnitario!,
      fechaIngreso: fechaIngreso(v.fechaIngreso).toISOString(),
      fechaCaducidad: fechaIngreso(v.fechaCaducidad).toISOString(),
    };
    const token = this.sesion.tokenActual();
    this.guardando.set(true);
    try {
      const lote = await firstValueFrom(this.lotes.crear(datos));
      if (this.sesion.tokenActual() !== token) return;
      this.formulario.markAsPristine();
      await this.router.navigate(["/lotes", lote.id]);
      this.avisos.mensaje.set(
        "Lote registrado. El ingreso ya forma parte del inventario.",
      );
    } catch (error) {
      this.error.set(traducirError(error).message);
    } finally {
      this.guardando.set(false);
    }
  }
}
