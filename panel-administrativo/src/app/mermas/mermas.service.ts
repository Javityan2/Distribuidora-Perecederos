import { inject, Injectable } from "@angular/core";
import { ClienteApi } from "../api/cliente";
import type { Merma, NuevaMerma } from "../api/contrato";
@Injectable({ providedIn: "root" })
export class MermasService {
  private readonly api = inject(ClienteApi);
  listar() {
    return this.api.consultar<Merma[]>("/mermas");
  }
  buscar(id: number) {
    return this.api.consultar<Merma>("/mermas/" + id);
  }
  crear(datos: NuevaMerma) {
    return this.api.enviar<Merma>("POST", "/mermas", datos);
  }
}
