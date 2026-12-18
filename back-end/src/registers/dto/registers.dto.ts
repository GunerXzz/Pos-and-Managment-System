import { IsNumber, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';
import { Type } from 'class-transformer';

export class OpenRegisterDto {
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  @Max(1000000)
  opening_usd: number;

  @Type(() => Number)
  @IsNumber()
  @Min(0)
  @Max(4000000000)
  opening_khr: number;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  opening_note?: string;
}

export class CloseRegisterDto {
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  @Max(1000000)
  counted_usd: number;

  @Type(() => Number)
  @IsNumber()
  @Min(0)
  @Max(4000000000)
  counted_khr: number;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  closing_note?: string;
}
