import { useCallback, useEffect, useRef, useState } from 'react';
import { Alert, ScrollView, Text, View } from 'react-native';
import { ErrorApi } from '../../../compartido/api/respuestas';
import { Boton } from '../comun/Boton';
import { EstadoConsulta } from '../comun/EstadoConsulta';
import { estilos } from '../comun/estilos';
import { useConsulta } from '../comun/useConsulta';
import type { EstadoConsulta as Estado } from '../comun/useConsulta';
import { mensajeError, useSesion } from '../sesion/ProveedorSesion';
import { confirmarSurtido, consultarDetalle, consultarPrevision } from './pedidos.service';
import { cantidad, diaEntrega, fecha, filasMovimiento, importe } from './presentacion';
import { lotesVerificados } from './verificacion';
import type { MetodoVerificacion } from './verificacion';
import { LeerLote } from './LeerLote';

type Prevision = Awaited<ReturnType<typeof consultarPrevision>>;

export function DetallePedido({ id, volver, operacionEnCurso }: { id: number; volver: () => void; operacionEnCurso: (valor: boolean) => void }) {
  const { api, verificando, errorRevision } = useSesion();
  const cargar = useCallback((signal: AbortSignal) => consultarDetalle(api, id, signal), [api, id]);
  const detalle = useConsulta(cargar);
  const [plan, setPlan] = useState<Estado<Prevision> | null>(null);
  const controlPlan = useRef<AbortController | null>(null);
  const montado = useRef(true);
  const bloqueoConfirmacion = useRef(false);
  const [verificados, setVerificados] = useState<Map<number, MetodoVerificacion>>(new Map());
  const [leyendo, setLeyendo] = useState<number | null>(null);
  const [guardando, setGuardando] = useState(false);
  const [errorSurtido, setErrorSurtido] = useState('');
  const [aviso, setAviso] = useState('');
  const [requiereActualizar, setRequiereActualizar] = useState(false);
  const datos = detalle.estado.tipo === 'listo' ? detalle.estado.datos : null;
  const pedido = datos?.pedido;
  const filas = datos ? filasMovimiento(datos.pedido, datos.productos,
    plan?.tipo === 'listo' ? plan.datos.lotes : datos.lotes,
    plan?.tipo === 'listo' ? plan.datos.movimientos : datos.movimientos) : [];

  useEffect(() => {
    montado.current = true;
    return () => { montado.current = false; controlPlan.current?.abort(); operacionEnCurso(false); };
  }, [operacionEnCurso]);

  function descartarPlan() {
    controlPlan.current?.abort();
    controlPlan.current = null;
    setLeyendo(null);
    setPlan(null);
    setVerificados(new Map());
  }

  function actualizar() {
    if (guardando) return;
    descartarPlan();
    setRequiereActualizar(false);
    setErrorSurtido('');
    setAviso('');
    detalle.recargar();
  }

  async function revisar() {
    if (!pedido || controlPlan.current || guardando || requiereActualizar || detalle.estado.tipo !== 'listo') return;
    const controlador = new AbortController();
    controlPlan.current = controlador;
    setVerificados(new Map());
    setErrorSurtido('');
    setAviso('');
    setPlan({ tipo: 'cargando' });
    try {
      const resultado = await consultarPrevision(api, pedido, controlador.signal);
      if (!controlador.signal.aborted) setPlan({ tipo: 'listo', datos: resultado });
    } catch (error) {
      if (!controlador.signal.aborted) {
        setPlan({ tipo: 'error', mensaje: mensajeError(error), noEncontrado: error instanceof ErrorApi && error.estado === 404 });
      }
    } finally {
      if (controlPlan.current === controlador) controlPlan.current = null;
    }
  }

  function solicitarConfirmacion() {
    if (!pedido || plan?.tipo !== 'listo' || guardando || bloqueoConfirmacion.current ||
        verificando || errorRevision || !lotesVerificados(plan.datos.movimientos, verificados)) return;
    const actual = { pedido, movimientos: plan.datos.movimientos, verificados: new Map(verificados) };
    bloqueoConfirmacion.current = true;
    Alert.alert('Confirmar surtido', `Se descontarán los lotes y cantidades revisados del pedido #${pedido.id}. El pedido pasará a surtido. Esta salida no se puede deshacer desde la aplicación.`, [
      { text: 'Cancelar', style: 'cancel', onPress: () => { bloqueoConfirmacion.current = false; } },
      { text: 'Confirmar surtido', onPress: () => void guardar(actual) },
    ], { cancelable: false });
  }

  async function guardar(actual: { pedido: NonNullable<typeof pedido>; movimientos: Prevision['movimientos']; verificados: Map<number, MetodoVerificacion> }) {
    if (!montado.current) return;
    setGuardando(true);
    operacionEnCurso(true);
    setErrorSurtido('');
    try {
      await confirmarSurtido(api, actual.pedido, actual.movimientos, actual.verificados);
      if (!montado.current) return;
      descartarPlan();
      setAviso(`Pedido #${actual.pedido.id} surtido. Los movimientos quedaron registrados por lote.`);
      detalle.recargar();
    } catch (error) {
      if (!montado.current) return;
      descartarPlan();
      setRequiereActualizar(true);
      setErrorSurtido(error instanceof ErrorApi && error.estado
        ? mensajeError(error)
        : 'No se pudo verificar el resultado del surtido. Actualiza el pedido para comprobar su estado antes de intentarlo de nuevo.');
    } finally {
      bloqueoConfirmacion.current = false;
      if (montado.current) { setGuardando(false); operacionEnCurso(false); }
    }
  }

  return <ScrollView contentContainerStyle={estilos.contenido} keyboardShouldPersistTaps="handled">
    <Boton titulo="Volver a pedidos" secundario deshabilitado={guardando} onPress={volver} />
    <View style={estilos.encabezado}>
      <Text style={estilos.etiqueta}>REVISIÓN DEL ALMACÉN</Text>
      <Text style={estilos.titulo}>Pedido #{id}</Text>
    </View>
    <EstadoConsulta estado={detalle.estado} reintentar={actualizar} />
    {aviso ? <Text accessibilityRole="alert" style={estilos.aviso}>{aviso}</Text> : null}
    {errorSurtido ? <Text accessibilityRole="alert" style={estilos.error}>{errorSurtido}</Text> : null}
    {datos && pedido ? <>
      <View style={estilos.tarjeta}>
        <Text style={estilos.insignia}>{pedido.estado}</Text>
        <Text style={estilos.subtitulo}>{datos.cliente?.nombre ?? `Cliente #${pedido.clienteId}`}</Text>
        <Text style={estilos.textoPequeno}>Registrado el {fecha(pedido.fecha)}</Text>
        {pedido.confirmacion ? <Text style={estilos.dato}>Entrega: {diaEntrega(pedido.confirmacion.fechaEntrega)}</Text> : null}
        <Boton titulo="Actualizar pedido" secundario ocupado={plan?.tipo === 'cargando'} deshabilitado={guardando} onPress={actualizar} />
      </View>
      {pedido.confirmacion ? <View style={estilos.tarjeta}>
        <Text style={estilos.subtitulo}>Productos solicitados</Text>
        {pedido.confirmacion.renglones.map((r, indice) => <View key={`${r.productoId}-${indice}`} style={estilos.renglon}>
          <Text style={estilos.nombreCampo}>{r.nombre}</Text>
          <Text style={estilos.dato}>{cantidad(r.cantidad)} {r.unidadMedida} · {importe(r.precioUnitarioCentavos)} / {r.unidadMedida}</Text>
          <Text style={estilos.textoPequeno}>Subtotal: {importe(r.subtotalCentavos)}</Text>
            {(r.descuentoPorcentaje ?? 0) > 0 && <Text style={estilos.textoPequeno}>Descuento por volumen: {r.descuentoPorcentaje} % · Ahorro: {importe(r.descuentoCentavos ?? 0)} · Precio de lista: {importe(r.precioListaCentavos ?? 0)} / {r.unidadMedida}</Text>}
        </View>)}
        <Text style={estilos.subtitulo}>Total: {importe(pedido.confirmacion.totalCentavos)}</Text>
        <Text style={estilos.textoPequeno}>Precios e importes registrados al confirmar la compra.</Text>
      </View> : <Text style={estilos.aviso}>Este pedido anterior no tiene renglones confirmados. Su surtido se prepara desde el panel del almacén; no se asignan cantidades ni importes históricos.</Text>}
      {pedido.estado === 'recibido' && pedido.confirmacion ? <View style={estilos.tarjeta}>
        <Text style={estilos.subtitulo}>Lotes para surtir</Text>
        <Text style={estilos.texto}>El servicio propone los lotes que deben salir primero según su caducidad.</Text>
        <Boton titulo={plan?.tipo === 'listo' ? 'Actualizar propuesta FEFO' : 'Revisar propuesta FEFO'}
          ocupado={plan?.tipo === 'cargando'} deshabilitado={guardando || requiereActualizar} onPress={() => void revisar()} />
        {requiereActualizar ? <Text style={estilos.texto}>Actualiza el pedido antes de revisar otra propuesta.</Text> : null}
      </View> : null}
      {plan && plan.tipo !== 'listo' ? <EstadoConsulta estado={plan} reintentar={() => void revisar()} /> : null}
      {plan?.tipo === 'listo' || pedido.estado !== 'recibido' ? <View style={estilos.tarjeta}>
        <Text style={estilos.subtitulo}>{pedido.estado === 'recibido' ? 'Propuesta de surtido' : 'Movimientos de surtido'}</Text>
        <Text style={estilos.texto}>{pedido.estado === 'recibido'
          ? 'Esta consulta no descuenta inventario. Las cantidades se distribuyen por lote.'
          : 'Cantidades descontadas y registradas por lote al surtir el pedido.'}</Text>
        {filas.map((f, indice) => <View key={`${f.productoId}-${f.loteId}-${indice}`} style={estilos.renglon}>
          <Text style={estilos.nombreCampo}>{f.nombre}</Text>
          <Text style={estilos.subtitulo}>Lote #{f.loteId} · {cantidad(f.cantidad)} {f.unidad}</Text>
          <Text style={estilos.dato}>Proveedor: {f.proveedor}</Text>
          <Text style={estilos.textoPequeno}>Caducidad: {f.caducidad ? fecha(f.caducidad) : 'No disponible'}</Text>
          {pedido.estado === 'recibido' ? <>
            {verificados.has(f.loteId) ? <Text style={estilos.aviso}>
              Lote comprobado {verificados.get(f.loteId) === 'camara' ? 'con cámara' : 'manualmente'}.
            </Text> : <Text style={estilos.textoPequeno}>Etiqueta pendiente de comprobar.</Text>}
            <Boton titulo={`${verificados.has(f.loteId) ? 'Comprobar de nuevo' : 'Comprobar'} lote #${f.loteId}`}
              secundario deshabilitado={guardando} onPress={() => setLeyendo(f.loteId)} />
          </> : null}
        </View>)}
        {!filas.length ? <Text style={estilos.texto}>No hay movimientos de lote registrados para este pedido.</Text> : null}
        {pedido.estado === 'recibido' && plan?.tipo === 'listo' ? <>
          <Text style={estilos.texto}>Comprueba cada etiqueta y toma las cantidades indicadas antes de confirmar la salida.</Text>
          <Boton titulo="Confirmar surtido" ocupado={guardando}
            deshabilitado={!lotesVerificados(plan.datos.movimientos, verificados)} onPress={solicitarConfirmacion} />
        </> : null}
      </View> : null}
    </> : null}
    {leyendo !== null ? <LeerLote loteId={leyendo} activa={!verificando && !errorRevision}
      cerrar={() => setLeyendo(null)} verificado={(metodo) => {
        setVerificados((anteriores) => new Map(anteriores).set(leyendo, metodo));
        setLeyendo(null);
      }} /> : null}
  </ScrollView>;
}
