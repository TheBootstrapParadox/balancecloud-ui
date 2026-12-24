import axios from 'axios';
import { currentSessionEpoch } from 'src/services/session';
import type {
  InternalAxiosRequestConfig,
  AxiosResponse,
  AxiosError
} from 'axios';
import { Dialog } from 'src/ui/dialog';
import { LoadingBar } from 'src/ui/loadingBar';
import { useAuthStore, RefreshRefusedError, SessionEndedError } from 'src/stores/authStore';

import type { FilterQueryData } from 'src/types/filter-data';

const service = axios.create({
  baseURL: `${import.meta.env.VITE_API_HOST}${import.meta.env.VITE_API_URL}`,
  timeout: 10000
});

// A session that cannot be refreshed ends at the sign-in screen, whatever page is open.
const shouldReturnToSignInView = () => {
  useAuthStore().logout();
};

service.interceptors.request.use(
  (config: InternalAxiosRequestConfig<unknown>) => {
    LoadingBar.start();
    // The session this request belongs to. Its answer is checked against it below.
    (config as RetriableRequestConfig).sessionEpoch = currentSessionEpoch();
    const { accessToken } = useAuthStore();
    if (accessToken) {
      config.headers.Authorization = `Bearer ${accessToken}`;
    }
    config.headers.Accept = 'application/json';
    config.headers['Content-Type'] = 'application/json';
    return config;
  },
  (error: AxiosError) => {
    console.error(error);
    LoadingBar.stop();
    return Promise.reject(error);
  }
);

// A 401 from the token endpoint means the refresh token itself was refused.
// Those requests must not go through the refresh logic again.
type RetriableRequestConfig = InternalAxiosRequestConfig & { retried?: boolean; sessionEpoch?: number };

const isTokenRequest = (config?: InternalAxiosRequestConfig) =>
  config?.url?.endsWith('/oauth/token') ?? false;

// The one check on every answer: a request sent in a session that has since ended
// gets no data and no retry. A same-user refresh does not end the session.
const sentInEndedSession = (config?: InternalAxiosRequestConfig) =>
  (config as RetriableRequestConfig | undefined)?.sessionEpoch !== currentSessionEpoch();

service.interceptors.response.use(
  async (response: AxiosResponse) => {
    LoadingBar.stop();
    if (sentInEndedSession(response.config)) {
      throw new SessionEndedError('The session ended while the request was in flight.');
    }
    return response;
  },
  async (error: AxiosError) => {
    LoadingBar.stop();
    if (sentInEndedSession(error.config)) {
      throw new SessionEndedError('The session ended while the request was in flight.');
    }
    if (error.message.startsWith('timeout')) {
      Dialog.create({
        message: 'An unexpected network error has occurred.',
        title: 'Uh oh!'
      });
      throw new Error('An unexpected network error has occurred.');
    } else if (error.response?.status === 503) {
      Dialog.create({
        message: 'The BalanceCloud server is unavailable right now.',
        title: 'Uh oh!'
      });
      throw new Error(
        'Uh oh. The BalanceCloud server is unavailable right now.'
      );
    } else if (error.response?.status === 401 && !isTokenRequest(error.config)) {
      const authStore = useAuthStore();
      const originalRequest = error.config as RetriableRequestConfig;
      if (originalRequest.retried) {
        // The new token was refused too. Reject; only a refused refresh signs out.
        throw error;
      }
      if (!authStore.refreshToken) {
        shouldReturnToSignInView();
        throw error;
      }
      try {
        // A request that failed with an older token just needs the current one.
        const tokenChanged = Boolean(authStore.accessToken)
          && originalRequest.headers.Authorization !== `Bearer ${authStore.accessToken}`;
        if (!tokenChanged) {
          await authStore.refreshOauthToken();
        }
        originalRequest.retried = true;
        originalRequest.headers.Authorization = `Bearer ${authStore.accessToken}`;
        return service(originalRequest);
      } catch (refreshError) {
        if (refreshError instanceof RefreshRefusedError) {
          shouldReturnToSignInView();
        }
        throw refreshError;
      }
    } else {
      throw error;
    }
  }
);

const prepareParam = <T>(param: T|T[]) => {
  if (!(param instanceof Array)) {
    return [param];
  }
  return param;
};

const parseQueryString = <T>(params: T) => {
  let queryString = '';
  const queryArray = [];
  if (typeof params === 'object' && params) {
    /* eslint-disable no-restricted-syntax */
    for (const prop in params) {
      if (prop in params) {
        const param = prepareParam(params[prop]);
        if (param.some((item) => item !== null)) {
          // Encode each value, so "&" or "#" stay inside it; list items stay comma-separated.
          queryArray.push({
            name: prop,
            value: param
              .map((item) => (item === null || item === undefined ? '' : encodeURIComponent(String(item))))
              .join(',')
          });
        }
      }
    }
    /* eslint-enable no-restricted-syntax */
    if (queryArray.length > 0) {
      queryString = `?${queryArray
        .map((item) => `${item.name}=${item.value}`)
        .join('&')}`;
    }
  }
  return queryString;
};

const api = {
  get: (url: string) => service.get(url),
  post: <T>(url: string, body: T) => service.post(url, body),
  put: <T>(url: string, body: T) => service.put(url, body),
  patch: <T>(url: string, body: T) => service.patch(url, body),
  delete: (url: string) => service.delete(url),

  getAccounts: (params: FilterQueryData) => {
    const queryString = parseQueryString(params);
    const url = `accounts${queryString}`;
    return service.get(url);
  },

  getAccountBalance: async (accountId: string) => {
    const response = await service.get(`accounts/${accountId}?with=balance`);
    const { data } = response;
    return {
      data: data.balance
    };
  },

  getAccountTransactions: async (accountId: string, params: FilterQueryData) => {
    if (params.with) {
      params.with.push('notes');
    } else {
      params.with = ['notes'];
    }
    const queryString = parseQueryString(params);
    return service.get(`accounts/${accountId}/transactions${queryString}`);
  },

  getRecurringTransactions: () =>
    service.get('/recurring-transactions'),

  getRecurringTransaction: (id: string) =>
    service.get(`/recurring-transactions/${id}`),

  createRecurringTransaction: <T>(data: T) =>
    service.post('/recurring-transactions', data),

  updateRecurringTransaction: <T>(id: string, data: T) =>
    service.put(`/recurring-transactions/${id}`, data),

  deleteRecurringTransaction: (id: string) =>
    service.delete(`/recurring-transactions/${id}`),

  // postReward: async (payload) => service.post('rewards', { payload }),

  deleteMe: async () => service.delete('/me')
};

export default api;
