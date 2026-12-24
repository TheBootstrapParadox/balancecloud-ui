import { defineStore } from 'pinia';
import type { AxiosError } from 'axios';
import api from 'src/api/index';
import { db } from 'src/services/localDb';
import { enqueue } from 'src/services/syncQueue';
import { readOwnedCache, writeOwnedCache } from 'src/services/ownedCache';
import { FilterQueryData } from 'src/types/filter-data';
import { Account, Transaction, Uuid } from 'src/types/models';
import { uuid4 } from 'src/utils/random';
import { useSyncStore } from './syncStore';
import { useAuthStore, currentSessionEpoch } from './authStore';

export const useAccountsStore = defineStore('accounts', {
  state: () => ({
    lastUpdate: new Date('1970-01-01'),
    // True when the last getAccounts could not reach the server.
    loadFailed: false,
    accounts: [] as Account[],
    transactionsByAccount: [] as { accountId: Uuid; transactions: Transaction[] }[]
  }),

  getters: {
    account: (state) => (accountId: Uuid) => state.accounts.find((i) => i.id === accountId),
    transactions: (state) => (accountId: Uuid) => state.transactionsByAccount.find((i) => i.accountId === accountId)
  },

  actions: {
    upsertTransaction(accountId: Uuid, transaction: Transaction) {
      let entry = this.transactionsByAccount.find((i) => i.accountId === accountId);
      if (!entry) {
        entry = { accountId, transactions: [transaction] };
        this.transactionsByAccount.push(entry);
      } else {
        const idx = entry.transactions.findIndex((t) => t.id === transaction.id);
        if (idx >= 0) {
          entry.transactions.splice(idx, 1, transaction);
        } else {
          entry.transactions.unshift(transaction);
        }
      }
    },

    removeTransactionFromState(accountId: Uuid, transactionId: Uuid) {
      const entry = this.transactionsByAccount.find((i) => i.accountId === accountId);
      if (entry) {
        entry.transactions = entry.transactions.filter((t) => t.id !== transactionId);
      }
    },

    saveTransactionsList(accountId: Uuid, transactions: Transaction[]) {
      const entry = this.transactionsByAccount.find((i) => i.accountId === accountId);
      if (!entry) {
        this.transactionsByAccount.push({ accountId, transactions });
      } else {
        entry.transactions = transactions;
      }
    },

    async getAccounts(forceUpdate = false) {
      this.loadFailed = false;
      const epoch = currentSessionEpoch();
      const owner = useAuthStore().sessionUserId;
      // Load from IndexedDB immediately so the UI has data right away
      const localAccounts = await readOwnedCache(owner, ['accounts'], () => db.accounts.toArray(), []);
      // The session ended while the cache was read: its accounts are not stored here.
      if (epoch !== currentSessionEpoch()) return this.accounts;
      if (localAccounts.length > 0 && !forceUpdate) {
        this.accounts = localAccounts;
      }

      const exp = new Date().valueOf() - this.lastUpdate.valueOf();
      const isStale = exp / 1000 > 5 * 60;
      if (!forceUpdate && !isStale && localAccounts.length > 0) {
        return this.accounts;
      }

      const syncStore = useSyncStore();
      try {
        syncStore.setSyncingState(true);
        const response = await api.getAccounts({
          with: ['balance', 'accountType']
        });
        const accounts: Account[] = response.data;
        accounts.forEach((account: Account) => {
          if (!account.balance) {
            account.balance = {
              id: uuid4(),
              accountId: account.id,
              amount: 0,
              futureAmount: 0
            };
          }
        });

        // Persist to IndexedDB, only into the cache of the user who asked
        await writeOwnedCache(owner, ['accounts'], () => db.accounts.bulkPut(accounts));

        this.accounts = accounts;
        this.lastUpdate = new Date();
        syncStore.recordSync();
      } catch (e) {
        // Network error: local data already loaded above, silently continue
        this.loadFailed = true;
        if ((e as AxiosError).response) throw e; // Re-throw server-side errors
      } finally {
        syncStore.setSyncingState(false);
      }

      return this.accounts;
    },

    async getAccountBalance(accountId: Uuid) {
      const response = await api.getAccountBalance(accountId);
      const { data } = response;
      const account = this.accounts.find((a) => a.id === data.accountId);
      if (account) {
        account.balance = data;
      }
      return data;
    },

    async getAccountTransactions(
      { accountId, params }: { accountId: Uuid; params: FilterQueryData }
    ) {
      const epoch = currentSessionEpoch();
      const owner = useAuthStore().sessionUserId;
      // Load cached transactions from IndexedDB first
      const localTransactions = await readOwnedCache(owner, ['transactions'], () => db.transactions
        .where('accountId')
        .equals(accountId)
        .toArray(), []);
      if (epoch !== currentSessionEpoch()) return { accountId, transactions: [], count: 0 };
      if (localTransactions.length > 0) {
        this.saveTransactionsList(accountId, localTransactions);
      }

      const syncStore = useSyncStore();
      try {
        syncStore.setSyncingState(true);
        const response = await api.getAccountTransactions(accountId, params);
        const transactions: Transaction[] = response.data;
        const count = transactions.length;

        // Persist to IndexedDB, only into the cache of the user who asked
        await writeOwnedCache(owner, ['transactions'], () => db.transactions.bulkPut(
          transactions.map((t) => ({ ...t, accountId }))
        ));

        this.saveTransactionsList(accountId, transactions);
        this.lastUpdate = new Date();
        syncStore.recordSync();
        return { accountId, transactions, count };
      } catch (e) {
        // Network error: local data already loaded above, return it
        if ((e as AxiosError).response) throw e;
        return { accountId, transactions: localTransactions, count: localTransactions.length };
      } finally {
        syncStore.setSyncingState(false);
      }
    },

    async createTransaction(transaction: Transaction) {
      // The user who makes the change owns it, whatever happens while the request is in flight.
      const owner = useAuthStore().sessionUserId ?? undefined;
      // A plain copy: notes may be a Vue proxy, which IndexedDB cannot store.
      const t: Transaction = { ...JSON.parse(JSON.stringify(transaction)), id: transaction.id || uuid4() };

      // Optimistically persist to IndexedDB and store state
      await writeOwnedCache(owner, ['transactions'], () => db.transactions.put({ ...t, accountId: t.accountId }));
      this.upsertTransaction(t.accountId, t);

      const syncStore = useSyncStore();
      if (syncStore.isOnline) {
        try {
          const { data } = await api.post('/transactions', t);
          const serverTx = { ...data, accountId: t.accountId };
          // If the server assigned a different id, remove the temp record
          if (data.id !== t.id) {
            await writeOwnedCache(owner, ['transactions'], () => db.transactions.delete(t.id));
            this.removeTransactionFromState(t.accountId, t.id);
          }
          await writeOwnedCache(owner, ['transactions'], () => db.transactions.put(serverTx));
          this.upsertTransaction(t.accountId, serverTx);
          return data;
        } catch (e) {
          if (!(e as AxiosError).response) {
            // Network failure: enqueue for later sync
            await enqueue({ method: 'POST', url: '/transactions', body: t }, owner);
            syncStore.updatePendingOpsCount();
          } else {
            // Server-side validation error: revert optimistic write
            await writeOwnedCache(owner, ['transactions'], () => db.transactions.delete(t.id));
            this.removeTransactionFromState(t.accountId, t.id);
            throw e;
          }
        }
      } else {
        await enqueue({ method: 'POST', url: '/transactions', body: t }, owner);
        syncStore.updatePendingOpsCount();
      }
      return t;
    },

    async updateTransaction(transaction: Transaction) {
      const owner = useAuthStore().sessionUserId ?? undefined;
      // A plain copy: notes may be a Vue proxy, which IndexedDB cannot store.
      const t: Transaction = JSON.parse(JSON.stringify(transaction));
      const original = await readOwnedCache(owner, ['transactions'], () => db.transactions.get(t.id), undefined);

      // Optimistically update locally
      await writeOwnedCache(owner, ['transactions'], () => db.transactions.put({ ...t, accountId: t.accountId }));
      this.upsertTransaction(t.accountId, t);

      const syncStore = useSyncStore();
      if (syncStore.isOnline) {
        try {
          await api.put(`/transactions/${t.id}`, t);
          return t;
        } catch (e) {
          if (!(e as AxiosError).response) {
            // Network failure: enqueue for later sync
            await enqueue({ method: 'PUT', url: `/transactions/${t.id}`, body: t }, owner);
            syncStore.updatePendingOpsCount();
          } else {
            // Server-side error: revert
            if (original) {
              await writeOwnedCache(owner, ['transactions'], () => db.transactions.put(original));
              this.upsertTransaction(t.accountId, original);
            }
            throw e;
          }
        }
      } else {
        await enqueue({ method: 'PUT', url: `/transactions/${t.id}`, body: t }, owner);
        syncStore.updatePendingOpsCount();
      }
      return t;
    },

    async deleteTransaction({ accountId, transactionId }: { accountId: Uuid; transactionId: Uuid }) {
      const owner = useAuthStore().sessionUserId ?? undefined;
      const original = await readOwnedCache(owner, ['transactions'], () => db.transactions.get(transactionId), undefined);

      // Optimistically remove locally
      await writeOwnedCache(owner, ['transactions'], () => db.transactions.delete(transactionId));
      this.removeTransactionFromState(accountId, transactionId);

      const syncStore = useSyncStore();
      if (syncStore.isOnline) {
        try {
          await api.delete(`/transactions/${transactionId}`);
        } catch (e) {
          if (!(e as AxiosError).response) {
            // Network failure: enqueue for later sync
            await enqueue({ method: 'DELETE', url: `/transactions/${transactionId}` }, owner);
            syncStore.updatePendingOpsCount();
          } else {
            // Server-side error: revert
            if (original) {
              await writeOwnedCache(owner, ['transactions'], () => db.transactions.put(original));
              this.upsertTransaction(accountId, original);
            }
            throw e;
          }
        }
      } else {
        await enqueue({ method: 'DELETE', url: `/transactions/${transactionId}` }, owner);
        syncStore.updatePendingOpsCount();
      }
    }
  }
});
