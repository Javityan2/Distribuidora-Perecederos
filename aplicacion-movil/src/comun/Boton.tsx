import { ActivityIndicator, Pressable, Text } from 'react-native';
import { colores, estilos } from './estilos';

interface Props {
  titulo: string;
  onPress: () => void;
  secundario?: boolean;
  ocupado?: boolean;
  deshabilitado?: boolean;
}

export function Boton({ titulo, onPress, secundario, ocupado, deshabilitado }: Props) {
  const bloqueado = Boolean(ocupado || deshabilitado);
  return <Pressable accessibilityRole="button" accessibilityLabel={titulo}
    accessibilityState={{ disabled: bloqueado, busy: Boolean(ocupado) }}
    disabled={bloqueado} onPress={onPress}
    style={({ pressed }) => [estilos.boton, secundario && estilos.botonSecundario, bloqueado && estilos.deshabilitado, pressed && estilos.presionado]}>
    {ocupado ? <ActivityIndicator color={secundario ? colores.verde : colores.papel} />
      : <Text style={[estilos.botonTexto, secundario && estilos.botonTextoSecundario]}>{titulo}</Text>}
  </Pressable>;
}
