import {
  Component,
  computed,
  DestroyRef,
  inject,
  signal,
  type OnInit,
} from "@angular/core";
import { CurrencyPipe } from "@angular/common";
import { RouterLink } from "@angular/router";
import { forkJoin, map } from "rxjs";
import type { Pedido, Cliente } from "../api/contrato";
import { Consulta } from "../comun/consulta";
import { ErrorConsulta } from "../comun/error-consulta";
import { Paginacion } from "../comun/paginacion";
import {
  fechaSonora,
  fechaComercial,
  diaEntrega,
  normalizar,
} from "../comun/formatos";
import { PedidosService } from "./pedidos.service";
@Component({
  selector: "app-listado-pedidos",
  imports: [RouterLink, CurrencyPipe, ErrorConsulta, Paginacion],
  templateUrl: "./listado-pedidos.html",
})
export class ListadoPedidos implements OnInit {
  private readonly pedidos = inject(PedidosService);
  readonly consulta = new Consulta<{ pedidos: Pedido[]; clientes: Cliente[] }>(
    inject(DestroyRef),
  );
  readonly fecha = fechaSonora;
  readonly entrega = diaEntrega;
  readonly busqueda = signal("");
  readonly estado = signal("");
  readonly cliente = signal("");
  readonly desde = signal("");
  readonly hasta = signal("");
  readonly pagina = signal(1);
  readonly rangoInvalido = computed(
    () => !!this.desde() && !!this.hasta() && this.desde() > this.hasta(),
  );
  readonly clientes = computed(
    () =>
      new Map((this.consulta.datos()?.clientes ?? []).map((c) => [c.id, c])),
  );
  readonly filtrados = computed(() =>
    this.rangoInvalido()
      ? []
      : (this.consulta.datos()?.pedidos ?? []).filter((p) => {
          const dia = fechaComercial(p.fecha);
          const cliente = this.clientes().get(p.clienteId);
          const buscar = normalizar(this.busqueda());
          return (
            (!this.estado() || p.estado === this.estado()) &&
            (!this.cliente() || p.clienteId === Number(this.cliente())) &&
            (!this.desde() || dia >= this.desde()) &&
            (!this.hasta() || dia <= this.hasta()) &&
            (!buscar ||
              normalizar(
                "#" +
                  p.id +
                  " " +
                  (cliente?.nombre ?? "") +
                  " " +
                  (cliente?.correo ?? ""),
              ).includes(buscar))
          );
        }),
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
    this.consulta.cargar(
      forkJoin({
        pedidos: this.pedidos.listar(),
        clientes: this.pedidos.clientes(),
      }).pipe(
        map((datos) => ({
          ...datos,
          pedidos: [...datos.pedidos].sort((a, b) => b.id - a.id),
        })),
      ),
    );
  }
}
