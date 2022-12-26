import api from 'src/api/index';

const store = {
  state: {
    lastUpdate: new Date('1970-01-01'),
    accounts: [],
    transactions: [],
  },
  mutations: {
    SET_ACCOUNTS(state, list) {
      state.accounts = list;
    },

    SAVE_BALANCE(state, { accountId, balance }) {
      const account = state.accounts.find((a) => a.id === accountId);
      if (account) {
        account.balance = balance;
      } else {
        state.accounts.push(account);
      }
    },

    SAVE_ACCOUNT(state, account) {
      const updatedAccounts = [...state.accounts.filter((i) => i.id !== account.id), account];
      state.accounts = updatedAccounts;
    },

    SAVE_TRANSACTIONS(state, { accountId, transactions }) {
      let stateTransactions = state.transactions.find((i) => i.accountId === accountId);
      if (!stateTransactions) {
        stateTransactions = { accountId, transactions };
        state.transactions.push(stateTransactions);
      } else {
        stateTransactions.transactions = transactions;
      }
    },

    LAST_ACCOUNT_UPDATE(state) {
      state.lastUpdate = new Date();
    },
  },
  actions: {
    async getAccounts({ commit, state }, forceUpdate) {
      if (!!forceUpdate || ((new Date() - state.lastUpdate) / 1000 > 5 * 60)) {
        const response = await api.getAccounts({
          with: [
            'balance',
            'accountType',
          ],
        });
        const accounts = response.data;
        accounts.forEach((account) => {
          if (!account.balance) {
            account.balance = {
              amount: 0,
            };
          }
        });
        commit('SET_ACCOUNTS', accounts);
        commit('LAST_ACCOUNT_UPDATE');
      }
      return state.accounts;
    },

    async getAccountBalance({ commit }, accountId) {
      const response = await api.getAccountBalance(accountId);
      const { data } = response;
      commit('SAVE_BALANCE', { accountId, balance: data });
      return data;
    },

    async getAccountTransactions({ commit }, { accountId, params }) {
      const response = await api.getAccountTransactions(accountId, params);
      const transactions = response.data;
      const count = transactions.length;
      commit('SAVE_TRANSACTIONS', { accountId, transactions });
      commit('LAST_ACCOUNT_UPDATE');
      return { accountId, transactions, count };
    },
  },
  getters: {
    accounts: (state) => state.accounts,
    account: (state) => (accountId) => state.accounts.find((i) => i.id === accountId),
    transactions: (state) => (accountId) => state.transactions
      .find((i) => i.accountId === accountId),
  },
};

export default store;
