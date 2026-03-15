import Dexie, { type Table } from 'dexie';
import type { Account, Transaction, TransactionName } from 'src/types/models';

export interface KeyValueEntry {
  key: string;
  value: unknown;
}

export class BalanceCloudDb extends Dexie {
  accounts!: Table<Account, string>;

  transactions!: Table<Transaction & { accountId: string }, string>;

  transactionNames!: Table<TransactionName, string>;

  keyValue!: Table<KeyValueEntry, string>;

  constructor() {
    super('balancecloud');
    this.version(1).stores({
      accounts: 'id, accountTypeId, name',
      transactions: 'id, accountId, transactionDate, type, cleared',
      transactionNames: 'id, userId, name'
    });
    this.version(2).stores({
      accounts: 'id, accountTypeId, name',
      transactions: 'id, accountId, transactionDate, type, cleared',
      transactionNames: 'id, userId, name',
      keyValue: 'key'
    });
  }
}

export const db = new BalanceCloudDb();
