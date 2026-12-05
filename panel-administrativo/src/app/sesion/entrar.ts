import { Component, inject, signal } from "@angular/core";
import { FormBuilder, ReactiveFormsModule, Validators } from "@angular/forms";
import { ActivatedRoute, Router } from "@angular/router";
import { SesionService } from "./sesion.service";
import { traducirError } from "../api/errores";
import { CONFIGURACION } from "../api/configuracion";
import { Marca } from "../comun/marca";

@Component({
  selector: "app-entrar",
  imports: [ReactiveFormsModule, Marca],
  templateUrl: "./entrar.html",
})
export class Entrar {
  readonly sesion = inject(SesionService);
  private readonly router = inject(Router);
  private readonly ruta = inject(ActivatedRoute);
  private readonly fb = inject(FormBuilder);
  readonly configuracion = inject(CONFIGURACION);
  readonly ocupado = signal(false);
  readonly error = signal("");
  readonly enviado = signal(false);
  readonly formulario = this.fb.nonNullable.group({
    correo: [
      "",
      [Validators.required, Validators.email, Validators.maxLength(254)],
    ],
    password: ["", [Validators.required, Validators.maxLength(128)]],
  });
  invalido(campo: "correo" | "password"): boolean {
    const control = this.formulario.controls[campo];
    return control.invalid && (control.touched || this.enviado());
  }
  async entrar(): Promise<void> {
    if (this.ocupado()) return;
    this.enviado.set(true);
    this.formulario.markAllAsTouched();
    this.error.set("");
    if (this.formulario.invalid) return;
    this.ocupado.set(true);
    try {
      const datos = this.formulario.getRawValue();
      await this.sesion.ingresar({
        correo: datos.correo.trim(),
        password: datos.password,
      });
      this.formulario.controls.password.reset("");
      const volver =
        this.ruta.snapshot.queryParamMap.get("volver") ?? "/tablero";
      const destino =
        volver.startsWith("/") &&
        !volver.startsWith("//") &&
        !volver.startsWith("/entrar")
          ? volver
          : "/tablero";
      await this.router.navigateByUrl(destino, { replaceUrl: true });
    } catch (error) {
      this.error.set(traducirError(error).message);
    } finally {
      this.ocupado.set(false);
    }
  }
}
