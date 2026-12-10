import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import type { Pedido } from "../api/contrato";
import { Consulta, NoEncontrado } from "../comun/Consulta";
import { useBorrador } from "./borrador";
import { fechaEntrega, fechaRegistro, importe } from "./formato";

const estados = ["recibido", "surtido", "en ruta", "entregado"] as const;

export function Historial() {
  return (
    <section>
      <h1>Mis pedidos</h1>
      <Consulta<Pedido[]> ruta="/pedidos">
        {(pedidos) =>
          pedidos.length ? (
            <ul className="historial">
              {pedidos.map((pedido) => (
                <li className="panel historial-pedido" key={pedido.id}>
                  <h2>
                    <Link to={`/pedidos/${pedido.id}`}>
                      Pedido #{pedido.id}
                    </Link>
                  </h2>
                  <p>
                    {fechaRegistro(pedido.fecha)} ·{" "}
                    <span className="estado">{pedido.estado}</span>
                  </p>
                  {pedido.confirmacion && (
                    <>
                      <p>
                        {pedido.confirmacion.renglones
                          .map((linea) => linea.nombre)
                          .join(", ")}
                      </p>
                      <p>Total {importe(pedido.confirmacion.totalCentavos)}</p>
                    </>
                  )}
                </li>
              ))}
            </ul>
          ) : (
            <div className="panel">
              <p>Aún no tienes pedidos.</p>
              <Link to="/">Ver catálogo</Link>
            </div>
          )
        }
      </Consulta>
    </section>
  );
}

export function DetallePedido() {
  const { id } = useParams();
  const navegar = useNavigate();
  const ubicacion = useLocation();
  const reemplazar = useBorrador((borrador) => borrador.reemplazar);
  const hayBorrador = useBorrador((borrador) => borrador.lineas.length > 0);
  if (!id || !/^[1-9]\d*$/.test(id) || Number(id) > 4294967295)
    return <NoEncontrado titulo="Pedido no encontrado" />;
  return (
    <section>
      <p>
        <Link to="/pedidos">← Mis pedidos</Link>
      </p>
      <Consulta<Pedido> ruta={`/pedidos/${id}`}>
        {(pedido) => {
          const datos = pedido.confirmacion;
          return (
            <div className="panel">
              {ubicacion.state?.confirmado && (
                <p className="aviso" role="status">
                  Pedido confirmado. La mercancía quedó reservada.
                </p>
              )}
              <h1>Pedido #{pedido.id}</h1>
              <p>Registrado el {fechaRegistro(pedido.fecha)}</p>
              <p>
                Estado actual{" "}
                <strong className="estado">{pedido.estado}</strong>
              </p>
              <ol className="seguimiento" aria-label="Seguimiento del pedido">
                {estados.map((estado) => (
                  <li
                    key={estado}
                    className={
                      estados.indexOf(estado) < estados.indexOf(pedido.estado)
                        ? "completado"
                        : undefined
                    }
                    aria-current={pedido.estado === estado ? "step" : undefined}
                  >
                    {estado}
                  </li>
                ))}
              </ol>
              {datos ? (
                <>
                  <p>
                    Entrega solicitada para el{" "}
                    {fechaEntrega(datos.fechaEntrega)}
                  </p>
                  <h2>Productos</h2>
                  <ul className="renglones">
                    {datos.renglones.map((linea) => (
                      <li key={linea.productoId}>
                        <strong>{linea.nombre}</strong>
                        <p>
                          {linea.cantidad} {linea.unidadMedida} ×{" "}
                          {importe(linea.precioUnitarioCentavos)} ·{" "}
                          {importe(linea.subtotalCentavos)}
                        </p>
                        {(linea.descuentoPorcentaje ?? 0) > 0 && (
                          <p>
                            Descuento por volumen: {linea.descuentoPorcentaje} %
                            · Ahorro {importe(linea.descuentoCentavos ?? 0)} ·
                            Precio de lista{" "}
                            {importe(linea.precioListaCentavos ?? 0)} /{" "}
                            {linea.unidadMedida}
                          </p>
                        )}
                      </li>
                    ))}
                  </ul>
                  <p className="precio">Total {importe(datos.totalCentavos)}</p>
                  <button
                    onClick={() => {
                      reemplazar(
                        datos.renglones.map(({ productoId, cantidad }) => ({
                          productoId,
                          cantidad,
                        })),
                      );
                      navegar("/pedido");
                    }}
                  >
                    {hayBorrador
                      ? "Reemplazar borrador con este pedido"
                      : "Repetir pedido"}
                  </button>
                </>
              ) : (
                <p>
                  Este pedido se registró antes de guardar el detalle y la fecha
                  de entrega en el portal.
                </p>
              )}
            </div>
          );
        }}
      </Consulta>
    </section>
  );
}
