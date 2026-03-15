import Dexie, { type Table } from 'dexie';
import type { Account, Transaction, TransactionName } from 'src/types/models';

export class BalanceCloudDb extends Dexie {
  accounts!: Table<Account, string>;

  transactions!: Table<Transaction & { accountId: string }, string>;

  transactionNames!: Table<TransactionName, string>;

  constructor() {
    super('balancecloud');
    this.version(1).stores({
      accounts: 'id, accountTypeId, name',
      transactions: 'id, accountId, transactionDate, type, cleared',
      transactionNames: 'id, userId, name'
    });
  }
}

export const db = new BalanceCloudDb();
