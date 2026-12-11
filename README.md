# Distribuidora de productos perecederos

## Objetivo

En este proyecto se desarrolló un servicio para administrar una distribuidora de alimentos perecederos que abastece a restaurantes. Para ello, se organizó el inventario por lotes y se implementó el surtido según la fecha de caducidad, con el fin de reducir las pérdidas de mercancía.

También se agregó persistencia en MySQL, validación de datos, autenticación mediante JWT y permisos según el rol del usuario. El avance del servicio se encuentra en la rama `feat-servicio`.

## Organización del proyecto

- `distribuidora-app/`: aplicación desarrollada con NestJS y TypeScript.
- `portal-cliente/`: portal público independiente, desarrollado con React.
- `panel-administrativo/`: aplicación Angular independiente para el personal.
- `aplicacion-movil/`: aplicación React Native y Expo para el almacén.
- `compartido/api/`: contrato de respuestas y errores HTTP reutilizados por el portal y la aplicación móvil.
- `distribuidora-app/src/productos/`: catálogo, lotes, pedidos, surtidos y mermas.
- `distribuidora-app/src/usuarios/`: perfiles, registro, inicio de sesión y permisos.
- `distribuidora-app/src/comun/`: filtro HTTP, interceptor de respuestas, middleware de peticiones y validación de identificadores.
- `distribuidora-app/src/database/`: conexión, migraciones y datos iniciales.
- `distribuidora-app/peticiones.http`: peticiones reproducibles para REST Client.
- `docs/`: fuentes de la documentación e imágenes institucionales.
- `docs/entregas/`: documentos PDF de los avances.
- `docs/evidencias/`: resultados de las pruebas de integración.

## Separación de responsabilidades

Los controladores reciben las peticiones, utilizan los DTO y llaman a los servicios. No realizan consultas SQL ni acceden a las entidades ORM.

Los servicios de aplicación coordinan las consultas, la identidad del usuario y la propiedad de los pedidos. `InventarioService` conserva las reglas de surtido, stock mínimo, caducidad y merma, sin depender de NestJS ni de HTTP.

Los contratos de repositorio describen las operaciones de persistencia. Los módulos conectan esos contratos con las implementaciones mediante tokens de inyección. El catálogo y el inventario comparten la misma instancia de repositorio y el servicio de dominio se construye con esa dependencia.

Se mantuvo TypeORM para conservar el modelo MySQL, las migraciones y los datos existentes. Los repositorios en memoria permiten ejecutar el dominio sin una base de datos y comprobar la separación entre las capas.

## Funcionamiento del inventario

Un producto define la presentación, la unidad de medida, el precio base y el stock mínimo. Cada ingreso de mercancía genera un lote con su proveedor, cantidad disponible y fechas de ingreso y caducidad.

El surtido utiliza FEFO: toma primero el lote vigente que caduca antes. Los lotes caducados o con ingreso futuro no se incluyen en la existencia disponible. Cuando las fechas de caducidad coinciden, se utiliza primero el menor identificador.

Antes de descontar existencias se comprueba que el pedido siga recibido, que las cantidades sean válidas y que quede al menos el stock mínimo. Las líneas repetidas de un producto se agrupan. Los cálculos utilizan milésimas enteras para evitar residuos de punto flotante.

La merma registra una pérdida real y descuenta el saldo del lote. Su cantidad debe ser positiva y no puede superar la existencia del lote. Puede dejar menos del stock mínimo porque representa mercancía que ya no está disponible.

Los descuentos, movimientos y cambios de estado pertenecen a una misma transacción. Si una operación falla, se revierten todos sus cambios. La implementación MySQL utiliza aislamiento SERIALIZABLE y mantiene el manager de cada transacción mediante AsyncLocalStorage.

## Autenticación y permisos

El registro público crea clientes activos. Las contraseñas se transforman con Argon2id y el hash no se incluye en las respuestas. La autenticación utiliza un contrato de credenciales separado del contrato de perfiles.

El login devuelve una credencial JWT HS256 con vencimiento de 15 minutos. El guard global revisa la firma, el vencimiento y el usuario activo en MySQL. Los permisos utilizan el rol actual de la base de datos. Las rutas públicas se identifican con `@Publico()` y las demás requieren autenticación por defecto.

