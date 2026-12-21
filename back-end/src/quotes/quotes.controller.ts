import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import type { Request } from 'express';
import { SessionGuard } from '../common/guards/session.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { FeatureFlagGuard } from '../common/guards/feature-flag.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { RequireFeature } from '../common/decorators/require-feature.decorator';
import { QuotesService } from './quotes.service';
import { CreateQuoteDto, UpdateQuoteStatusDto } from './dto/quotes.dto';
import { User } from '../users/entities/user.entity';

@Controller('quotes')
@UseGuards(SessionGuard, RolesGuard, FeatureFlagGuard)
@RequireFeature('quotations')
export class QuotesController {
  constructor(private readonly quotesService: QuotesService) {}

  @Get()
  @Roles('ADMIN', 'CASHIER', 'AUDITOR')
  listQuotes() {
    return this.quotesService.listQuotes();
  }

  @Get(':id')
  @Roles('ADMIN', 'CASHIER', 'AUDITOR')
  getQuote(@Param('id', ParseIntPipe) id: number) {
    return this.quotesService.getQuote(id);
  }

  @Post()
  @Roles('ADMIN', 'CASHIER')
  createQuote(
    @Body() dto: CreateQuoteDto,
    @Req() req: Request & { user: User },
  ) {
    return this.quotesService.createQuote(dto, req.user);
  }

  @Patch(':id/status')
  @Roles('ADMIN', 'CASHIER')
  updateStatus(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateQuoteStatusDto,
    @Req() req: Request & { user: User },
  ) {
    return this.quotesService.updateStatus(id, dto, req.user);
  }

  @Delete(':id')
  @Roles('ADMIN', 'CASHIER')
  deleteQuote(
    @Param('id', ParseIntPipe) id: number,
    @Req() req: Request & { user: User },
  ) {
    return this.quotesService.deleteQuote(id, req.user);
  }
}
