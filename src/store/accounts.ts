import api from 'src/api/index';
import { db } from 'src/services/localDb';
import { enqueue } from 'src/services/syncQueue';
import { FilterQueryData } from 'src/types/filter-data';
import { Account, Transaction, Uuid } from 'src/types/models';
import { uuid4 } from 'src/utils/random';
import { ActionContext, Module } from 'vuex';
import type { AxiosError } from 'axios';
import type { AccountState } from './interfaces';

const store: Module<AccountState, unknown> = {
  state: (): AccountState => ({
    lastUpdate: new Date('1970-01-01'),
    accounts: [],
    transactions: []
  }),
  mutations: {
    SET_ACCOUNTS(state: AccountState, list: Account[]) {
      state.accounts = list;
    },

    SAVE_BALANCE(state: AccountState, { id, balance }: Account) {
      const account = state.accounts.find((a) => a.id === id);
      if (account) {
        account.balance = balance;
      }
    },

    SAVE_ACCOUNT(state: AccountState, account: Account) {
      const updatedAccounts = [
        ...state.accounts.filter((i) => i.id !== account.id),
        account
      ].filter(Boolean);
      state.accounts = updatedAccounts;
    },

    SAVE_TRANSACTIONS(
      state: AccountState,
      {
        accountId,
        transactions
      }: { accountId: Uuid; transactions: Transaction[] }
    ) {
      let stateTransactions = state.transactions.find(
        (i) => i.accountId === accountId
      );
      if (!stateTransactions) {
        stateTransactions = { accountId, transactions };
        state.transactions.push(stateTransactions);
      } else {
        stateTransactions.transactions = transactions;
      }
    },

    UPSERT_TRANSACTION(
      state: AccountState,
      { accountId, transaction }: { accountId: string; transaction: Transaction }
    ) {
      let stateTransactions = state.transactions.find((i) => i.accountId === accountId);
      if (!stateTransactions) {
        stateTransactions = { accountId, transactions: [transaction] };
        state.transactions.push(stateTransactions);
      } else {
        const idx = stateTransactions.transactions.findIndex((t) => t.id === transaction.id);
        if (idx >= 0) {
          stateTransactions.transactions.splice(idx, 1, transaction);
        } else {
          stateTransactions.transactions.unshift(transaction);
        }
      }
    },

    REMOVE_TRANSACTION(
      state: AccountState,
      { accountId, transactionId }: { accountId: string; transactionId: string }
    ) {
      const stateTransactions = state.transactions.find((i) => i.accountId === accountId);
      if (stateTransactions) {
        stateTransactions.transactions = stateTransactions.transactions.filter(
          (t) => t.id !== transactionId
        );
      }
    },

    LAST_ACCOUNT_UPDATE(state: AccountState) {
      state.lastUpdate = new Date();
    }
  },
  actions: {
    async getAccounts(
      { commit, state, dispatch }: ActionContext<AccountState, unknown>,
      forceUpdate: boolean
    ) {
      // Load from IndexedDB immediately so the UI has data right away
      const localAccounts = await db.accounts.toArray();
      if (localAccounts.length > 0 && !forceUpdate) {
        commit('SET_ACCOUNTS', localAccounts);
      }

      const exp = new Date().valueOf() - state.lastUpdate.valueOf();
      const isStale = exp / 1000 > 5 * 60;
      if (!forceUpdate && !isStale && localAccounts.length > 0) {
        return state.accounts;
      }

      try {
        dispatch('setSyncingState', true);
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

        // Persist to IndexedDB
        await db.accounts.bulkPut(accounts);

        commit('SET_ACCOUNTS', accounts);
        commit('LAST_ACCOUNT_UPDATE');
        dispatch('recordSync');
      } catch (e) {
        // Network error: local data already loaded above, silently continue
        if ((e as AxiosError).response) throw e; // Re-throw server-side errors
      } finally {
        dispatch('setSyncingState', false);
      }

      return state.accounts;
    },

    async getAccountBalance(
      { commit }: ActionContext<AccountState, unknown>,
      accountId: Uuid
    ) {
      const response = await api.getAccountBalance(accountId);
      const { data } = response;
      commit('SAVE_BALANCE', { accountId: data.accountId, balance: data });
      return data;
    },

    async getAccountTransactions(
      { commit, dispatch }: ActionContext<AccountState, unknown>,
      { accountId, params }: { accountId: Uuid; params: FilterQueryData }
    ) {
      // Load cached transactions from IndexedDB first
      const localTransactions = await db.transactions
        .where('accountId')
        .equals(accountId)
        .toArray();
      if (localTransactions.length > 0) {
        commit('SAVE_TRANSACTIONS', { accountId, transactions: localTransactions });
      }

      try {
        dispatch('setSyncingState', true);
        const response = await api.getAccountTransactions(accountId, params);
        const transactions: Transaction[] = response.data;
        const count = transactions.length;

        // Persist to IndexedDB
        await db.transactions.bulkPut(
          transactions.map((t) => ({ ...t, accountId }))
        );

        commit('SAVE_TRANSACTIONS', { accountId, transactions });
        commit('LAST_ACCOUNT_UPDATE');
        dispatch('recordSync');
        return { accountId, transactions, count };
      } catch (e) {
        // Network error: local data already loaded above, return it
        if ((e as AxiosError).response) throw e;
        return { accountId, transactions: localTransactions, count: localTransactions.length };
      } finally {
        dispatch('setSyncingState', false);
      }
    },

    async createTransaction(
      { commit, dispatch, getters }: ActionContext<AccountState, unknown>,
      transaction: Transaction
    ) {
      const t = { ...transaction, id: transaction.id || uuid4() };

      // Optimistically persist to IndexedDB and Vuex state
      await db.transactions.put({ ...t, accountId: t.accountId });
      commit('UPSERT_TRANSACTION', { accountId: t.accountId, transaction: t });

      if (getters.isOnline) {
        try {
          const { data } = await api.post('/transactions', t);
          const serverTx = { ...data, accountId: t.accountId };
          // If the server assigned a different id, remove the temp record
          if (data.id !== t.id) {
            await db.transactions.delete(t.id);
            commit('REMOVE_TRANSACTION', { accountId: t.accountId, transactionId: t.id });
          }
          await db.transactions.put(serverTx);
          commit('UPSERT_TRANSACTION', { accountId: t.accountId, transaction: serverTx });
          return data;
        } catch (e) {
          if (!(e as AxiosError).response) {
            // Network failure: enqueue for later sync
            await enqueue({ method: 'POST', url: '/transactions', body: t });
            dispatch('updatePendingOpsCount');
          } else {
            // Server-side validation error: revert optimistic write
            await db.transactions.delete(t.id);
            commit('REMOVE_TRANSACTION', { accountId: t.accountId, transactionId: t.id });
            throw e;
          }
        }
      } else {
        await enqueue({ method: 'POST', url: '/transactions', body: t });
        dispatch('updatePendingOpsCount');
      }
      return t;
    },

    async updateTransaction(
      { commit, dispatch, getters }: ActionContext<AccountState, unknown>,
      transaction: Transaction
    ) {
      const t = { ...transaction };
      const original = await db.transactions.get(t.id);

      // Optimistically update locally
      await db.transactions.put({ ...t, accountId: t.accountId });
      commit('UPSERT_TRANSACTION', { accountId: t.accountId, transaction: t });

      if (getters.isOnline) {
        try {
          await api.put(`/transactions/${t.id}`, t);
          return t;
        } catch (e) {
          if (!(e as AxiosError).response) {
            // Network failure: enqueue for later sync
            await enqueue({ method: 'PUT', url: `/transactions/${t.id}`, body: t });
            dispatch('updatePendingOpsCount');
          } else {
            // Server-side error: revert
            if (original) {
              await db.transactions.put(original);
              commit('UPSERT_TRANSACTION', { accountId: t.accountId, transaction: original });
            }
            throw e;
          }
        }
      } else {
        await enqueue({ method: 'PUT', url: `/transactions/${t.id}`, body: t });
        dispatch('updatePendingOpsCount');
      }
      return t;
    },

    async deleteTransaction(
      { commit, dispatch, getters }: ActionContext<AccountState, unknown>,
      { accountId, transactionId }: { accountId: string; transactionId: string }
    ) {
      const original = await db.transactions.get(transactionId);

      // Optimistically remove locally
      await db.transactions.delete(transactionId);
      commit('REMOVE_TRANSACTION', { accountId, transactionId });

      if (getters.isOnline) {
        try {
          await api.delete(`/transactions/${transactionId}`);
        } catch (e) {
          if (!(e as AxiosError).response) {
            // Network failure: enqueue for later sync
            await enqueue({ method: 'DELETE', url: `/transactions/${transactionId}` });
            dispatch('updatePendingOpsCount');
          } else {
            // Server-side error: revert
            if (original) {
              await db.transactions.put(original);
              commit('UPSERT_TRANSACTION', { accountId, transaction: original });
            }
            throw e;
          }
        }
      } else {
        await enqueue({ method: 'DELETE', url: `/transactions/${transactionId}` });
        dispatch('updatePendingOpsCount');
      }
    }
  },
  getters: {
    accounts: (state: AccountState) => state.accounts,
    account: (state: AccountState) => (accountId: Uuid) => state.accounts.find((i) => i.id === accountId),
    transactions: (state: AccountState) => (accountId: Uuid) => state.transactions.find((i) => i.accountId === accountId)
  }
};

export default store;