| Rol | Operaciones |
|---|---|
| Administrador | Crear productos, consultar usuarios y administrar el inventario y los pedidos |
| Almacenista | Consultar lotes, registrar ingresos, surtir pedidos y registrar mermas |
| Cliente | Consultar el catálogo, crear pedidos propios y consultar su perfil y sus pedidos |

## Rutas

| Método | Ruta | Acceso |
|---|---|---|
| GET | `/` | Público |
| GET | `/productos`, `/productos/:id` | Público |
| POST | `/productos` | Administrador |
| POST | `/auth/registro`, `/auth/login` | Público |
| GET | `/auth/perfil` | Usuario autenticado |
| GET | `/usuarios` | Administrador |
| GET | `/productos/:id/lotes` | Administrador y almacenista |
| POST | `/lotes` | Administrador y almacenista |
| GET, POST | `/pedidos` | Cliente: propios; personal: todos |
| GET | `/pedidos/:id` | Cliente propietario o personal |
| POST | `/pedidos/:id/surtidos` | Administrador y almacenista |
| GET, POST | `/mermas` | Administrador y almacenista |
| GET | `/mermas/:id` | Administrador y almacenista |

La creación de productos y pedidos incluye la cabecera `Location` con la ruta del recurso creado.

## Respuestas y validación

El interceptor agrega un sobre uniforme a las respuestas exitosas:

```json
{
  "data": {},
  "meta": {
    "ruta": "/productos/1",
    "duracionMs": 2.5,
    "timestamp": "2026-10-25T12:00:00.000Z",
    "requestId": "identificador-de-peticion"
  }
}
```

El middleware asigna o conserva un `X-Request-Id` válido y registra método, ruta, estado y duración, incluyendo los rechazos de autenticación. El identificador se devuelve en la cabecera y en los metadatos.

Los DTO son clases con decoradores de validación. Los campos adicionales se rechazan y los identificadores deben ser enteros positivos dentro del rango de MySQL. Los errores de dominio heredan de `ErrorDeDominio` y se traducen en el filtro, sin introducir códigos HTTP en las reglas del inventario.

| Estado | Resultado |
|---|---|
| 200 | Consulta o login correcto |
| 201 | Recurso creado |
| 400 | Entrada mal formada o identificador inválido |
| 401 | Credencial ausente, alterada o vencida, o usuario no disponible |
| 403 | Rol o propietario sin permiso |
| 404 | Recurso inexistente |
| 409 | Conflicto con una regla de negocio o con los datos |

Los errores contienen `data: null`, `error: { codigo, mensaje }` y `meta` con estado, ruta, fecha e identificador. Una cantidad numérica cero o negativa se rechaza como regla del negocio; un texto en un campo numérico se rechaza como entrada inválida.

CORS se limita a los orígenes definidos en `CORS_ORIGINS`. Las cabeceras `Location` y `X-Request-Id` están expuestas para los clientes permitidos. CORS es una restricción aplicada por el navegador y no sustituye la autenticación.

## Entorno y ejecución

El proyecto se verificó con Node.js 26.8.1 y MySQL Server 8.0.41. Las versiones corregidas de dependencias indirectas se fijan mediante el archivo de bloqueo y los overrides de Swagger y del adaptador Express. La instalación de una copia nueva utiliza:

```powershell
git clone https://github.com/Javityan2/Distribuidora-Perecederos.git
cd Distribuidora-Perecederos
git switch feat-administracion
cd distribuidora-app
npm ci
Copy-Item .env.example .env
```

La base de datos se prepara en MySQL con:

```sql
CREATE DATABASE distribuidora_perecederos
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;
```

La configuración local se encuentra en `.env`, excluido del repositorio. `.env.example` contiene los nombres de las variables con valores de referencia. `DB_*` define la conexión; `JWT_SECRET` contiene una clave aleatoria de al menos 32 caracteres; `CORS_ORIGINS` define los orígenes HTTP exactos permitidos.

La generación de una clave local utiliza:

```powershell
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

Las variables `SEED_ADMIN_PASSWORD`, `SEED_ALMACEN_PASSWORD` y `SEED_CLIENTE_PASSWORD` contienen contraseñas locales de al menos 12 caracteres. Las claves y contraseñas reales no forman parte del repositorio.

Con la configuración local disponible, los comandos de preparación y arranque son:

```powershell
npm run migration:run
npm run migration:show
npm run seed
npm run build
npm run start:dev
```

La API utiliza `http://localhost:3000` por defecto. Swagger está disponible en `/docs` y el contrato OpenAPI en `/docs-json`.

