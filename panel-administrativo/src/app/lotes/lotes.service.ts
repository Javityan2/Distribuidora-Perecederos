import { inject, Injectable } from "@angular/core";
import { ClienteApi } from "../api/cliente";
import type { Lote, LoteAlmacen, NuevoLote } from "../api/contrato";
@Injectable({ providedIn: "root" })
export class LotesService {
  private readonly api = inject(ClienteApi);
  listar() {
    return this.api.consultar<LoteAlmacen[]>("/administracion/lotes");
  }
  buscar(id: number) {
    return this.api.consultar<Lote>("/administracion/lotes/" + id);
  }
  crear(datos: NuevoLote) {
    return this.api.enviar<Lote>("POST", "/lotes", datos);
  }
}
