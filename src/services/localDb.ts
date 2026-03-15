import Dexie, { type Table } from 'dexie';
import type { Account, Transaction, TransactionName } from 'src/types/models';

export interface KeyValueEntry {
  key: string;
  value: unknown;
}

export interface PendingOperation {
  id: string;
  method: 'POST' | 'PUT' | 'DELETE';
  url: string;
  body?: unknown;
  createdAt: number;
}

export class BalanceCloudDb extends Dexie {
  accounts!: Table<Account, string>;

  transactions!: Table<Transaction & { accountId: string }, string>;

  transactionNames!: Table<TransactionName, string>;

  keyValue!: Table<KeyValueEntry, string>;

  pendingOps!: Table<PendingOperation, string>;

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
    this.version(3).stores({
      accounts: 'id, accountTypeId, name',
      transactions: 'id, accountId, transactionDate, type, cleared',
      transactionNames: 'id, userId, name',
      keyValue: 'key',
      pendingOps: 'id, method, createdAt'
    });
  }
}

export const db = new BalanceCloudDb();
