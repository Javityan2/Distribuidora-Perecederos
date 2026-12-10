import { KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { estilos } from './src/comun/estilos';
import { ProveedorSesion, useSesion } from './src/sesion/ProveedorSesion';
import { Entrar } from './src/sesion/Entrar';
import { Almacen } from './src/comun/Almacen';

function Contenido() {
  const { usuario } = useSesion();
  return <SafeAreaView style={estilos.seguro}>
    <StatusBar style="dark" />
    <KeyboardAvoidingView style={estilos.teclado} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      {usuario ? <Almacen /> : <ScrollView contentContainerStyle={estilos.contenido} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag">
        <Entrar />
      </ScrollView>}
    </KeyboardAvoidingView>
  </SafeAreaView>;
}

export default function App() {
  return <SafeAreaProvider><ProveedorSesion><Contenido /></ProveedorSesion></SafeAreaProvider>;
}
