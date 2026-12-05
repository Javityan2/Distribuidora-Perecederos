import { ApiProperty } from '@nestjs/swagger';
import { IsBoolean } from 'class-validator';

export class EstadoProductoDto {
  @ApiProperty({ example: false })
  @IsBoolean()
  activo!: boolean;
}
