import { existenciaEnMilesimas, lotesVigentes } from './lotes-vigentes';
import { descontarReservas } from './disponibilidad';
import { finDiaSonora, fechaLocalSonora } from './pedido-portal';
import type { ConfirmacionPedido, RenglonPedido } from './pedido-portal';
import { InventarioRepository } from './inventario.repository';
import {
  LineaPedido,
  MovimientoSurtido,
  NuevoLote,
  NuevoPedido,
  Merma,
} from './entidades';
import {
  CantidadInvalidaError,
  CostoInvalidoError,
  ProductoInactivoError,
  PrevisionSurtidoDesactualizadaError,
  FechaInvalidaError,
  EstadoPedidoInvalidoError,
  FechaEntregaInvalidaError,
  InventarioInsuficienteError,
  ImportePedidoInvalidoError,
  LoteNoEncontradoError,
  PedidoNoEncontradoError,
  PedidoYaSurtidoError,
  ProductoCaducadoError,
  ProductoNoEncontradoError,
  StockMinimoComprometidoError,
} from './errores';

// Independiente de Nest y HTTP. El reloj se inyecta para reproducir escenarios.
export class InventarioService {
  constructor(
    private readonly repo: InventarioRepository,
    private readonly ahora = () => new Date(),
  ) {}

  private cantidad(valor: number) {
    if (
      !Number.isFinite(valor) ||
      valor <= 0 ||
      valor > 999999999.999 ||
      Math.abs(valor - Math.round(valor * 1000) / 1000) >
        Number.EPSILON * Math.max(1, Math.abs(valor)) * 2
    )
      throw new CantidadInvalidaError(valor);
  }

  private milesimas(valor: number): number {
    return Math.round(valor * 1000);
  }

  crearPedido(datos: NuevoPedido) {
    return this.repo.enTransaccion(() => this.repo.crearPedido(datos));
  }

  confirmarPedido(clienteId: number, datos: ConfirmacionPedido) {
    return this.repo.enTransaccion(async () => {
      const ahora = this.ahora();
      const hasta = finDiaSonora(datos.fechaEntrega);
      if (
        !Number.isFinite(hasta.getTime()) ||
        fechaLocalSonora(hasta) !== datos.fechaEntrega ||
        datos.fechaEntrega < fechaLocalSonora(ahora)
      )
        throw new FechaEntregaInvalidaError();
      const reservas = await this.repo.listarPedidosConReserva();
      const renglones: RenglonPedido[] = [];
      for (const [productoId, cantidad] of this.agrupar(datos.lineas)) {
        const producto = await this.repo.buscarProducto(productoId);
        if (!producto) throw new ProductoNoEncontradoError(productoId);
        if (producto.activo === false) throw new ProductoInactivoError();
        const libres = descontarReservas(
          await this.repo.listarLotesProducto(productoId),
          reservas,
          productoId,
          ahora,
        );
        this.validarExistencia(
          productoId,
          cantidad,
          existenciaEnMilesimas(libres),
          producto.stockMinimo,
        );
        const vigentes = existenciaEnMilesimas(lotesVigentes(libres, hasta));
        if (cantidad > vigentes)
          throw new InventarioInsuficienteError(
            productoId,
            cantidad / 1000,
            vigentes / 1000,
          );
        const precioUnitarioCentavos = Math.round(producto.precioBase * 100);
        renglones.push({
          productoId,
          cantidad: cantidad / 1000,
          nombre: producto.nombre,
          unidadMedida: producto.unidadMedida,
          precioUnitarioCentavos,
          subtotalCentavos: Number(
            (BigInt(precioUnitarioCentavos) * BigInt(cantidad) + 500n) / 1000n,
          ),
        });
      }
      const totalCentavos = renglones.reduce(
        (total, linea) => total + linea.subtotalCentavos,
        0,
      );
      if (!Number.isSafeInteger(totalCentavos))
        throw new ImportePedidoInvalidoError();
      return this.repo.crearPedido({
        clienteId,
        confirmacion: {
          fechaEntrega: datos.fechaEntrega,
          renglones,
          totalCentavos,
        },
      });
    });
  }

