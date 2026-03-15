import api from 'src/api/index';
import { db } from 'src/services/localDb';
import { FilterQueryData } from 'src/types/filter-data';
import { Account, Transaction, Uuid } from 'src/types/models';
import { uuid4 } from 'src/utils/random';
import { ActionContext, Module } from 'vuex';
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
      } finally {
        dispatch('setSyncingState', false);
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
