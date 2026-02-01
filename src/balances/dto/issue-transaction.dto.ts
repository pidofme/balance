export class TransactionDto {
  userId: string;
  amount: number;
}

export class IssueTransactionDto {
  transactions: TransactionDto[];
  checkBalance?: boolean;
}
