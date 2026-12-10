import { useEffect, useState } from 'react';
import { BackHandler, Pressable, ScrollView, Text, View } from 'react-native';
import { Cuenta } from '../sesion/Cuenta';
import { useSesion } from '../sesion/ProveedorSesion';
import { ListadoPedidos } from '../pedidos/ListadoPedidos';
import { DetallePedido } from '../pedidos/DetallePedido';
import { estilos } from './estilos';

export function Almacen() {
  const { verificando, errorRevision } = useSesion();
  const [pantalla, setPantalla] = useState<'pedidos' | 'cuenta'>('pedidos');
  const [pedidoId, setPedidoId] = useState<number | null>(null);
  const [ocupado, setOcupado] = useState(false);

  useEffect(() => {
    const evento = BackHandler.addEventListener('hardwareBackPress', () => {
      if (ocupado) return true;
      if (pantalla === 'cuenta') { setPantalla('pedidos'); return true; }
      if (pedidoId !== null) { setPedidoId(null); return true; }
      return false;
    });
    return () => evento.remove();
  }, [pantalla, pedidoId, ocupado]);
  const suspendido = verificando || Boolean(errorRevision);

  return <>
    {suspendido ? <ScrollView contentContainerStyle={estilos.contenido}><Cuenta /></ScrollView> : null}
    <View style={[estilos.flotante, suspendido && estilos.informacionOculta]}>
      {pantalla === 'cuenta'
        ? <ScrollView contentContainerStyle={estilos.contenido}><Cuenta /></ScrollView>
        : pedidoId === null ? <ListadoPedidos abrir={setPedidoId} />
          : <DetallePedido key={pedidoId} id={pedidoId} volver={() => setPedidoId(null)} operacionEnCurso={setOcupado} />}
    </View>
    <View style={[estilos.navegacion, suspendido && estilos.informacionOculta]} accessibilityRole="tablist">
      {(['pedidos', 'cuenta'] as const).map((destino) => <Pressable key={destino}
        accessibilityRole="tab" accessibilityState={{ selected: pantalla === destino, disabled: ocupado }} disabled={ocupado}
        onPress={() => { setPantalla(destino); if (destino === 'pedidos') setPedidoId(null); }}
        style={[estilos.destino, pantalla === destino && estilos.destinoActivo]}>
        <Text style={estilos.destinoTexto}>{destino === 'pedidos' ? 'Pedidos' : 'Mi cuenta'}</Text>
      </Pressable>)}
    </View>
  </>;
}
