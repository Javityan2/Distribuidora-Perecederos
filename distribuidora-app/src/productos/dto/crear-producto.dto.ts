import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsEnum,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Matches,
  Min,
  MinLength,
} from 'class-validator';
import { Transform } from 'class-transformer';

export class CrearProductoDto {
  @ApiProperty({ example: 'Carne de res' })
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  nombre!: string;
  @ApiProperty({ example: 'A granel' })
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @MinLength(1)
  @MaxLength(100)
  presentacion!: string;

  @ApiPropertyOptional({ example: 'Res' })
  @IsOptional()
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @MinLength(1)
  @MaxLength(80)
  categoria?: string;

  @ApiPropertyOptional({
    example: '/imagenes/productos/bistec-res.jpg',
    type: String,
    nullable: true,
  })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  @Matches(
    /^\/imagenes\/(?:[a-z0-9_-]+\/)*[a-z0-9_-]+\.(?:jpg|jpeg|png|webp)$/i,
  )
  imagen?: string | null;
  @ApiProperty({ enum: ['kg', 'pieza', 'caja'] })
  @IsEnum({ kg: 'kg', pieza: 'pieza', caja: 'caja' })
  unidadMedida!: 'kg' | 'pieza' | 'caja';
  @ApiProperty({ example: 180 })
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(9999999999.99)
  precioBase!: number;
  @ApiProperty({ example: 5 })
  @IsNumber({ maxDecimalPlaces: 3 })
  @Min(0)
  @Max(999999999.999)
  stockMinimo!: number;
}
