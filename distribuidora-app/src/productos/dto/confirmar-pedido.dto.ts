import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsISO8601,
  Matches,
  ValidateNested,
} from 'class-validator';
import type { ConfirmacionPedido } from '../dominio/pedido-portal';
import { LineaSurtidoDto } from './linea-surtido.dto';

export class ConfirmarPedidoDto implements ConfirmacionPedido {
  @ApiProperty({ type: 'string', format: 'date' })
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  @IsISO8601({ strict: true })
  fechaEntrega!: string;

  @ApiProperty({ type: [LineaSurtidoDto] })
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(100)
  @ValidateNested({ each: true })
  @Type(() => LineaSurtidoDto)
  lineas!: LineaSurtidoDto[];
}
