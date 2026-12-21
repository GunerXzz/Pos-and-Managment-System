import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsIn,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';
import type { QuoteStatus } from '../entities/quote.entity';

export class CreateQuoteItemDto {
  @IsOptional()
  @IsInt()
  product_id?: number;

  @IsOptional()
  @IsString()
  @MaxLength(64)
  product_code?: string;

  @IsOptional()
  @IsString()
  @MaxLength(255)
  name?: string;

  @IsOptional()
  @IsString()
  @MaxLength(32)
  unit?: string;

  @IsNumber()
  @Min(0.0001)
  quantity: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  price?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  discount?: number;

  @IsOptional()
  @IsIn(['percent', 'fixed'])
  discountType?: 'percent' | 'fixed';
}

export class CreateQuoteDto {
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => CreateQuoteItemDto)
  items: CreateQuoteItemDto[];

  @IsOptional()
  @IsString()
  @MaxLength(160)
  customer_name?: string;

  @IsOptional()
  @IsString()
  @MaxLength(64)
  customer_phone?: string;

  @IsOptional()
  @IsString()
  @MaxLength(255)
  customer_address?: string;

  @IsOptional()
  @IsString()
  @MaxLength(20)
  valid_until?: string;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  notes?: string;

  @IsOptional()
  @IsNumber()
  @Min(0)
  global_discount?: number;

  @IsOptional()
  @IsIn(['percent', 'fixed'])
  global_discount_type?: 'percent' | 'fixed';
}

export class UpdateQuoteStatusDto {
  @IsIn(['DRAFT', 'SENT', 'ACCEPTED', 'CONVERTED', 'CANCELLED'])
  status: QuoteStatus;

  @IsOptional()
  @IsInt()
  converted_sale_id?: number;
}
