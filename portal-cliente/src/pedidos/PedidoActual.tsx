import { useState } from "react";
import type { SubmitEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { enviar, ErrorApi } from "../api/cliente";
import type {
  ConfirmacionPedido,
  Pedido,
  ProductoPortal,
} from "../api/contrato";
import { Consulta } from "../comun/Consulta";
import { useSesion } from "../sesion/contexto";
import { useBorrador } from "./borrador";
import {
  hoy,
  importe,
  subtotal,
  validarCantidad,
  calcularPrecioVolumen,
} from "./formato";

function Resumen({ productos }: { productos: ProductoPortal[] }) {
  const { lineas, cambiar, reemplazar } = useBorrador();
  const { usuario } = useSesion();
  const navegar = useNavigate();
  const [errores, setErrores] = useState<Record<string, string>>({});
  const [enviando, setEnviando] = useState(false);
  const porId = new Map(productos.map((producto) => [producto.id, producto]));
  const total = lineas.reduce(
    (suma, linea) =>
      suma +
      subtotal(porId.get(linea.productoId)?.precioBase ?? 0, linea.cantidad),
    0,
  );
  const ahorro = lineas.reduce(
    (suma, linea) =>
      suma +
      calcularPrecioVolumen(
        porId.get(linea.productoId)?.precioBase ?? 0,
        linea.cantidad,
      ).descuentoCentavos,
    0,
  );
  const faltantes = lineas.some((linea) => !porId.has(linea.productoId));

  async function confirmar(evento: SubmitEvent<HTMLFormElement>) {
    evento.preventDefault();
    if (
      enviando ||
      !usuario ||
      usuario.rol !== "cliente" ||
      lineas.some((linea) => !!errores[linea.productoId])
    )
      return;
    const formulario = new FormData(evento.currentTarget);
    const fechaEntrega = String(formulario.get("fechaEntrega") ?? "");
    const mensajes: Record<string, string> = {};
    if (!fechaEntrega || fechaEntrega < hoy())
      mensajes.fechaEntrega = "Elige una fecha de hoy en adelante.";
    for (const linea of lineas) {
      const producto = porId.get(linea.productoId);
      const error = producto
        ? validarCantidad(String(linea.cantidad), producto.cantidadDisponible)
        : "Retira este producto antes de confirmar.";
      if (error) mensajes[linea.productoId] = error;
    }
    setErrores(mensajes);
    if (Object.keys(mensajes).length || !lineas.length) return;
    setEnviando(true);
    try {
      const datos: ConfirmacionPedido = { fechaEntrega, lineas };
      const pedido = await enviar<Pedido>("/pedidos/confirmacion", datos);
      reemplazar([]);
      navegar(`/pedidos/${pedido.id}`, {
        replace: true,
        state: { confirmado: true },
      });
    } catch (error) {
      setErrores({
        servidor:
          error instanceof ErrorApi
            ? error.message
            : "No se pudo confirmar el pedido.",
      });
    } finally {
      setEnviando(false);
    }
  }

  return (
    <form className="pedido-distribucion" noValidate onSubmit={confirmar}>
      <div className="panel pedido-productos">
        <ul className="renglones">
          {lineas.map((linea) => {
            const producto = porId.get(linea.productoId);
            const precio = producto
              ? calcularPrecioVolumen(producto.precioBase, linea.cantidad)
              : undefined;
            return (
              <li key={linea.productoId}>
                <div>
                  <strong>
                    {producto?.nombre ?? `Producto #${linea.productoId}`}
                  </strong>
                  {producto && (
                    <p>
                      {importe(Math.round(producto.precioBase * 100))} por{" "}
                      {producto.unidadMedida}
                    </p>
                  )}
                  {!producto && <p>Ya no está disponible.</p>}
                </div>
                {producto && (
                  <>
                    <label htmlFor={`cantidad-${linea.productoId}`}>
                      Cantidad de {producto.nombre}
                    </label>
                    <input
                      id={`cantidad-${linea.productoId}`}
                      type="number"
                      min="0.001"
                      step="0.001"
                      max={producto.cantidadDisponible}
                      defaultValue={linea.cantidad}
                      aria-invalid={!!errores[linea.productoId]}
                      aria-describedby={
                        errores[linea.productoId]
                          ? `error-${linea.productoId}`
                          : undefined
                      }
                      disabled={enviando}
                      onChange={(evento) => {
                        const valor = evento.target.value;
                        const error = validarCantidad(
                          valor,
                          producto.cantidadDisponible,
                        );
                        setErrores((anteriores) => ({
                          ...anteriores,
                          [linea.productoId]: error,
                        }));
                        if (!error) cambiar(linea.productoId, Number(valor));
                      }}
                    />
                    <p>
                      {precio && precio.descuentoPorcentaje > 0 && (
                        <span>
                          5 % de descuento · Precio neto{" "}
                          {importe(precio.precioUnitarioCentavos)} /{" "}
                          {producto.unidadMedida}
                          <br />
                        </span>
                      )}
                      Subtotal{" "}
                      {importe(subtotal(producto.precioBase, linea.cantidad))}
                    </p>
                  </>
                )}
                <button
                  type="button"
                  className="secundario"
                  disabled={enviando}
                  onClick={() => {
                    cambiar(linea.productoId, 0);
                    setErrores(
                      ({ [linea.productoId]: eliminado, ...resto }) => {
                        void eliminado;
                        return resto;
                      },
                    );
                  }}
                >
                  Quitar
                </button>
                {errores[linea.productoId] && (
                  <p
                    id={`error-${linea.productoId}`}
                    role="alert"
                    className="error-campo"
                  >
                    {errores[linea.productoId]}
                  </p>
                )}
              </li>
            );
          })}
        </ul>
      </div>
      <aside className="panel pedido-resumen">
        <h2>Resumen del pedido</h2>
        <p>
          5 % de descuento desde 10 unidades del mismo producto (kg, piezas o
          cajas). El servicio confirma el importe al registrar el pedido.
        </p>
        {ahorro > 0 && <p>Ahorro por volumen: {importe(ahorro)}</p>}
        <p className="precio total-pedido">
          <span>Total</span> <strong>{importe(total)}</strong>
        </p>
        {faltantes && (
          <p>Retira los productos sin existencia para confirmar.</p>
        )}
        {!usuario ? (
          <Link to="/entrar" state={{ desde: "/pedido" }}>
            Inicia sesión para confirmar
          </Link>
        ) : usuario.rol !== "cliente" ? (
          <p>Se requiere una cuenta de cliente para confirmar un pedido.</p>
        ) : (
          <>
            <label htmlFor="fechaEntrega">Fecha de entrega</label>
            <input
              id="fechaEntrega"
              name="fechaEntrega"
              type="date"
              min={hoy()}
              disabled={enviando}
              aria-invalid={!!errores.fechaEntrega}
              aria-describedby={
                errores.fechaEntrega ? "error-fecha" : undefined
              }
            />
            {errores.fechaEntrega && (
              <p id="error-fecha" role="alert" className="error-campo">
                {errores.fechaEntrega}
              </p>
            )}
            <button
              disabled={
                enviando ||
                faltantes ||
                lineas.some((linea) => !!errores[linea.productoId])
              }
            >
              {enviando ? "Confirmando…" : "Confirmar pedido"}
            </button>
          </>
        )}
        {errores.servidor && (
          <p role="alert" className="error-campo">
            {errores.servidor}
          </p>
        )}
      </aside>
    </form>
  );
}

export function PedidoActual() {
  const lineas = useBorrador((borrador) => borrador.lineas);
  const { usuario } = useSesion();
  return (
    <section>
      <h1>Mi pedido</h1>
      {!usuario && (
        <p>
          Puedes preparar tu pedido sin iniciar sesión. Para confirmarlo, inicia
          sesión o registra tu negocio.
        </p>
      )}
      {lineas.length ? (
        <Consulta<ProductoPortal[]> ruta="/productos/disponibles">
          {(productos) => <Resumen productos={productos} />}
        </Consulta>
      ) : (
        <div className="panel">
          <p>Tu pedido está vacío. Agrega productos desde el catálogo.</p>
          <Link to="/">Ver catálogo</Link>
        </div>
      )}
    </section>
  );
}
