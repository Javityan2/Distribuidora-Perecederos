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
import { forkJoin, map } from "rxjs";
import type { Merma, LoteAlmacen } from "../api/contrato";
import { Consulta } from "../comun/consulta";
import { ErrorConsulta } from "../comun/error-consulta";
import { Paginacion } from "../comun/paginacion";
import {
  fechaSonora,
  fechaComercial,
  importeMerma,
  normalizar,
} from "../comun/formatos";
import { MermasService } from "./mermas.service";
import { LotesService } from "../lotes/lotes.service";
type FilaMerma = Merma & { lote?: LoteAlmacen; valor: string | null };
@Component({
  selector: "app-listado-mermas",
  imports: [RouterLink, CurrencyPipe, DecimalPipe, ErrorConsulta, Paginacion],
  templateUrl: "./listado-mermas.html",
})
export class ListadoMermas implements OnInit {
  private readonly mermas = inject(MermasService);
  private readonly lotes = inject(LotesService);
  readonly consulta = new Consulta<FilaMerma[]>(inject(DestroyRef));
  readonly fecha = fechaSonora;
  readonly busqueda = signal("");
  readonly motivo = signal("");
  readonly desde = signal("");
  readonly hasta = signal("");
  readonly pagina = signal(1);
  readonly rangoInvalido = computed(
    () => !!this.desde() && !!this.hasta() && this.desde() > this.hasta(),
  );
  readonly filtrados = computed(() =>
    this.rangoInvalido()
      ? []
      : (this.consulta.datos() ?? []).filter((m) => {
          const dia = fechaComercial(m.fecha);
          const texto = normalizar(this.busqueda());
          return (
            (!texto ||
              normalizar(
                "#" +
                  m.id +
                  " lote " +
                  m.loteId +
                  " " +
                  (m.lote?.nombreProducto ?? "") +
                  " " +
                  (m.lote?.proveedor ?? ""),
              ).includes(texto)) &&
            (!this.motivo() || m.motivo === this.motivo()) &&
            (!this.desde() || dia >= this.desde()) &&
            (!this.hasta() || dia <= this.hasta())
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
        mermas: this.mermas.listar(),
        lotes: this.lotes.listar(),
      }).pipe(
        map(({ mermas, lotes }) => {
          const porId = new Map(lotes.map((l) => [l.id, l]));
          return mermas
            .map((m) => ({
              ...m,
              lote: porId.get(m.loteId),
              valor: importeMerma(
                m.cantidad,
                porId.get(m.loteId)?.costoUnitario,
              ),
            }))
            .sort((a, b) => b.id - a.id);
        }),
      ),
    );
  }
}
