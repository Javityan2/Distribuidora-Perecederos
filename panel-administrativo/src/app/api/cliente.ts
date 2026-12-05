import { inject, Injectable } from "@angular/core";
import { HttpClient, HttpErrorResponse } from "@angular/common/http";
import { catchError, map, throwError, timeout, TimeoutError } from "rxjs";
import { CONFIGURACION } from "./configuracion";
import type { Sobre } from "./contrato";
import { ErrorApi, traducirError } from "./errores";
@Injectable({ providedIn: "root" })
export class ClienteApi {
  private readonly http = inject(HttpClient);
  private readonly configuracion = inject(CONFIGURACION);
  consultar<T>(ruta: string) {
    return this.solicitar<T>("GET", ruta);
  }
  enviar<T>(
    metodo: "POST" | "PUT" | "PATCH",
    ruta: string,
    cuerpo: object,
    opciones: { soloConsulta?: boolean } = {},
  ) {
    return this.solicitar<T>(metodo, ruta, cuerpo, !opciones.soloConsulta);
  }
  private solicitar<T>(
    metodo: string,
    ruta: string,
    cuerpo?: object,
    escritura = metodo !== "GET",
  ) {
    return this.http
      .request<Sobre<T>>(metodo, this.configuracion.apiUrl + ruta, {
        body: cuerpo,
      })
      .pipe(
        timeout(10000),
        map((sobre) => {
          if (!sobre || !Object.hasOwn(sobre, "data"))
            throw new ErrorApi(
              "El servicio devolvió una respuesta inesperada.",
            );
          return sobre.data;
        }),
        catchError((error: unknown) =>
          throwError(() =>
            escritura &&
            (error instanceof TimeoutError ||
              (error instanceof HttpErrorResponse && error.status === 0))
              ? new ErrorApi(
                  "No se pudo confirmar la respuesta del servicio. Revisa el listado antes de repetir la operación.",
                )
              : traducirError(error),
          ),
        ),
      );
  }
}
