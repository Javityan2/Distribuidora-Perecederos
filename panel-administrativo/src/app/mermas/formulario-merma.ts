import {
  Component,
  computed,
  DestroyRef,
  inject,
  signal,
  type OnInit,
} from "@angular/core";
import { CurrencyPipe, DecimalPipe } from "@angular/common";
import { FormBuilder, ReactiveFormsModule, Validators } from "@angular/forms";
import { ActivatedRoute, Router, RouterLink } from "@angular/router";
import { takeUntilDestroyed, toSignal } from "@angular/core/rxjs-interop";
import { firstValueFrom, tap } from "rxjs";
import type { LoteAlmacen, MotivoMerma } from "../api/contrato";
import { Consulta } from "../comun/consulta";
import { ErrorConsulta } from "../comun/error-consulta";
import { ErrorCampo } from "../comun/error-campo";
import { FormularioConCambios } from "../comun/formulario-con-cambios";
import { AvisosService } from "../comun/avisos.service";
import { decimal } from "../comun/validaciones";
import {
  idPositivo,
  importeMerma,
  normalizar,
  fechaSonora,
} from "../comun/formatos";
import { traducirError } from "../api/errores";
import { LotesService } from "../lotes/lotes.service";
import { MermasService } from "./mermas.service";
@Component({
  selector: "app-formulario-merma",
  imports: [
    ReactiveFormsModule,
    RouterLink,
    CurrencyPipe,
    DecimalPipe,
    ErrorConsulta,
    ErrorCampo,
  ],
  templateUrl: "./formulario-merma.html",
})
export class FormularioMerma extends FormularioConCambios implements OnInit {
  private readonly lotes = inject(LotesService);
  private readonly mermas = inject(MermasService);
  private readonly ruta = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly fb = inject(FormBuilder);
  private readonly avisos = inject(AvisosService);
  readonly consulta = new Consulta<LoteAlmacen[]>(inject(DestroyRef));
  override readonly guardando = signal(false);
  readonly enviado = signal(false);
  readonly error = signal("");
  readonly busqueda = signal("");
  readonly fecha = fechaSonora;
  readonly formulario = this.fb.group({
    loteId: this.fb.control<number | null>(null, [Validators.required]),
    cantidad: this.fb.control<number | null>(null, [
      decimal(3, 0.001, 999999999.999),
    ]),
    motivo: this.fb.nonNullable.control<MotivoMerma | "">("", [
      Validators.required,
      Validators.pattern(/^(caducidad|daño|faltante)$/),
    ]),
  });
  readonly loteId = toSignal(this.formulario.controls.loteId.valueChanges, {
    initialValue: null,
  });
  readonly cantidad = toSignal(this.formulario.controls.cantidad.valueChanges, {
    initialValue: null,
  });
  readonly elegido = computed(() =>
    (this.consulta.datos() ?? []).find((l) => l.id === this.loteId()),
  );
  readonly conSaldo = computed(() =>
    (this.consulta.datos() ?? []).filter((l) => l.cantidadDisponible > 0),
  );
  readonly disponibles = computed(() =>
    (this.consulta.datos() ?? []).filter(
      (l) =>
        l.cantidadDisponible > 0 &&
        (l.id === this.loteId() ||
          normalizar(
            l.nombreProducto + " " + l.proveedor + " #" + l.id,
          ).includes(normalizar(this.busqueda()))),
    ),
  );
  readonly valor = computed(() =>
    this.cantidad() !== null && this.cantidad()! > 0
      ? importeMerma(this.cantidad()!, this.elegido()?.costoUnitario)
      : null,
  );
  constructor() {
    super();
    this.formulario.controls.loteId.valueChanges
      .pipe(takeUntilDestroyed())
      .subscribe(() => this.validarCantidad());
  }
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
  private validarCantidad(): void {
    const saldo = this.elegido()?.cantidadDisponible;
    this.formulario.controls.cantidad.setValidators([
      decimal(3, 0.001, saldo && saldo > 0 ? saldo : 999999999.999),
    ]);
    this.formulario.controls.cantidad.updateValueAndValidity();
  }
  cargar(): void {
    this.consulta.cargar(
      this.lotes.listar().pipe(
        tap((lotes) => {
          this.consulta.datos.set(lotes);
          const campo = this.formulario.controls.loteId;
          campo.setValidators([
            Validators.required,
            (c) =>
              lotes.some((l) => l.id === c.value && l.cantidadDisponible > 0)
                ? null
                : { lote: true },
          ]);
          if (campo.value === null) {
            const id = idPositivo(this.ruta.snapshot.queryParamMap.get("lote"));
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
    this.validarCantidad();
    this.formulario.markAllAsTouched();
    if (this.formulario.invalid) return;
    const v = this.formulario.getRawValue();
    const lote = this.elegido();
    if (!lote) return;
    if (
      !window.confirm(
        "¿Registrar una merma de " +
          v.cantidad +
          " " +
          lote.unidadMedida +
          " del lote #" +
          lote.id +
          " por " +
          v.motivo +
          "? Se descontará del saldo y quedará como una pérdida en el historial.",
      )
    )
      return;
    const token = this.sesion.tokenActual();
    this.guardando.set(true);
    try {
      const merma = await firstValueFrom(
        this.mermas.crear({
          loteId: v.loteId!,
          cantidad: v.cantidad!,
          motivo: v.motivo as MotivoMerma,
        }),
      );
      if (this.sesion.tokenActual() !== token) return;
      this.formulario.markAsPristine();
      await this.router.navigate(["/mermas", merma.id]);
      this.avisos.mensaje.set(
        "Merma registrada. El saldo del lote se actualizó.",
      );
    } catch (error) {
      this.error.set(traducirError(error).message);
    } finally {
      this.guardando.set(false);
    }
  }
}
