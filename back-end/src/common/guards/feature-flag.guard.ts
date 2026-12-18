import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { REQUIRE_FEATURE_KEY } from '../decorators/require-feature.decorator';
import { FeatureKey } from '../../platform/platform.types';
import { PlatformService } from '../../platform/platform.service';

@Injectable()
export class FeatureFlagGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly platformService: PlatformService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const requiredFeature = this.reflector.getAllAndOverride<FeatureKey>(
      REQUIRE_FEATURE_KEY,
      [context.getHandler(), context.getClass()],
    );
    if (!requiredFeature) {
      return true;
    }

    const enabled = await this.platformService.isFeatureEnabled(requiredFeature);
    if (!enabled) {
      throw new ForbiddenException({
        statusCode: 403,
        code: 'FEATURE_DISABLED',
        feature: requiredFeature,
        message: `Module "${requiredFeature}" is not enabled on your plan.`,
      });
    }

    return true;
  }
}
