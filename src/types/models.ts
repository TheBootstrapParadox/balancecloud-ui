export interface AccountType {
  id: number;
  name: string;
  withdrawalName: string;
  depositName: string;
  depositDefault: boolean;
}

export interface CurrentBalance {
  id: string;
  accountId: string;
  amount: number;
  futureAmount: number;
}

export interface Account {
  id: string;
  accountTypeId: number;
  accountType?: AccountType;
  ownerId?: string;
  name: string;
  startingBalance?: number;
  order?: number;
  balance?: CurrentBalance
}

// eslint-disable-next-line no-shadow
export enum TransactionType {
  deposit = 'deposit',
  withdrawal = 'withdrawal'
}

export interface Transaction {
  id: string;
  accountId: string;
  recurrengTransactionId?: number;
  type: TransactionType;
  transactionDate: Date | string;
  name?: string;
  transactionNameId?: string;
  amount: number;
  notes: TransactionNote;
  cleared: boolean;
}

export interface TransactionNote {
  id: string;
  transactionId: string;
  note: string;
}

export interface TransactionName {
  id: string;
  userId: string;
  name: string;
}

export interface Role {
  id: number;
  name: string;
  isActive: boolean;
}

export interface User {
  id: string;
  username: string;
  email: string;
  name: string;
  reward: string;
  roles: Role[];
  accounts: Account[];
}
