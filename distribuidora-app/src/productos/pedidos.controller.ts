import type { Response } from 'express';
import { Body, Controller, Get, Param, Patch, Post, Res } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { InventarioService } from './dominio/inventario.service';
import { PedidosService } from './pedidos.service';
import { ConfirmarPedidoDto } from './dto/confirmar-pedido.dto';
import { CambiarEstadoPedidoDto } from './dto/cambiar-estado-pedido.dto';
import { CrearPedidoDto } from './dto/crear-pedido.dto';
import { CrearSurtidoDto } from './dto/crear-surtido.dto';
import { ConfirmarSurtidoDto } from './dto/confirmar-surtido.dto';
import { Roles } from '../usuarios/roles.guard';
import { UsuarioActual } from '../usuarios/decoradores/usuario-actual.decorator';
import type { Usuario } from '../usuarios/dominio/entidades';
import { IdPositivoPipe } from '../comun/pipes/id-positivo.pipe';

@ApiTags('Pedidos')
@ApiBearerAuth()
@Controller('pedidos')
export class PedidosController {
  constructor(
    private readonly pedidos: PedidosService,
    private readonly inventario: InventarioService,
  ) {}
  @Get()
  @ApiOperation({ summary: 'Consultar pedidos visibles para el usuario' })
  listar(@UsuarioActual() usuario: Usuario) {
    return this.pedidos.listar(usuario);
  }
  @Post()
  @ApiOperation({ summary: 'Crear un pedido recibido' })
  async crear(
    @Body() datos: CrearPedidoDto,
    @UsuarioActual() usuario: Usuario,
    @Res({ passthrough: true }) respuesta: Response,
  ) {
    const pedido = await this.pedidos.crear(datos, usuario);
    respuesta.setHeader('Location', `/pedidos/${pedido.id}`);
    return pedido;
  }
  @Post('confirmacion')
  @Roles('cliente')
  @ApiOperation({
    summary: 'Confirmar el pedido del cliente y reservar existencia',
  })
  async confirmar(
    @Body() datos: ConfirmarPedidoDto,
    @UsuarioActual() usuario: Usuario,
    @Res({ passthrough: true }) respuesta: Response,
  ) {
    const pedido = await this.pedidos.confirmar(datos, usuario);
    respuesta.setHeader('Location', `/pedidos/${pedido.id}`);
    return pedido;
  }

  @Get(':id')
  @ApiOperation({ summary: 'Consultar un pedido y comprobar su propietario' })
  buscar(
    @Param('id', IdPositivoPipe) id: number,
    @UsuarioActual() usuario: Usuario,
  ) {
    return this.pedidos.buscar(id, usuario);
  }
  @Patch(':id/estado')
  @Roles('administrador')
  @ApiOperation({ summary: 'Avanzar el estado de reparto' })
  cambiarEstado(
    @Param('id', IdPositivoPipe) id: number,
    @Body() datos: CambiarEstadoPedidoDto,
  ) {
    return this.inventario.cambiarEstadoPedido(id, datos.estado);
  }

  @Post(':id/surtidos')
  @Roles('administrador', 'almacenista')
  @ApiOperation({ summary: 'Surtir el pedido mediante rotación FEFO' })
  surtir(
    @Param('id', IdPositivoPipe) id: number,
    @Body() datos: ConfirmarSurtidoDto,
  ) {
    return this.inventario.surtirPedido(id, datos.lineas, datos.prevision);
  }

  @Get(':id/surtidos')
  @Roles('administrador', 'almacenista')
  @ApiOperation({
    summary: 'Consultar las cantidades y lotes utilizados en el surtido',
  })
  surtidos(
    @Param('id', IdPositivoPipe) id: number,
    @UsuarioActual() usuario: Usuario,
  ) {
    return this.pedidos.consultarSurtidos(id, usuario);
  }

  @Post(':id/prevision-surtido')
  @Roles('administrador', 'almacenista')
  @ApiOperation({
    summary: 'Previsualizar el surtido FEFO sin modificar existencias',
  })
  previsualizar(
    @Param('id', IdPositivoPipe) id: number,
    @Body() datos: CrearSurtidoDto,
  ) {
    return this.inventario.previsualizarSurtido(id, datos.lineas);
  }
}
