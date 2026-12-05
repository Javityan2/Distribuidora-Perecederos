import { inject } from "@angular/core";
import {
  Router,
  type CanActivateFn,
  type CanActivateChildFn,
} from "@angular/router";
import { SesionService } from "./sesion.service";

export const sesionGuard: CanActivateFn & CanActivateChildFn = async (
  ruta,
  estado,
) => {
  const sesion = inject(SesionService);
  const router = inject(Router);
  try {
    const usuario = await sesion.comprobar();
    if (!usuario) {
      if (!sesion.aviso())
        sesion.aviso.set(
          "Inicia sesión con una cuenta autorizada para acceder al panel.",
        );
      return router.createUrlTree(["/entrar"], {
        queryParams: { volver: estado.url },
      });
    }
    const roles: unknown = ruta.data["roles"];
    if (Array.isArray(roles) && !roles.includes(usuario.rol))
      return router.createUrlTree(["/tablero"]);
    return true;
  } catch {
    if (!sesion.aviso())
      sesion.aviso.set(
        "No se pudo comprobar tu sesión. Puedes volver a intentarlo.",
      );
    return router.createUrlTree(["/entrar"], {
      queryParams: { volver: estado.url },
    });
  }
};
