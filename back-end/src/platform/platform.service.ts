import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { PlatformSetting } from './entities/platform-setting.entity';
import {
  BrandingConfig,
  DEFAULT_BRANDING,
  DEFAULT_FEATURES,
  DEFAULT_PLAN,
  FEATURE_KEYS,
  FeatureKey,
  PLATFORM_PLANS,
  PlatformConfigResponse,
  PlatformPlan,
} from './platform.types';
import {
  UpdatePlatformBrandingDto,
  UpdatePlatformFeaturesDto,
} from './dto/platform.dto';
import { AuditService } from '../audit/audit.service';
import { User } from '../users/entities/user.entity';

const SINGLETON_ID = 1;
const CACHE_TTL_MS = 30_000;
const HEX_COLOR_REGEX = /^#[0-9A-Fa-f]{6}$/;
const RELATIVE_LOGO_PATH_REGEX = /^\/[A-Za-z0-9._\-\/]+$/;
const DATA_URL_LOGO_REGEX =
  /^data:image\/(png|jpeg|webp|svg\+xml);base64,([A-Za-z0-9+/=\s]+)$/;
const MAX_LOGO_BYTES = 1.5 * 1024 * 1024; // 1.5 MB

const FEATURE_KEY_SET = new Set<string>(FEATURE_KEYS);

@Injectable()
export class PlatformService {
  private cachedConfig: PlatformConfigResponse | null = null;
  private cacheExpiresAt = 0;

  constructor(
    @InjectRepository(PlatformSetting)
    private readonly repo: Repository<PlatformSetting>,
    private readonly auditService: AuditService,
  ) {}

  clearCache(): void {
    this.cachedConfig = null;
    this.cacheExpiresAt = 0;
  }

  private normalizeConfig(row?: PlatformSetting | null): PlatformConfigResponse {
    const plan: PlatformPlan =
      row && PLATFORM_PLANS.includes(row.plan) ? row.plan : DEFAULT_PLAN;

    const features: Record<FeatureKey, boolean> = { ...DEFAULT_FEATURES };
    if (row?.features && typeof row.features === 'object') {
      for (const key of FEATURE_KEYS) {
        if (typeof row.features[key] === 'boolean') {
          features[key] = row.features[key];
        }
      }
    }

    const branding: BrandingConfig = { ...DEFAULT_BRANDING };
    if (row?.branding && typeof row.branding === 'object') {
      branding.nameEn =
        typeof row.branding.nameEn === 'string' ? row.branding.nameEn : null;
      branding.nameKm =
        typeof row.branding.nameKm === 'string' ? row.branding.nameKm : null;
      branding.phone =
        typeof row.branding.phone === 'string' ? row.branding.phone : null;
      branding.addressKm =
        typeof row.branding.addressKm === 'string'
          ? row.branding.addressKm
          : null;
      branding.logo =
        typeof row.branding.logo === 'string' ? row.branding.logo : null;
      branding.primaryColor =
        typeof row.branding.primaryColor === 'string'
          ? row.branding.primaryColor
          : null;
      branding.accentColor =
        typeof row.branding.accentColor === 'string'
          ? row.branding.accentColor
          : null;
    }

    return { plan, features, branding };
  }

  private async ensureRow(): Promise<PlatformSetting> {
    let row = await this.repo.findOne({ where: { id: SINGLETON_ID } });
    if (!row) {
      row = this.repo.create({
        id: SINGLETON_ID,
        plan: DEFAULT_PLAN,
        features: { ...DEFAULT_FEATURES },
        branding: { ...DEFAULT_BRANDING },
        updatedBy: null,
      });
      row = await this.repo.save(row);
    }
    return row;
  }

  async getConfig(): Promise<PlatformConfigResponse> {
    const now = Date.now();
    if (this.cachedConfig && now < this.cacheExpiresAt) {
      return {
        plan: this.cachedConfig.plan,
        features: { ...this.cachedConfig.features },
        branding: { ...this.cachedConfig.branding },
      };
    }

    const row = await this.repo.findOne({ where: { id: SINGLETON_ID } });
    const config = this.normalizeConfig(row);
    this.cachedConfig = config;
    this.cacheExpiresAt = now + CACHE_TTL_MS;
    return {
      plan: config.plan,
      features: { ...config.features },
      branding: { ...config.branding },
    };
  }

  async isFeatureEnabled(key: FeatureKey): Promise<boolean> {
    const config = await this.getConfig();
    return config.features[key] !== false;
  }

  async updateFeatures(
    dto: UpdatePlatformFeaturesDto,
    actor: User,
  ): Promise<PlatformConfigResponse> {
    if (!dto.features || typeof dto.features !== 'object' || Array.isArray(dto.features)) {
      throw new BadRequestException('features must be an object of feature flags');
    }

    const entries = Object.entries(dto.features);
    for (const [key, value] of entries) {
      if (!FEATURE_KEY_SET.has(key)) {
        throw new BadRequestException(`Unknown feature key: "${key}"`);
      }
      if (typeof value !== 'boolean') {
        throw new BadRequestException(
          `Feature flag "${key}" must be a boolean value`,
        );
      }
    }

    if (dto.plan !== undefined && !PLATFORM_PLANS.includes(dto.plan)) {
      throw new BadRequestException(`Invalid plan: "${dto.plan}"`);
    }

    const row = await this.ensureRow();
    const current = this.normalizeConfig(row);

    const nextFeatures: Record<FeatureKey, boolean> = {
      ...current.features,
      ...(dto.features as Partial<Record<FeatureKey, boolean>>),
    };
    const nextPlan: PlatformPlan = dto.plan ?? current.plan;

    row.plan = nextPlan;
    row.features = nextFeatures;
    row.updatedBy = actor.id;
    const saved = await this.repo.save(row);

    this.clearCache();

    await this.auditService.log({
      actorId: actor.id,
      userName: actor.name,
      actorRole: actor.group?.code ?? 'PLATFORM_OWNER',
      action: 'PLATFORM_FEATURES_UPDATED',
      entityType: 'platform_settings',
      entityId: String(SINGLETON_ID),
      description: `Updated platform plan (${nextPlan}) and module feature flags`,
      metadata: {
        plan: nextPlan,
        features: nextFeatures,
      },
    });

    return this.normalizeConfig(saved);
  }

