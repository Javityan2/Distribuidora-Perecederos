# Servicio de la distribuidora

## Objetivo

Implementar el servicio central de una distribuidora de productos perecederos para negocios, con inventario por lotes, surtido FEFO, registro de mermas y control de acceso.

## Organización

- `src/productos/dominio`: entidades, errores, contratos y reglas del inventario.
- `src/productos/infraestructura`: entidades ORM y repositorios en memoria y MySQL.
- `src/productos/*.service.ts`: servicios de aplicación para catálogo y pedidos.
- `src/productos/*.controller.ts`: rutas agrupadas por recurso.
- `src/usuarios`: autenticación, permisos y persistencia de perfiles y credenciales.
- `src/comun`: middleware de peticiones, interceptor del sobre, filtro HTTP y pipe de identificadores.
- `src/database`: conexión, migraciones y datos iniciales.
- `test`: comprobaciones HTTP y de integración con MySQL temporal.
- `peticiones.http`: casos reproducibles para REST Client.

Los servicios utilizan contratos de repositorio mediante tokens. Los controladores no dependen de TypeORM. Las reglas del inventario permanecen independientes de NestJS y el almacenamiento se selecciona en los módulos.

## Comandos

| Comando | Función |
|---|---|
| `npm ci` | Instalación reproducible de dependencias |
| `npm run typecheck` | Revisión de tipos sin generar archivos |
| `npm run migration:run` | Aplicación de migraciones pendientes |
| `npm run migration:show` | Estado del historial |
| `npm run seed` | Datos iniciales faltantes |
| `npm run start:dev` | Servidor de desarrollo |
| `npm run build` | Compilación |
| `npm run lint` | Revisión de estilo y análisis estático |
| `npm test -- --runInBand` | Pruebas unitarias |
| `npm run escenarios` | Escenarios del dominio en memoria |
| `npm run test:mysql` | API real con una base MySQL temporal |
| `npm run test:e2e -- --runInBand` | Prueba HTTP aislada |

## Configuración y documentación

`.env.example` describe las variables de conexión, JWT, CORS y cuentas iniciales. Sus valores reales se conservan únicamente en `.env`. Las fechas utilizan UTC y las cantidades admiten hasta tres decimales.

La API utiliza el puerto 3000 por defecto. La documentación navegable está en `/docs` y su contrato OpenAPI en `/docs-json`. Las respuestas contienen `data` y `meta`, y cada petición tiene un identificador `X-Request-Id`.

La preparación completa del entorno, los permisos y el modelo del proyecto se describen en el [README principal](../README.md).

## Operaciones administrativas

El catálogo administrativo se consulta en `/administracion/productos`, incluyendo los productos desactivados. El catálogo público conserva únicamente los productos activos. `PUT /productos/:id` modifica los datos comerciales y `PATCH /productos/:id/estado` cambia su disponibilidad para nuevas operaciones. Ambas modificaciones requieren el rol administrador. La unidad de medida no puede cambiar cuando existen lotes o pedidos asociados.

La desactivación conserva lotes, mermas y pedidos históricos. Los pedidos ya confirmados pueden surtirse; no se aceptan nuevas reservas ni ingresos para el producto desactivado. Una reactivación vuelve a habilitarlo sin crear otro producto.

`/administracion/lotes` reúne las existencias de todos los productos por caducidad. El campo `costoUnitario` representa el costo de compra por kg, pieza o caja, según la unidad del producto. Los ingresos anteriores a su incorporación conservan el costo desconocido. No se sustituye ese dato por el precio de venta.

`POST /pedidos/:id/prevision-surtido` consulta el plan FEFO sin modificar existencias. `POST /pedidos/:id/surtidos` vuelve a validar existencias y reservas dentro de una transacción antes de descontar. `GET /pedidos/:id/surtidos` devuelve los lotes utilizados. Las tres operaciones están restringidas al personal autorizado.

La confirmación admite `prevision`, un arreglo de `{productoId, lotes: [{loteId, cantidad}]}` con el plan revisado por el operador. Si los lotes o cantidades cambiaron desde la consulta, responde `PrevisionSurtidoDesactualizadaError` y revierte la operación completa. Su omisión conserva la compatibilidad con los escenarios anteriores.

El tablero de `/administracion/tablero` incluye productos activos con existencia vigente inferior al mínimo, lotes con saldo que vencen hasta el domingo de la semana actual, lotes caducados, pedidos recibidos y productos ordenados por frecuencia de pedidos surtidos. La frecuencia evita comparar cantidades de unidades distintas. Los periodos corresponden al horario de Sonora.

La merma mensual se valora con el costo registrado en cada lote. `valorConocido` es una cadena decimal en MXN para conservar precisión y `registrosSinCosto` informa cuántas pérdidas no pueden valorarse. Los lotes, las mermas y los surtidos conservan su historial; una pérdida se registra mediante una nueva merma.


El detalle de pérdidas se consulta en `GET /mermas/:id`, restringido a administrador y almacenista. Un identificador inexistente responde 404 con `MermaNoEncontradaError`. El registro conserva la cantidad, motivo, fecha y lote asociados; no se elimina ni se modifica desde el panel.
