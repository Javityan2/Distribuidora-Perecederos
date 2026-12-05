import { AvisosService } from "./avisos.service";
import { Component, inject } from "@angular/core";
import { RouterLink, RouterLinkActive, RouterOutlet } from "@angular/router";
import { SesionService } from "../sesion/sesion.service";
import { CONFIGURACION } from "../api/configuracion";
import { Marca } from "./marca";
@Component({
  selector: "app-estructura",
  imports: [RouterLink, RouterLinkActive, RouterOutlet, Marca],
  templateUrl: "./estructura.html",
})
export class Estructura {
  readonly avisos = inject(AvisosService);
  readonly sesion = inject(SesionService);
  readonly configuracion = inject(CONFIGURACION);
}
