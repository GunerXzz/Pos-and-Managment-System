import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PosRegister } from './entities/pos-register.entity';
import { Sale } from '../sales/entities/sale.entity';
import { SaleReturn } from '../sales/entities/sale-return.entity';
import { RegistersService } from './registers.service';
import { RegistersController } from './registers.controller';

@Module({
  imports: [TypeOrmModule.forFeature([PosRegister, Sale, SaleReturn])],
  controllers: [RegistersController],
  providers: [RegistersService],
  exports: [RegistersService],
})
export class RegistersModule {}
