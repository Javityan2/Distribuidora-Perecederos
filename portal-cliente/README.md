# Portal del cliente

El portal se desarrolló con React, TypeScript y Vite. Se ejecuta como una aplicación independiente que consulta por HTTP el catálogo, la sesión y los pedidos del servicio de la distribuidora.

La aplicación se organiza en `catalogo`, `pedidos`, `sesion`, `api` y `comun`. El cliente HTTP agrega la credencial de sesión, interpreta el sobre de respuesta y muestra un aviso cuando la sesión termina. Los tipos del contrato se importan del servicio durante la compilación.

## Configuración local

El servicio NestJS se ejecuta desde `distribuidora-app`, con MySQL y las migraciones aplicadas. La preparación del servicio se describe en el [README del proyecto](../README.md).

El portal se instala y se ejecuta desde `portal-cliente`:

```powershell
npm ci
Copy-Item .env.example .env
npm run dev
```

`VITE_API_URL` define la dirección del servicio. El ejemplo apunta a `http://localhost:3000`. El origen del portal, `http://localhost:5173` en el entorno local, forma parte de `CORS_ORIGINS` del servicio.

`npm run build` valida los tipos y genera los archivos estáticos en `dist`. El servidor de producción debe resolver las rutas del portal con `index.html`.

## Catálogo

La lista consulta `GET /productos/disponibles` y el detalle consulta `GET /productos/:id/disponibilidad`. La cantidad que puede pedirse se calcula con los lotes vigentes y conserva el stock mínimo de cada producto. La fecha de frescura corresponde al primer lote que se tomaría por FEFO en el momento de la consulta.

La migración `AgregarCategoriaProducto` incorpora la categoría. Los productos existentes conservan sus datos y se muestran como «Sin categoría» hasta que se clasifiquen.

## Pedidos

Zustand conserva el borrador mientras se navega por el portal. El resumen consulta precios y cantidades vigentes antes de confirmar. La confirmación usa la identidad de la sesión y el servicio decide si puede reservar la mercancía para la fecha solicitada.

El historial muestra los pedidos propios, sus importes y su estado. Al repetir un pedido, sus cantidades pasan a un borrador que puede revisarse con la disponibilidad actual.

El [documento del Avance 3](../docs/entregas/avance-03-portal-cliente.pdf) contiene el mapa de pantallas, los casos de uso y las cuatro capturas del catálogo.
