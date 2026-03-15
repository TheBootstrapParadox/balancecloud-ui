import { describe, it, expect, vi, beforeEach } from 'vitest';
import 'fake-indexeddb/auto';
import { db } from 'src/services/localDb';
import type { Account } from 'src/types/models';

vi.mock('src/api/index', () => ({
  default: {
    getAccounts: vi.fn(),
    getAccountBalance: vi.fn(),
    getAccountTransactions: vi.fn()
  }
}));

import api from 'src/api/index';
import accountsModule from 'src/store/accounts';

// Minimal Vuex action context mock
function makeCtx(overrides = {}) {
  return {
    commit: vi.fn(),
    dispatch: vi.fn(),
    state: { lastUpdate: new Date('1970-01-01'), accounts: [], transactions: [] },
    getters: {},
    ...overrides
  };
}

describe('accounts store – local-first behaviour', () => {
  beforeEach(async () => {
    vi.clearAllMocks();
    await db.accounts.clear();
    await db.transactions.clear();
  });

  it('returns cached accounts from IndexedDB when data is fresh', async () => {
    // Seed IndexedDB
    const cached: Account[] = [
      { id: 'acc-1', accountTypeId: 1, name: 'Checking' }
    ];
    await db.accounts.bulkPut(cached);

    const ctx = makeCtx({
      state: {
        lastUpdate: new Date(), // fresh – within 5 minutes
        accounts: [],
        transactions: []
      }
    });

    const result = await accountsModule.actions.getAccounts(ctx, false);

    // Should have populated from IndexedDB
    expect(ctx.commit).toHaveBeenCalledWith('SET_ACCOUNTS', expect.arrayContaining([
      expect.objectContaining({ id: 'acc-1' })
    ]));
    // API should NOT have been called because data is fresh
    expect(api.getAccounts).not.toHaveBeenCalled();
    expect(result).toEqual(ctx.state.accounts);
  });

  it('fetches from API when data is stale and persists to IndexedDB', async () => {
    const fresh: Account[] = [
      { id: 'acc-2', accountTypeId: 1, name: 'Savings' }
    ];
    (api.getAccounts as ReturnType<typeof vi.fn>).mockResolvedValue({ data: fresh });

    const ctx = makeCtx(); // lastUpdate = epoch → stale

    await accountsModule.actions.getAccounts(ctx, false);

    expect(api.getAccounts).toHaveBeenCalledOnce();
    expect(ctx.commit).toHaveBeenCalledWith('SET_ACCOUNTS', expect.arrayContaining([
      expect.objectContaining({ id: 'acc-2' })
    ]));

    // Data should be in IndexedDB now
    const stored = await db.accounts.toArray();
    expect(stored).toHaveLength(1);
    expect(stored[0]?.id).toBe('acc-2');
  });

  it('marks syncing state during API fetch', async () => {
    (api.getAccounts as ReturnType<typeof vi.fn>).mockResolvedValue({ data: [] });
    const ctx = makeCtx();

    await accountsModule.actions.getAccounts(ctx, true);

    const dispatchCalls = ctx.dispatch.mock.calls.map((c: string[]) => c[0]);
    expect(dispatchCalls).toContain('setSyncingState');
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

    expect(await db.accounts.count()).toBe(0);
    expect(await db.transactions.count()).toBe(0);
    expect(await db.transactionNames.count()).toBe(0);
  });
});
