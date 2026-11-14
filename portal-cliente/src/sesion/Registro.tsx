import { useState } from 'react';
import type { SubmitEvent } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { enviar, ErrorApi } from '../api/cliente';
import type { RegistroCliente, Usuario } from '../api/contrato';
import { Cargando } from '../comun/Consulta';
import { useSesion } from './contexto';

export function Registro() {
  const [errores, setErrores] = useState<Record<string, string>>({});
  const [enviando, setEnviando] = useState(false);
  const navegar = useNavigate();
  const ubicacion = useLocation();
  const { usuario, comprobando } = useSesion();

  async function registrar(evento: SubmitEvent<HTMLFormElement>) {
    evento.preventDefault();
    if (enviando) return;
    const formulario = new FormData(evento.currentTarget);
    const datos: RegistroCliente = {
      nombre: String(formulario.get('nombre') ?? '').trim(),
      correo: String(formulario.get('correo') ?? '').trim(),
      password: String(formulario.get('password') ?? ''),
    };
    const campos: Record<string, string> = {};
    if (datos.nombre.length < 2 || datos.nombre.length > 150) campos.nombre = 'Escribe entre 2 y 150 caracteres.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(datos.correo) || datos.correo.length > 254) campos.correo = 'Escribe un correo válido.';
    if (datos.password.length < 12 || datos.password.length > 128) campos.password = 'Usa entre 12 y 128 caracteres.';
    setErrores(campos);
    if (Object.keys(campos).length) return;
    setEnviando(true);
    try {
      await enviar<Usuario>('/auth/registro', datos);
      navegar('/entrar', { replace: true, state: { ...ubicacion.state, registro: true } });
    } catch (error) {
      if (error instanceof ErrorApi && error.estado === 409) setErrores({ correo: 'Ya hay una cuenta con este correo.' });
      else setErrores({ general: error instanceof ErrorApi ? error.message : 'No se pudo registrar la cuenta.' });
    } finally {
      setEnviando(false);
    }
  }

  if (comprobando) return <Cargando />;
  if (usuario) return <Navigate to="/" replace />;
  return (
    <section className="panel formulario">
      <h1>Registrar negocio</h1>
      <form noValidate onSubmit={registrar}>
        {[
          { nombre: 'nombre', etiqueta: 'Nombre del negocio', tipo: 'text', autocomplete: 'organization' },
          { nombre: 'correo', etiqueta: 'Correo electrónico', tipo: 'email', autocomplete: 'email' },
          { nombre: 'password', etiqueta: 'Contraseña', tipo: 'password', autocomplete: 'new-password' },
        ].map((campo) => (
          <div key={campo.nombre}>
            <label htmlFor={campo.nombre}>{campo.etiqueta}</label>
            <input id={campo.nombre} name={campo.nombre} type={campo.tipo} autoComplete={campo.autocomplete}
              aria-invalid={!!errores[campo.nombre]} aria-describedby={errores[campo.nombre] ? `error-${campo.nombre}` : undefined} />
            {errores[campo.nombre] && <p id={`error-${campo.nombre}`} className="error-campo" role="alert">{errores[campo.nombre]}</p>}
          </div>
        ))}
        {errores.general && <p className="error-campo" role="alert">{errores.general}</p>}
        <button disabled={enviando}>{enviando ? 'Registrando…' : 'Crear cuenta'}</button>
      </form>
      <p><Link to="/entrar" state={ubicacion.state}>Ya tengo cuenta</Link></p>
    </section>
  );
}
