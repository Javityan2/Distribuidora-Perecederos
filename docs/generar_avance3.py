from pathlib import Path
from reportlab.lib import colors
from reportlab.lib.styles import getSampleStyleSheet
from reportlab.platypus import Image, PageBreak, Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle

DOCS = Path(__file__).resolve().parent
RAMA = 'https://github.com/Javityan2/Distribuidora-Perecederos/tree/feat-storefront'
VERDE = colors.HexColor('#255746')
FONDO = colors.HexColor('#edf3e9')
styles = getSampleStyleSheet()
styles['Normal'].fontSize = 10
styles['Normal'].leading = 14
styles['Normal'].spaceAfter = 8
styles['Heading1'].textColor = VERDE

def p(texto, estilo='Normal'):
    return Paragraph(texto, styles[estilo])

def portada(canvas, doc):
    imagenes = DOCS / 'imagenes'
    canvas.drawImage(str(imagenes / 'logo-itson.png'), 110, 690, 375, 132, mask='auto')
    for y, campo, dato in [
        (630, 'Alumno', 'Francisco Javier Sánchez López'),
        (578, 'ID', '00000164512'),
        (526, 'Asignación', 'Avance 03 - El Portal del Cliente'),
        (474, 'Proyecto', 'Distribuidora de productos perecederos'),
        (422, 'Fecha', '17/11/2026'),
        (370, 'Materia', 'Optativa II (Frontend web: Temas Emergentes)'),
        (318, 'Profesor', 'Carlos Alberto Ruiz Castrejón'),
    ]:
        canvas.setFont('Helvetica-Bold', 12)
        canvas.drawString(70, y, campo)
        canvas.setFont('Helvetica', 12)
        canvas.drawString(70, y - 17, dato)
    canvas.setFont('Helvetica', 10)
    canvas.setFillColor(VERDE)
    canvas.drawString(70, 250, RAMA)
    canvas.linkURL(RAMA, (70, 248, 70 + canvas.stringWidth(RAMA, 'Helvetica', 10), 263))
    canvas.drawImage(str(imagenes / 'potros-itson.png'), 18, 12, 112, 44, mask='auto')
    canvas.drawImage(str(imagenes / 'emblema-itson.png'), 520, 8, 60, 60, mask='auto')
    canvas.setFillColor(colors.black)
    canvas.drawCentredString(307, 26, 'INSTITUTO TECNOLÓGICO DE SONORA')

def pie(canvas, doc):
    canvas.setFont('Helvetica', 9)
    canvas.setFillColor(VERDE)
    canvas.drawString(48, 28, 'Distribuidora SALO | Avance 03')
    canvas.drawRightString(547, 28, str(doc.page - 1))

def tabla(filas, anchos):
    t = Table([[p(celda) for celda in fila] for fila in filas], colWidths=anchos, hAlign='LEFT')
    t.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, 0), FONDO),
        ('LINEBELOW', (0, 0), (-1, -1), 0.5, colors.HexColor('#dac9bf')),
        ('VALIGN', (0, 0), (-1, -1), 'TOP'),
        ('TOPPADDING', (0, 0), (-1, -1), 7),
    ]))
    return t

