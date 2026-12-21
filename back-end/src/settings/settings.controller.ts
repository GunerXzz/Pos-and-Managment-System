import { Body, Controller, Get, Post, Put, Req, UseGuards } from '@nestjs/common';
import { SessionGuard } from '../common/guards/session.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { FIXED_EXCHANGE_RATE, SettingsService } from './settings.service';
import { UpdateExchangeRateDto } from './dto/exchange-rate.dto';
import type { Request } from 'express';
import { User } from '../users/entities/user.entity';

export { FIXED_EXCHANGE_RATE };

@Controller('settings')
@UseGuards(SessionGuard, RolesGuard)
export class SettingsController {
  constructor(private readonly settingsService: SettingsService) {}

  @Get('exchange-rate')
  @Roles('ADMIN', 'CASHIER', 'AUDITOR')
  async getExchangeRate() {
    return this.settingsService.getExchangeRate();
  }

  @Put('exchange-rate')
  @Roles('ADMIN')
  async updateExchangeRate(
    @Body() dto: UpdateExchangeRateDto,
    @Req() req: Request & { user: User },
  ) {
    return this.settingsService.updateExchangeRate(dto, req.user);
  }

  @Post('exchange-rate/sync-nbc')
  @Roles('ADMIN')
  async syncNbcRate(
    @Body() body: { activate?: boolean },
    @Req() req: Request & { user: User },
  ) {
    return this.settingsService.syncNbcRate(req.user, Boolean(body?.activate));
  }
}
