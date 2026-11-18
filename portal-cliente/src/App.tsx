import { Link, NavLink, Outlet, Route, Routes } from "react-router-dom";
import { Catalogo, DetalleProducto } from "./catalogo/Catalogo";
import { NoEncontrado } from "./comun/Consulta";
import { Entrar } from "./sesion/Entrar";
import { RutaProtegida } from "./sesion/RutaProtegida";
import { useSesion } from "./sesion/contexto";

import { Registro } from "./sesion/Registro";
import { PedidoActual } from "./pedidos/PedidoActual";
import { DetallePedido, Historial } from "./pedidos/Historial";
import { useBorrador } from "./pedidos/borrador";
import { Marca } from "./comun/Marca";

function Layout() {
  const cantidad = useBorrador((borrador) => borrador.lineas.length);
  const { usuario, cerrar, aviso } = useSesion();
  return (
    <>
      <a className="salto" href="#contenido">
        Saltar al contenido
      </a>
      <header className="encabezado">
        <div className="contenedor barra">
          <Link
            className="marca"
            to="/"
            aria-label="Distribuidora SALO, inicio"
          >
            <Marca />
          </Link>
          <nav aria-label="Navegación principal">
            <NavLink to="/" end>
              Catálogo
            </NavLink>
            <NavLink to="/pedido">
              Mi pedido{cantidad > 0 && ` (${cantidad})`}
            </NavLink>
            {usuario ? (
              <>
                {usuario.rol === "cliente" && (
                  <NavLink to="/pedidos">Historial</NavLink>
                )}
                <NavLink to="/perfil">Mi cuenta</NavLink>
                <button className="secundario" onClick={cerrar}>
                  Cerrar sesión
                </button>
              </>
            ) : (
              <NavLink to="/entrar">Iniciar sesión</NavLink>
            )}
          </nav>
        </div>
      </header>
      <main className="contenedor" id="contenido">
        {aviso && (
          <p className="aviso" role="alert">
            {aviso}
          </p>
        )}
        <Outlet />
      </main>
      <footer className="pie">
        <div className="contenedor pie-interior">
          <Marca />
          <p>Frescura y calidad en cada producto.</p>
          <Link to="/">Consultar catálogo →</Link>
        </div>
      </footer>
    </>
  );
}

function Perfil() {
  const { usuario } = useSesion();
  return (
    <section className="panel">
      <h1>Mi cuenta</h1>
      <dl>
        <dt>Nombre</dt>
        <dd>{usuario?.nombre}</dd>
        <dt>Correo electrónico</dt>
        <dd>{usuario?.correo}</dd>
      </dl>
    </section>
  );
}

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Catalogo />} />
        <Route path="productos/:id" element={<DetalleProducto />} />
        <Route path="entrar" element={<Entrar />} />
        <Route path="registro" element={<Registro />} />
        <Route path="pedido" element={<PedidoActual />} />
        <Route element={<RutaProtegida />}>
          <Route path="perfil" element={<Perfil />} />
          <Route element={<RutaProtegida soloClientes />}>
            <Route path="pedidos" element={<Historial />} />
            <Route path="pedidos/:id" element={<DetallePedido />} />
          </Route>
        </Route>
        <Route path="*" element={<NoEncontrado />} />
      </Route>
    </Routes>
  );
}
