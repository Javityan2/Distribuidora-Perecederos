import { Link, useParams, useSearchParams } from 'react-router-dom';
import type { ProductoPortal } from '../api/contrato';
import { Consulta, NoEncontrado } from '../comun/Consulta';

import { AgregarProducto } from '../pedidos/AgregarProducto';

const precio = new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' });
const cantidad = new Intl.NumberFormat('es-MX', { maximumFractionDigits: 3 });
const fecha = new Intl.DateTimeFormat('es-MX', { dateStyle: 'long', timeStyle: 'short', timeZone: 'America/Hermosillo' });

function Disponibilidad({ producto }: { producto: ProductoPortal }) {
  return <p>{producto.cantidadDisponible > 0
    ? `${cantidad.format(producto.cantidadDisponible)} ${producto.unidadMedida} disponibles para pedir`
    : 'No hay existencia disponible para pedir.'}</p>;
}

function normalizar(valor: string) {
  return valor.trim().toLocaleLowerCase('es-MX').normalize('NFD').replace(/\p{M}/gu, '');
}

function Resultados({ productos }: { productos: ProductoPortal[] }) {
  const [parametros, actualizar] = useSearchParams();
  const busqueda = parametros.get('nombre') ?? '';
  const categoria = parametros.get('categoria') ?? '';
  const categorias = [...new Set(productos.map((producto) => producto.categoria))].sort();
  const visibles = productos.filter((producto) =>
    normalizar(producto.nombre).includes(normalizar(busqueda)) &&
    (!categoria || categoria === producto.categoria)
  );

  function filtrar(campo: string, valor: string) {
    const siguientes = new URLSearchParams(parametros);
    if (valor) siguientes.set(campo, valor);
    else siguientes.delete(campo);
    actualizar(siguientes, { replace: true });
  }

  if (!productos.length) return <div className="panel"><h2>Catálogo vacío</h2><p>Por el momento no hay productos disponibles para pedir.</p></div>;

  return (
    <>
      <div className="panel filtros">
        <div>
          <label htmlFor="buscar">Buscar por nombre</label>
          <input id="buscar" type="search" value={busqueda} onChange={(evento) => filtrar('nombre', evento.target.value)} />
        </div>
        <div>
          <label htmlFor="categoria">Categoría</label>
          <select id="categoria" value={categoria} onChange={(evento) => filtrar('categoria', evento.target.value)}>
            <option value="">Todas</option>
            {categoria && !categorias.includes(categoria) && <option>{categoria}</option>}
            {categorias.map((opcion) => <option key={opcion}>{opcion}</option>)}
          </select>
        </div>
      </div>
      {visibles.length ? (
        <ul className="productos">
          {visibles.map((producto) => (
            <li className="panel producto" key={producto.id}>
              <p className="presentacion">{producto.categoria} · {producto.presentacion}</p>
              <h2><Link to={`/productos/${producto.id}`}>{producto.nombre}</Link></h2>
              <p className="precio">{precio.format(producto.precioBase)} <small>/ {producto.unidadMedida}</small></p>
              <Disponibilidad producto={producto} />
              <Link to={`/productos/${producto.id}`}>Ver producto <span aria-hidden="true">→</span></Link>
            </li>
          ))}
        </ul>
      ) : <p className="panel" role="status">No hay productos que coincidan con los filtros.</p>}
    </>
  );
}

export function Catalogo() {
  return (
    <section>
      <header className="cabecera">
        <p>Distribución de carnes para restaurantes</p>
        <h1>Catálogo de productos</h1>
      </header>
      <Consulta<ProductoPortal[]> ruta="/productos/disponibles">
        {(productos) => <Resultados productos={productos} />}
      </Consulta>
    </section>
  );
}

export function DetalleProducto() {
  const { id } = useParams();
  if (!id || !/^[1-9]\d*$/.test(id) || Number(id) > 4294967295) {
    return <NoEncontrado titulo="Producto no encontrado" />;
  }
  return (
    <section>
      <p><Link to="/">← Volver al catálogo</Link></p>
      <Consulta<ProductoPortal> ruta={`/productos/${id}/disponibilidad`}>
        {(producto) => (
          <div className="panel">
            <p className="presentacion">{producto.categoria} · {producto.presentacion}</p>
            <h1>{producto.nombre}</h1>
            <p className="precio">{precio.format(producto.precioBase)} <small>/ {producto.unidadMedida}</small></p>
            <Disponibilidad producto={producto} />
            <AgregarProducto key={producto.id} producto={producto} />
            {producto.frescuraHasta && <p>Frescura según la existencia vigente hasta el {fecha.format(new Date(producto.frescuraHasta))} (hora de Sonora).</p>}
          </div>
        )}
      </Consulta>
    </section>
  );
}
