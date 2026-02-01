import { Controller, Post, Body, Get, Param } from '@nestjs/common';
import { BalancesService } from './balances.service';
import { IssueTransactionDto } from './dto/issue-transaction.dto';
import { Balance } from './entities/balance.entity';
import { Transaction } from './entities/transaction.entity';

@Controller('balances')
export class BalancesController {
  constructor(private readonly balancesService: BalancesService) { }

  @Post('transactions')
  async issueTransactions(@Body() dto: IssueTransactionDto): Promise<Transaction[]> {
    return this.balancesService.issueTransactions(dto);
  }

  @Get(':userId')
  async getBalance(@Param('userId') userId: string): Promise<Balance> {
    return this.balancesService.getBalance(userId);
  }
}
