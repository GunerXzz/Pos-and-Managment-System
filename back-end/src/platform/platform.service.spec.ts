import {
  BadRequestException,
  ExecutionContext,
  ForbiddenException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { PlatformService } from './platform.service';
import { PlatformSetting } from './entities/platform-setting.entity';
import {
  DEFAULT_BRANDING,
  DEFAULT_FEATURES,
  DEFAULT_PLAN,
  FEATURE_KEYS,
} from './platform.types';
import { FeatureFlagGuard } from '../common/guards/feature-flag.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { RoleCode } from '../common/decorators/roles.decorator';
import { User } from '../users/entities/user.entity';

function makeActor(role: RoleCode, id = 1, name = 'Test User'): User {
  return {
    id,
    name,
    group: { id: 1, code: role, name: role, description: '', status: 1 },
  } as unknown as User;
}

function makeExecutionContext(user?: User): ExecutionContext {
  const req = {
    user,
    method: 'PUT',
    path: '/api/v1/platform/features',
    requestId: 'req-123',
  };
  return {
    getHandler: () => (() => undefined),
    getClass: () => class DummyController {},
    switchToHttp: () => ({
      getRequest: () => req,
    }),
  } as unknown as ExecutionContext;
}

describe('PlatformService', () => {
  let row: PlatformSetting | null;
  let repo: any;
  let auditService: any;
  let service: PlatformService;

  beforeEach(() => {
    row = null;
    repo = {
      findOne: jest.fn(async () => row),
      create: jest.fn((data: Partial<PlatformSetting>) => ({ ...data })),
      save: jest.fn(async (entity: PlatformSetting) => {
        row = { ...entity };
        return row;
      }),
    };
    auditService = {
      log: jest.fn(async () => ({})),
    };
    service = new PlatformService(repo, auditService);
  });

  it('returns default config with all 8 features enabled and null branding when no DB row exists', async () => {
    const config = await service.getConfig();
    expect(config.plan).toBe(DEFAULT_PLAN);
    expect(Object.keys(config.features).sort()).toEqual([...FEATURE_KEYS].sort());
    expect(config.features).toEqual(DEFAULT_FEATURES);
    expect(config.branding).toEqual(DEFAULT_BRANDING);
  });

  it('updates features, clears cache, and writes an audit log', async () => {
    const owner = makeActor('PLATFORM_OWNER', 99, 'Owner');
    await service.getConfig(); // prime cache
    expect(repo.findOne).toHaveBeenCalledTimes(1);

    const updated = await service.updateFeatures(
      { plan: 'starter', features: { reports: false, tailoring: false } },
      owner,
    );

    expect(updated.plan).toBe('starter');
    expect(updated.features.reports).toBe(false);
    expect(updated.features.tailoring).toBe(false);
    expect(updated.features.adjustments).toBe(true);
    expect(auditService.log).toHaveBeenCalledWith(
      expect.objectContaining({
        actorId: 99,
        action: 'PLATFORM_FEATURES_UPDATED',
        entityType: 'platform_settings',
      }),
    );

    // Cache was cleared so subsequent read reflects disabled flag
    expect(await service.isFeatureEnabled('reports')).toBe(false);
    expect(await service.isFeatureEnabled('adjustments')).toBe(true);
  });

  it('rejects unknown feature keys and non-boolean feature values', async () => {
    const owner = makeActor('PLATFORM_OWNER');
    await expect(
      service.updateFeatures(
        { features: { unknown_module: false } as any },
        owner,
      ),
    ).rejects.toThrow(BadRequestException);

    await expect(
      service.updateFeatures({ features: { reports: 'yes' } as any }, owner),
    ).rejects.toThrow(BadRequestException);
  });

  it('validates branding hex colors and logo formats', async () => {
    const owner = makeActor('PLATFORM_OWNER');

    // Valid branding with relative logo and hex colors
    const updated = await service.updateBranding(
      {
        nameEn: 'Pidan Silk Boutique',
        nameKm: 'ពិដាន សូត្រខ្មែរ',
        phone: '+855 12 345 678',
        addressKm: 'Phnom Penh',
        logo: '/brands/pidan-logo.png',
        primaryColor: '#1E3A8A',
        accentColor: '#D97706',
      },
      owner,
    );
    expect(updated.branding.nameEn).toBe('Pidan Silk Boutique');
    expect(updated.branding.primaryColor).toBe('#1E3A8A');
    expect(updated.branding.accentColor).toBe('#D97706');
    expect(updated.branding.logo).toBe('/brands/pidan-logo.png');

    // Valid base64 PNG data URL
    const tinyPng =
      'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=';
    const withDataUrl = await service.updateBranding({ logo: tinyPng }, owner);
    expect(withDataUrl.branding.logo).toBe(tinyPng);

    // Resetting fields to null works
    const reset = await service.updateBranding(
      { primaryColor: null, logo: '' },
      owner,
    );
    expect(reset.branding.primaryColor).toBeNull();
    expect(reset.branding.logo).toBeNull();
    // Unmentioned fields are preserved
    expect(reset.branding.nameEn).toBe('Pidan Silk Boutique');

    // Invalid hex colors
    await expect(
      service.updateBranding({ primaryColor: '#FFF' }, owner),
    ).rejects.toThrow(BadRequestException);
    await expect(
      service.updateBranding({ accentColor: 'blue' }, owner),
    ).rejects.toThrow(BadRequestException);
    await expect(
      service.updateBranding({ primaryColor: '#GGGGGG' }, owner),
    ).rejects.toThrow(BadRequestException);

    // Invalid / unsafe logos
    await expect(
      service.updateBranding({ logo: 'javascript:alert(1)' }, owner),
    ).rejects.toThrow(BadRequestException);
    await expect(
      service.updateBranding({ logo: 'https://evil.example/logo.png' }, owner),
    ).rejects.toThrow(BadRequestException);
    await expect(
      service.updateBranding({ logo: '/../etc/passwd' }, owner),
    ).rejects.toThrow(BadRequestException);
    await expect(
      service.updateBranding(
        { logo: 'data:text/html;base64,PHNjcmlwdD4=' },
        owner,
      ),
    ).rejects.toThrow(BadRequestException);

    // Oversized base64 logo (> 1.5MB)
    const oversized = `data:image/png;base64,${'A'.repeat(2_200_000)}`;
    await expect(
      service.updateBranding({ logo: oversized }, owner),
    ).rejects.toThrow(BadRequestException);
  });
});

describe('FeatureFlagGuard', () => {
  it('allows requests when no @RequireFeature metadata is present', async () => {
    const reflector = {
      getAllAndOverride: jest.fn(() => undefined),
    } as unknown as Reflector;
    const platformService = {
      isFeatureEnabled: jest.fn(),
    } as unknown as PlatformService;

    const guard = new FeatureFlagGuard(reflector, platformService);
    await expect(guard.canActivate(makeExecutionContext())).resolves.toBe(true);
    expect(platformService.isFeatureEnabled).not.toHaveBeenCalled();
  });

  it('allows requests when feature is enabled and throws 403 FEATURE_DISABLED when disabled', async () => {
    const reflector = {
      getAllAndOverride: jest.fn(() => 'adjustments'),
    } as unknown as Reflector;
    const platformService = {
      isFeatureEnabled: jest.fn().mockResolvedValueOnce(true).mockResolvedValueOnce(false),
    } as unknown as PlatformService;

    const guard = new FeatureFlagGuard(reflector, platformService);
    await expect(guard.canActivate(makeExecutionContext())).resolves.toBe(true);

    try {
      await guard.canActivate(makeExecutionContext());
      fail('Expected ForbiddenException');
    } catch (err) {
      expect(err).toBeInstanceOf(ForbiddenException);
      expect((err as ForbiddenException).getResponse()).toEqual({
        statusCode: 403,
        code: 'FEATURE_DISABLED',
        feature: 'adjustments',
        message: 'Module "adjustments" is not enabled on your plan.',
      });
    }
  });
});

describe('RolesGuard PLATFORM_OWNER vs ADMIN access', () => {
  let auditService: any;

  beforeEach(() => {
    auditService = { log: jest.fn(async () => ({})) };
  });

  function createGuard(requiredRoles: RoleCode[]) {
    const reflector = {
      getAllAndOverride: jest.fn(() => requiredRoles),
    } as unknown as Reflector;
    return new RolesGuard(reflector, auditService);
  }

  it('allows PLATFORM_OWNER on PLATFORM_OWNER-only routes and on ADMIN routes', async () => {
    const owner = makeActor('PLATFORM_OWNER');
    const ownerOnlyGuard = createGuard(['PLATFORM_OWNER']);
    const adminGuard = createGuard(['ADMIN']);
    const adminCashierGuard = createGuard(['ADMIN', 'CASHIER']);

    await expect(
      ownerOnlyGuard.canActivate(makeExecutionContext(owner)),
    ).resolves.toBe(true);
    await expect(
      adminGuard.canActivate(makeExecutionContext(owner)),
    ).resolves.toBe(true);
    await expect(
      adminCashierGuard.canActivate(makeExecutionContext(owner)),
    ).resolves.toBe(true);
  });

  it('denies ADMIN, CASHIER, and AUDITOR on PLATFORM_OWNER-only routes', async () => {
    const ownerOnlyGuard = createGuard(['PLATFORM_OWNER']);

    for (const role of ['ADMIN', 'CASHIER', 'AUDITOR'] as RoleCode[]) {
      await expect(
        ownerOnlyGuard.canActivate(makeExecutionContext(makeActor(role))),
      ).rejects.toThrow(ForbiddenException);
    }
    expect(auditService.log).toHaveBeenCalledTimes(3);
  });
});
