# Panel administrativo

El panel del personal de Distribuidora SALO es una aplicación Angular independiente del portal del cliente. Consume la misma API de NestJS y utiliza las cuentas de administrador y almacenista existentes. Las cuentas de cliente no tienen acceso al panel.

## Ejecución

El entorno utiliza Node.js 26 y las versiones Angular 22 de las prácticas. Los comandos se ejecutan dentro de esta carpeta:

```powershell
npm ci
npm start
```

La aplicación se sirve en http://localhost:4200. La compilación de producción se genera con npm run build y la revisión de TypeScript y plantillas con npm run typecheck. El servicio necesita las migraciones pendientes aplicadas y debe permitir el origen del panel en CORS_ORIGINS.

## Configuración

public/configuracion.json contiene apiUrl y portalUrl. Los valores de desarrollo son http://localhost:3000 y http://localhost:5173. La configuración se lee al iniciar la aplicación, por lo que también puede ajustarse en una instalación ya compilada. Es información pública del navegador y no contiene claves ni contraseñas.

## Organización

- src/app/api: configuración, contrato HTTP, consultas y traducción de errores.
- src/app/sesion: formulario de acceso, estado de sesión, guard e interceptor.
- src/app/comun: identidad, estructura del panel y página no encontrada.
- src/app/tablero: resumen del almacén y estados de consulta.
- src/app/productos: catálogo administrativo, alta, edición y estado de venta.
- src/app/lotes: ingresos de mercancía, consulta del almacén y caducidades.

Los tipos del servicio se reutilizan mediante importaciones de tipo. Las fechas recibidas por HTTP se representan como cadenas, conservando la diferencia con las entidades del dominio.

## Acceso

La credencial se conserva en sessionStorage con una clave propia del panel. El guard comprueba el perfil con el servicio, valida que la cuenta esté activa y que pertenezca al personal. Una dirección protegida sin sesión regresa al acceso y conserva el destino solicitado. Las rutas hijas se vuelven a comprobar al navegar.

El interceptor agrega Authorization únicamente a las peticiones de la API configurada, excluye el login y cierra la sesión ante un 401 correspondiente a la credencial actual. Una respuesta tardía de otra credencial no elimina la sesión nueva. Cerrar sesión elimina de inmediato los datos protegidos de la pantalla y regresa al acceso. Los permisos efectivos siguen verificándose en el servidor.

## Tablero

El resumen se consulta en /administracion/tablero. Muestra productos activos bajo el mínimo, lotes que caducan esta semana, lotes ya caducados con saldo, valor conocido de la merma mensual, pedidos pendientes y frecuencia de productos vendidos. Las fechas se muestran en horario de Sonora. Las mermas históricas sin costo se identifican y no se valoran como cero.

La consulta contempla carga, información, vacíos por sección y error con reintento. Actualizar datos solicita un resumen nuevo; una consulta anterior se cancela para evitar que sobrescriba el resultado reciente.

## Referencias

- [Guardas de rutas de Angular](https://angular.dev/guide/routing/route-guards).
- [Interceptores HTTP](https://angular.dev/guide/http/interceptors).
- [Formularios reactivos](https://angular.dev/guide/forms/reactive-forms).

## Productos y lotes

El catálogo administrativo incluye búsqueda por nombre, filtros por categoría y estado, y paginación de diez registros. El administrador puede registrar productos, editar sus datos y cambiar su estado de venta. El almacenista consulta el catálogo y sus lotes; las rutas de alta y edición están restringidas al administrador, además de los permisos de la API.

La imagen de referencia se elige entre los recursos existentes del portal. La opción Sin imagen elimina la referencia del producto. La unidad de medida permanece protegida por el servicio cuando existe historial de lotes o pedidos. La desactivación solicita confirmación, conserva el historial y retira el producto del catálogo público.

El registro de lotes captura producto activo, proveedor, cantidad, costo unitario y fechas. El costo es obligatorio para los nuevos ingresos capturados desde el panel. Las fechas se interpretan en Sonora y se envían al servicio en UTC. Cada ingreso se confirma antes de registrarse y se conserva como un lote independiente.

La consulta del almacén permite buscar por producto, proveedor o identificador y filtrar por saldo, vigencia, ingreso futuro, caducidad en los próximos siete días y caducados. El detalle muestra los datos del ingreso y el saldo físico. Las cantidades no se editan directamente: las salidas corresponden a surtidos o mermas.

Los formularios validan los campos junto a sus controles y advierten al abandonar cambios sin guardar, tanto en la navegación interna como al cerrar o recargar. Al guardar se consulta el detalle actualizado; volver al listado obtiene el estado del servicio sin recargar la página. El cierre y vencimiento de sesión retiran inmediatamente las pantallas protegidas, aunque hubiera cambios pendientes.

## Mermas y pedidos

El registro de una merma permite seleccionar cualquier lote con saldo, incluidos los caducados y los de productos desactivados. Se captura una cantidad positiva de hasta tres decimales y el motivo de la pérdida. La operación requiere confirmación, conserva el registro y actualiza el saldo del lote. El costo de compra determina su valoración; un costo histórico desconocido no se reemplaza con el precio de venta.

El historial de mermas tiene búsqueda por producto, proveedor o número de registro y filtros por motivo y fechas. Cada pérdida tiene un detalle consultable. El intervalo de fechas se interpreta en Sonora y ambos extremos se incluyen.

El listado de pedidos reúne todos los registros visibles para el personal. Permite buscar por cliente o número de pedido, filtrar por estado, cliente y fechas, y navegar por páginas de diez registros. El detalle conserva los precios, cantidades e importes originales de la confirmación.

La revisión del surtido solicita una propuesta al servicio. Muestra el producto, los lotes, sus caducidades, proveedores y cantidades a tomar. La consulta no descuenta inventario. La confirmación envía el mismo plan revisado; el servidor vuelve a calcularlo en una transacción y rechaza los cambios de lotes o cantidades antes de registrar la salida. Ante un rechazo, el panel exige una revisión nueva. Después del surtido muestra los movimientos efectivamente registrados.

Los pedidos anteriores sin confirmación se distinguen de las compras del portal. Sus renglones se capturan para el surtido, sin inventar precios ni totales históricos. Cambiar una cantidad o producto descarta la propuesta anterior y requiere calcularla nuevamente. Estos registros conservan la indicación de importe histórico no disponible.

Administrador y almacenista pueden registrar mermas y surtir pedidos. Solo el administrador puede avanzar de surtido a en ruta y de en ruta a entregado. Las acciones no autorizadas se ocultan y el servicio verifica el rol de cada petición. Cada cambio de reparto solicita confirmación y se refleja en el seguimiento del cliente al consultar su pedido.


## Recorrido del tablero

El recorrido muestra el resumen del almacén y sus tablas de existencias, productos vendidos y lotes caducados. Las capturas estáticas forman parte del documento académico.

![Recorrido del tablero administrativo de Distribuidora SALO](../docs/evidencias/avance-04/04-tablero-completo.gif)
