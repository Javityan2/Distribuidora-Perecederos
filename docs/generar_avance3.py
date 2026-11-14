from pathlib import Path
from reportlab.lib import colors
from reportlab.lib.styles import getSampleStyleSheet
from reportlab.platypus import Image, PageBreak, Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle

DOCS = Path(__file__).resolve().parent
RAMA = 'https://github.com/Javityan2/Distribuidora-Perecederos/tree/feat-storefront'
VINO = colors.HexColor('#742b35')
FONDO = colors.HexColor('#f7ede7')
styles = getSampleStyleSheet()
styles['Normal'].fontSize = 10
styles['Normal'].leading = 14
styles['Normal'].spaceAfter = 8
styles['Heading1'].textColor = VINO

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
        (422, 'Fecha', '14/11/2026'),
        (370, 'Materia', 'Optativa II (Frontend web: Temas Emergentes)'),
        (318, 'Profesor', 'Carlos Alberto Ruiz Castrejón'),
    ]:
        canvas.setFont('Helvetica-Bold', 12)
        canvas.drawString(70, y, campo)
        canvas.setFont('Helvetica', 12)
        canvas.drawString(70, y - 17, dato)
    canvas.setFont('Helvetica', 10)
    canvas.setFillColor(VINO)
    canvas.drawString(70, 250, RAMA)
    canvas.linkURL(RAMA, (70, 248, 70 + canvas.stringWidth(RAMA, 'Helvetica', 10), 263))
    canvas.drawImage(str(imagenes / 'potros-itson.png'), 18, 12, 112, 44, mask='auto')
    canvas.drawImage(str(imagenes / 'emblema-itson.png'), 520, 8, 60, 60, mask='auto')
    canvas.setFillColor(colors.black)
    canvas.drawCentredString(307, 26, 'INSTITUTO TECNOLÓGICO DE SONORA')

def pie(canvas, doc):
    canvas.setFont('Helvetica', 9)
    canvas.setFillColor(VINO)
    canvas.drawString(48, 28, 'Distribuidora de perecederos | Avance 03')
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
    p('El portal permite a los restaurantes consultar la existencia de carnes, preparar un pedido y revisar su seguimiento. React se ejecuta por separado del servicio NestJS y utiliza su contrato HTTP.'),
    tabla([
        ['<b>Pantalla y ruta</b>', '<b>Navegación</b>'],
        ['Catálogo · /', 'Abre el detalle de un producto. La búsqueda y la categoría quedan en la dirección.'],
        ['Producto · /productos/:id', 'Agrega una cantidad al pedido y permite volver al catálogo.'],
        ['Mi pedido · /pedido', 'Muestra cantidades, subtotales y fecha. Tras confirmar abre el pedido registrado.'],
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
        ['Explorar el catálogo con existencia real', 'Catálogo. Busca por nombre y filtra por categoría. Muestra productos con existencia vigente por encima del mínimo y libre de reservas.'],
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
    p('Las siguientes páginas muestran los cuatro estados del catálogo en Edge. Se controlaron las respuestas HTTP para reproducir la espera, los resultados, la lista vacía y una conexión rechazada. La integración del servicio con MySQL se verificó por separado.'),
]
for titulo, archivo in [
    ('Cargando', '01-cargando.png'),
    ('Con información', '02-con-informacion.png'),
    ('Catálogo vacío', '03-vacio.png'),
    ('Error de conexión', '04-error.png'),
]:
    if titulo in ('Cargando', 'Catálogo vacío'):
        contenido.append(PageBreak())
    contenido.extend([p(titulo, 'Heading2'), Image(str(DOCS / 'evidencias' / 'avance-03' / archivo), 475, 330)])

SimpleDocTemplate(
    str(DOCS / 'entregas' / 'avance-03-portal-cliente.pdf'),
    pagesize=(595.28, 841.89), leftMargin=48, rightMargin=48,
    topMargin=48, bottomMargin=48, title='Avance 03 - El Portal del Cliente',
    author='Francisco Javier Sánchez López',
).build(contenido, onFirstPage=portada, onLaterPages=pie)
