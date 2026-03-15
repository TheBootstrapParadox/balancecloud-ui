import { Account, Transaction, TransactionName } from 'src/types/models';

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

export interface CacheState {
  transactionsList: Transaction[];
}

export interface EventState {
  items: KeyboardEvent[];
}

export interface SettingsState {
  settings: Record<string, unknown>;
  whatsNewAppVersion: string;
}

export interface ToolbarButton {
  name: string;
  icon: string;
  clickHandler: () => void;
}

export interface ToolbarState {
  title: string;
  actions: ToolbarButton[];
  isBackButtonVisible: boolean;
  isFabVisible: boolean;
}

export interface TransactionsState {
  transactionNames: TransactionName[];
}

export interface SyncState {
  isSyncing: boolean;
  lastSync: Date | null;
  isOnline: boolean;
  pendingOpsCount: number;
}
