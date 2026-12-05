import { Controller, Get, Param } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Roles } from '../usuarios/roles.guard';
import { IdPositivoPipe } from '../comun/pipes/id-positivo.pipe';
import { ProductosService } from './productos.service';
import { TableroService } from './tablero.service';
import { UsuariosService } from '../usuarios/usuarios.service';

@ApiTags('Administración')
@ApiBearerAuth()
@Roles('administrador', 'almacenista')
@Controller('administracion')
export class AdministracionController {
  constructor(
    private readonly productos: ProductosService,
    private readonly tablero: TableroService,
    private readonly usuarios: UsuariosService,
  ) {}

  @Get('productos')
  @ApiOperation({
    summary: 'Consultar productos activos e inactivos para el personal',
  })
  listarProductos() {
    return this.productos.listarAdministrativos();
  }

  @Get('productos/:id')
  @ApiOperation({
    summary: 'Consultar un producto administrativo, incluso desactivado',
  })
  producto(@Param('id', IdPositivoPipe) id: number) {
    return this.productos.buscarAdministrativo(id);
  }

  @Get('tablero')
  @ApiOperation({
    summary:
      'Consultar existencias, caducidades, mermas, pedidos y ventas reales',
  })
  resumen() {
    return this.tablero.consultar();
  }

  @Get('lotes')
  @ApiOperation({
    summary: 'Consultar el almacén completo ordenado por caducidad',
  })
  lotes() {
    return this.tablero.listarLotes();
  }

  @Get('lotes/:id')
  @ApiOperation({ summary: 'Consultar el detalle de un lote' })
  lote(@Param('id', IdPositivoPipe) id: number) {
    return this.tablero.buscarLote(id);
  }

  @Get('clientes')
  @ApiOperation({
    summary: 'Consultar los clientes para identificar y filtrar pedidos',
  })
  async clientes() {
    return (await this.usuarios.listar())
      .filter((u) => u.rol === 'cliente')
      .map(({ id, nombre, correo, activo }) => ({
        id,
        nombre,
        correo,
        activo,
      }));
  }
}
