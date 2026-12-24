export type TransactionType = 'income' | 'expense';
export type SavingsEntryType = 'contribution' | 'withdrawal';
export type TabId = 'home' | 'activity' | 'goals' | 'settings';

export type CategoryIconKey =
  | 'utensils'
  | 'car'
  | 'shopping-bag'
  | 'film'
  | 'graduation-cap'
  | 'sparkles'
  | 'laptop'
  | 'repeat'
  | 'heart-pulse'
  | 'more-horizontal'
  | 'wallet'
  | 'gift'
  | 'briefcase'
  | 'coins'
  | 'home'
  | 'coffee'
  | 'plane'
  | 'smartphone'
  | 'book-open'
  | 'dumbbell'
  | 'shield'
  | 'target'
  | 'landmark'
  | 'music'
  | 'wrench'
  | 'credit-card'
  | 'piggy-bank'
  | 'trending-up';

export interface Category {
  id: string;
  name: string;
  icon: CategoryIconKey;
  color: string;
  isDefault: boolean;
}

export interface Transaction {
  id: string;
  type: TransactionType;
  amount: number;
  categoryId: string;
  date: string; // YYYY-MM-DD
  note?: string;
  createdAt: string; // ISO
  updatedAt: string; // ISO
}

export interface SavingsGoal {
  id: string;
  name: string;
  targetAmount: number;
  icon: CategoryIconKey;
  color: string;
  targetDate?: string; // YYYY-MM-DD
  isCompleted: boolean;
  completedAt?: string;
  createdAt: string;
}

export interface SavingsEntry {
  id: string;
  goalId: string;
  type: SavingsEntryType;
  amount: number;
  date: string; // YYYY-MM-DD
  note?: string;
  createdAt: string;
}

export interface AppSettings {
  currency: string;
  lastExpenseCategoryId: string | null;
  lastIncomeCategoryId: string | null;
  startingBalanceConfigured: boolean;
}

export interface AppState {
  schemaVersion: number;
  startingBalance: number;
  settings: AppSettings;
  expenseCategories: Category[];
  incomeCategories: Category[];
  transactions: Transaction[];
  savingsGoals: SavingsGoal[];
  savingsEntries: SavingsEntry[];
}

export interface BackupEnvelope {
  app: 'Adham Finance';
  schemaVersion: number;
  exportedAt: string;
  counts: {
    transactions: number;
    expenseCategories: number;
    incomeCategories: number;
    savingsGoals: number;
    savingsEntries: number;
  };
  data: AppState;
}

export interface BackupPreview {
  fileName: string;
  exportedAt: string;
  schemaVersion: number;
  startingBalance: number;
  currency: string;
  counts: {
    transactions: number;
    expenseCategories: number;
    incomeCategories: number;
    savingsGoals: number;
    savingsEntries: number;
  };
  data: AppState;
}

export interface SafetySnapshotMeta {
  savedAt: string;
  reason: 'pre-restore' | 'manual';
  transactionCount: number;
  goalCount: number;
}

export interface ToastMessage {
  id: string;
  message: string;
  tone: 'success' | 'error' | 'info';
}

export interface CategoryBreakdownItem {
  categoryId: string;
  name: string;
  icon: CategoryIconKey;
  color: string;
  total: number;
  count: number;
  percentage: number;
}
