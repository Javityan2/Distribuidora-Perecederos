import { ActivityIndicator, Text, View } from 'react-native';
import { Boton } from './Boton';
import { colores, estilos } from './estilos';
import type { EstadoConsulta as Estado } from './useConsulta';

export function EstadoConsulta({ estado, reintentar }: { estado: Estado<unknown>; reintentar: () => void }) {
  if (estado.tipo === 'listo') return null;
  return <View style={estilos.tarjeta}>
    {estado.tipo === 'cargando' ? <>
      <ActivityIndicator color={colores.verde} accessibilityLabel="Cargando información" />
      <Text style={estilos.texto}>Cargando información…</Text>
    </> : <>
      {estado.noEncontrado ? <Text style={estilos.subtitulo}>No encontrado</Text> : null}
      <Text style={estilos.error} accessibilityRole="alert">{estado.mensaje}</Text>
      <Boton titulo="Reintentar" onPress={reintentar} />
    </>}
  </View>;
}
