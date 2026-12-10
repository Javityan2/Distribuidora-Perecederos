import { useRef, useState } from 'react';
import type { ComponentRef } from 'react';
import { Image, Keyboard, Text, TextInput, View } from 'react-native';
import { Boton } from '../comun/Boton';
import { colores, estilos } from '../comun/estilos';
import { mensajeError, useSesion } from './ProveedorSesion';
import { normalizarDireccion } from '../api/configuracion';

export function Entrar() {
  const sesion = useSesion();
  const [correo, setCorreo] = useState('');
  const [password, setPassword] = useState('');
  const [direccion, setDireccion] = useState(sesion.direccion);
  const [configurando, setConfigurando] = useState(!sesion.direccion);
  const [errorConexion, setErrorConexion] = useState('');
  const [error, setError] = useState('');
  const [enviado, setEnviado] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const bloqueo = useRef(false);
  const passwordRef = useRef<ComponentRef<typeof TextInput>>(null);
  const errorCorreo = enviado && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo.trim()) ? 'Escribe un correo válido.' : '';
  const errorPassword = enviado && !password ? 'Escribe tu contraseña.' : '';

  function guardarDireccion() {
    try {
      sesion.configurar(direccion);
      setDireccion(normalizarDireccion(direccion));
      setConfigurando(false);
      setErrorConexion('');
      setError('');
    } catch (e) { setErrorConexion(mensajeError(e)); }
  }

  async function entrar() {
    if (bloqueo.current) return;
    setEnviado(true);
    setError('');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo.trim()) || !password) return;
    bloqueo.current = true;
    setOcupado(true);
    Keyboard.dismiss();
    try {
      await sesion.ingresar({ correo: correo.trim(), password });
      setPassword('');
    } catch (e) {
      setError(mensajeError(e));
      setPassword('');
    } finally {
      bloqueo.current = false;
      setOcupado(false);
    }
  }

  return <>
    <Image source={require('../../assets/identidad-salo.jpg')} style={estilos.marca} accessible accessibilityLabel="Distribuidora SALO" />
    <View style={estilos.encabezado}>
      <Text style={estilos.etiqueta}>OPERACIÓN DEL ALMACÉN</Text>
      <Text style={estilos.titulo}>Acceso del personal</Text>
      <Text style={estilos.texto}>Inicia sesión con tu cuenta de administrador o almacenista.</Text>
    </View>
    {sesion.aviso ? <Text accessibilityRole="alert" style={estilos.aviso}>{sesion.aviso}</Text> : null}
    {configurando ? <View style={estilos.tarjeta}>
      <Text style={estilos.nombreCampo}>Dirección del servicio</Text>
      <Text style={estilos.texto}>El teléfono y la computadora deben tener acceso a la misma red.</Text>
      <TextInput accessibilityLabel="Dirección del servicio" value={direccion} onChangeText={setDireccion}
        autoCapitalize="none" autoCorrect={false} keyboardType="url" placeholder="http://192.168.1.100:3000"
        placeholderTextColor={colores.gris} style={estilos.entrada} editable={!ocupado} />
      {errorConexion ? <Text accessibilityRole="alert" style={estilos.error}>{errorConexion}</Text> : null}
      <Boton titulo="Usar esta dirección" onPress={guardarDireccion} />
    </View> : <View style={estilos.tarjeta}>
      <View style={estilos.campo}>
        <Text style={estilos.nombreCampo}>Correo electrónico</Text>
        <TextInput accessibilityLabel="Correo electrónico" aria-invalid={Boolean(errorCorreo)}
          value={correo} onChangeText={setCorreo} keyboardType="email-address" autoCapitalize="none"
          autoCorrect={false} autoComplete="username" textContentType="username" returnKeyType="next"
          onSubmitEditing={() => passwordRef.current?.focus()} editable={!ocupado}
          style={[estilos.entrada, Boolean(errorCorreo) && estilos.entradaInvalida]} />
        {errorCorreo ? <Text accessibilityRole="alert" style={estilos.error}>{errorCorreo}</Text> : null}
      </View>
      <View style={estilos.campo}>
        <Text style={estilos.nombreCampo}>Contraseña</Text>
        <TextInput ref={passwordRef} accessibilityLabel="Contraseña" aria-invalid={Boolean(errorPassword)}
          value={password} onChangeText={setPassword} secureTextEntry autoCapitalize="none" autoCorrect={false}
          autoComplete="current-password" textContentType="password" returnKeyType="go"
          onSubmitEditing={() => void entrar()} editable={!ocupado}
          style={[estilos.entrada, Boolean(errorPassword) && estilos.entradaInvalida]} />
        {errorPassword ? <Text accessibilityRole="alert" style={estilos.error}>{errorPassword}</Text> : null}
      </View>
      {error ? <Text accessibilityRole="alert" style={estilos.error}>{error}</Text> : null}
      <Boton titulo="Iniciar sesión" onPress={() => void entrar()} ocupado={ocupado} />
      <Boton titulo="Cambiar dirección del servicio" secundario deshabilitado={ocupado} onPress={() => setConfigurando(true)} />
    </View>}
    <Text style={estilos.pie}>Distribuidora de productos perecederos</Text>
  </>;
}
