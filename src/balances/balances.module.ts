import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BalancesService } from './balances.service';
import { BalancesController } from './balances.controller';
import { Balance } from './entities/balance.entity';
import { Transaction } from './entities/transaction.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Balance, Transaction])],
  controllers: [BalancesController],
  providers: [BalancesService],
})
export class BalancesModule {}