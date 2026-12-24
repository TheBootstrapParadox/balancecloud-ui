import { describe, it, expect, beforeEach } from 'vitest';
import 'fake-indexeddb/auto';
import Dexie from 'dexie';
import { BalanceCloudDb } from 'src/services/localDb';
import Storage from 'src/utils/storage';
import type { Account, Transaction } from 'src/types/models';
import { TransactionType } from 'src/types/models';

describe('BalanceCloudDb upgrade of queued changes', () => {
  // Builds the version 3 database that releases before this change left behind.
  async function writeVersion3(rows: object[]) {
    const old = new Dexie('balancecloud');
    old.version(3).stores({
      accounts: 'id, accountTypeId, name',
      transactions: 'id, accountId, transactionDate, type, cleared',
      transactionNames: 'id, userId, name',
      keyValue: 'key',
      pendingOps: 'id, method, createdAt'
    });
    await old.open();
    await old.table('pendingOps').bulkAdd(rows);
    old.close();
  }

  beforeEach(async () => {
    window.localStorage.clear();
    await Dexie.delete('balancecloud');
  });

  it('attributes existing queued changes to the stored user', async () => {
    await writeVersion3([{ id: 'p1', method: 'DELETE', url: '/transactions/x', createdAt: 1 }]);
    Storage.setJSON('user', { id: 'u1' });

    const upgraded = new BalanceCloudDb();
    await upgraded.open();
    const op = await upgraded.pendingOps.get('p1');
    expect(op?.ownerId).toBe('u1');
    upgraded.close();
  });

  it('leaves existing queued changes unowned when no user is stored', async () => {
    await writeVersion3([{ id: 'p1', method: 'DELETE', url: '/transactions/x', createdAt: 1 }]);

    const upgraded = new BalanceCloudDb();
    await upgraded.open();
    const op = await upgraded.pendingOps.get('p1');
    expect(op).toBeDefined();
    expect(op?.ownerId).toBeUndefined();
    expect(await upgraded.pendingOps.where('ownerId').equals('u1').count()).toBe(0);
    upgraded.close();
  });
});

describe('BalanceCloudDb', () => {
  let testDb: BalanceCloudDb;

  beforeEach(async () => {
    testDb = new BalanceCloudDb();
    await testDb.open();
    await testDb.accounts.clear();
    await testDb.transactions.clear();
    await testDb.transactionNames.clear();
  });

  it('should open the database', () => {
    expect(testDb.isOpen()).toBe(true);
  });

  it('should store and retrieve accounts', async () => {
    const account: Account = {
      id: 'acc-1',
      accountTypeId: 1,
      name: 'Checking'
    };

    await testDb.accounts.put(account);
    const stored = await testDb.accounts.get('acc-1');

    expect(stored).toBeDefined();
    expect(stored?.id).toBe('acc-1');
    expect(stored?.name).toBe('Checking');
  });

  it('should store and retrieve transactions by accountId', async () => {
    const tx: Transaction & { accountId: string } = {
      id: 'tx-1',
      accountId: 'acc-1',
      type: TransactionType.deposit,
      transactionDate: '2024-01-01',
      amount: 100,
      notes: { id: 'note-1', transactionId: 'tx-1', note: '' },
      cleared: false
    };

    await testDb.transactions.put(tx);
    const results = await testDb.transactions
      .where('accountId')
      .equals('acc-1')
      .toArray();

    expect(results).toHaveLength(1);
    expect(results[0]?.id).toBe('tx-1');
    expect(results[0]?.amount).toBe(100);
  });

  it('should bulkPut multiple accounts', async () => {
    const accounts: Account[] = [
      { id: 'acc-1', accountTypeId: 1, name: 'Checking' },
      { id: 'acc-2', accountTypeId: 2, name: 'Savings' }
    ];

    await testDb.accounts.bulkPut(accounts);
    const all = await testDb.accounts.toArray();

    expect(all).toHaveLength(2);
  });

  it('should clear all accounts on logout', async () => {
    await testDb.accounts.put({ id: 'acc-1', accountTypeId: 1, name: 'Checking' });
    await testDb.accounts.clear();

    const all = await testDb.accounts.toArray();
    expect(all).toHaveLength(0);
  });
});
