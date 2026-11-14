import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { consultar, enviar } from '../api/cliente';
import type { Credencial, Credenciales, Usuario } from '../api/contrato';
import { borrarCredencial, guardarCredencial, leerCredencial, sesionCaducada } from './credencial';
import { ContextoSesion } from './contexto';

export function ProveedorSesion({ children }: { children: ReactNode }) {
  const [usuario, setUsuario] = useState<Usuario | null>(null);
  const [comprobando, setComprobando] = useState(() => Boolean(leerCredencial()));
  const [aviso, setAviso] = useState('');
  const [intento, setIntento] = useState(0);

  useEffect(() => {
    function alCaducar() {
      setUsuario(null);
      setAviso('Tu sesión terminó. Vuelve a iniciar sesión.');
    }
    window.addEventListener(sesionCaducada, alCaducar);
    return () => window.removeEventListener(sesionCaducada, alCaducar);
  }, []);

  useEffect(() => {
    if (!leerCredencial()) return;
    const controlador = new AbortController();
    consultar<Usuario>('/auth/perfil', controlador.signal)
      .then(setUsuario)
      .catch(() => {
        if (!controlador.signal.aborted && leerCredencial()) {
          setAviso('No se pudo comprobar tu sesión. Puedes reintentar o volver a entrar.');
        }
      })
      .finally(() => {
        if (!controlador.signal.aborted) setComprobando(false);
      });
    return () => controlador.abort();
  }, [intento]);

  async function iniciar(datos: Credenciales) {
    const credencial = await enviar<Credencial>('/auth/login', datos);
    guardarCredencial(credencial.accessToken);
    try {
      setUsuario(await consultar<Usuario>('/auth/perfil'));
      setAviso('');
    } catch (error) {
      borrarCredencial();
      throw error;
    }
  }

  function cerrar() {
    borrarCredencial();
    setUsuario(null);
    setAviso('');
  }

  function reintentar() {
    setAviso('');
    setComprobando(true);
    setIntento((anterior) => anterior + 1);
  }

  return (
    <ContextoSesion.Provider value={{ usuario, comprobando, aviso, reintentar, iniciar, cerrar }}>
      {children}
    </ContextoSesion.Provider>
  );
}
