import type { AppState, Category, CategoryIconKey } from '../types/finance';

export const CURRENT_SCHEMA_VERSION = 1;

export const STORAGE_KEY = 'adham_finance_state_v1';
export const SAFETY_BACKUP_KEY = 'adham_finance_safety_backup_v1';

export const DEFAULT_EXPENSE_CATEGORIES: Category[] = [
  { id: 'exp_food', name: 'Food & Drinks', icon: 'utensils', color: '#69D99D', isDefault: true },
  { id: 'exp_transport', name: 'Transportation', icon: 'car', color: '#7BB8E6', isDefault: true },
  { id: 'exp_shopping', name: 'Shopping', icon: 'shopping-bag', color: '#E6B38A', isDefault: true },
  { id: 'exp_entertainment', name: 'Entertainment', icon: 'film', color: '#C99CE6', isDefault: true },
  { id: 'exp_education', name: 'Education', icon: 'graduation-cap', color: '#8AC5E6', isDefault: true },
  { id: 'exp_personal_care', name: 'Personal Care', icon: 'sparkles', color: '#E6A0C4', isDefault: true },
  { id: 'exp_technology', name: 'Technology', icon: 'laptop', color: '#A7D9BA', isDefault: true },
  { id: 'exp_subscriptions', name: 'Subscriptions', icon: 'repeat', color: '#D4B97E', isDefault: true },
  { id: 'exp_health', name: 'Health', icon: 'heart-pulse', color: '#E68A8A', isDefault: true },
  { id: 'exp_other', name: 'Other', icon: 'more-horizontal', color: '#A7B7AE', isDefault: true },
];

export const DEFAULT_INCOME_CATEGORIES: Category[] = [
  { id: 'inc_allowance', name: 'Allowance', icon: 'wallet', color: '#69D99D', isDefault: true },
  { id: 'inc_gifts', name: 'Gifts', icon: 'gift', color: '#A7D9BA', isDefault: true },
  { id: 'inc_work', name: 'Work', icon: 'briefcase', color: '#299D72', isDefault: true },
  { id: 'inc_other', name: 'Other', icon: 'coins', color: '#A7B7AE', isDefault: true },
];

export const CATEGORY_ICON_OPTIONS: { key: CategoryIconKey; label: string }[] = [
  { key: 'utensils', label: 'Food' },
  { key: 'coffee', label: 'Coffee' },
  { key: 'car', label: 'Transport' },
  { key: 'shopping-bag', label: 'Shopping' },
  { key: 'film', label: 'Fun' },
  { key: 'graduation-cap', label: 'Study' },
  { key: 'sparkles', label: 'Care' },
  { key: 'laptop', label: 'Tech' },
  { key: 'smartphone', label: 'Phone' },
  { key: 'repeat', label: 'Subs' },
  { key: 'heart-pulse', label: 'Health' },
  { key: 'home', label: 'Home' },
  { key: 'plane', label: 'Travel' },
  { key: 'book-open', label: 'Books' },
  { key: 'dumbbell', label: 'Fitness' },
  { key: 'music', label: 'Music' },
  { key: 'wrench', label: 'Repair' },
  { key: 'credit-card', label: 'Bills' },
  { key: 'wallet', label: 'Wallet' },
  { key: 'gift', label: 'Gift' },
  { key: 'briefcase', label: 'Work' },
  { key: 'coins', label: 'Coins' },
  { key: 'piggy-bank', label: 'Savings' },
  { key: 'target', label: 'Goal' },
  { key: 'shield', label: 'Safety' },
  { key: 'landmark', label: 'Bank' },
  { key: 'trending-up', label: 'Growth' },
  { key: 'more-horizontal', label: 'Other' },
];

export const CATEGORY_COLOR_OPTIONS: { hex: string; label: string }[] = [
  { hex: '#69D99D', label: 'Mint' },
  { hex: '#299D72', label: 'Forest' },
  { hex: '#A7D9BA', label: 'Sage' },
  { hex: '#7BB8E6', label: 'Sky' },
  { hex: '#8AC5E6', label: 'Mist' },
  { hex: '#D4B97E', label: 'Sand' },
  { hex: '#E6B38A', label: 'Amber' },
  { hex: '#E68A8A', label: 'Coral' },
  { hex: '#E6A0C4', label: 'Rose' },
  { hex: '#C99CE6', label: 'Iris' },
  { hex: '#A7B7AE', label: 'Slate' },
];

export const CURRENCY_OPTIONS: { code: string; label: string }[] = [
  { code: 'EGP', label: 'EGP — Egyptian Pound' },
  { code: 'USD', label: 'USD — US Dollar' },
  { code: 'EUR', label: 'EUR — Euro' },
  { code: 'GBP', label: 'GBP — British Pound' },
  { code: 'SAR', label: 'SAR — Saudi Riyal' },
  { code: 'AED', label: 'AED — UAE Dirham' },
];

export function createDefaultState(): AppState {
  return {
    schemaVersion: CURRENT_SCHEMA_VERSION,
    startingBalance: 0,
    settings: {
      currency: 'EGP',
      lastExpenseCategoryId: DEFAULT_EXPENSE_CATEGORIES[0].id,
      lastIncomeCategoryId: DEFAULT_INCOME_CATEGORIES[0].id,
      startingBalanceConfigured: false,
    },
    expenseCategories: DEFAULT_EXPENSE_CATEGORIES.map((c) => ({ ...c })),
    incomeCategories: DEFAULT_INCOME_CATEGORIES.map((c) => ({ ...c })),
    transactions: [],
    savingsGoals: [],
    savingsEntries: [],
  };
}

export function generateId(prefix: string): string {
  const random =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().slice(0, 8)
      : Math.random().toString(36).slice(2, 10);
  return `${prefix}_${Date.now().toString(36)}_${random}`;
}
