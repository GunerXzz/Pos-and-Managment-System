import { IsIn, IsNumber, IsOptional, Max, Min } from 'class-validator';
import type { ExchangeRateMode } from '../entities/exchange-rate-setting.entity';

export class UpdateExchangeRateDto {
  @IsOptional()
  @IsIn(['manual', 'nbc'])
  mode?: ExchangeRateMode;

  @IsOptional()
  @IsNumber()
  @Min(3500)
  @Max(5000)
  exchange_rate?: number;

  @IsOptional()
  @IsNumber()
  @Min(3500)
  @Max(5000)
  manual_rate?: number;
}
