import { describe, it, expect, beforeEach } from 'vitest';
import 'fake-indexeddb/auto';
import { BalanceCloudDb } from 'src/services/localDb';
import type { Account, Transaction } from 'src/types/models';
import { TransactionType } from 'src/types/models';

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
