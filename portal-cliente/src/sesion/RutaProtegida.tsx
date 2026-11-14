import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { Cargando } from '../comun/Consulta';
import { useSesion } from './contexto';

export function RutaProtegida({ soloClientes = false }: { soloClientes?: boolean }) {
  const { usuario, comprobando } = useSesion();
  const { pathname, search, hash } = useLocation();

  if (comprobando) return <Cargando />;
  if (!usuario) return <Navigate to="/entrar" state={{ desde: pathname + search + hash }} replace />;
  if (soloClientes && usuario.rol !== 'cliente') return <p role="alert" className="panel">Se requiere una cuenta de cliente para consultar pedidos aquí.</p>;
  return <Outlet />;
}
