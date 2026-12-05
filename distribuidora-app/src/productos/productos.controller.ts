import type { Response } from 'express';
import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Put,
  Res,
} from '@nestjs/common';
import { EstadoProductoDto } from './dto/estado-producto.dto';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { ProductosService } from './productos.service';
import { CrearProductoDto } from './dto/crear-producto.dto';
import { Roles } from '../usuarios/roles.guard';
import { Publico } from '../usuarios/decoradores/publico.decorator';
import { IdPositivoPipe } from '../comun/pipes/id-positivo.pipe';

@ApiTags('Productos')
@Controller('productos')
export class ProductosController {
  constructor(private readonly productos: ProductosService) {}
  @Publico()
  @Get()
  @ApiOperation({ summary: 'Consultar el catálogo público' })
  listar() {
    return this.productos.listar();
  }
  @Publico()
  @Get('disponibles')
  @ApiOperation({ summary: 'Consultar productos que pueden pedirse' })
  listarDisponibles() {
    return this.productos.listarDisponibles();
  }

  @Publico()
  @Get(':id/disponibilidad')
  @ApiOperation({ summary: 'Consultar disponibilidad y frescura del producto' })
  disponibilidad(@Param('id', IdPositivoPipe) id: number) {
    return this.productos.disponibilidad(id);
  }

  @Publico()
  @Get(':id')
  @ApiOperation({ summary: 'Buscar un producto por identificador' })
  buscar(@Param('id', IdPositivoPipe) id: number) {
    return this.productos.buscar(id);
  }
  @Post()
  @ApiBearerAuth()
  @Roles('administrador')
  @ApiOperation({ summary: 'Registrar un producto' })
  async crear(
    @Body() datos: CrearProductoDto,
    @Res({ passthrough: true }) respuesta: Response,
  ) {
    const producto = await this.productos.crear(datos);
    respuesta.setHeader('Location', `/productos/${producto.id}`);
    return producto;
  }
  @Get(':id/lotes')
  @ApiBearerAuth()
  @Roles('administrador', 'almacenista')
  @ApiOperation({ summary: 'Consultar los lotes de un producto' })
  listarLotes(@Param('id', IdPositivoPipe) id: number) {
    return this.productos.listarLotes(id);
  }

  @Put(':id')
  @ApiBearerAuth()
  @Roles('administrador')
  @ApiOperation({
    summary: 'Editar los datos del producto conservando su historial',
  })
  actualizar(
    @Param('id', IdPositivoPipe) id: number,
    @Body() datos: CrearProductoDto,
  ) {
    return this.productos.actualizar(id, datos);
  }

  @Patch(':id/estado')
  @ApiBearerAuth()
  @Roles('administrador')
  @ApiOperation({ summary: 'Activar o desactivar la venta de un producto' })
  cambiarActivo(
    @Param('id', IdPositivoPipe) id: number,
    @Body() datos: EstadoProductoDto,
  ) {
    return this.productos.cambiarActivo(id, datos.activo);
  }
}
