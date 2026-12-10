import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { AppState } from 'react-native';
import { ErrorApi } from '../../../compartido/api/respuestas';
import { crearCliente } from '../api/cliente';
import type { ClienteApi } from '../api/cliente';
import { direccionInicial, normalizarDireccion } from '../api/configuracion';
import type { Credencial, Credenciales, Usuario } from '../api/contrato';

interface Sesion {
  usuario: Usuario | null;
  direccion: string;
  aviso: string;
  verificando: boolean;
  errorRevision: string;
  api: ClienteApi;
  ingresar: (datos: Credenciales) => Promise<void>;
  configurar: (direccion: string) => void;
  comprobar: () => Promise<void>;
  salir: () => void;
}

const Contexto = createContext<Sesion | null>(null);
const esPersonal = (u: Usuario) => u?.activo === true && ['administrador', 'almacenista'].includes(u.rol);
export const mensajeError = (error: unknown) => error instanceof ErrorApi
  ? error.message
  : 'No se pudo completar la operación. Intenta de nuevo.';

export function ProveedorSesion({ children }: { children: ReactNode }) {
  const [direccion, setDireccion] = useState(direccionInicial);
  const [usuario, setUsuario] = useState<Usuario | null>(null);
  const [aviso, setAviso] = useState('');
  const [verificando, setVerificando] = useState(false);
  const [errorRevision, setErrorRevision] = useState('');
  const [vencimiento, setVencimiento] = useState(0);
  const token = useRef<string | null>(null);
  const version = useRef(0);

  const limpiar = useCallback((mensaje = '') => {
    version.current += 1;
    token.current = null;
    setUsuario(null);
    setVencimiento(0);
    setVerificando(false);
    setErrorRevision('');
    setAviso(mensaje);
  }, []);

  const caducar = useCallback((enviado: string) => {
    if (token.current === enviado) limpiar('Tu sesión terminó. Inicia sesión nuevamente para continuar.');
  }, [limpiar]);

  const api = useMemo(() => crearCliente(direccion, () => token.current, caducar), [direccion, caducar]);

  function configurar(valor: string) {
    const nueva = normalizarDireccion(valor);
    limpiar();
    setDireccion(nueva);
  }

  async function ingresar(datos: Credenciales) {
    normalizarDireccion(direccion);
    limpiar();
    const intento = version.current;
    try {
      const credencial = await api.enviar<Credencial>('/auth/login', datos);
      if (intento !== version.current) return;
      if (!credencial || typeof credencial.accessToken !== 'string' || !credencial.accessToken ||
          credencial.tokenType !== 'Bearer' || !Number.isFinite(credencial.expiresIn) || credencial.expiresIn <= 0) {
        throw new ErrorApi('El servicio devolvió una credencial inválida.');
      }
      token.current = credencial.accessToken;
      const vence = Date.now() + credencial.expiresIn * 1000;
      const perfil = await api.consultar<Usuario>('/auth/perfil');
      if (intento !== version.current) return;
      if (!esPersonal(perfil)) {
        throw new ErrorApi('Esta aplicación es para administradores y almacenistas. Las cuentas de cliente acceden desde el portal.', 403);
      }
      if (Date.now() >= vence) throw new ErrorApi('Tu sesión terminó. Vuelve a iniciar sesión.', 401);
      setVencimiento(vence);
      setUsuario(perfil);
    } catch (error) {
      if (intento === version.current) limpiar();
      throw error;
    }
  }

  const comprobar = useCallback(async () => {
    const enviado = token.current;
    if (!enviado) return;
    if (Date.now() >= vencimiento) {
      caducar(enviado);
      return;
    }
    const intento = version.current;
    setVerificando(true);
    setErrorRevision('');
    try {
      const perfil = await api.consultar<Usuario>('/auth/perfil');
      if (intento !== version.current) return;
      if (!esPersonal(perfil)) {
        limpiar('Esta cuenta ya no tiene acceso al almacén.');
        return;
      }
      setUsuario(perfil);
    } catch (error) {
      if (intento === version.current) setErrorRevision(mensajeError(error));
    } finally {
      if (intento === version.current) setVerificando(false);
    }
  }, [api, caducar, limpiar, vencimiento]);

  useEffect(() => {
    if (!usuario || !token.current) return;
    const enviado = token.current;
    const temporizador = setTimeout(() => caducar(enviado), Math.max(0, Math.min(vencimiento - Date.now(), 2147483647)));
    return () => clearTimeout(temporizador);
  }, [usuario, vencimiento, caducar]);

  useEffect(() => {
    let anterior = AppState.currentState;
    const escucha = AppState.addEventListener('change', (estado) => {
      if (estado === 'active' && anterior !== 'active') void comprobar();
      anterior = estado;
    });
    return () => escucha.remove();
  }, [comprobar]);

  return <Contexto.Provider value={{ usuario, direccion, aviso, verificando, errorRevision, api, ingresar, configurar, comprobar, salir: () => limpiar() }}>
    {children}
  </Contexto.Provider>;
}

export function useSesion() {
  const contexto = useContext(Contexto);
  if (!contexto) throw new Error('La sesión necesita su proveedor.');
  return contexto;
}
