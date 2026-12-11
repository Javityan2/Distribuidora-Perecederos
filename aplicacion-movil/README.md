# SALO Almacén

Aplicación móvil de Distribuidora de productos perecederos para el personal del almacén. Se desarrolló con React Native y Expo, a partir de la estructura utilizada en la práctica 25. Consume el servicio NestJS existente; no tiene una base de datos ni reglas de inventario independientes.

## Entorno

El proyecto utiliza Node.js 26, Expo SDK 58 y React Native 0.88. La instalación y revisión se realizan desde esta carpeta:

```powershell
npm ci
npm run typecheck
npm test
npm start
```

Expo Go permite comprobar el desarrollo en un teléfono Android conectado a una red con acceso al servicio. La comprobación de JavaScript para Android se realiza con `npm run export:android`; esta exportación no genera un APK.

## Conexión al servicio

`.env.example` contiene `EXPO_PUBLIC_API_URL` con una dirección de referencia. La configuración local se conserva en `.env`, excluido del repositorio. La URL utiliza la IP de la computadora que ejecuta NestJS y su puerto, por ejemplo `http://192.168.1.100:3000`. `localhost` en un teléfono corresponde al propio teléfono.

La pantalla de acceso también permite cambiar la dirección antes de iniciar sesión. El cambio se conserva durante la ejecución de la aplicación y requiere autenticación nueva. La URL configurada en `.env` es el valor inicial de cada arranque. No se admiten credenciales, parámetros ni fragmentos en la dirección.

El servicio y el teléfono necesitan conectividad entre sí. Las redes con aislamiento de clientes, las direcciones que cambiaron y las restricciones de firewall pueden impedir esa comunicación. La configuración de Android admite HTTP para la demostración en red local; una instalación pública requiere un servicio con HTTPS. Las variables `EXPO_PUBLIC_*` son públicas y no contienen secretos.

## Sesión

El acceso utiliza `POST /auth/login` y comprueba la cuenta con `GET /auth/perfil`. Solo las cuentas activas de administrador o almacenista ingresan a la aplicación. El servicio sigue verificando el usuario y sus permisos en cada operación.

La credencial permanece en memoria. El cierre completo de la aplicación exige autenticación nueva y las contraseñas no se persisten. Axios incorpora el encabezado Bearer automáticamente en las peticiones protegidas, con un tiempo máximo de espera de diez segundos.

Una respuesta 401 cierra la sesión correspondiente al token enviado. Una respuesta tardía de otra credencial no elimina una sesión nueva. El vencimiento retira la información del personal y la aplicación vuelve a comprobar el perfil al regresar del segundo plano. Si falla esa consulta, se ocultan los datos y se ofrece reintentar o cerrar sesión.

## Organización

- `src/api`: configuración, cliente HTTP y tipos del servicio.
- `src/sesion`: acceso, perfil y estado de autenticación.
- `src/pedidos`: listado, búsqueda, detalle, propuesta FEFO e historial de surtido.
- `src/comun`: controles y estilos de SALO.
- `../compartido/api`: interpretación del sobre `{data}` y mensajes de errores reutilizados con el portal React.

La interfaz utiliza áreas seguras, desplazamiento y adaptación al teclado. Los errores de entrada aparecen junto a los campos y las peticiones pendientes bloquean el envío repetido.

## Pedidos y revisión del surtido

El acceso abre los pedidos recibidos pendientes de surtir. La búsqueda acepta el número de pedido o el nombre del cliente, sin distinguir acentos. Todos permite consultar los demás estados. El listado se actualiza con su botón o al deslizar hacia abajo y utiliza una lista nativa para renderizar los registros visibles.

