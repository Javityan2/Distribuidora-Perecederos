import { inject, Injectable, signal } from "@angular/core";
import { HttpClient } from "@angular/common/http";
import { Router } from "@angular/router";
import { firstValueFrom, timeout } from "rxjs";
import { CONFIGURACION } from "../api/configuracion";
import type { Credencial, Credenciales, Sobre, Usuario } from "../api/contrato";
import { ErrorApi, traducirError } from "../api/errores";

const CLAVE = "salo.panel.token";
@Injectable({ providedIn: "root" })
export class SesionService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly configuracion = inject(CONFIGURACION);
  private readonly token = signal(sessionStorage.getItem(CLAVE));
  private readonly perfil = signal<Usuario | null>(null);
  readonly usuario = this.perfil.asReadonly();
  readonly aviso = signal("");
  private revision: { token: string; promesa: Promise<Usuario | null> } | null =
    null;
  tokenActual() {
    return this.token();
  }
  esPersonal(usuario: Usuario): boolean {
    return (
      usuario.activo && ["administrador", "almacenista"].includes(usuario.rol)
    );
  }
  private guardarToken(token: string | null) {
    if (token) sessionStorage.setItem(CLAVE, token);
    else sessionStorage.removeItem(CLAVE);
    this.token.set(token);
    this.perfil.set(null);
    this.revision = null;
  }
  async ingresar(datos: Credenciales): Promise<void> {
    this.aviso.set("");
    this.guardarToken(null);
    const respuesta = await firstValueFrom(
      this.http
        .post<Sobre<Credencial>>(
          this.configuracion.apiUrl + "/auth/login",
          datos,
        )
        .pipe(timeout(10000)),
    );
    const token = respuesta?.data?.accessToken;
    if (typeof token !== "string" || !token)
      throw new ErrorApi("El servicio devolvió una credencial inválida.");
    this.guardarToken(token);
    try {
      const usuario = await this.comprobar();
      if (!usuario) {
        this.aviso.set("");
        throw new ErrorApi(
          "Esta cuenta no tiene acceso al panel. Usa una cuenta de administrador o almacenista.",
          403,
        );
      }
      this.aviso.set("");
    } catch (error) {
      if (this.token() === token) this.guardarToken(null);
      throw traducirError(error);
    }
  }
  comprobar(): Promise<Usuario | null> {
    const token = this.token();
    if (!token) return Promise.resolve(null);
    if (this.revision?.token === token) return this.revision.promesa;
    const promesa = this.cargarPerfil(token);
    this.revision = { token, promesa };
    void promesa
      .finally(() => {
        if (this.revision?.promesa === promesa) this.revision = null;
      })
      .catch(() => undefined);
    return promesa;
  }
  private async cargarPerfil(token: string): Promise<Usuario | null> {
    try {
      const respuesta = await firstValueFrom(
        this.http
          .get<Sobre<Usuario>>(this.configuracion.apiUrl + "/auth/perfil")
          .pipe(timeout(10000)),
      );
      if (this.token() !== token) return null;
      const usuario = respuesta?.data;
      if (!usuario || !this.esPersonal(usuario)) {
        this.guardarToken(null);
        this.aviso.set(
          "El panel está reservado para administradores y almacenistas.",
        );
        return null;
      }
      this.perfil.set(usuario);
      return usuario;
    } catch (error) {
      if (this.token() === token) this.perfil.set(null);
      throw traducirError(error);
    }
  }
  caducar(tokenEnviado: string): void {
    if (tokenEnviado !== this.token()) return;
    const destino = this.router.url;
    this.guardarToken(null);
    this.aviso.set(
      "Tu sesión terminó. Inicia sesión nuevamente para continuar.",
    );
    void this.router.navigate(["/entrar"], {
      replaceUrl: true,
      queryParams: { volver: destino },
    });
  }
  cerrar(): void {
    this.guardarToken(null);
    this.aviso.set("");
    void this.router.navigateByUrl("/entrar", { replaceUrl: true });
  }
}