  registrarLote(datos: NuevoLote) {
    return this.repo.enTransaccion(async () => {
      this.cantidad(datos.cantidadDisponible);
      const producto = await this.repo.buscarProducto(datos.productoId);
      if (!producto) throw new ProductoNoEncontradoError(datos.productoId);
      if (producto.activo === false) throw new ProductoInactivoError();
      if (
        datos.costoUnitario !== undefined &&
        (!Number.isFinite(datos.costoUnitario) ||
          datos.costoUnitario < 0 ||
          datos.costoUnitario > 9999999999.99 ||
          Math.abs(
            datos.costoUnitario - Math.round(datos.costoUnitario * 100) / 100,
          ) >
            Number.EPSILON * Math.max(1, Math.abs(datos.costoUnitario)) * 2)
      )
        throw new CostoInvalidoError();
      if (
        !Number.isFinite(datos.fechaIngreso.getTime()) ||
        !Number.isFinite(datos.fechaCaducidad.getTime()) ||
        datos.fechaCaducidad <= datos.fechaIngreso
      )
        throw new FechaInvalidaError();
      if (datos.fechaCaducidad <= this.ahora())
        throw new ProductoCaducadoError(datos.productoId);
      return this.repo.crearLote(datos);
    });
  }

  surtirPedido(
    pedidoId: number,
    lineas: LineaPedido[],
    prevision?: Pick<MovimientoSurtido, 'productoId' | 'lotes'>[],
  ): Promise<MovimientoSurtido[]> {
    return this.procesarSurtido(pedidoId, lineas, true, prevision);
  }

  previsualizarSurtido(
    pedidoId: number,
    lineas: LineaPedido[],
  ): Promise<MovimientoSurtido[]> {
    return this.procesarSurtido(pedidoId, lineas, false);
  }

  // La vista previa y la confirmación comparten FEFO. Al confirmar se calcula de
  // nuevo dentro de la transacción para considerar ingresos, mermas y reservas.
  private procesarSurtido(
    pedidoId: number,
    lineas: LineaPedido[],
    aplicar: boolean,
    prevision?: Pick<MovimientoSurtido, 'productoId' | 'lotes'>[],
  ): Promise<MovimientoSurtido[]> {
    return this.repo.enTransaccion(async () => {
      const pedido = await this.repo.buscarPedido(pedidoId);
      if (!pedido) throw new PedidoNoEncontradoError(pedidoId);
      if (pedido.estado !== 'recibido')
        throw new PedidoYaSurtidoError(pedidoId);
      const totales = this.agrupar(pedido.confirmacion?.renglones ?? lineas);
      const fecha = this.ahora();
      const reservas = (await this.repo.listarPedidosConReserva()).filter(
        (reserva) => reserva.id !== pedidoId,
      );
      const movimientos: MovimientoSurtido[] = [];
      for (const [productoId, cantidad] of totales) {
        const producto = await this.repo.buscarProducto(productoId);
        if (!producto) throw new ProductoNoEncontradoError(productoId);
        const originales = await this.repo.listarLotesProducto(productoId);
        const libres = descontarReservas(
          originales,
          reservas,
          productoId,
          fecha,
        );
        this.validarExistencia(
          productoId,
          cantidad,
          existenciaEnMilesimas(libres),
          producto.stockMinimo,
        );
        const lotes = pedido.confirmacion
          ? lotesVigentes(
              libres,
              finDiaSonora(pedido.confirmacion.fechaEntrega),
            )
          : libres;
        const disponible = existenciaEnMilesimas(lotes);
        if (cantidad > disponible)
          throw new InventarioInsuficienteError(
            productoId,
            cantidad / 1000,
            disponible / 1000,
          );
        const porId = new Map(originales.map((lote) => [lote.id, lote]));
        const movimiento: MovimientoSurtido = {
          pedidoId,
          productoId,
          lotes: [],
        };
        let restante = cantidad;
        for (const lote of lotes) {
          if (restante <= 0) break;
          const tomada = Math.min(
            restante,
            this.milesimas(lote.cantidadDisponible),
          );
          const original = porId.get(lote.id)!;
          if (aplicar)
            await this.repo.actualizarLote({
              ...original,
              cantidadDisponible:
                (this.milesimas(original.cantidadDisponible) - tomada) / 1000,
            });
          movimiento.lotes.push({ loteId: lote.id, cantidad: tomada / 1000 });
          restante -= tomada;
        }
        if (aplicar) await this.repo.registrarSurtido(movimiento);
        movimientos.push(movimiento);
      }
      if (aplicar && prevision) {
        const normalizar = (
          plan: Pick<MovimientoSurtido, 'productoId' | 'lotes'>[],
        ) =>
          JSON.stringify(
            plan
              .map((m) => ({
                productoId: m.productoId,
                lotes: m.lotes
                  .map((l) => ({ loteId: l.loteId, cantidad: l.cantidad }))
                  .sort((a, b) => a.loteId - b.loteId),
              }))
              .sort((a, b) => a.productoId - b.productoId),
          );
        if (normalizar(prevision) !== normalizar(movimientos))
          throw new PrevisionSurtidoDesactualizadaError();
      }
      if (aplicar)
        await this.repo.actualizarPedido({ ...pedido, estado: 'surtido' });
      return movimientos;
    });
  }

