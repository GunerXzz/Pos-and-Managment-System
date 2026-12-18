import {
  IsIn,
  IsObject,
  IsOptional,
  IsString,
  ValidateIf,
} from 'class-validator';
import {
  FeatureKey,
  PLATFORM_PLANS,
  PlatformPlan,
} from '../platform.types';

export class UpdatePlatformFeaturesDto {
  @IsOptional()
  @IsIn(PLATFORM_PLANS)
  plan?: PlatformPlan;

  @IsObject()
  features: Partial<Record<FeatureKey, boolean>>;
}

export class UpdatePlatformBrandingDto {
  @IsOptional()
  @ValidateIf((_, value) => value !== null && value !== undefined)
  @IsString()
  nameEn?: string | null;

  @IsOptional()
  @ValidateIf((_, value) => value !== null && value !== undefined)
  @IsString()
  nameKm?: string | null;

  @IsOptional()
  @ValidateIf((_, value) => value !== null && value !== undefined)
  @IsString()
  phone?: string | null;

  @IsOptional()
  @ValidateIf((_, value) => value !== null && value !== undefined)
  @IsString()
  addressKm?: string | null;

  @IsOptional()
  @ValidateIf((_, value) => value !== null && value !== undefined)
  @IsString()
  logo?: string | null;

  @IsOptional()
  @ValidateIf((_, value) => value !== null && value !== undefined)
  @IsString()
  primaryColor?: string | null;

  @IsOptional()
  @ValidateIf((_, value) => value !== null && value !== undefined)
  @IsString()
  accentColor?: string | null;
}
