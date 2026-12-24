import { defineStore } from 'pinia';
import Storage from 'src/utils/storage';
import { db } from 'src/services/localDb';
import { useAuthStore } from './authStore';
import { useUserStore } from './userStore';

export const useAppStore = defineStore('app', {
  state: () => ({
    isCordova: null as boolean | null,
    isFabVisible: false,
    appHeaderHeight: 0
  }),

  actions: {
    calculateAppHeaderHeight() {
      const height = (document.querySelector('.app-header') as HTMLElement).offsetHeight;
      this.appHeaderHeight = height;
    },

    async initialize() {
      const authStore = useAuthStore();
      const userStore = useUserStore();

      // Try IndexedDB first, then fall back to localStorage for migration
      const tokenEntry = await db.keyValue.get('accessToken');
      const accessToken = (tokenEntry?.value as string) || Storage.get<string>('accessToken');
      authStore.accessToken = accessToken;
      // The identity is restored before any refresh: a refresh rewrites the stored session user
      // with the new token, so it is restored first, then kept with the refreshed token.
      authStore.restoreSessionUser();
      await authStore.fetchStoredToken();
      // The cache belongs to one user. Check it before anything reads it, offline included.
      await authStore.claimCache(authStore.sessionUserId);
      userStore.fetchStoredUser();
    },

    setFabVisibility(isVisible: boolean) {
      this.isFabVisible = isVisible;
    }
  }
});
