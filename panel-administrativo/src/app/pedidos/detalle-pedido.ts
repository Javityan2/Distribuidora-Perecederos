import { Component, computed, DestroyRef, inject, signal } from "@angular/core";
import { CurrencyPipe, DecimalPipe } from "@angular/common";
import { ActivatedRoute, RouterLink } from "@angular/router";
import { FormBuilder, ReactiveFormsModule, Validators } from "@angular/forms";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";
import {
  forkJoin,
  firstValueFrom,
  map,
  switchMap,
  tap,
  throwError,
} from "rxjs";
import type {
  Pedido,
  Cliente,
  Producto,
  LoteAlmacen,
  MovimientoSurtido,
  LineaPedido,
  EstadoPedido,
} from "../api/contrato";
import { ErrorApi, traducirError } from "../api/errores";
import { Consulta } from "../comun/consulta";
import { ErrorConsulta } from "../comun/error-consulta";
import { ErrorCampo } from "../comun/error-campo";
import { FormularioConCambios } from "../comun/formulario-con-cambios";
import { AvisosService } from "../comun/avisos.service";
import { decimal } from "../comun/validaciones";
import { fechaSonora, idPositivo, diaEntrega } from "../comun/formatos";
import { ProductosService } from "../productos/productos.service";
import { LotesService } from "../lotes/lotes.service";
import { PedidosService } from "./pedidos.service";
interface DatosPedido {
  pedido: Pedido;
  clientes: Cliente[];
  productos: Producto[];
  lotes: LoteAlmacen[];
  surtidos: MovimientoSurtido[];
}
@Component({
  selector: "app-detalle-pedido",
  imports: [
    RouterLink,
    ReactiveFormsModule,
    CurrencyPipe,
    DecimalPipe,
    ErrorConsulta,
    ErrorCampo,
  ],
  templateUrl: "./detalle-pedido.html",
})
export class DetallePedido extends FormularioConCambios {
  private readonly pedidos = inject(PedidosService);
  private readonly productos = inject(ProductosService);
  private readonly lotes = inject(LotesService);
  private readonly ruta = inject(ActivatedRoute);
  private readonly fb = inject(FormBuilder);
  private readonly avisos = inject(AvisosService);
  private readonly destruir = inject(DestroyRef);
  readonly consulta = new Consulta<DatosPedido>(this.destruir);
  readonly plan = new Consulta<MovimientoSurtido[]>(this.destruir);
  readonly id = signal<number | null>(null);
  override readonly guardando = signal(false);
  readonly error = signal("");
  readonly enviado = signal(false);
  readonly planVisible = signal(false);
  readonly fecha = fechaSonora;
  readonly entrega = diaEntrega;
  readonly estados: EstadoPedido[] = [
    "recibido",
    "surtido",
    "en ruta",
    "entregado",
  ];
  private lineasRevisadas: LineaPedido[] = [];
  private nuevoRenglon() {
    return this.fb.group({
      productoId: this.fb.control<number | null>(null, [
        Validators.required,
        (c) =>
          this.consulta.datos()?.productos.some((p) => p.id === c.value)
            ? null
            : { producto: true },
      ]),
      cantidad: this.fb.control<number | null>(null, [
        decimal(3, 0.001, 999999999.999),
      ]),
    });
  }
  readonly formulario = this.fb.group({
    lineas: this.fb.array(
      [this.nuevoRenglon()],
      [Validators.minLength(1), Validators.maxLength(100)],
    ),
  });
  get lineas() {
    return this.formulario.controls.lineas;
  }
  readonly cliente = computed(() =>
    this.consulta
      .datos()
      ?.clientes.find((c) => c.id === this.consulta.datos()?.pedido.clienteId),
  );
  readonly siguiente = computed<"en ruta" | "entregado" | null>(() => {
    const e = this.consulta.datos()?.pedido.estado;
    return e === "surtido" ? "en ruta" : e === "en ruta" ? "entregado" : null;
  });
  readonly ocupado = computed(
    () => this.guardando() || (this.planVisible() && this.plan.cargando()),
  );
  readonly puedeConfirmar = computed(
    () =>
      this.consulta.datos()?.pedido.estado === "recibido" &&
      this.planVisible() &&
      !this.plan.cargando() &&
      !this.plan.error() &&
      !!this.plan.datos()?.length &&
      !this.guardando(),
  );
  readonly filasPlan = computed(() => this.filas(this.plan.datos() ?? []));
  readonly filasSurtido = computed(() =>
    this.filas(this.consulta.datos()?.surtidos ?? []),
  );
  constructor() {
    super();
    this.formulario.valueChanges
      .pipe(takeUntilDestroyed())
      .subscribe(() => this.invalidarPlan());
    this.ruta.paramMap.pipe(takeUntilDestroyed()).subscribe(() => {
      const id = idPositivo(this.ruta.snapshot.paramMap.get("id"));
      if (this.id() !== id) {
        this.lineas.clear();
        this.lineas.push(this.nuevoRenglon());
        this.formulario.markAsPristine();
      }
      this.id.set(id);
      this.cargar();
    });
  }
  override cambiosPendientes(): boolean {
    return (
      this.guardando() ||
      (!this.consulta.datos()?.pedido.confirmacion && this.formulario.dirty)
    );
  }
  invalido(indice: number, campo: "productoId" | "cantidad"): boolean {
    const c = this.lineas.at(indice).controls[campo];
    return c.invalid && (c.touched || this.enviado());
  }
  alcanzado(estado: EstadoPedido): boolean {
    return (
      this.estados.indexOf(estado) <=
      this.estados.indexOf(this.consulta.datos()?.pedido.estado ?? "recibido")
    );
  }
  private filas(movimientos: MovimientoSurtido[]) {
    const datos = this.consulta.datos();
    return movimientos.flatMap((m) =>
      m.lotes.map((l) => {
        const renglon = datos?.pedido.confirmacion?.renglones.find(
          (r) => r.productoId === m.productoId,
        );
        const producto = datos?.productos.find((p) => p.id === m.productoId);
        const lote = datos?.lotes.find((x) => x.id === l.loteId);
        return {
          ...l,
          productoId: m.productoId,
          nombre:
            renglon?.nombre ?? producto?.nombre ?? "Producto #" + m.productoId,
          unidad: renglon?.unidadMedida ?? producto?.unidadMedida ?? "",
          caducidad: lote?.fechaCaducidad,
          proveedor: lote?.proveedor ?? "No registrado",
        };
      }),
    );
  }
  private invalidarPlan(): void {
    this.plan.cancelar();
    this.plan.datos.set(null);
    this.plan.error.set(null);
    this.planVisible.set(false);
    this.lineasRevisadas = [];
  }
  cargar(): void {
    this.invalidarPlan();
    this.error.set("");
    const id = this.id();
    this.consulta.cargar(
      id
        ? forkJoin({
            pedido: this.pedidos.buscar(id),
            clientes: this.pedidos.clientes(),
            productos: this.productos.listar(),
            lotes: this.lotes.listar(),
            surtidos: this.pedidos.surtidos(id),
          }).pipe(
            tap((datos) => {
              this.consulta.datos.set(datos);
              for (const linea of this.lineas.controls)
                linea.controls.productoId.updateValueAndValidity();
              if (datos.pedido.estado !== "recibido")
                this.formulario.markAsPristine();
            }),
          )
        : throwError(() => new ErrorApi("El pedido no existe.", 404)),
    );
  }
  agregar(): void {
    if (!this.ocupado() && this.lineas.length < 100) {
      this.lineas.push(this.nuevoRenglon());
      this.formulario.markAsDirty();
    }
  }
  quitar(indice: number): void {
    if (!this.ocupado() && this.lineas.length > 1) {
      this.lineas.removeAt(indice);
      this.formulario.markAsDirty();
    }
  }
  previsualizar(): void {
    const datos = this.consulta.datos();
    const id = this.id();
    if (!datos || !id || this.ocupado() || datos.pedido.estado !== "recibido")
      return;
    this.error.set("");
    this.enviado.set(true);
    if (!datos.pedido.confirmacion) {
      this.formulario.markAllAsTouched();
      if (this.formulario.invalid) return;
    }
    const lineas = datos.pedido.confirmacion
      ? []
      : this.lineas
          .getRawValue()
          .map((l) => ({ productoId: l.productoId!, cantidad: l.cantidad! }));
    this.lineasRevisadas = lineas;
    this.planVisible.set(true);
    this.plan.cargar(
      this.pedidos.previsualizar(id, lineas).pipe(
        switchMap((movimientos) =>
          this.lotes.listar().pipe(
            map((lotes) => {
              this.consulta.datos.update((d) => (d ? { ...d, lotes } : null));
              return movimientos;
            }),
          ),
        ),
      ),
    );
  }
  async confirmar(): Promise<void> {
    const id = this.id();
    const plan = this.plan.datos();
    if (!id || !plan || !this.puedeConfirmar()) return;
    if (
      !window.confirm(
        "¿Confirmar el surtido del pedido #" +
          id +
          " con los lotes y cantidades mostrados? Se descontará el inventario y el pedido pasará a surtido.",
      )
    )
      return;
    const token = this.sesion.tokenActual();
    this.guardando.set(true);
    this.error.set("");
    try {
      await firstValueFrom(this.pedidos.surtir(id, this.lineasRevisadas, plan));
      if (this.sesion.tokenActual() !== token || this.destruir.destroyed)
        return;
      this.formulario.markAsPristine();
      this.cargar();
      this.avisos.mensaje.set(
        "Pedido #" +
          id +
          " surtido. Los movimientos quedaron registrados por lote.",
      );
    } catch (error) {
      this.error.set(traducirError(error).message);
      this.invalidarPlan();
    } finally {
      this.guardando.set(false);
    }
  }
  async cambiarEstado(): Promise<void> {
    const id = this.id(),
      estado = this.siguiente();
    if (
      !id ||
      !estado ||
      this.guardando() ||
      this.sesion.usuario()?.rol !== "administrador"
    )
      return;
    if (
      !window.confirm(
        "¿Cambiar el pedido #" +
          id +
          " a " +
          estado +
          "? El cliente verá este estado en su cuenta.",
      )
    )
      return;
    const token = this.sesion.tokenActual();
    this.guardando.set(true);
    this.error.set("");
    try {
      const pedido = await firstValueFrom(
        this.pedidos.cambiarEstado(id, estado),
      );
      if (this.sesion.tokenActual() !== token || this.destruir.destroyed)
        return;
      this.consulta.datos.update((d) => (d ? { ...d, pedido } : null));
      this.avisos.mensaje.set(
        "Pedido #" + id + " actualizado a " + estado + ".",
      );
    } catch (error) {
      this.error.set(traducirError(error).message);
    } finally {
      this.guardando.set(false);
    }
  }
}