## Migraciones y datos iniciales

Las migraciones conservan el historial de inventario, credenciales, categoría, confirmación de pedidos, imagen de producto y campos de administración. `synchronize` permanece desactivado; los cambios estructurales se registran mediante nuevas migraciones.

El seed crea administrador, almacenista, cliente, un producto, dos lotes vigentes de 10 kg, un lote caducado de 50 kg y un pedido recibido. Conserva los registros existentes, sus contraseñas y sus saldos. Las fechas se calculan respecto a la primera ejecución.

| Cuenta | Rol | Variable de contraseña |
|---|---|---|
| `admin@distribuidora.local` | administrador | `SEED_ADMIN_PASSWORD` |
| `almacen@distribuidora.local` | almacenista | `SEED_ALMACEN_PASSWORD` |
| `restaurante@distribuidora.local` | cliente | `SEED_CLIENTE_PASSWORD` |

## Catálogo de demostración y precios por volumen

El catálogo reúne carnes y pescados, lácteos y huevos, frutas y verduras, y productos procesados y congelados, con al menos tres ejemplos por categoría e imágenes locales. `npm run seed:catalogo`, desde el servicio, prepara los productos iniciales. Su disponibilidad depende de lotes vigentes, reservas y stock mínimo; un lote caducado conserva su historial y deja de ofrecerse al cliente.

`npm run reponer:catalogo` añade dos lotes de 10 unidades, con vencimiento a 7 y 14 días, a los productos activos con menos de 10 unidades disponibles para compra. Es una utilidad para renovar los datos de demostración: no cambia lotes anteriores, pedidos ni productos desactivados, y no duplica una reposición del mismo día. Conserva como referencia el último costo registrado; si no existe, el costo queda desconocido. En la operación real los ingresos y sus costos se registran desde el panel.

La política comercial aplica un **5 % de descuento desde 10 unidades de un mismo producto**, según su unidad de venta (kg, pieza o caja). El servicio agrupa cantidades por producto y calcula el precio neto, redondeado a centavos antes del subtotal. Guarda precio de lista, porcentaje, ahorro e importe final dentro de la confirmación. Los pedidos anteriores conservan los precios con los que se compraron. El portal anticipa el cálculo con la misma función del dominio; panel y móvil muestran los valores guardados por el servicio.

## Verificación

```powershell
npm run typecheck
npm run build
npm run lint
npm test -- --runInBand
npm run escenarios
npm run test:mysql
npm run test:e2e -- --runInBand
```

Las pruebas unitarias cubren las reglas, la precisión decimal, el hash, los identificadores y el uso de los mismos servicios con repositorios en memoria. La prueba HTTP básica utiliza un módulo aislado.

La integración MySQL crea una base temporal separada, aplica las migraciones de inventario, seguridad, categoría, confirmación e imagen de producto y prueba registro, login, permisos, propiedad de pedidos, surtido FEFO, mermas, rollback, concurrencia, metadatos, Swagger y CORS. Esa prueba requiere permisos para crear y eliminar su propia base `distribuidora_test_<timestamp>`. La base de trabajo no se modifica.

La evidencia histórica del Avance 2 se encuentra en `docs/evidencias/pruebas-avance2.json`. La prueba de la rama del portal escribe sus resultados en `docs/evidencias/pruebas-servicio-portal.json`. Las peticiones de REST Client complementan las pruebas automatizadas y utilizan las credenciales locales del seed.

## Portal del cliente

La rama `feat-storefront` contiene una aplicación independiente de React que consume el servicio HTTP. La configuración y los comandos de arranque se encuentran en el [README del portal](portal-cliente/README.md).

## Alcance del servicio

El servicio conserva las operaciones del Avance 2 y agrega la confirmación para el portal. `POST /pedidos/confirmacion` toma el cliente de la sesión, comprueba las cantidades y la vigencia hasta el fin de la fecha solicitada en Sonora, y guarda los renglones con sus importes en centavos. La confirmación reduce la disponibilidad pública en la misma transacción. El descuento físico por lote se realiza al surtir.

