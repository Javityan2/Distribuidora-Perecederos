import { ActivityIndicator, Image, Text, View } from 'react-native';
import { Boton } from '../comun/Boton';
import { colores, estilos } from '../comun/estilos';
import { useSesion } from './ProveedorSesion';

export function Cuenta() {
  const { usuario, verificando, errorRevision, comprobar, salir } = useSesion();
  return <>
    <Image source={require('../../assets/identidad-salo.jpg')} style={estilos.marca} accessible accessibilityLabel="Distribuidora SALO" />
    <View style={estilos.encabezado}>
      <Text style={estilos.etiqueta}>ALMACÉN</Text>
      <Text style={estilos.titulo}>Mi cuenta</Text>
    </View>
    <View style={estilos.tarjeta}>
      {verificando ? <><ActivityIndicator color={colores.verde} /><Text style={estilos.texto}>Comprobando sesión…</Text></>
        : errorRevision ? <>
          <Text accessibilityRole="alert" style={estilos.error}>{errorRevision}</Text>
          <Boton titulo="Reintentar" onPress={() => void comprobar()} />
        </> : <>
          <Text style={estilos.nombreUsuario}>{usuario?.nombre}</Text>
          <Text style={estilos.dato}>{usuario?.correo}</Text>
          <Text style={estilos.aviso}>{usuario?.rol === 'administrador' ? 'Administrador' : 'Almacenista'}</Text>
          <Text style={estilos.texto}>Sesión verificada con el servicio del almacén.</Text>
          <Boton titulo="Comprobar conexión" onPress={() => void comprobar()} />
        </>}
      <Boton titulo="Cerrar sesión" secundario onPress={salir} />
    </View>
    <Text style={estilos.pie}>Distribuidora de productos perecederos</Text>
  </>;
}
