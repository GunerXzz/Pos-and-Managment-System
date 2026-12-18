import { Body, Controller, Get, Post, UseGuards } from '@nestjs/common';
import { RegistersService } from './registers.service';
import { CloseRegisterDto, OpenRegisterDto } from './dto/registers.dto';
import { SessionGuard } from '../common/guards/session.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { FeatureFlagGuard } from '../common/guards/feature-flag.guard';
import { RequireFeature } from '../common/decorators/require-feature.decorator';
import { User } from '../users/entities/user.entity';

@Controller('registers')
@UseGuards(SessionGuard, RolesGuard, FeatureFlagGuard)
@RequireFeature('pos_register')
export class RegistersController {
  constructor(private readonly registersService: RegistersService) {}

  @Get('current')
  @Roles('ADMIN', 'CASHIER', 'AUDITOR')
  getCurrent(@CurrentUser() user: User) {
    return this.registersService.getCurrentStatus(user);
  }

  @Get()
  @Roles('ADMIN', 'CASHIER', 'AUDITOR')
  listHistory(@CurrentUser() user: User) {
    return this.registersService.listHistory(user);
  }

  @Post('open')
  @Roles('ADMIN', 'CASHIER')
  openRegister(@Body() dto: OpenRegisterDto, @CurrentUser() user: User) {
    return this.registersService.openRegister(dto, user);
  }

  @Post('close')
  @Roles('ADMIN', 'CASHIER')
  closeRegister(@Body() dto: CloseRegisterDto, @CurrentUser() user: User) {
    return this.registersService.closeRegister(dto, user);
  }
}