contenido = [
    Spacer(1, 700), PageBreak(),
    p('Mapa de pantallas', 'Heading1'),
    p('El portal de Distribuidora SALO permite consultar alimentos perecederos, preparar pedidos y revisar su seguimiento. El catálogo se organiza en Carnes y pescados, Lácteos y huevos, Frutas y verduras y Productos procesados y congelados. React se ejecuta por separado del servicio NestJS y utiliza su contrato HTTP.'),
    tabla([
        ['<b>Pantalla y ruta</b>', '<b>Navegación</b>'],
        ['Catálogo · /', 'Abre el detalle de un producto. La búsqueda y la categoría quedan en la dirección.'],
        ['Producto · /productos/:id', 'Agrega una cantidad al pedido y permite volver al catálogo.'],
        ['Mi pedido · /pedido', 'Muestra productos, cantidades, subtotales y resumen con fecha. Tras confirmar abre el pedido registrado.'],
        ['Inicio de sesión · /entrar', 'Regresa al destino solicitado cuando se autentica la cuenta.'],
        ['Registro · /registro', 'Envía al inicio de sesión y conserva el destino.'],
        ['Mi cuenta · /perfil', 'Muestra los datos del negocio asociado a la sesión.'],
        ['Historial · /pedidos', 'Lista los pedidos propios y enlaza a cada detalle.'],
        ['Detalle · /pedidos/:id', 'Muestra el seguimiento. Repetir lleva a Mi pedido con las cantidades del historial.'],
        ['Ruta desconocida', 'Muestra Página no encontrada y un enlace al catálogo.'],
    ], [185, 310]),
    p('El encabezado y el pie se comparten en todas las rutas. El servicio valida la sesión, el rol y la propiedad de los pedidos. Si devuelve 401 a una petición autenticada, se borra la credencial y se muestra un aviso.'),
    PageBreak(),
    p('Casos de uso del catálogo', 'Heading1'),
    tabla([
        ['<b>Caso oficial</b>', '<b>Pantalla y resultado</b>'],
        ['Explorar el catálogo con existencia real', 'Catálogo. Busca por nombre y filtra por las cuatro categorías. Las tarjetas muestran fotografía, presentación, precio y existencia vigente libre de reservas, por encima del mínimo.'],
        ['Ver el detalle de un producto', 'Producto. Presentación, unidad, precio, cantidad y fecha de frescura del primer lote disponible según FEFO.'],
        ['Armar el pedido', 'Producto y Mi pedido. Agrega, modifica o retira cantidades. Presenta subtotales y valida contra la existencia consultada.'],
        ['Confirmar el pedido', 'Mi pedido. Valida la fecha. El servidor vuelve a validar existencias, reserva el producto y devuelve un número de pedido recibido.'],
        ['Seguir su pedido', 'Detalle. Muestra la fecha solicitada y los estados recibido, surtido, en ruta y entregado.'],
        ['Consultar su historial y repetir un pedido', 'Historial y Detalle. Se muestran fecha, productos y total. Repetir carga un borrador que usa la disponibilidad y los precios vigentes.'],
        ['Registrarse e iniciar sesión', 'Registro e Inicio de sesión. El negocio crea su cuenta y los pedidos quedan asociados a su perfil.'],
    ], [192, 303]),
    p('Pedidos anteriores', 'Heading2'),
    p('Los pedidos creados antes de la confirmación del portal conservan fecha y estado. La repetición está disponible para pedidos con renglones guardados, porque los registros anteriores no contienen las cantidades solicitadas.'),
    p('Evidencia', 'Heading2'),
    p('Las cuatro capturas muestran la versión de Distribuidora SALO con el catálogo ampliado. Se tomaron en Brave, con el portal conectado al servicio NestJS y a MySQL. La carga se observó al limitar la red a 3G. La captura con información muestra productos, fotografías y existencias. El estado vacío corresponde a la búsqueda «platan», sin coincidencias. El error de conexión se obtuvo al detener NestJS y muestra la opción Reintentar.'),
]
for titulo, archivo in [
    ('Cargando', '01-cargando.png'),
    ('Con información', '02-con-informacion.png'),
    ('Lista vacía por búsqueda sin coincidencias', '03-vacio.png'),
    ('Error de conexión', '04-error.png'),
]:
    contenido.append(PageBreak())
    captura = Image(str(DOCS / 'evidencias' / 'avance-03' / archivo), 495, 600, kind='proportional')
    contenido.extend([p(titulo, 'Heading2'), captura])

SimpleDocTemplate(
    str(DOCS / 'entregas' / 'avance-03-portal-cliente.pdf'),
    pagesize=(595.28, 841.89), leftMargin=48, rightMargin=48,
    topMargin=48, bottomMargin=48, title='Avance 03 - Distribuidora de productos perecederos',
    author='Francisco Javier Sánchez López',
).build(contenido, onFirstPage=portada, onLaterPages=pie)
