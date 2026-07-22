import { defineStore } from 'pinia';
import api from 'src/api';
import type { RecurringTransaction } from 'src/types/models';

export const useRecurringTransactionsStore = defineStore('recurringTransactions', {
  state: () => ({
    recurringTransactions: [] as RecurringTransaction[]
  }),

  getters: {
    all: (state) => state.recurringTransactions
  },

  actions: {
    async fetchAll() {
      const { data } = await api.getRecurringTransactions();
      this.recurringTransactions = data;
      return data;
    },

    async create(payload: RecurringTransaction) {
      const { data } = await api.createRecurringTransaction(payload);
      this.recurringTransactions.push(data);
      return data;
    },

    async update(payload: RecurringTransaction) {
      const { data } = await api.updateRecurringTransaction(payload.id, payload);
      const idx = this.recurringTransactions.findIndex(r => r.id === payload.id);
      if (idx >= 0) {
        this.recurringTransactions.splice(idx, 1, data);
      }
      return data;
    },

    async remove(id: string) {
      await api.deleteRecurringTransaction(id);
      this.recurringTransactions = this.recurringTransactions.filter(r => r.id !== id);
    }
  }
});
