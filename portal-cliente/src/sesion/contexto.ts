import { createContext, useContext } from 'react';
import type { Credenciales, Usuario } from '../api/contrato';

export interface Sesion {
  usuario: Usuario | null;
  comprobando: boolean;
  aviso: string;
  reintentar: () => void;
  iniciar: (datos: Credenciales) => Promise<void>;
  cerrar: () => void;
}

export const ContextoSesion = createContext<Sesion | null>(null);

export function useSesion() {
  const sesion = useContext(ContextoSesion);
  if (!sesion) throw new Error('Se requiere el proveedor de sesión');
  return sesion;
}
