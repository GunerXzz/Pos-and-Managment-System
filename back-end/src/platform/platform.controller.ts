import { Body, Controller, Get, Put, UseGuards } from '@nestjs/common';
import { PlatformService } from './platform.service';
import {
  UpdatePlatformBrandingDto,
  UpdatePlatformFeaturesDto,
} from './dto/platform.dto';
import { SessionGuard } from '../common/guards/session.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { User } from '../users/entities/user.entity';

@Controller('platform')
export class PlatformController {
  constructor(private readonly platformService: PlatformService) {}

  @Get('config')
  getConfig() {
    return this.platformService.getConfig();
  }

  @Put('features')
  @UseGuards(SessionGuard, RolesGuard)
  @Roles('PLATFORM_OWNER')
  updateFeatures(
    @Body() dto: UpdatePlatformFeaturesDto,
    @CurrentUser() actor: User,
  ) {
    return this.platformService.updateFeatures(dto, actor);
  }

  @Put('branding')
  @UseGuards(SessionGuard, RolesGuard)
  @Roles('PLATFORM_OWNER')
  updateBranding(
    @Body() dto: UpdatePlatformBrandingDto,
    @CurrentUser() actor: User,
  ) {
    return this.platformService.updateBranding(dto, actor);
  }
}
