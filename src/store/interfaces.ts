import { Account, Transaction } from 'src/types/models';

export interface ErrorResponse {
  error: string;
  code: number;
  status: number;
  message: string;
}

export interface AccountState {
  lastUpdate: Date;
  accounts: Account[];
  transactions: {
    accountId: string;
    transactions: Transaction[];
  }[];
}

export interface AppState {
  isCordova: boolean;
  isFabVisible: boolean;
  appHeaderHeight: number;
}

export interface AuthState {
  timeoutCountdown: number;
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
}
