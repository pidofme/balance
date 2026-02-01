import { Injectable, BadRequestException } from '@nestjs/common';
import { DataSource } from 'typeorm';
import Decimal from 'decimal.js';
import { Balance } from './entities/balance.entity';
import { Transaction } from './entities/transaction.entity';
import { IssueTransactionDto } from './dto/issue-transaction.dto';

@Injectable()
export class BalancesService {
  constructor(private dataSource: DataSource) { }

  async issueTransactions(dto: IssueTransactionDto): Promise<Transaction[]> {
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      const { transactions, checkBalance } = dto;

      // 对 userId 去重并排序
      const userIds = Array.from(
        new Set(transactions.map((t) => t.userId)),
      ).sort();

      // 批量插入不存在的余额记录，确保能获取到所有锁
      if (userIds.length > 0) {
        await queryRunner.manager
          .createQueryBuilder()
          .insert()
          .into(Balance)
          .values(userIds.map((userId) => ({ userId, amount: 0 })))
          .orIgnore()
          .execute();
      }

      // 一次性批量查询并加锁
      const balances = await queryRunner.manager
        .createQueryBuilder(Balance, 'balance')
        .setLock('pessimistic_write')
        .where('balance.userId IN (:...userIds)', { userIds })
        .orderBy('balance.userId', 'ASC')
        .getMany();

      if (balances.length !== userIds.length) {
        throw new Error(`获取余额记录失败`);
      }

      // 构建 Map 便于快速查找
      const balanceMap = new Map<string, Balance>(
        balances.map((b) => [b.userId, b]),
      );

      const createdTransactions: Transaction[] = [];

      // 按请求顺序处理交易
      for (const tx of transactions) {
        const balanceEntity = balanceMap.get(tx.userId)!;

        const currentAmount = new Decimal(balanceEntity.amount);
        const txAmount = new Decimal(tx.amount);
        const newAmount = currentAmount.plus(txAmount);

        if (checkBalance && newAmount.isNegative()) {
          throw new BadRequestException(`余额不足 userId: ${tx.userId}`);
        }

        balanceEntity.amount = newAmount.toNumber();

        const transaction = queryRunner.manager.create(Transaction, {
          userId: tx.userId,
          amount: txAmount.toNumber(),
          endingBalance: newAmount.toNumber(),
        });

        createdTransactions.push(transaction);
      }

      // 批量保存
      await Promise.all([
        queryRunner.manager.save(Balance, Array.from(balanceMap.values())),
        queryRunner.manager.save(Transaction, createdTransactions),
      ]);

      await queryRunner.commitTransaction();

      return createdTransactions;
    } catch (err) {
      await queryRunner.rollbackTransaction();
      throw err;
    } finally {
      await queryRunner.release();
    }
  }

  async getBalance(userId: string): Promise<Balance> {
    const balance = await this.dataSource.manager.findOne(Balance, {
      where: { userId },
    });

    if (!balance) {
      return { userId, amount: 0 } as Balance;
    }

    return balance;
  }
}
