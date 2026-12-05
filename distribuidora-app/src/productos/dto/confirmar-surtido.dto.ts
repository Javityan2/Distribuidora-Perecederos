import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsInt,
  IsNumber,
  IsOptional,
  Max,
  Min,
  ValidateNested,
} from 'class-validator';
import { CrearSurtidoDto } from './crear-surtido.dto';

class LotePrevistoDto {
  @ApiProperty()
  @IsInt()
  @Min(1)
  @Max(4294967295)
  loteId!: number;

  @ApiProperty()
  @IsNumber({ maxDecimalPlaces: 3 })
  @Min(0.001)
  @Max(999999999.999)
  cantidad!: number;
}

class ProductoPrevistoDto {
  @ApiProperty()
  @IsInt()
  @Min(1)
  @Max(4294967295)
  productoId!: number;

  @ApiProperty({ type: [LotePrevistoDto] })
  @IsArray()
  @ArrayMaxSize(1000)
  @ValidateNested({ each: true })
  @Type(() => LotePrevistoDto)
  lotes!: LotePrevistoDto[];
}

export class ConfirmarSurtidoDto extends CrearSurtidoDto {
  @ApiPropertyOptional({
    type: [ProductoPrevistoDto],
    description:
      'Plan mostrado al operador. Si cambió, se rechaza la confirmación para revisarlo de nuevo.',
  })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(100)
  @ValidateNested({ each: true })
  @Type(() => ProductoPrevistoDto)
  prevision?: ProductoPrevistoDto[];
}
