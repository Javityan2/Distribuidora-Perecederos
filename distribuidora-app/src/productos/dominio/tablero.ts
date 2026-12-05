import type {
  Lote,
  Merma,
  MovimientoSurtido,
  Pedido,
  Producto,
} from './entidades';
import { existenciaEnMilesimas, lotesVigentes } from './lotes-vigentes';
import { fechaLocalSonora, finDiaSonora } from './pedido-portal';

export interface DatosAlmacen {
  productos: Producto[];
  lotes: Lote[];
  mermas: Merma[];
  pedidos: Pedido[];
  surtidos: MovimientoSurtido[];
}

/** Resumen al momento de consulta; las fechas comerciales corresponden a Sonora. */
export function calcularTablero(datos: DatosAlmacen, ahora: Date) {
  const hoy = fechaLocalSonora(ahora);
  const calendario = new Date(`${hoy}T12:00:00Z`);
  const diasHastaDomingo = (7 - calendario.getUTCDay()) % 7;
  calendario.setUTCDate(calendario.getUTCDate() + diasHastaDomingo);
  const finSemana = finDiaSonora(calendario.toISOString().slice(0, 10));
  const productos = new Map(datos.productos.map((p) => [p.id, p]));
  const porId = new Map(datos.lotes.map((l) => [l.id, l]));
  const bajoMinimo = datos.productos
    .filter((p) => p.activo !== false)
    .map((p) => ({
      productoId: p.id,
      nombre: p.nombre,
      unidadMedida: p.unidadMedida,
      stockMinimo: p.stockMinimo,
      existenciaVigente:
        existenciaEnMilesimas(
          lotesVigentes(
            datos.lotes.filter((l) => l.productoId === p.id),
            ahora,
          ),
        ) / 1000,
    }))
    .filter((p) => p.existenciaVigente < p.stockMinimo);
  const existencias = datos.lotes
    .filter((l) => l.cantidadDisponible > 0)
    .sort(
      (a, b) =>
        a.fechaCaducidad.getTime() - b.fechaCaducidad.getTime() || a.id - b.id,
    )
    .map((l) => ({
      ...l,
      nombreProducto:
        productos.get(l.productoId)?.nombre ?? `Producto ${l.productoId}`,
      unidadMedida: productos.get(l.productoId)?.unidadMedida,
    }));
  const mermasMes = datos.mermas.filter(
    (m) =>
      fechaLocalSonora(m.fecha).slice(0, 7) === hoy.slice(0, 7) &&
      m.fecha <= ahora,
  );
  let valorMilesimasCentavo = 0n;
  let registrosSinCosto = 0;
  for (const merma of mermasMes) {
    const costo = porId.get(merma.loteId)?.costoUnitario;
    if (costo === undefined) {
      registrosSinCosto++;
      continue;
    }
    valorMilesimasCentavo +=
      BigInt(Math.round(costo * 100)) *
      BigInt(Math.round(merma.cantidad * 1000));
  }
  const centavos = (valorMilesimasCentavo + 500n) / 1000n;
  const vendidos = new Map<
    number,
    { pedidos: Set<number>; cantidad: number }
  >();
  for (const movimiento of datos.surtidos) {
    const acumulado = vendidos.get(movimiento.productoId) ?? {
      pedidos: new Set<number>(),
      cantidad: 0,
    };
    acumulado.pedidos.add(movimiento.pedidoId);
    acumulado.cantidad += movimiento.lotes.reduce(
      (total, l) => total + Math.round(l.cantidad * 1000),
      0,
    );
    vendidos.set(movimiento.productoId, acumulado);
  }
  return {
    calculadoEn: ahora.toISOString(),
    finSemana: finSemana.toISOString(),
    productosBajoMinimo: bajoMinimo,
    lotesPorCaducar: existencias.filter(
      (l) => l.fechaCaducidad > ahora && l.fechaCaducidad <= finSemana,
    ),
    lotesCaducados: existencias.filter((l) => l.fechaCaducidad <= ahora),
    mermaMes: {
      periodo: hoy.slice(0, 7),
      // Cadena decimal para conservar precisión aunque los acumulados sean grandes.
      valorConocido: `${centavos / 100n}.${String(centavos % 100n).padStart(2, '0')}`,
      moneda: 'MXN',
      registros: mermasMes.length,
      registrosSinCosto,
    },
    pedidosPendientes: datos.pedidos.filter((p) => p.estado === 'recibido')
      .length,
    // Frecuencia de pedidos surtidos: no compara kilos con piezas o cajas.
    productosMasVendidos: [...vendidos]
      .map(([id, venta]) => ({
        productoId: id,
        nombre: productos.get(id)?.nombre ?? `Producto ${id}`,
        unidadMedida: productos.get(id)?.unidadMedida,
        pedidos: venta.pedidos.size,
        cantidad: venta.cantidad / 1000,
      }))
      .sort(
        (a, b) =>
          b.pedidos - a.pedidos || a.nombre.localeCompare(b.nombre, 'es'),
      )
      .slice(0, 5),
  };
}