  cambiarEstadoPedido(pedidoId: number, estado: 'en ruta' | 'entregado') {
    return this.repo.enTransaccion(async () => {
      const pedido = await this.repo.buscarPedido(pedidoId);
      if (!pedido) throw new PedidoNoEncontradoError(pedidoId);
      if (
        (estado === 'en ruta' && pedido.estado !== 'surtido') ||
        (estado === 'entregado' && pedido.estado !== 'en ruta')
      )
        throw new EstadoPedidoInvalidoError();
      return this.repo.actualizarPedido({ ...pedido, estado });
    });
  }

  private agrupar(lineas: LineaPedido[]) {
    if (!lineas.length) throw new CantidadInvalidaError(0);
    const totales = new Map<number, number>();
    for (const linea of lineas) {
      this.cantidad(linea.cantidad);
      const total =
        (totales.get(linea.productoId) ?? 0) + this.milesimas(linea.cantidad);
      this.cantidad(total / 1000);
      totales.set(linea.productoId, total);
    }
    return totales;
  }

  private validarExistencia(
    productoId: number,
    cantidad: number,
    disponible: number,
    minimo: number,
  ) {
    if (cantidad > disponible)
      throw new InventarioInsuficienteError(
        productoId,
        cantidad / 1000,
        disponible / 1000,
      );
    if (disponible - cantidad < this.milesimas(minimo))
      throw new StockMinimoComprometidoError(productoId, minimo);
  }

  registrarMerma(datos: Omit<Merma, 'id' | 'fecha'>) {
    return this.repo.enTransaccion(async () => {
      this.cantidad(datos.cantidad);
      const lote = await this.repo.buscarLote(datos.loteId);
      if (!lote) throw new LoteNoEncontradoError(datos.loteId);
      if (
        this.milesimas(datos.cantidad) > this.milesimas(lote.cantidadDisponible)
      )
        throw new InventarioInsuficienteError(
          lote.productoId,
          datos.cantidad,
          lote.cantidadDisponible,
        );
      await this.repo.actualizarLote({
        ...lote,
        cantidadDisponible:
          (this.milesimas(lote.cantidadDisponible) -
            this.milesimas(datos.cantidad)) /
          1000,
      });
      return this.repo.registrarMerma({ ...datos, fecha: this.ahora() });
    });
  }
}
