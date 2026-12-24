import Dexie, { type Table } from 'dexie';
import type { Account, Transaction, TransactionName } from 'src/types/models';
import Storage from 'src/utils/storage';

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
  // The user signed in when the change was queued. Empty when no user could be known.
  ownerId?: string;
  // Set when the server refused the change for good. Such a change is kept until the user retries or deletes it.
  refused?: { status: number; at: number };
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
    this.version(4).stores({
      accounts: 'id, accountTypeId, name',
      transactions: 'id, accountId, transactionDate, type, cleared',
      transactionNames: 'id, userId, name',
      keyValue: 'key',
      pendingOps: 'id, method, createdAt, ownerId'
    }).upgrade((tx) => {
      // Queued changes from before owners were recorded were queued by the session stored now:
      // sign-out used to clear the queue, so any change left here belongs to that session.
      const ownerId = Storage.getJSON<{ id?: string } | null>('user')?.id;
      if (ownerId) {
        return tx.table('pendingOps').toCollection().modify({ ownerId });
      }
      return undefined;
    });
  }
}

export const db = new BalanceCloudDb();
