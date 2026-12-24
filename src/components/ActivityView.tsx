import { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Plus, Search, X } from 'lucide-react';
import type { Category, Transaction, TransactionType } from '../types/finance';
import {
  getMonthlyCategoryBreakdown,
  sortTransactionsNewest,
} from '../lib/calculations';
import {
  formatCurrency,
  formatDisplayDate,
  formatMonthLabel,
  shiftMonth,
} from '../lib/format';
import { CategoryIconBadge } from '../lib/icons';

interface ActivityViewProps {
  currency: string;
  selectedMonth: string;
  transactions: Transaction[];
  expenseCategories: Category[];
  incomeCategories: Category[];
  categoriesById: Map<string, Category>;
  onMonthChange: (monthKey: string) => void;
  onEditTransaction: (tx: Transaction) => void;
  onAddTransaction: (type: TransactionType) => void;
}

export function ActivityView({
  currency,
  selectedMonth,
  transactions,
  expenseCategories,
  incomeCategories,
  categoriesById,
  onMonthChange,
  onEditTransaction,
  onAddTransaction,
}: ActivityViewProps) {
  const [filter, setFilter] = useState<'all' | TransactionType>('all');
  const [search, setSearch] = useState('');
  const [breakdownType, setBreakdownType] = useState<TransactionType>('expense');

  const monthTransactions = useMemo(() => {
    return transactions.filter((tx) => tx.date.startsWith(selectedMonth));
  }, [transactions, selectedMonth]);

  const monthTotals = useMemo(() => {
    let income = 0;
    let expense = 0;
    for (const tx of monthTransactions) {
      if (tx.type === 'income') income += tx.amount;
      else expense += tx.amount;
    }
    return { income, expense, net: income - expense };
  }, [monthTransactions]);

  const filteredTransactions = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = monthTransactions.filter((tx) => {
      if (filter !== 'all' && tx.type !== filter) return false;
      if (!q) return true;
      const catName = categoriesById.get(tx.categoryId)?.name.toLowerCase() ?? '';
      const noteText = tx.note?.toLowerCase() ?? '';
      return catName.includes(q) || noteText.includes(q) || tx.date.includes(q);
    });
    return sortTransactionsNewest(list);
  }, [monthTransactions, filter, search, categoriesById]);

  const groupedByDate = useMemo(() => {
    const groups: { date: string; items: Transaction[] }[] = [];
    for (const tx of filteredTransactions) {
      const last = groups[groups.length - 1];
      if (last && last.date === tx.date) {
        last.items.push(tx);
      } else {
        groups.push({ date: tx.date, items: [tx] });
      }
    }
    return groups;
  }, [filteredTransactions]);

  const breakdown = useMemo(() => {
    return getMonthlyCategoryBreakdown(
      monthTransactions,
      breakdownType === 'expense' ? expenseCategories : incomeCategories,
      selectedMonth,
      breakdownType
    );
  }, [monthTransactions, breakdownType, expenseCategories, incomeCategories, selectedMonth]);

  return (
    <div className="space-y-5">
      {/* Month Switcher + Summary */}
      <section className="rounded-3xl bg-[#1C2C27] border border-[#30453B] p-4 sm:p-5">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => onMonthChange(shiftMonth(selectedMonth, -1))}
            className="min-w-[44px] min-h-[44px] rounded-xl bg-[#17231F] border border-[#30453B]/80 inline-flex items-center justify-center text-[#F0F7F1] hover:border-[#69D99D]/50 transition-colors"
            aria-label="Previous month"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <h2 className="text-base sm:text-lg font-semibold text-[#F0F7F1]">
            {formatMonthLabel(selectedMonth)}
          </h2>
          <button
            type="button"
            onClick={() => onMonthChange(shiftMonth(selectedMonth, 1))}
            className="min-w-[44px] min-h-[44px] rounded-xl bg-[#17231F] border border-[#30453B]/80 inline-flex items-center justify-center text-[#F0F7F1] hover:border-[#69D99D]/50 transition-colors"
            aria-label="Next month"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>

        <div className="mt-4 pt-4 border-t border-[#30453B]/80 grid grid-cols-3 gap-2 text-center">
          <div>
            <p className="text-xs text-[#A7B7AE]">Income</p>
            <p className="mt-1 text-sm sm:text-base font-semibold text-[#69D99D] tabular-nums">
              {formatCurrency(monthTotals.income, currency, { hideDecimalsIfWhole: true })}
            </p>
          </div>
          <div>
            <p className="text-xs text-[#A7B7AE]">Expenses</p>
            <p className="mt-1 text-sm sm:text-base font-semibold text-[#E68A8A] tabular-nums">
              {formatCurrency(monthTotals.expense, currency, { hideDecimalsIfWhole: true })}
            </p>
          </div>
          <div>
            <p className="text-xs text-[#A7B7AE]">Net</p>
            <p
              className={`mt-1 text-sm sm:text-base font-semibold tabular-nums ${
                monthTotals.net < 0 ? 'text-[#E68A8A]' : 'text-[#F0F7F1]'
              }`}
            >
              {formatCurrency(monthTotals.net, currency, {
                showSign: true,
                hideDecimalsIfWhole: true,
              })}
            </p>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Monthly Category Breakdown */}
        <section className="lg:col-span-5 rounded-3xl bg-[#1C2C27] border border-[#30453B] p-5">
          <div className="flex items-center justify-between gap-2 mb-4">
            <h3 className="text-base font-semibold text-[#F0F7F1]">By Category</h3>
            <div className="flex items-center p-1 rounded-xl bg-[#17231F] border border-[#30453B]/75">
              <button
                type="button"
                onClick={() => setBreakdownType('expense')}
                className={`px-3 min-h-[34px] rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                  breakdownType === 'expense'
                    ? 'bg-[#253831] text-[#E68A8A]'
                    : 'text-[#A7B7AE]'
                }`}
              >
                Expenses
              </button>
              <button
                type="button"
                onClick={() => setBreakdownType('income')}
                className={`px-3 min-h-[34px] rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                  breakdownType === 'income'
                    ? 'bg-[#253831] text-[#69D99D]'
                    : 'text-[#A7B7AE]'
                }`}
              >
                Income
              </button>
            </div>
          </div>

          {breakdown.length === 0 ? (
            <p className="text-sm text-[#A7B7AE] py-3">
              No {breakdownType} entries in {formatMonthLabel(selectedMonth)}.
            </p>
          ) : (
            <div className="space-y-3.5">
              {breakdown.map((item) => (
                <div key={item.categoryId} className="space-y-1.5">
                  <div className="flex items-center gap-2.5">
                    <CategoryIconBadge icon={item.icon} color={item.color} size="sm" />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="text-sm font-medium text-[#F0F7F1] truncate">
                          {item.name}
                        </span>
                        <span className="text-sm font-semibold text-[#F0F7F1] tabular-nums shrink-0">
                          {formatCurrency(item.total, currency, { hideDecimalsIfWhole: true })}
                        </span>
                      </div>
                      <p className="text-xs text-[#A7B7AE] tabular-nums">
                        {item.count} {item.count === 1 ? 'entry' : 'entries'} · {item.percentage}%
                      </p>
                    </div>
                  </div>
                  <div className="h-1.5 rounded-full bg-[#17231F] overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{
                        width: `${Math.max(4, item.percentage)}%`,
                        backgroundColor: breakdownType === 'expense' ? '#E68A8A' : '#69D99D',
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Transactions Ledger */}
        <section className="lg:col-span-7 space-y-3.5">
          {/* Filters + Search */}
          <div className="space-y-2.5">
            <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-[#17231F] border border-[#30453B]">
              {(['all', 'expense', 'income'] as const).map((key) => {
                const active = filter === key;
                const label = key === 'all' ? 'All' : key === 'expense' ? 'Expenses' : 'Income';
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setFilter(key)}
                    className={`min-h-[40px] rounded-lg text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-[#253831] text-[#F0F7F1]'
                        : 'text-[#A7B7AE] hover:text-[#F0F7F1]'
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-2.5 min-h-[46px] px-3.5 rounded-xl bg-[#1C2C27] border border-[#30453B] focus-within:border-[#69D99D] transition-colors">
              <Search className="w-4 h-4 text-[#A7B7AE] shrink-0" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search category or note"
                className="flex-1 bg-transparent text-sm text-[#F0F7F1] placeholder:text-[#A7B7AE]/60 focus:outline-none"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch('')}
                  className="min-w-[32px] min-h-[32px] -mr-1 inline-flex items-center justify-center rounded-lg text-[#A7B7AE] hover:text-[#F0F7F1]"
                  aria-label="Clear search"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          {/* List */}
          {groupedByDate.length === 0 ? (
            <div className="rounded-3xl bg-[#1C2C27] border border-[#30453B] px-5 py-10 text-center space-y-3">
              <p className="text-sm text-[#A7B7AE]">
                {search
                  ? 'No matching transactions found.'
                  : `No transactions recorded for ${formatMonthLabel(selectedMonth)}.`}
              </p>
              {!search && (
                <button
                  type="button"
                  onClick={() => onAddTransaction(filter === 'income' ? 'income' : 'expense')}
                  className="min-h-[44px] px-4 inline-flex items-center gap-1.5 rounded-xl bg-[#69D99D] text-[#101B19] text-sm font-semibold hover:bg-[#7de0ab]"
                >
                  <Plus className="w-4 h-4" strokeWidth={2.4} />
                  Add {filter === 'income' ? 'Income' : 'Expense'}
                </button>
              )}
            </div>
          ) : (
            <div className="space-y-4">
              {groupedByDate.map((group) => (
                <div key={group.date} className="space-y-2">
                  <h4 className="px-1 text-xs font-medium text-[#A7B7AE]">
                    {formatDisplayDate(group.date)} · {group.date}
                  </h4>
                  <div className="rounded-2xl bg-[#1C2C27] border border-[#30453B] overflow-hidden divide-y divide-[#30453B]/65">
                    {group.items.map((tx) => {
                      const cat = categoriesById.get(tx.categoryId);
                      const isExpense = tx.type === 'expense';
                      return (
                        <button
                          key={tx.id}
                          type="button"
                          onClick={() => onEditTransaction(tx)}
                          className="w-full min-h-[64px] px-4 py-3 flex items-center gap-3 text-left hover:bg-[#253831]/65 active:bg-[#253831] transition-colors"
                        >
                          <CategoryIconBadge
                            icon={cat?.icon ?? 'more-horizontal'}
                            color={cat?.color ?? '#A7B7AE'}
                          />
                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-medium text-[#F0F7F1] truncate">
                              {cat?.name ?? 'Uncategorized'}
                            </p>
                            {tx.note && (
                              <p className="text-xs text-[#A7B7AE] truncate mt-0.5">
                                {tx.note}
                              </p>
                            )}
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
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