El detalle conserva los renglones, cantidades e importes originales de la confirmación. La versión 1.1.0 muestra también el precio de lista, el porcentaje y el ahorro por volumen cuando el pedido contiene ese descuento. El cálculo corresponde al servicio y no se aplica retroactivamente. Los pedidos anteriores sin renglones se identifican explícitamente; su captura para surtido permanece en el panel administrativo. La aplicación móvil se concentra en los pedidos confirmados desde el portal para reducir la captura en el almacén.

La revisión consulta `POST /pedidos/:id/prevision-surtido` con las líneas guardadas por el servicio. Este endpoint no modifica el inventario. La propuesta conserva el orden y las cantidades de FEFO calculados por el dominio, y muestra cada lote con proveedor y caducidad. Los pedidos ya surtidos muestran sus movimientos reales mediante `GET /pedidos/:id/surtidos`.

Las consultas contemplan carga, información, vacíos, errores con reintento y recurso inexistente. Las peticiones anteriores se cancelan al cambiar de pantalla o actualizar. Regresar del segundo plano comprueba la sesión y oculta temporalmente los datos hasta terminar la revisión. La navegación ofrece Pedidos, Mi cuenta y retorno al listado mediante el botón físico de Android.

## Comprobación de lotes con cámara

Cada fila del plan permite comprobar el lote mediante una etiqueta QR con el formato `SALO:LOTE:6`, donde el último valor es su identificador. La etiqueta no contiene cantidades, contraseñas ni credenciales. El archivo `../docs/etiquetas/lote-6.png` es una etiqueta del lote utilizado en la demostración; puede mostrarse en otra pantalla o imprimirse. La cantidad a surtir siempre procede de la propuesta del servicio.

Expo Camera consulta primero el permiso antes de mostrar la vista de la cámara. En Android, la disponibilidad se comprueba al montar la vista nativa y se atienden sus errores; la consulta `isAvailableAsync` se utiliza únicamente en web, donde está implementada en esta versión del SDK. El permiso se solicita al pulsar Permitir cámara, no al iniciar sesión. La configuración declara el uso de cámara y excluye la grabación de audio. Solo se utiliza la cámara trasera para leer códigos QR; no se toman fotografías ni se guardan imágenes.

Un permiso denegado, un aparato sin cámara, un error de inicialización o una cámara que no responde muestran un aviso y mantienen disponible la captura manual del número impreso. Si el sistema ya no permite solicitar el permiso, se ofrece abrir sus ajustes. La lectura rechaza etiquetas ajenas a SALO y lotes distintos de la fila revisada. Cada lectura se procesa una sola vez hasta volver a escanear.

La cámara solo se monta cuando su pantalla está visible y la aplicación está en primer plano. El permiso se vuelve a consultar al regresar de los ajustes. Una respuesta de una revisión o de un montaje anterior no reemplaza el permiso vigente. Las áreas seguras y el desplazamiento se conservan en el lector y en su alternativa manual.

## Confirmación de la salida

El botón de confirmación se habilita al comprobar todos los lotes del plan, con cámara o manualmente. La lectura de una etiqueta no descuenta inventario. La confirmación muestra un aviso explícito y envía `POST /pedidos/:id/surtidos` con los lotes y cantidades que se revisaron.

El servicio vuelve a calcular FEFO y comparar la propuesta dentro de su transacción. Si cambió, la aplicación descarta las comprobaciones y exige actualizar el pedido. Actualizar la propuesta también elimina las verificaciones anteriores. Después de confirmar se consulta el estado y los movimientos registrados por el servicio; no se modifica el saldo localmente.

Las salidas no se reintentan automáticamente. Si la conexión se interrumpe durante la confirmación, se advierte que el resultado puede ser desconocido y se exige consultar el estado antes de realizar otra operación. El envío bloquea la navegación y los botones repetidos mientras está pendiente. El cierre o vencimiento de la sesión siguen retirando el acceso del personal.

## Estado de la aplicación

