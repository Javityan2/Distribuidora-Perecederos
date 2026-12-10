# Portal del cliente

El portal de Distribuidora SALO se desarrolló con React, TypeScript y Vite. Se ejecuta como una aplicación independiente que consulta por HTTP el catálogo, la sesión y los pedidos del servicio de la distribuidora.

La aplicación se organiza en `catalogo`, `pedidos`, `sesion`, `api` y `comun`. Un interceptor del cliente HTTP agrega la credencial vigente a las peticiones, excepto al registro y al inicio de sesión. El cliente interpreta el sobre de respuesta y traduce los conflictos por su código. Un código desconocido muestra un mensaje general. Si termina la sesión, aparece un aviso. Los tipos del contrato se importan del servicio durante la compilación.

## Configuración local

El portal y el servicio de esta entrega están en la rama `feat-storefront`. El servicio NestJS se ejecuta desde `distribuidora-app`, con MySQL y las migraciones aplicadas. La preparación del servicio se describe en el [README del proyecto](../README.md).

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

La ruta `/pedido` es pública. El cliente puede preparar el borrador sin sesión y debe iniciar sesión o registrar su negocio para confirmarlo. Zustand conserva el borrador mientras se navega por el portal. El resumen consulta precios y cantidades vigentes antes de confirmar. La confirmación usa la identidad de la sesión y el servicio decide si puede reservar la mercancía para la fecha solicitada.

El historial muestra los pedidos propios, sus importes y su estado. Al repetir un pedido, sus cantidades pasan a un borrador que puede revisarse con la disponibilidad actual.

El [documento del Avance 3](../docs/entregas/avance-03-portal-cliente.pdf) contiene el mapa de pantallas, los casos de uso y las cuatro capturas del catálogo.

## Identidad visual

El portal utiliza la marca Distribuidora SALO, con el símbolo original y una paleta verde con fondos neutros. Las fotografías aportadas se utilizan en la cabecera y en los productos históricos de res. Los nuevos productos utilizan imágenes de referencia individuales. El pedido organiza los renglones y el resumen en dos columnas en computadora y en una columna en teléfono.

## Productos de prueba

El comando `npm run seed:catalogo`, ejecutado en `distribuidora-app` después de las migraciones, prepara productos de Carnes y pescados, Lácteos y huevos, Frutas y verduras y Productos procesados y congelados. Cada producto tiene su fotografía, un precio de ejemplo y dos lotes iniciales de 10 kg, piezas o cajas, según la unidad de venta, con caducidad a 7 y 14 días desde su creación. La segunda ejecución reconoce los productos y lotes existentes.

La ruta de imagen se guarda con el producto y se incluye en la respuesta del catálogo y del detalle. Los [créditos de las fotografías](public/imagenes/productos/CREDITOS.md) registran su procedencia.

## Descuento por volumen

Desde 10 unidades del mismo producto se aplica un 5 % sobre su precio de lista. La cantidad respeta la unidad de venta del producto. El borrador muestra el precio neto y el ahorro mediante la función compartida del dominio; la confirmación del servicio valida la existencia y guarda los importes finales. El historial conserva los precios y descuentos originales, incluso cuando se repite un pedido y cambian los valores actuales.
