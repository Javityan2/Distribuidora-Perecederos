import { useCallback, useMemo, useState } from 'react';
import { FlatList, Image, Pressable, Text, TextInput, View } from 'react-native';
import { useSesion } from '../sesion/ProveedorSesion';
import { Boton } from '../comun/Boton';
import { colores, estilos } from '../comun/estilos';
import { EstadoConsulta } from '../comun/EstadoConsulta';
import { useConsulta } from '../comun/useConsulta';
import { consultarListado } from './pedidos.service';
import { diaEntrega, fecha, filtrarPedidos, importe } from './presentacion';

export function ListadoPedidos({ abrir }: { abrir: (id: number) => void }) {
  const { api } = useSesion();
  const cargar = useCallback((signal: AbortSignal) => consultarListado(api, signal), [api]);
  const { estado, recargar } = useConsulta(cargar);
  const [busqueda, setBusqueda] = useState('');
  const [pendientes, setPendientes] = useState(true);
  const datos = estado.tipo === 'listo' ? estado.datos : null;
  const pedidos = useMemo(() => datos
    ? filtrarPedidos(datos.pedidos, datos.clientes, busqueda, pendientes) : [], [datos, busqueda, pendientes]);
  const clientes = useMemo(() => new Map(datos?.clientes.map((c) => [c.id, c.nombre])), [datos]);

  return <FlatList data={pedidos} keyExtractor={(pedido) => String(pedido.id)}
    contentContainerStyle={estilos.contenido} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag"
    onRefresh={recargar} refreshing={estado.tipo === 'cargando'}
    ItemSeparatorComponent={() => <View style={estilos.separador} />}
    ListHeaderComponent={<View style={estilos.bloque}>
      <Image source={require('../../assets/identidad-salo.jpg')} style={estilos.marca} accessible accessibilityLabel="Distribuidora SALO" />
      <View style={estilos.encabezado}>
        <Text style={estilos.etiqueta}>OPERACIÓN DEL ALMACÉN</Text>
        <Text style={estilos.titulo}>Pedidos</Text>
        <Text style={estilos.texto}>Consulta las cantidades solicitadas y los lotes que deben salir primero.</Text>
      </View>
      <View style={estilos.campo}>
        <Text style={estilos.nombreCampo}>Buscar pedido o cliente</Text>
        <TextInput accessibilityLabel="Buscar pedido o cliente" value={busqueda} onChangeText={setBusqueda}
          autoCorrect={false} returnKeyType="search" placeholder="Número de pedido o nombre"
          placeholderTextColor={colores.gris} style={estilos.entrada} />
      </View>
      <View style={estilos.filtros}>
        {[{ titulo: 'Pendientes', valor: true }, { titulo: 'Todos', valor: false }].map((filtro) =>
          <Pressable key={filtro.titulo} accessibilityRole="button" accessibilityState={{ selected: pendientes === filtro.valor }}
            onPress={() => setPendientes(filtro.valor)} style={[estilos.filtro, pendientes === filtro.valor && estilos.filtroActivo]}>
            <Text style={[estilos.filtroTexto, pendientes === filtro.valor && estilos.filtroTextoActivo]}>{filtro.titulo}</Text>
          </Pressable>)}
      </View>
      <Boton titulo="Actualizar pedidos" secundario ocupado={estado.tipo === 'cargando'} onPress={recargar} />
      {datos ? <Text style={estilos.textoPequeno}>{pedidos.length} {pedidos.length === 1 ? 'pedido encontrado' : 'pedidos encontrados'}</Text> : null}
      <View style={estilos.separador} />
    </View>}
    ListEmptyComponent={estado.tipo !== 'listo'
      ? <EstadoConsulta estado={estado} reintentar={recargar} />
      : <View style={estilos.tarjeta}>
        <Text style={estilos.subtitulo}>{busqueda.trim() ? 'Sin coincidencias' : pendientes ? 'Sin pedidos pendientes' : 'Sin pedidos'}</Text>
        <Text style={estilos.texto}>{busqueda.trim()
          ? 'No hay pedidos que coincidan con esta búsqueda. Cambia el texto o consulta todos los estados.'
          : pendientes ? 'No hay pedidos recibidos por surtir. Puedes revisar los anteriores en Todos.'
            : 'Todavía no hay pedidos registrados en el servicio.'}</Text>
      </View>}
    renderItem={({ item }) => <View style={estilos.tarjeta}>
      <Text style={estilos.subtitulo}>Pedido #{item.id}</Text>
      <Text style={estilos.insignia}>{item.estado}</Text>
      <Text style={estilos.dato}>{clientes.get(item.clienteId) ?? `Cliente #${item.clienteId}`}</Text>
      <Text style={estilos.textoPequeno}>Registrado el {fecha(item.fecha)}</Text>
      {item.confirmacion ? <>
        <Text style={estilos.dato}>Entrega: {diaEntrega(item.confirmacion.fechaEntrega)}</Text>
        <Text style={estilos.nombreCampo}>{importe(item.confirmacion.totalCentavos)}</Text>
      </> : <Text style={estilos.textoPequeno}>Pedido anterior sin renglones confirmados.</Text>}
      <Boton titulo={`Abrir pedido #${item.id}`} onPress={() => abrir(item.id)} />
    </View>} />;
}