La aplicación incluye acceso del personal, consulta de pedidos, propuesta FEFO, comprobación de etiquetas mediante cámara o captura manual y confirmación del surtido. El recorrido de desarrollo se comprobó en un teléfono Android con las cuentas de administrador y almacenista; la cuenta cliente fue rechazada. Se verificaron la lectura de la etiqueta, la alternativa manual sin permiso y el surtido de 2 kg del lote #6. El pedido pasó a surtido en el portal y el saldo se reflejó en el panel. El APK 1.0.0 también se instaló en el teléfono y permitió consultar pedidos con Metro detenido, comprobar el lote #6 mediante la cámara y continuar mediante captura manual después de negar el permiso. Desde el APK se confirmó el pedido #7 y se registró la salida de 2 kg del lote #6. El documento de cierre y las evidencias forman parte de esta entrega. El [video del sistema completo](<../docs/evidencias/avance-05/Avance 5 - Recorrido final SALO.mp4>) tiene una duración de 7 minutos y 15 segundos. Muestra el pedido #9 por 10 kg con descuento, la lectura de QR, la captura manual sin permiso de cámara y el surtido distribuido entre los lotes #6 y #7, junto con el resultado en las webs y en MySQL.

## Compilación del instalable Android

La compilación local utiliza Android Studio con su JDK, Android SDK y las plataformas que requiere Expo SDK 58. El script `compilar-android.ps1` permite indicar las carpetas de Java y del SDK mediante `-JavaHome` y `-AndroidHome`. Si esos parámetros se omiten, utiliza `JAVA_HOME`, `ANDROID_HOME` o las ubicaciones habituales de Android Studio en Windows.

Desde esta carpeta, la secuencia de una instalación nueva es:

```powershell
npm ci
.\compilar-android.ps1
```

El script revisa TypeScript, genera el proyecto Android y ejecuta `assembleRelease`. El APK contiene JavaScript y bibliotecas nativas, por lo que no utiliza Expo Go ni requiere mantener Metro abierto. Las operaciones de negocio siguen necesitando conectividad con la API.

El resultado se copia a `Entregables-SALO/SALO-Almacen-1.1.0.apk`, fuera del repositorio, junto a la carpeta del proyecto. El parámetro `-Salida` permite elegir otra ubicación. La última salida del comando incluye su huella SHA-256.

La compilación de demostración utiliza la firma de desarrollo de la plantilla de Expo. Es instalable para la evaluación local; no constituye una publicación en Google Play. Una distribución de producción requiere una firma propia, resguardada fuera del repositorio. La carpeta generada `android`, los archivos de firma y los binarios compilados están excluidos de Git.

La compilación 1.0.0 terminó con BUILD SUCCESSFUL y produjo un APK de 85.95 MiB. Se verificaron la firma v2, el paquete `mx.itson.salo.almacen`, el permiso de cámara, la ausencia de permiso de micrófono y la inclusión del paquete JavaScript. El resultado técnico y su huella se conservan en `../docs/evidencias/avance-05/05-verificacion-apk.json`. La comprobación del APK en el teléfono físico es independiente de las pruebas previas en Expo Go. La actualización 1.1.0 compiló correctamente y conserva el mismo paquete y firma, con versionCode 2. Su verificación técnica está en `11-verificacion-apk-1.1.0.json`; la actualización se instaló en el teléfono Android y el descuento se comprobó en portal, panel y aplicación móvil.

Después de instalar el APK, la dirección del servicio se configura en la pantalla de acceso. La denegación del permiso de cámara se prueba en los permisos de SALO Almacén, independientemente de los permisos de Expo Go.

## Referencias

- [Variables de entorno de Expo](https://docs.expo.dev/guides/environment-variables/).
- [Configuración nativa con Expo](https://docs.expo.dev/versions/latest/sdk/build-properties/).
- [Áreas seguras en React Native](https://docs.expo.dev/develop/user-interface/safe-areas/).
- [Cámara y lectura de códigos QR](https://docs.expo.dev/versions/latest/sdk/camera/).
