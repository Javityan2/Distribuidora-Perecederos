import { inject, Injectable } from "@angular/core";
import { ClienteApi } from "../api/cliente";
import type {
  Pedido,
  Cliente,
  MovimientoSurtido,
  LineaPedido,
} from "../api/contrato";
@Injectable({ providedIn: "root" })
export class PedidosService {
  private readonly api = inject(ClienteApi);
  listar() {
    return this.api.consultar<Pedido[]>("/pedidos");
  }
  buscar(id: number) {
    return this.api.consultar<Pedido>("/pedidos/" + id);
  }
  clientes() {
    return this.api.consultar<Cliente[]>("/administracion/clientes");
  }
  surtidos(id: number) {
    return this.api.consultar<MovimientoSurtido[]>(
      "/pedidos/" + id + "/surtidos",
    );
  }
  previsualizar(id: number, lineas: LineaPedido[]) {
    return this.api.enviar<MovimientoSurtido[]>(
      "POST",
      "/pedidos/" + id + "/prevision-surtido",
      { lineas },
      { soloConsulta: true },
    );
  }
  surtir(id: number, lineas: LineaPedido[], prevision: MovimientoSurtido[]) {
    return this.api.enviar<MovimientoSurtido[]>(
      "POST",
      "/pedidos/" + id + "/surtidos",
      {
        lineas,
        prevision: prevision.map(({ productoId, lotes }) => ({
          productoId,
          lotes,
        })),
      },
    );
  }
  cambiarEstado(id: number, estado: "en ruta" | "entregado") {
    return this.api.enviar<Pedido>("PATCH", "/pedidos/" + id + "/estado", {
      estado,
    });
  }
}
