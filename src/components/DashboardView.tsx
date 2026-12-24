import { useState, type FormEvent } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  ChevronRight,
  PiggyBank,
  Plus,
} from 'lucide-react';
import type {
  Category,
  SavingsGoal,
  Transaction,
  TransactionType,
} from '../types/finance';
import type { FinancialSummary } from '../lib/calculations';
import { getGoalProgressPercent } from '../lib/calculations';
import { formatCurrency, formatDisplayDate, formatMonthLabel, parseDecimalInput } from '../lib/format';
import { CategoryIconBadge } from '../lib/icons';

interface DashboardViewProps {
  currency: string;
  currentMonth: string;
  summary: FinancialSummary;
  startingBalanceConfigured: boolean;
  hasAnyTransactions: boolean;
  categoriesById: Map<string, Category>;
  recentTransactions: Transaction[];
  savingsGoals: SavingsGoal[];
  goalBalances: Record<string, number>;
  onSaveStartingBalance: (amount: number) => void;
  onQuickAddTransaction: (type: TransactionType) => void;
  onQuickAddSavings: (goalId?: string) => void;
  onEditTransaction: (tx: Transaction) => void;
  onViewAllActivity: () => void;
  onViewGoals: () => void;
}

export function DashboardView({
  currency,
  currentMonth,
  summary,
  startingBalanceConfigured,
  hasAnyTransactions,
  categoriesById,
  recentTransactions,
  savingsGoals,
  goalBalances,
  onSaveStartingBalance,
  onQuickAddTransaction,
  onQuickAddSavings,
  onEditTransaction,
  onViewAllActivity,
  onViewGoals,
}: DashboardViewProps) {
  const [balanceInput, setBalanceInput] = useState('');
  const [balanceError, setBalanceError] = useState('');

  const activeGoals = savingsGoals.filter((g) => !g.isCompleted);

  const handleSetStartingBalance = (e: FormEvent) => {
    e.preventDefault();
    const parsed = parseDecimalInput(balanceInput);
    if (parsed === null) {
      setBalanceError('Enter a valid amount (e.g. 5000).');
      return;
    }
    onSaveStartingBalance(parsed);
    setBalanceInput('');
    setBalanceError('');
  };

  const savingsRateDisplay =
    summary.monthlyIncome > 0
      ? `${summary.monthlySavingsRate > 0 ? '+' : ''}${summary.monthlySavingsRate.toFixed(0)}%`
      : '—';

  const savingsRateColor =
    summary.monthlyIncome === 0
      ? 'text-[#A7B7AE]'
      : summary.monthlySavingsRate >= 0
        ? 'text-[#69D99D]'
        : 'text-[#E68A8A]';

  return (
    <div className="space-y-5">
      {/* First-launch Starting Balance setup */}
      {!startingBalanceConfigured && !hasAnyTransactions && (
        <section className="rounded-2xl bg-[#1C2C27] border border-[#69D99D]/40 p-5">
          <h2 className="text-base font-semibold text-[#F0F7F1]">
            Set your starting balance
          </h2>
          <p className="mt-1 text-sm text-[#A7B7AE] leading-relaxed">
            Enter how much cash or bank balance you currently have in {currency}. You can adjust it anytime in Settings.
          </p>
          <form onSubmit={handleSetStartingBalance} className="mt-4 flex flex-col sm:flex-row gap-2.5">
            <div className="flex-1 flex items-center gap-2 min-h-[48px] px-3.5 rounded-xl bg-[#17231F] border border-[#30453B] focus-within:border-[#69D99D]">
              <span className="text-sm font-semibold text-[#69D99D] shrink-0">
                {currency}
              </span>
              <input
                type="text"
                inputMode="decimal"
                placeholder="0.00"
                value={balanceInput}
                onChange={(e) => {
                  setBalanceInput(e.target.value.replace(/[^0-9.,-]/g, ''));
                  if (balanceError) setBalanceError('');
                }}
                className="w-full bg-transparent text-base font-semibold text-[#F0F7F1] placeholder:text-[#A7B7AE]/40 focus:outline-none tabular-nums"
              />
            </div>
            <button
              type="submit"
              className="min-h-[48px] px-5 rounded-xl bg-[#69D99D] text-[#101B19] text-sm font-semibold hover:bg-[#7de0ab] active:scale-[0.98] transition-all whitespace-nowrap shrink-0"
            >
              Save Balance
            </button>
          </form>
          {balanceError && (
            <p className="mt-2 text-xs text-[#E68A8A]">{balanceError}</p>
          )}
        </section>
      )}

      {/* Top Desktop 2-Column Split / Mobile Stacked */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Hero Balance + Quick Actions Column */}
        <div className="lg:col-span-7 space-y-4">
          <section className="rounded-3xl bg-[#1C2C27] border border-[#30453B] p-5 sm:p-6">
            <p className="text-sm font-medium text-[#A7B7AE]">Total Balance</p>
            <p
              className={`mt-1.5 text-[34px] sm:text-[42px] font-bold font-display leading-tight tracking-tight tabular-nums ${
                summary.totalBalance < 0 ? 'text-[#E68A8A]' : 'text-[#F0F7F1]'
              }`}
            >
              {formatCurrency(summary.totalBalance, currency)}
            </p>

            {/* Available vs Savings Split */}
            <div className="mt-5 pt-4 border-t border-[#30453B] grid grid-cols-2 gap-4">
              <div>
                <p className="text-xs font-medium text-[#A7B7AE]">Available</p>
                <p
                  className={`mt-1 text-lg sm:text-xl font-semibold tabular-nums ${
                    summary.availableBalance < 0 ? 'text-[#E68A8A]' : 'text-[#F0F7F1]'
                  }`}
                >
                  {formatCurrency(summary.availableBalance, currency)}
                </p>
              </div>
              <div>
                <p className="text-xs font-medium text-[#A7B7AE]">Total Savings</p>
                <p className="mt-1 text-lg sm:text-xl font-semibold text-[#69D99D] tabular-nums">
                  {formatCurrency(summary.totalSavings, currency)}
                </p>
              </div>
            </div>
          </section>

          {/* Prominent Quick Actions */}
          <section aria-label="Quick actions" className="grid grid-cols-3 gap-2.5 sm:gap-3">
            <button
              type="button"
              onClick={() => onQuickAddTransaction('expense')}
              className="min-h-[68px] px-2.5 py-3 rounded-2xl bg-[#1C2C27] border border-[#30453B] hover:border-[#E68A8A]/55 flex flex-col items-center justify-center gap-1.5 active:scale-[0.98] transition-all"
            >
              <ArrowUpRight className="w-5 h-5 text-[#E68A8A]" strokeWidth={2.2} />
              <span className="text-xs sm:text-[13px] font-semibold text-[#F0F7F1] whitespace-nowrap">
                Add Expense
              </span>
            </button>

            <button
              type="button"
              onClick={() => onQuickAddTransaction('income')}
              className="min-h-[68px] px-2.5 py-3 rounded-2xl bg-[#1C2C27] border border-[#30453B] hover:border-[#69D99D]/60 flex flex-col items-center justify-center gap-1.5 active:scale-[0.98] transition-all"
            >
              <ArrowDownLeft className="w-5 h-5 text-[#69D99D]" strokeWidth={2.2} />
              <span className="text-xs sm:text-[13px] font-semibold text-[#F0F7F1] whitespace-nowrap">
                Add Income
              </span>
            </button>

            <button
              type="button"
              onClick={() => onQuickAddSavings()}
              className="min-h-[68px] px-2.5 py-3 rounded-2xl bg-[#69D99D] text-[#101B19] hover:bg-[#7de0ab] flex flex-col items-center justify-center gap-1.5 active:scale-[0.98] transition-all"
            >
              <PiggyBank className="w-5 h-5 text-[#101B19]" strokeWidth={2.2} />
              <span className="text-xs sm:text-[13px] font-semibold text-[#101B19] whitespace-nowrap">
                Add Savings
              </span>
            </button>
          </section>
        </div>

        {/* Monthly Snapshot Column */}
        <section className="lg:col-span-5 rounded-3xl bg-[#1C2C27] border border-[#30453B] p-5 sm:p-6">
          <div className="flex items-center justify-between gap-2 mb-4">
            <h2 className="text-base font-semibold text-[#F0F7F1]">Monthly Summary</h2>
            <span className="text-xs text-[#A7B7AE] whitespace-nowrap">
              {formatMonthLabel(currentMonth)}
            </span>
          </div>

          <div className="divide-y divide-[#30453B]/75">
            <div className="flex items-center justify-between py-3 first:pt-0">
              <div className="flex items-center gap-2.5">
                <ArrowDownLeft className="w-4 h-4 text-[#69D99D]" />
                <span className="text-sm text-[#A7B7AE]">Monthly Income</span>
              </div>
              <span className="text-base font-semibold text-[#69D99D] tabular-nums">
                {formatCurrency(summary.monthlyIncome, currency)}
              </span>
            </div>

            <div className="flex items-center justify-between py-3">
              <div className="flex items-center gap-2.5">
                <ArrowUpRight className="w-4 h-4 text-[#E68A8A]" />
                <span className="text-sm text-[#A7B7AE]">Monthly Expenses</span>
              </div>
              <span className="text-base font-semibold text-[#E68A8A] tabular-nums">
                {formatCurrency(summary.monthlyExpenses, currency)}
              </span>
            </div>

            <div className="flex items-center justify-between py-3 last:pb-0">
              <div>
                <p className="text-sm text-[#A7B7AE]">Monthly Savings Rate</p>
                <p className="text-xs text-[#A7B7AE]/75 mt-0.5 tabular-nums">
                  Net {formatCurrency(summary.monthlyNetCashflow, currency, { showSign: true })}
                </p>
              </div>
              <span className={`text-xl font-bold font-display tabular-nums ${savingsRateColor}`}>
                {savingsRateDisplay}
              </span>
            </div>
          </div>

          {summary.monthlyIncome > 0 && (
            <div className="mt-4 pt-3 border-t border-[#30453B]/75">
              <div className="flex items-center justify-between text-xs text-[#A7B7AE] mb-1.5">
                <span>Expense share of income</span>
                <span className="tabular-nums">
                  {Math.min(100, Math.round((summary.monthlyExpenses / summary.monthlyIncome) * 100))}%
                </span>
              </div>
              <div className="h-2 rounded-full bg-[#17231F] overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${
                    summary.monthlyExpenses > summary.monthlyIncome
                      ? 'bg-[#E68A8A]'
                      : 'bg-[#299D72]'
                  }`}
                  style={{
                    width: `${Math.min(100, Math.round((summary.monthlyExpenses / summary.monthlyIncome) * 100))}%`,
                  }}
                />
              </div>
            </div>
          )}
        </section>
      </div>

      {/* Bottom Desktop 2-Column Split: Goals + Recent Transactions */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Recent Transactions */}
        <section className="lg:col-span-7 rounded-3xl bg-[#1C2C27] border border-[#30453B] overflow-hidden">
          <div className="flex items-center justify-between px-5 pt-5 pb-3">
            <h2 className="text-base font-semibold text-[#F0F7F1]">Recent Transactions</h2>
            {recentTransactions.length > 0 && (
              <button
                type="button"
                onClick={onViewAllActivity}
                className="min-h-[36px] px-2 -mr-2 inline-flex items-center gap-0.5 text-xs font-semibold text-[#69D99D] hover:text-[#A7D9BA] transition-colors whitespace-nowrap"
              >
                View all
                <ChevronRight className="w-4 h-4" />
              </button>
            )}
          </div>

          {recentTransactions.length === 0 ? (
            <div className="px-5 pb-6 pt-2 text-center">
              <p className="text-sm text-[#A7B7AE]">
                No transactions yet. Tap Add Expense or Add Income to record your first entry.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-[#30453B]/65">
              {recentTransactions.map((tx) => {
                const cat = categoriesById.get(tx.categoryId);
                const isExpense = tx.type === 'expense';
                return (
                  <button
                    key={tx.id}
                    type="button"
                    onClick={() => onEditTransaction(tx)}
                    className="w-full min-h-[64px] px-5 py-3 flex items-center gap-3.5 text-left hover:bg-[#253831]/65 active:bg-[#253831] transition-colors"
                  >
                    <CategoryIconBadge
                      icon={cat?.icon ?? 'more-horizontal'}
                      color={cat?.color ?? '#A7B7AE'}
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-[#F0F7F1] truncate">
                        {cat?.name ?? 'Uncategorized'}
                      </p>
                      <p className="text-xs text-[#A7B7AE] truncate mt-0.5">
                        {formatDisplayDate(tx.date)}
                        {tx.note ? ` · ${tx.note}` : ''}
                      </p>
                    </div>
                    <span
                      className={`text-sm font-semibold tabular-nums whitespace-nowrap shrink-0 ${
                        isExpense ? 'text-[#E68A8A]' : 'text-[#69D99D]'
                      }`}
                    >
                      {isExpense ? '-' : '+'}
                      {formatCurrency(tx.amount, currency)}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </section>

        {/* Savings Goals Progress */}
        <section className="lg:col-span-5 rounded-3xl bg-[#1C2C27] border border-[#30453B] p-5">
          <div className="flex items-center justify-between mb-3.5">
            <h2 className="text-base font-semibold text-[#F0F7F1]">Savings Goals</h2>
            <button
              type="button"
              onClick={onViewGoals}
              className="min-h-[36px] px-2 -mr-2 inline-flex items-center gap-0.5 text-xs font-semibold text-[#69D99D] hover:text-[#A7D9BA] transition-colors whitespace-nowrap"
            >
              Manage
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          {activeGoals.length === 0 ? (
            <div className="py-3 text-center space-y-3">
              <p className="text-sm text-[#A7B7AE]">
                {savingsGoals.length > 0
                  ? 'All current savings goals are completed.'
                  : 'Create a goal to set money aside separately from everyday expenses.'}
              </p>
              <button
                type="button"
                onClick={onViewGoals}
                className="min-h-[44px] px-4 inline-flex items-center gap-1.5 rounded-xl bg-[#253831] border border-[#30453B] text-sm font-medium text-[#69D99D] hover:border-[#69D99D]/50 transition-colors"
              >
                <Plus className="w-4 h-4" />
                {savingsGoals.length > 0 ? 'View Goals' : 'Create Goal'}
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {activeGoals.slice(0, 3).map((goal) => {
                const balance = goalBalances[goal.id] ?? 0;
                const percent = getGoalProgressPercent(goal, balance);
                return (
                  <div key={goal.id} className="space-y-2">
                    <div className="flex items-center gap-3">
                      <CategoryIconBadge icon={goal.icon} color={goal.color} size="sm" />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-baseline justify-between gap-2">
                          <p className="text-sm font-medium text-[#F0F7F1] truncate">
                            {goal.name}
                          </p>
                          <span className="text-xs font-semibold text-[#69D99D] tabular-nums shrink-0">
                            {percent}%
                          </span>
                        </div>
                        <p className="text-xs text-[#A7B7AE] tabular-nums mt-0.5">
                          {formatCurrency(balance, currency, { hideDecimalsIfWhole: true })} of{' '}
                          {formatCurrency(goal.targetAmount, currency, { hideDecimalsIfWhole: true })}
                        </p>
                      </div>
                    </div>
                    <div className="h-2 rounded-full bg-[#17231F] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#69D99D] transition-all duration-300"
                        style={{ width: `${percent}%` }}
                      />
                    </div>
                  </div>
                );
              })}

              {activeGoals.length > 3 && (
                <button
                  type="button"
                  onClick={onViewGoals}
                  className="text-xs font-medium text-[#A7B7AE] hover:text-[#F0F7F1]"
                >
                  +{activeGoals.length - 3} more active goals
                </button>
              )}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
