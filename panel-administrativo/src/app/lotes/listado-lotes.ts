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
import type { LoteAlmacen } from "../api/contrato";
import { Consulta } from "../comun/consulta";
import { ErrorConsulta } from "../comun/error-consulta";
import { Paginacion } from "../comun/paginacion";
import { normalizar, fechaSonora } from "../comun/formatos";
import { LotesService } from "./lotes.service";
import { estadoLote } from "./estado-lote";
@Component({
  selector: "app-listado-lotes",
  imports: [RouterLink, CurrencyPipe, DecimalPipe, ErrorConsulta, Paginacion],
  templateUrl: "./listado-lotes.html",
})
export class ListadoLotes implements OnInit {
  private readonly lotes = inject(LotesService);
  readonly consulta = new Consulta<LoteAlmacen[]>(inject(DestroyRef));
  readonly busqueda = signal("");
  readonly estado = signal("con-saldo");
  readonly pagina = signal(1);
  readonly fecha = fechaSonora;
  readonly estadoLote = estadoLote;
  readonly filtrados = computed(() => {
    const ahora = Date.now();
    const texto = normalizar(this.busqueda());
    return (this.consulta.datos() ?? []).filter((l) => {
      if (
        texto &&
        !normalizar(
          l.nombreProducto + " " + l.proveedor + " #" + l.id,
        ).includes(texto)
      )
        return false;
      const estado = estadoLote(l, ahora);
      const filtro = this.estado();
      if (filtro === "todos") return true;
      if (filtro === "con-saldo") return l.cantidadDisponible > 0;
      if (filtro === "proximos")
        return (
          estado === "Vigente" &&
          new Date(l.fechaCaducidad).getTime() <= ahora + 7 * 86400000
        );
      return estado === filtro;
    });
  });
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
    this.consulta.cargar(this.lotes.listar());
  }
}
