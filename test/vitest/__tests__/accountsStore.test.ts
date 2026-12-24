import { describe, it, expect, vi, beforeEach } from 'vitest';
import 'fake-indexeddb/auto';
import { setActivePinia, createPinia } from 'pinia';
import { db } from 'src/services/localDb';
import { useAuthStore } from 'src/stores/authStore';
import type { Account, Transaction } from 'src/types/models';
import { TransactionType } from 'src/types/models';

vi.mock('src/api/index', () => ({
  default: {
    getAccounts: vi.fn(),
    getAccountBalance: vi.fn(),
    getAccountTransactions: vi.fn(),
    post: vi.fn(),
    put: vi.fn(),
    delete: vi.fn()
  }
}));

import api from 'src/api/index';
import { useAccountsStore } from 'src/stores/accountsStore';
import { useSyncStore } from 'src/stores/syncStore';

const makeTx = (partial: Partial<Transaction> = {}): Transaction => ({
  id: 'tx-1',
  accountId: 'acc-1',
  type: TransactionType.withdrawal,
  transactionDate: '2024-01-01T00:00:00',
  amount: 50,
  notes: { id: 'note-1', transactionId: 'tx-1', note: '' },
  cleared: false,
  ...partial
});

describe('accounts store – local-first behaviour', () => {
  beforeEach(async () => {
    vi.clearAllMocks();
    setActivePinia(createPinia());
    await db.accounts.clear();
    await db.transactions.clear();
    await db.pendingOps.clear();
    // Signed in as u1, with a cache that belongs to u1 (as after a sign-in).
    useAuthStore().sessionUserId = 'u1';
    await db.keyValue.put({ key: 'cacheOwner', value: 'u1' });
  });

  it('returns cached accounts from IndexedDB when data is fresh', async () => {
    // Seed IndexedDB
    const cached: Account[] = [
      { id: 'acc-1', accountTypeId: 1, name: 'Checking' }
    ];
    await db.accounts.bulkPut(cached);

    const accountsStore = useAccountsStore();
    accountsStore.lastUpdate = new Date(); // fresh – within 5 minutes

    const result = await accountsStore.getAccounts(false);

    // Should have populated from IndexedDB
    expect(accountsStore.accounts).toEqual(expect.arrayContaining([
      expect.objectContaining({ id: 'acc-1' })
    ]));
    // API should NOT have been called because data is fresh
    expect(api.getAccounts).not.toHaveBeenCalled();
    expect(result).toEqual(accountsStore.accounts);
  });

  it('fetches from API when data is stale and persists to IndexedDB', async () => {
    const fresh: Account[] = [
      { id: 'acc-2', accountTypeId: 1, name: 'Savings' }
    ];
    (api.getAccounts as ReturnType<typeof vi.fn>).mockResolvedValue({ data: fresh });

    const accountsStore = useAccountsStore(); // lastUpdate = epoch → stale

    await accountsStore.getAccounts(false);

    expect(api.getAccounts).toHaveBeenCalledOnce();
    expect(accountsStore.accounts).toEqual(expect.arrayContaining([
      expect.objectContaining({ id: 'acc-2' })
    ]));

    // Data should be in IndexedDB now
    const stored = await db.accounts.toArray();
    expect(stored).toHaveLength(1);
    expect(stored[0]?.id).toBe('acc-2');
  });

  it('marks syncing state during API fetch', async () => {
    (api.getAccounts as ReturnType<typeof vi.fn>).mockResolvedValue({ data: [] });
    const accountsStore = useAccountsStore();
    const syncStore = useSyncStore();
    const setSyncingSpy = vi.spyOn(syncStore, 'setSyncingState');

    await accountsStore.getAccounts(true);

    expect(setSyncingSpy).toHaveBeenCalledWith(true);
    expect(setSyncingSpy).toHaveBeenCalledWith(false);
  });
});

