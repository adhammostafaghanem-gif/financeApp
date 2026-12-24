import type {
  AppState,
  Category,
  CategoryBreakdownItem,
  SavingsEntry,
  SavingsGoal,
  Transaction,
  TransactionType,
} from '../types/finance';

export interface FinancialSummary {
  totalIncome: number;
  totalExpenses: number;
  totalBalance: number;
  totalSavings: number;
  availableBalance: number;
  monthlyIncome: number;
  monthlyExpenses: number;
  monthlyNetCashflow: number;
  monthlySavingsRate: number;
  monthlyContributions: number;
  monthlyWithdrawals: number;
}

export function roundMoney(value: number): number {
  return Math.round((Number.isFinite(value) ? value : 0) * 100) / 100;
}

export function getGoalBalance(goalId: string, entries: SavingsEntry[]): number {
  let total = 0;
  for (const entry of entries) {
    if (entry.goalId !== goalId) continue;
    total += entry.type === 'contribution' ? entry.amount : -entry.amount;
  }
  return roundMoney(Math.max(0, total));
}

export function computeFinancialSummary(
  state: AppState,
  monthKey: string
): FinancialSummary {
  let totalIncome = 0;
  let totalExpenses = 0;
  let monthlyIncome = 0;
  let monthlyExpenses = 0;

  for (const tx of state.transactions) {
    const inMonth = tx.date.startsWith(monthKey);
    if (tx.type === 'income') {
      totalIncome += tx.amount;
      if (inMonth) monthlyIncome += tx.amount;
    } else {
      totalExpenses += tx.amount;
      if (inMonth) monthlyExpenses += tx.amount;
    }
  }

  let totalContributions = 0;
  let totalWithdrawals = 0;
  let monthlyContributions = 0;
  let monthlyWithdrawals = 0;

  const validGoalIds = new Set(state.savingsGoals.map((g) => g.id));
  for (const entry of state.savingsEntries) {
    if (!validGoalIds.has(entry.goalId)) continue;
    const inMonth = entry.date.startsWith(monthKey);
    if (entry.type === 'contribution') {
      totalContributions += entry.amount;
      if (inMonth) monthlyContributions += entry.amount;
    } else {
      totalWithdrawals += entry.amount;
      if (inMonth) monthlyWithdrawals += entry.amount;
    }
  }

  // Savings are strictly kept separate from ordinary expenses to avoid double counting.
  // Total Balance = Starting Balance + All Income - All Expenses
  // Total Savings = All Goal Contributions - All Goal Withdrawals
  // Available Balance = Total Balance - Total Savings
  const totalBalance = roundMoney(state.startingBalance + totalIncome - totalExpenses);
  const totalSavings = roundMoney(Math.max(0, totalContributions - totalWithdrawals));
  const availableBalance = roundMoney(totalBalance - totalSavings);
  const monthlyNetCashflow = roundMoney(monthlyIncome - monthlyExpenses);
  const monthlySavingsRate =
    monthlyIncome > 0
      ? roundMoney((monthlyNetCashflow / monthlyIncome) * 100)
      : 0;

  return {
    totalIncome: roundMoney(totalIncome),
    totalExpenses: roundMoney(totalExpenses),
    totalBalance,
    totalSavings,
    availableBalance,
    monthlyIncome: roundMoney(monthlyIncome),
    monthlyExpenses: roundMoney(monthlyExpenses),
    monthlyNetCashflow,
    monthlySavingsRate,
    monthlyContributions: roundMoney(monthlyContributions),
    monthlyWithdrawals: roundMoney(monthlyWithdrawals),
  };
}

export function getGoalProgressPercent(goal: SavingsGoal, balance: number): number {
  if (goal.targetAmount <= 0) return 0;
  return Math.min(100, Math.round((balance / goal.targetAmount) * 100));
}

export function getMonthlyCategoryBreakdown(
  transactions: Transaction[],
  categories: Category[],
  monthKey: string,
  type: TransactionType
): CategoryBreakdownItem[] {
  const categoryMap = new Map(categories.map((c) => [c.id, c]));
  const totals = new Map<string, { total: number; count: number }>();
  let grandTotal = 0;

  for (const tx of transactions) {
    if (tx.type !== type || !tx.date.startsWith(monthKey)) continue;
    const prev = totals.get(tx.categoryId) ?? { total: 0, count: 0 };
    totals.set(tx.categoryId, {
      total: roundMoney(prev.total + tx.amount),
      count: prev.count + 1,
    });
    grandTotal += tx.amount;
  }

  const items: CategoryBreakdownItem[] = [];
  totals.forEach((value, categoryId) => {
    const cat = categoryMap.get(categoryId);
    items.push({
      categoryId,
      name: cat?.name ?? 'Uncategorized',
      icon: cat?.icon ?? 'more-horizontal',
      color: cat?.color ?? '#A7B7AE',
      total: value.total,
      count: value.count,
      percentage: grandTotal > 0 ? Math.round((value.total / grandTotal) * 100) : 0,
    });
  });

  return items.sort((a, b) => b.total - a.total);
}

export function countTransactionsForCategory(
  transactions: Transaction[],
  categoryId: string
): number {
  let count = 0;
  for (const tx of transactions) {
    if (tx.categoryId === categoryId) count += 1;
  }
  return count;
}

export function sortTransactionsNewest(transactions: Transaction[]): Transaction[] {
  return [...transactions].sort((a, b) => {
    if (a.date !== b.date) return b.date.localeCompare(a.date);
    return b.createdAt.localeCompare(a.createdAt);
  });
}

export function sortSavingsEntriesNewest(entries: SavingsEntry[]): SavingsEntry[] {
  return [...entries].sort((a, b) => {
    if (a.date !== b.date) return b.date.localeCompare(a.date);
    return b.createdAt.localeCompare(a.createdAt);
  });
}
