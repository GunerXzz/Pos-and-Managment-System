import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Sale } from '../sales/entities/sale.entity';
import { Quote } from '../quotes/entities/quote.entity';
import { PosRegister } from '../registers/entities/pos-register.entity';
import { StockMovement } from '../adjustments/entities/stock-movement.entity';
import { ActivityLog } from '../audit/entities/activity-log.entity';
import { HistoryService } from './history.service';
import { HistoryController } from './history.controller';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Sale,
      Quote,
      PosRegister,
      StockMovement,
      ActivityLog,
    ]),
  ],
  controllers: [HistoryController],
  providers: [HistoryService],
  exports: [HistoryService],
})
export class HistoryModule {}