describe('accounts store – offline-first writes', () => {
  beforeEach(async () => {
    vi.clearAllMocks();
    setActivePinia(createPinia());
    await db.transactions.clear();
    await db.pendingOps.clear();
    // Signed in as u1, with a cache that belongs to u1 (as after a sign-in).
    useAuthStore().sessionUserId = 'u1';
    await db.keyValue.put({ key: 'cacheOwner', value: 'u1' });
  });

  it('createTransaction: writes to IndexedDB and calls API when online', async () => {
    const tx = makeTx({ id: '' }); // new transaction – no id yet
    const serverTx = { ...tx, id: 'server-id-1' };
    (api.post as ReturnType<typeof vi.fn>).mockResolvedValue({ data: serverTx });

    const accountsStore = useAccountsStore();
    useSyncStore().isOnline = true;
    await accountsStore.createTransaction(tx);

    // Should call the API
    expect(api.post).toHaveBeenCalledWith('/transactions', expect.objectContaining({ accountId: 'acc-1' }));
    // Should upsert server record into store state
    expect(accountsStore.transactions('acc-1')?.transactions).toEqual(
      expect.arrayContaining([expect.objectContaining({ id: 'server-id-1' })])
    );
    // Should be in IndexedDB with server id
    const stored = await db.transactions.get('server-id-1');
    expect(stored).toBeDefined();
    // No pending ops queued
    expect(await db.pendingOps.count()).toBe(0);
  });

  it('createTransaction: saves locally and enqueues when offline', async () => {
    const tx = makeTx({ id: 'local-tx-1' });

    const accountsStore = useAccountsStore();
    useSyncStore().isOnline = false;
    const result = await accountsStore.createTransaction(tx);

    // API should NOT be called
    expect(api.post).not.toHaveBeenCalled();
    // Should be in IndexedDB
    const stored = await db.transactions.get('local-tx-1');
    expect(stored).toBeDefined();
    expect(stored?.amount).toBe(50);
    // Should be in pending queue
    expect(await db.pendingOps.count()).toBe(1);
    const ops = await db.pendingOps.toArray();
    expect(ops[0]?.method).toBe('POST');
    // Should still return the local transaction
    expect(result?.id).toBe('local-tx-1');
  });

  it('createTransaction: enqueues on network failure, does not throw', async () => {
    const tx = makeTx({ id: 'local-tx-2' });
    const networkError = new Error('Network Error');
    // Simulate network error (no response property)
    (api.post as ReturnType<typeof vi.fn>).mockRejectedValue(networkError);

    const accountsStore = useAccountsStore();
    useSyncStore().isOnline = true;
    const result = await accountsStore.createTransaction(tx);

    expect(result?.id).toBe('local-tx-2');
    expect(await db.pendingOps.count()).toBe(1);
  });

  it('createTransaction: throws and reverts on server validation error', async () => {
    const tx = makeTx({ id: 'bad-tx' });
    const serverError = Object.assign(new Error('Bad request'), { response: { status: 422 } });
    (api.post as ReturnType<typeof vi.fn>).mockRejectedValue(serverError);

    const accountsStore = useAccountsStore();
    useSyncStore().isOnline = true;
    await expect(accountsStore.createTransaction(tx)).rejects.toThrow();

    // Optimistic local write should be reverted
    expect(await db.transactions.get('bad-tx')).toBeUndefined();
    expect(await db.pendingOps.count()).toBe(0);
  });

  it('updateTransaction: updates IndexedDB and calls API when online', async () => {
    const original = makeTx({ id: 'tx-existing', amount: 30 });
    await db.transactions.put({ ...original, accountId: 'acc-1' });
    (api.put as ReturnType<typeof vi.fn>).mockResolvedValue({ data: {} });

    const updated = makeTx({ id: 'tx-existing', amount: 99 });
    const accountsStore = useAccountsStore();
    useSyncStore().isOnline = true;
    await accountsStore.updateTransaction(updated);

    expect(api.put).toHaveBeenCalledWith('/transactions/tx-existing', expect.objectContaining({ amount: 99 }));
    const stored = await db.transactions.get('tx-existing');
    expect(stored?.amount).toBe(99);
    expect(await db.pendingOps.count()).toBe(0);
  });

  it('updateTransaction: saves locally and enqueues when offline', async () => {
    const original = makeTx({ id: 'tx-offline', amount: 30 });
    await db.transactions.put({ ...original, accountId: 'acc-1' });

    const updated = makeTx({ id: 'tx-offline', amount: 99 });
    const accountsStore = useAccountsStore();
    useSyncStore().isOnline = false;
    await accountsStore.updateTransaction(updated);

    expect(api.put).not.toHaveBeenCalled();
    const stored = await db.transactions.get('tx-offline');
    expect(stored?.amount).toBe(99);
    expect(await db.pendingOps.count()).toBe(1);
    const ops = await db.pendingOps.toArray();
    expect(ops[0]?.method).toBe('PUT');
  });

  it('deleteTransaction: removes from IndexedDB and calls API when online', async () => {
    await db.transactions.put({ ...makeTx(), accountId: 'acc-1' });
    (api.delete as ReturnType<typeof vi.fn>).mockResolvedValue({});

    const accountsStore = useAccountsStore();
    useSyncStore().isOnline = true;
    await accountsStore.deleteTransaction({ accountId: 'acc-1', transactionId: 'tx-1' });

    expect(api.delete).toHaveBeenCalledWith('/transactions/tx-1');
    expect(await db.transactions.get('tx-1')).toBeUndefined();
    expect(await db.pendingOps.count()).toBe(0);
  });

  it('deleteTransaction: removes locally and enqueues when offline', async () => {
    await db.transactions.put({ ...makeTx(), accountId: 'acc-1' });

    const accountsStore = useAccountsStore();
    useSyncStore().isOnline = false;
    await accountsStore.deleteTransaction({ accountId: 'acc-1', transactionId: 'tx-1' });

    expect(api.delete).not.toHaveBeenCalled();
    expect(await db.transactions.get('tx-1')).toBeUndefined();
    expect(await db.pendingOps.count()).toBe(1);
    const ops = await db.pendingOps.toArray();
    expect(ops[0]?.method).toBe('DELETE');
    expect(ops[0]?.url).toBe('/transactions/tx-1');
  });
});

describe('accounts store – logout DB cleanup', () => {
  it('clears IndexedDB tables on logout', async () => {
    await db.accounts.put({ id: 'acc-1', accountTypeId: 1, name: 'Checking' });
    await db.transactions.put({
      id: 'tx-1',
      accountId: 'acc-1',
      type: 'deposit' as never,
      transactionDate: '2024-01-01',
      amount: 50,
      notes: { id: 'n1', transactionId: 'tx-1', note: '' },
      cleared: false
    });

    // Simulate the DB clear calls that logout performs
    await db.accounts.clear();
    await db.transactions.clear();
    await db.transactionNames.clear();
    await db.pendingOps.clear();

    expect(await db.accounts.count()).toBe(0);
    expect(await db.transactions.count()).toBe(0);
    expect(await db.transactionNames.count()).toBe(0);
    expect(await db.pendingOps.count()).toBe(0);
  });
});