  private normalizeNullableText(
    value: string | null | undefined,
    fieldName: string,
    maxLength: number,
  ): string | null | undefined {
    if (value === undefined) return undefined;
    if (value === null) return null;
    const trimmed = value.trim();
    if (!trimmed) return null;
    if (trimmed.length > maxLength) {
      throw new BadRequestException(
        `${fieldName} cannot exceed ${maxLength} characters`,
      );
    }
    return trimmed;
  }

  private validateHexColor(
    value: string | null | undefined,
    fieldName: string,
  ): string | null | undefined {
    if (value === undefined) return undefined;
    if (value === null) return null;
    const trimmed = value.trim();
    if (!trimmed) return null;
    if (!HEX_COLOR_REGEX.test(trimmed)) {
      throw new BadRequestException(
        `${fieldName} must be a valid hex color in #RRGGBB format`,
      );
    }
    return trimmed;
  }

  private validateLogo(
    value: string | null | undefined,
  ): string | null | undefined {
    if (value === undefined) return undefined;
    if (value === null) return null;
    const trimmed = value.trim();
    if (!trimmed) return null;

    if (trimmed.startsWith('/')) {
      if (trimmed.includes('..') || !RELATIVE_LOGO_PATH_REGEX.test(trimmed)) {
        throw new BadRequestException(
          'logo relative path must start with "/" and contain only safe path characters',
        );
      }
      if (trimmed.length > 512) {
        throw new BadRequestException('logo path is too long');
      }
      return trimmed;
    }

    const match = DATA_URL_LOGO_REGEX.exec(trimmed);
    if (!match) {
      throw new BadRequestException(
        'logo must be a relative path (/brands/...) or a base64 image data URL (png, jpeg, webp, svg+xml)',
      );
    }

    const base64Payload = match[2].replace(/\s+/g, '');
    const decodedBytes = Math.floor((base64Payload.length * 3) / 4);
    if (decodedBytes > MAX_LOGO_BYTES) {
      throw new BadRequestException('logo image size cannot exceed 1.5 MB');
    }

    return trimmed;
  }

  async updateBranding(
    dto: UpdatePlatformBrandingDto,
    actor: User,
  ): Promise<PlatformConfigResponse> {
    const nameEn = this.normalizeNullableText(dto.nameEn, 'nameEn', 200);
    const nameKm = this.normalizeNullableText(dto.nameKm, 'nameKm', 200);
    const phone = this.normalizeNullableText(dto.phone, 'phone', 100);
    const addressKm = this.normalizeNullableText(
      dto.addressKm,
      'addressKm',
      500,
    );
    const logo = this.validateLogo(dto.logo);
    const primaryColor = this.validateHexColor(dto.primaryColor, 'primaryColor');
    const accentColor = this.validateHexColor(dto.accentColor, 'accentColor');

    const row = await this.ensureRow();
    const current = this.normalizeConfig(row);

    const nextBranding: BrandingConfig = {
      nameEn: nameEn !== undefined ? nameEn : current.branding.nameEn,
      nameKm: nameKm !== undefined ? nameKm : current.branding.nameKm,
      phone: phone !== undefined ? phone : current.branding.phone,
      addressKm:
        addressKm !== undefined ? addressKm : current.branding.addressKm,
      logo: logo !== undefined ? logo : current.branding.logo,
      primaryColor:
        primaryColor !== undefined ? primaryColor : current.branding.primaryColor,
      accentColor:
        accentColor !== undefined ? accentColor : current.branding.accentColor,
    };

    row.branding = nextBranding;
    row.updatedBy = actor.id;
    const saved = await this.repo.save(row);

    this.clearCache();

    const updatedFields = Object.entries({
      nameEn,
      nameKm,
      phone,
      addressKm,
      logo: logo !== undefined ? (logo ? '[set]' : null) : undefined,
      primaryColor,
      accentColor,
    })
      .filter(([, v]) => v !== undefined)
      .map(([k]) => k);

    await this.auditService.log({
      actorId: actor.id,
      userName: actor.name,
      actorRole: actor.group?.code ?? 'PLATFORM_OWNER',
      action: 'PLATFORM_BRANDING_UPDATED',
      entityType: 'platform_settings',
      entityId: String(SINGLETON_ID),
      description: `Updated store branding (${updatedFields.join(', ') || 'no changes'})`,
      metadata: {
        updated_fields: updatedFields,
        primaryColor: nextBranding.primaryColor,
        accentColor: nextBranding.accentColor,
        hasLogo: Boolean(nextBranding.logo),
      },
    });

    return this.normalizeConfig(saved);
  }
}
