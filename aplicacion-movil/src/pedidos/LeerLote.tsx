import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, AppState, Linking, Modal, Platform, ScrollView, Text, TextInput, View } from 'react-native';
import { Camera, CameraView } from 'expo-camera';
import type { PermissionResponse } from 'expo';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { Boton } from '../comun/Boton';
import { colores, estilos } from '../comun/estilos';
import { mensajeError } from '../sesion/ProveedorSesion';
import { comprobarLote, identificadorLote, loteDeEtiqueta } from './verificacion';
import type { MetodoVerificacion } from './verificacion';
import { revisarCamara, RevisionActual } from './estado-camara';
import type { EstadoCamara, RevisionCamara } from './estado-camara';

interface Props {
  loteId: number;
  activa: boolean;
  cerrar: () => void;
  verificado: (metodo: MetodoVerificacion) => void;
}

export function LeerLote({ loteId, activa, cerrar, verificado }: Props) {
  const [estado, setEstado] = useState<EstadoCamara>('comprobando');
  const [permiso, setPermiso] = useState<PermissionResponse | null>(null);
  const [solicitando, setSolicitando] = useState(false);
  const [lista, setLista] = useState(false);
  const [frente, setFrente] = useState(AppState.currentState === 'active');
  const [pausada, setPausada] = useState(false);
  const [errorLectura, setErrorLectura] = useState('');
  const [entrada, setEntrada] = useState('');
  const [errorManual, setErrorManual] = useState('');
  const [errorAjustes, setErrorAjustes] = useState('');
  const terminado = useRef(false);
  const bloqueada = useRef(false);
  const vigente = useRef(true);
  const revision = useRef(new RevisionActual());
  const montaje = useRef(0);

  function aplicarRevision(resultado: RevisionCamara, numero: number, falloNativo = false) {
    if (!vigente.current || !revision.current.vigente(numero)) return;
    setPermiso(resultado.permiso);
    setEstado(falloNativo && resultado.estado === 'vista' ? 'fallo' : resultado.estado);
    montaje.current = numero;
    setLista(false);
  }

  async function comprobarPermiso(falloNativo = false) {
    const numero = revision.current.iniciar();
    setEstado('comprobando');
    setLista(false);
    const resultado = await revisarCamara(Platform.OS, Camera.getCameraPermissionsAsync, CameraView.isAvailableAsync);
    aplicarRevision(resultado, numero, falloNativo);
  }

  useEffect(() => {
    vigente.current = true;
    void comprobarPermiso();
    const evento = AppState.addEventListener('change', (nuevo) => {
      setFrente(nuevo === 'active');
      if (nuevo !== 'active') {
        revision.current.cancelar();
        setEstado('comprobando');
        setLista(false);
      } else void comprobarPermiso();
    });
    return () => { vigente.current = false; revision.current.cancelar(); evento.remove(); };
  }, []);

  useEffect(() => {
    if (!activa || !frente || estado !== 'vista' || lista) return;
    const numero = montaje.current;
    const espera = setTimeout(() => {
      if (revision.current.vigente(numero)) void comprobarPermiso(true);
    }, 12000);
    return () => clearTimeout(espera);
  }, [activa, frente, estado, lista]);

  async function solicitarPermiso() {
    if (bloqueada.current || solicitando) return;
    bloqueada.current = true;
    setSolicitando(true);
    const numero = revision.current.iniciar();
    try {
      const resultado = await revisarCamara(Platform.OS, Camera.requestCameraPermissionsAsync, CameraView.isAvailableAsync);
      aplicarRevision(resultado, numero);
    } finally {
      bloqueada.current = false;
      if (vigente.current) setSolicitando(false);
    }
  }

  async function abrirAjustes() {
    try { await Linking.openSettings(); }
    catch { if (vigente.current) setErrorAjustes('No se pudieron abrir los ajustes. Puedes introducir el lote manualmente.'); }
  }

  function aceptar(metodo: MetodoVerificacion, texto: string) {
    if (terminado.current) return;
    try {
      const leido = metodo === 'camara' ? loteDeEtiqueta(texto) : identificadorLote(texto);
      comprobarLote(leido, loteId);
      terminado.current = true;
      verificado(metodo);
    } catch (error) {
      if (metodo === 'camara') setErrorLectura(mensajeError(error));
      else setErrorManual(mensajeError(error));
    }
  }

  const numeroMontaje = montaje.current;
  return <Modal visible={activa && frente} animationType="slide" onRequestClose={cerrar}>
    <SafeAreaProvider><SafeAreaView style={estilos.seguro}>
    <ScrollView contentContainerStyle={[estilos.contenido, estilos.lectorContenido]} keyboardShouldPersistTaps="handled">
      <Boton titulo="Volver a la propuesta" secundario onPress={cerrar} />
      <Text style={estilos.titulo}>Comprobar lote #{loteId}</Text>
      <Text style={estilos.texto}>Lee el QR de la etiqueta del lote que vas a tomar. La lectura no modifica el inventario.</Text>
      {estado === 'comprobando' ? <View style={estilos.tarjeta}>
        <ActivityIndicator color={colores.verde} /><Text style={estilos.texto}>Comprobando cámara…</Text>
      </View> : null}
      {(estado === 'permiso' || estado === 'denegado') ? <View style={estilos.tarjeta}>
        <Text accessibilityRole={estado === 'denegado' ? 'alert' : 'text'} style={estado === 'denegado' ? estilos.error : estilos.texto}>
          {estado === 'denegado' ? 'Sin permiso de cámara. Puedes introducir el número del lote manualmente.'
            : 'La cámara permite comprobar la etiqueta sin escribir el número. El permiso se utiliza solo durante la lectura del QR.'}
        </Text>
        {permiso?.canAskAgain !== false
          ? <Boton titulo="Permitir cámara" ocupado={solicitando} onPress={() => void solicitarPermiso()} />
          : <Boton titulo="Abrir ajustes de permisos" secundario onPress={() => void abrirAjustes()} />}
        {errorAjustes ? <Text accessibilityRole="alert" style={estilos.error}>{errorAjustes}</Text> : null}
      </View> : null}
      {estado === 'no-disponible' || estado === 'fallo' ? <Text accessibilityRole="alert" style={estilos.aviso}>
        {estado === 'no-disponible' ? 'Este aparato no tiene una cámara disponible.' : 'No se pudo iniciar la cámara.'} Puedes comprobar el lote escribiendo su número.
      </Text> : null}
      {estado === 'vista' && activa && frente ? <View style={estilos.bloque}>
        <CameraView key={numeroMontaje} style={estilos.camara} facing="back" mode="picture"
          barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
          onCameraReady={() => { if (revision.current.vigente(numeroMontaje)) setLista(true); }}
          onMountError={() => { if (revision.current.vigente(numeroMontaje)) void comprobarPermiso(true); }}
          onBarcodeScanned={!pausada && lista ? ({ data }) => {
            if (!revision.current.vigente(numeroMontaje) || bloqueada.current || terminado.current) return;
            bloqueada.current = true;
            setPausada(true);
            aceptar('camara', data);
          } : undefined} />
        {!lista ? <Text style={estilos.texto}>Iniciando cámara…</Text> : null}
        {errorLectura ? <>
          <Text accessibilityRole="alert" style={estilos.error}>{errorLectura}</Text>
          <Boton titulo="Volver a escanear" secundario onPress={() => {
            setErrorLectura(''); bloqueada.current = false; setPausada(false);
          }} />
        </> : null}
      </View> : null}
      <View style={estilos.tarjeta}>
        <Text style={estilos.subtitulo}>Introducir número manualmente</Text>
        <Text style={estilos.texto}>Comprueba el número impreso en el lote y escríbelo aquí.</Text>
        <TextInput accessibilityLabel="Número impreso en el lote" aria-invalid={Boolean(errorManual)}
          value={entrada} onChangeText={setEntrada} inputMode="numeric" keyboardType="number-pad" maxLength={10}
          style={[estilos.entrada, Boolean(errorManual) && estilos.entradaInvalida]} />
        {errorManual ? <Text accessibilityRole="alert" style={estilos.error}>{errorManual}</Text> : null}
        <Boton titulo="Comprobar número de lote" onPress={() => aceptar('manual', entrada)} />
      </View>
    </ScrollView>
    </SafeAreaView></SafeAreaProvider>
  </Modal>;
}