`GET /pedidos` y `GET /pedidos/:id` incluyen la confirmación cuando el pedido tiene renglones y fecha de entrega. Los pedidos anteriores conservan su estado. El surtido de esos pedidos sigue usando las líneas enviadas por almacén. `PATCH /pedidos/:id/estado` permite al administrador cambiar de surtido a en ruta y después a entregado.

El portal consume el catálogo público y la sesión mediante el contrato HTTP del servicio.

Los documentos se encuentran en [Avance 01](docs/entregas/avance-01-corregido.pdf) y [Avance 02](docs/entregas/avance-02-servicio-seguridad.pdf).

## Entregables del Avance 3

El portal del cliente utiliza la identidad comercial Distribuidora SALO. La entrega académica corresponde al proyecto Distribuidora de productos perecederos.

- [Documento de la entrega](docs/entregas/avance-03-portal-cliente.pdf).
- [Evidencias de los cuatro estados del catálogo](docs/evidencias/avance-03/).
- [Video del recorrido](<docs/evidencias/avance-03/Avance 3.mp4>), con duración de 6 minutos y 4 segundos.
- [Configuración y ejecución del portal](portal-cliente/README.md).

## Panel administrativo

La rama `feat-administracion` incorpora la aplicación Angular del personal, separada del portal público. El acceso comprueba la sesión y el rol con el servicio central. El resumen del almacén presenta existencias bajo el mínimo, caducidades, pérdidas mensuales, pedidos pendientes y productos vendidos. El personal consulta productos y lotes, registra ingresos y revisa caducidades; el administrador también crea, edita, desactiva y reactiva productos. El panel incorpora el historial y registro de mermas, los filtros de pedidos, la revisión del surtido FEFO y el avance del reparto. La configuración de la API y los comandos de ejecución se describen en el [README del panel](panel-administrativo/README.md).


## Documento del Avance 4

El [documento del panel administrativo](docs/entregas/avance-04-panel-administrativo.pdf) contiene la portada académica, el mapa de pantallas, la relación de los nueve casos de uso y los permisos de administrador, almacenista y cliente. La configuración y ejecución de la aplicación se describen en el [README del panel](panel-administrativo/README.md).


- [Capturas del Avance 4](docs/evidencias/avance-04/).
- [Recorrido breve del tablero](docs/evidencias/avance-04/04-tablero-completo.gif).

## Aplicación móvil y cierre

SALO Almacén es una aplicación React Native y Expo para administradores y almacenistas. Consulta los pedidos del mismo servicio, muestra la propuesta FEFO y permite comprobar cada lote mediante su etiqueta QR o captura manual. La confirmación del surtido permanece en el servicio central y se refleja en el panel y en el seguimiento del cliente.

La rama de desarrollo móvil es `feat-movil`. El APK se instaló en un teléfono Android real y se comprobó con Metro detenido. Las pruebas incluyeron lectura de QR, permiso denegado, alternativa manual y surtido del pedido #7 por 2 kg del lote #6. La actualización 1.1.0 también se instaló y se comprobó el descuento por volumen en portal, panel y aplicación móvil.

- [Documento del Avance 5 y cierre](docs/entregas/avance-05-aplicacion-movil-cierre.pdf).
- [Evidencias del teléfono y verificación del APK](docs/evidencias/avance-05/).
- [Video del recorrido completo](<docs/evidencias/avance-05/Avance 5 - Recorrido final SALO.mp4>), con duración de 7 minutos y 15 segundos.
- [Configuración, funcionamiento y compilación del instalable](aplicacion-movil/README.md).

El instalable se genera mediante `aplicacion-movil/compilar-android.ps1`. Las instrucciones reproducibles forman parte del README de la aplicación. Los archivos nativos generados, las claves y los binarios de compilación se conservan fuera de la versión pública. El documento de cierre identifica las limitaciones de distribución y los pendientes de producción. Esta entrega contiene el código, el PDF, las evidencias, las instrucciones para generar el instalable y el video del sistema completo. El recorrido grabado sigue el pedido #9: compra de 10 kg de carne de res con descuento, comprobación de etiquetas, alternativa manual sin permiso de cámara, surtido de 2 kg del lote #6 y 8 kg del lote #7, registros en MySQL y seguimiento en las aplicaciones. La presentación ante el grupo es un entregable independiente.
