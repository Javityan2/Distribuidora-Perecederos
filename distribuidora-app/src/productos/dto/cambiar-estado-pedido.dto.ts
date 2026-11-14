import { ApiProperty } from '@nestjs/swagger';
import { IsIn } from 'class-validator';

export class CambiarEstadoPedidoDto {
  @ApiProperty({ enum: ['en ruta', 'entregado'] })
  @IsIn(['en ruta', 'entregado'])
  estado!: 'en ruta' | 'entregado';
}
