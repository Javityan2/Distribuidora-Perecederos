import { useState } from 'react';
import type { SubmitEvent } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Cargando } from '../comun/Consulta';
import { ErrorApi } from '../api/cliente';
import { useSesion } from './contexto';
import { leerCredencial } from './credencial';

export function Entrar() {
  const sesion = useSesion();
  const navigate = useNavigate();
  const location = useLocation();
  const destino = typeof location.state?.desde === 'string' ? location.state.desde : '/';
  const [errores, setErrores] = useState<{ correo?: string; password?: string; general?: string }>({});
  const [enviando, setEnviando] = useState(false);

  if (sesion.comprobando) return <Cargando />;
  if (sesion.usuario && !enviando) return <Navigate to={destino} replace />;

  async function iniciar(evento: SubmitEvent<HTMLFormElement>) {
    evento.preventDefault();
    if (enviando) return;
    const formulario = new FormData(evento.currentTarget);
    const correo = String(formulario.get('correo')).trim();
    const password = String(formulario.get('password'));
    const campos = {
      correo: !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo) || correo.length > 254 ? 'Escribe un correo válido.' : undefined,
      password: !password || password.length > 128 ? 'Escribe tu contraseña.' : undefined,
    };
    setErrores(campos);
    if (campos.correo || campos.password) return;
    setEnviando(true);
    try {
      await sesion.iniciar({ correo, password });
      navigate(destino, { replace: true });
    } catch (error) {
      setErrores({ general: error instanceof ErrorApi ? error.message : 'No se pudo iniciar sesión.' });
    } finally {
      setEnviando(false);
    }
  }

  return (
    <section className="panel formulario">
      <h1>Iniciar sesión</h1>
      {location.state?.registro && <p role="status">Cuenta registrada. Ya puedes iniciar sesión.</p>}
      {sesion.aviso && leerCredencial() && <button onClick={sesion.reintentar}>Comprobar sesión de nuevo</button>}
      <form noValidate onSubmit={iniciar}>
        <label htmlFor="correo">Correo electrónico</label>
        <input id="correo" name="correo" type="email" autoComplete="username" aria-invalid={!!errores.correo} aria-describedby={errores.correo ? 'error-correo' : undefined} />
        {errores.correo && <p className="error-campo" id="error-correo" role="alert">{errores.correo}</p>}
        <label htmlFor="password">Contraseña</label>
        <input id="password" name="password" type="password" autoComplete="current-password" aria-invalid={!!errores.password} aria-describedby={errores.password ? 'error-password' : undefined} />
        {errores.password && <p className="error-campo" id="error-password" role="alert">{errores.password}</p>}
        {errores.general && <p className="error-campo" role="alert">{errores.general}</p>}
        <button disabled={enviando}>{enviando ? 'Iniciando sesión…' : 'Entrar'}</button>
      </form>
      <p><Link to="/registro" state={location.state}>Registrar mi negocio</Link></p>
    </section>
  );
}
