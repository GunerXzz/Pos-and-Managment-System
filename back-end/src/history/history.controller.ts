import { Controller, Get, Query, Req, UseGuards } from '@nestjs/common';
import type { Request } from 'express';
import { SessionGuard } from '../common/guards/session.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { FeatureFlagGuard } from '../common/guards/feature-flag.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { RequireFeature } from '../common/decorators/require-feature.decorator';
import { HistoryService } from './history.service';
import { User } from '../users/entities/user.entity';

@Controller('history')
@UseGuards(SessionGuard, RolesGuard, FeatureFlagGuard)
@RequireFeature('universal_history')
export class HistoryController {
  constructor(private readonly historyService: HistoryService) {}

  @Get()
  @Roles('ADMIN', 'CASHIER', 'AUDITOR')
  getUniversalHistory(
    @Req() req: Request & { user: User },
    @Query('category') category?: string,
    @Query('search') search?: string,
    @Query('from') from?: string,
    @Query('to') to?: string,
    @Query('staff') staff?: string,
    @Query('limit') limit?: string,
  ) {
    return this.historyService.getUniversalHistory(req.user, {
      category,
      search,
      from,
      to,
      staff,
      limit: limit ? Number(limit) : undefined,
    });
  }
}
