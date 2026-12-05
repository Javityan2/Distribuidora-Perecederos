import { inject } from "@angular/core";
import {
  HttpErrorResponse,
  type HttpInterceptorFn,
} from "@angular/common/http";
import { catchError, throwError } from "rxjs";
import { CONFIGURACION } from "../api/configuracion";
import { SesionService } from "./sesion.service";

export const sesionInterceptor: HttpInterceptorFn = (peticion, siguiente) => {
  const configuracion = inject(CONFIGURACION);
  const sesion = inject(SesionService);
  const esApi = peticion.url.startsWith(configuracion.apiUrl + "/");
  const esLogin = peticion.url === configuracion.apiUrl + "/auth/login";
  const token = esApi && !esLogin ? sesion.tokenActual() : null;
  const autenticada = token
    ? peticion.clone({ setHeaders: { Authorization: "Bearer " + token } })
    : peticion;
  return siguiente(autenticada).pipe(
    catchError((error: unknown) => {
      if (token && error instanceof HttpErrorResponse && error.status === 401)
        sesion.caducar(token);
      return throwError(() => error);
    }),
  );
};
