import { defineStore } from 'pinia';
import api from 'src/api';
import { sessionScope } from 'src/services/session';
import { useAuthStore } from './authStore';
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
      const scope = sessionScope(useAuthStore().sessionUserId);
      const { data } = await api.getRecurringTransactions();
      if (!scope.live()) return [];
      this.recurringTransactions = data;
      return data;
    },

    async create(payload: RecurringTransaction) {
      const scope = sessionScope(useAuthStore().sessionUserId);
      const { data } = await api.createRecurringTransaction(payload);
      if (scope.live()) this.recurringTransactions.push(data);
      return data;
    },

    async update(payload: RecurringTransaction) {
      const scope = sessionScope(useAuthStore().sessionUserId);
      const { data } = await api.updateRecurringTransaction(payload.id, payload);
      if (!scope.live()) return data;
      const idx = this.recurringTransactions.findIndex(r => r.id === payload.id);
      if (idx >= 0) {
        this.recurringTransactions.splice(idx, 1, data);
      }
      return data;
    },

    async remove(id: string) {
      const scope = sessionScope(useAuthStore().sessionUserId);
      await api.deleteRecurringTransaction(id);
      if (!scope.live()) return;
      this.recurringTransactions = this.recurringTransactions.filter(r => r.id !== id);
    }
  }
});
