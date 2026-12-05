import { inject, Injectable } from "@angular/core";
import { ClienteApi } from "../api/cliente";
import type { Producto, NuevoProducto, Lote } from "../api/contrato";
@Injectable({ providedIn: "root" })
export class ProductosService {
  private readonly api = inject(ClienteApi);
  listar() {
    return this.api.consultar<Producto[]>("/administracion/productos");
  }
  buscar(id: number) {
    return this.api.consultar<Producto>("/administracion/productos/" + id);
  }
  lotes(id: number) {
    return this.api.consultar<Lote[]>("/productos/" + id + "/lotes");
  }
  crear(datos: NuevoProducto) {
    return this.api.enviar<Producto>("POST", "/productos", datos);
  }
  actualizar(id: number, datos: NuevoProducto) {
    return this.api.enviar<Producto>("PUT", "/productos/" + id, datos);
  }
  cambiarEstado(id: number, activo: boolean) {
    return this.api.enviar<Producto>("PATCH", "/productos/" + id + "/estado", {
      activo,
    });
  }
}
