export type Uuid = string;

export interface AccountType {
  id: number;
  name: string;
  withdrawalName: string;
  depositName: string;
  depositDefault: boolean;
}

export interface CurrentBalance {
  id: Uuid;
  accountId: string;
  amount: number;
  futureAmount: number;
}

export interface Account {
  id: Uuid;
  accountTypeId: number;
  accountType?: AccountType;
  ownerId?: string;
  name: string;
  startingBalance?: number;
  order?: number;
  balance?: CurrentBalance;
}

// eslint-disable-next-line no-shadow
export enum TransactionType {
  deposit = 'deposit',
  withdrawal = 'withdrawal'
}

// eslint-disable-next-line no-shadow
export enum IteratorType {
  daily = 1,
  weekly = 2,
  monthly = 3,
  yearly = 4
}

export interface Transaction {
  id: Uuid;
  accountId: string;
  recurrengTransactionId?: number;
  type: TransactionType;
  transactionDate: string;
  name?: string;
  transactionNameId?: string;
  amount: number;
  notes: TransactionNote;
  cleared: boolean;
}

export interface TransactionNote {
  id: Uuid;
  transactionId: string;
  note: string;
}

export interface TransactionName {
  id: Uuid;
  userId: string;
  name: string;
}

export interface RecurringTransaction {
  id: Uuid;
  name: string;
  description?: string;
  frequency: number;
  iterator: IteratorType;
  createPriorToIterator: number;
  start: string;
  end?: string | null;
  accountId: string;
  transactionNameId?: string;
  transactionName?: string | TransactionName; // string on POST/PUT request, TransactionName on GET response
  type: TransactionType;
  amount: number;
  cleared: boolean;
  lastRun?: string | null;
}

export interface Role {
  id: number;
  name: string;
  isActive: boolean;
}

export interface User {
  id: Uuid;
  username: string;
  email: string;
  name: string;
  reward: string;
  roles: Role[];
  accounts: Account[];
}
