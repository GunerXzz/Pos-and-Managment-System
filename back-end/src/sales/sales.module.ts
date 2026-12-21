import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Sale } from './entities/sale.entity';
import { SaleLine } from './entities/sale-line.entity';
import { SaleReturn } from './entities/sale-return.entity';
import { SaleReturnLine } from './entities/sale-return-line.entity';
import { RefundRequest } from './entities/refund-request.entity';
import { SalesService } from './sales.service';
import { SalesController } from './sales.controller';
import { RegistersModule } from '../registers/registers.module';
import { SettingsModule } from '../settings/settings.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Sale, SaleLine, SaleReturn, SaleReturnLine, RefundRequest]),
    RegistersModule,
    SettingsModule,
  ],
  controllers: [SalesController],
  providers: [SalesService],
  exports: [SalesService, TypeOrmModule],
})
export class SalesModule {}
