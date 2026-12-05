import {
  Component,
  computed,
  DestroyRef,
  inject,
  signal,
  type OnInit,
} from "@angular/core";
import { CurrencyPipe, DecimalPipe } from "@angular/common";
import { RouterLink } from "@angular/router";
import type { Producto } from "../api/contrato";
import { ProductosService } from "./productos.service";
import { SesionService } from "../sesion/sesion.service";
import { Consulta } from "../comun/consulta";
import { ErrorConsulta } from "../comun/error-consulta";
import { Paginacion } from "../comun/paginacion";
import { normalizar } from "../comun/formatos";
@Component({
  selector: "app-listado-productos",
  imports: [RouterLink, CurrencyPipe, DecimalPipe, ErrorConsulta, Paginacion],
  templateUrl: "./listado-productos.html",
})
export class ListadoProductos implements OnInit {
  private readonly productos = inject(ProductosService);
  readonly sesion = inject(SesionService);
  readonly consulta = new Consulta<Producto[]>(inject(DestroyRef));
  readonly busqueda = signal("");
  readonly categoria = signal("");
  readonly estado = signal("todos");
  readonly pagina = signal(1);
  readonly categorias = computed(() =>
    [
      ...new Set(
        (this.consulta.datos() ?? []).map(
          (p) => p.categoria || "Sin categoría",
        ),
      ),
    ].sort((a, b) => a.localeCompare(b, "es")),
  );
  readonly filtrados = computed(() =>
    (this.consulta.datos() ?? []).filter(
      (p) =>
        (!this.busqueda() ||
          normalizar(p.nombre).includes(normalizar(this.busqueda()))) &&
        (!this.categoria() ||
          (p.categoria || "Sin categoría") === this.categoria()) &&
        (this.estado() === "todos" ||
          (p.activo !== false) === (this.estado() === "activos")),
    ),
  );
  readonly paginaVista = computed(() =>
    Math.min(
      this.pagina(),
      Math.max(1, Math.ceil(this.filtrados().length / 10)),
    ),
  );
  readonly visibles = computed(() =>
    this.filtrados().slice(
      (this.paginaVista() - 1) * 10,
      this.paginaVista() * 10,
    ),
  );
  ngOnInit(): void {
    this.cargar();
  }
  cargar(): void {
    this.consulta.cargar(this.productos.listar());
  }
}
