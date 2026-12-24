import { useState } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Pencil,
  Plus,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import type { SavingsEntry, SavingsEntryType, SavingsGoal } from '../types/finance';
import { getGoalProgressPercent, sortSavingsEntriesNewest } from '../lib/calculations';
import { formatCurrency, formatShortDate } from '../lib/format';
import { CategoryIconBadge } from '../lib/icons';

interface GoalsViewProps {
  currency: string;
  totalSavings: number;
  availableBalance: number;
  goals: SavingsGoal[];
  entries: SavingsEntry[];
  goalBalances: Record<string, number>;
  onCreateGoal: () => void;
  onEditGoal: (goal: SavingsGoal) => void;
  onDeleteGoal: (goal: SavingsGoal) => void;
  onToggleComplete: (goal: SavingsGoal) => void;
  onAddEntry: (goalId: string, type: SavingsEntryType) => void;
  onDeleteEntry: (entryId: string) => void;
}

export function GoalsView({
  currency,
  totalSavings,
  availableBalance,
  goals,
  entries,
  goalBalances,
  onCreateGoal,
  onEditGoal,
  onDeleteGoal,
  onToggleComplete,
  onAddEntry,
  onDeleteEntry,
}: GoalsViewProps) {
  const [expandedGoalId, setExpandedGoalId] = useState<string | null>(null);

  const activeGoals = goals.filter((g) => !g.isCompleted);
  const completedGoals = goals.filter((g) => g.isCompleted);

  const renderGoalCard = (goal: SavingsGoal) => {
    const balance = goalBalances[goal.id] ?? 0;
    const percent = getGoalProgressPercent(goal, balance);
    const remaining = Math.max(0, goal.targetAmount - balance);
    const goalEntries = sortSavingsEntriesNewest(
      entries.filter((entry) => entry.goalId === goal.id)
    );
    const isExpanded = expandedGoalId === goal.id;

    return (
      <article
        key={goal.id}
        className="rounded-3xl bg-[#1C2C27] border border-[#30453B] p-5 space-y-4"
      >
        <div className="flex items-start gap-3.5">
          <CategoryIconBadge icon={goal.icon} color={goal.color} size="lg" />
          <div className="min-w-0 flex-1">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <h3 className="text-base font-semibold text-[#F0F7F1] truncate">
                  {goal.name}
                </h3>
                <p className="text-xs text-[#A7B7AE] mt-0.5 tabular-nums">
                  {goal.isCompleted ? 'Completed' : `${percent}% complete`}
                  {goal.targetDate ? ` · Target ${formatShortDate(goal.targetDate)}` : ''}
                </p>
              </div>
              <div className="flex items-center gap-1 shrink-0 -mr-1.5 -mt-1">
                <button
                  type="button"
                  onClick={() => onEditGoal(goal)}
                  className="min-w-[40px] min-h-[40px] inline-flex items-center justify-center rounded-xl text-[#A7B7AE] hover:text-[#F0F7F1] hover:bg-[#253831] transition-colors"
                  aria-label={`Edit ${goal.name}`}
                >
                  <Pencil className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onDeleteGoal(goal)}
                  className="min-w-[40px] min-h-[40px] inline-flex items-center justify-center rounded-xl text-[#A7B7AE] hover:text-[#E68A8A] hover:bg-[#253831] transition-colors"
                  aria-label={`Delete ${goal.name}`}
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Balance + Green Progress Bar */}
        <div className="space-y-2">
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-xl font-bold text-[#69D99D] tabular-nums">
              {formatCurrency(balance, currency)}
            </span>
            <span className="text-xs text-[#A7B7AE] tabular-nums">
              of {formatCurrency(goal.targetAmount, currency)}
            </span>
          </div>
          <div className="h-2.5 rounded-full bg-[#17231F] overflow-hidden">
            <div
              className="h-full rounded-full bg-[#69D99D] transition-all duration-300"
              style={{ width: `${percent}%` }}
            />
          </div>
          {!goal.isCompleted && (
            <p className="text-xs text-[#A7B7AE] tabular-nums">
              {remaining > 0
                ? `${formatCurrency(remaining, currency)} remaining`
                : 'Target reached — ready to mark complete'}
            </p>
          )}
        </div>

        {/* Action Row */}
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => onAddEntry(goal.id, 'contribution')}
            className="flex-1 min-w-[120px] min-h-[44px] px-3.5 rounded-xl bg-[#69D99D] text-[#101B19] text-sm font-semibold inline-flex items-center justify-center gap-1.5 hover:bg-[#7de0ab] active:scale-[0.98] transition-all whitespace-nowrap"
          >
            <Plus className="w-4 h-4" strokeWidth={2.3} />
            Contribute
          </button>
          <button
            type="button"
            disabled={balance <= 0}
            onClick={() => onAddEntry(goal.id, 'withdrawal')}
            className="flex-1 min-w-[110px] min-h-[44px] px-3.5 rounded-xl bg-[#253831] border border-[#30453B] text-[#F0F7F1] text-sm font-medium inline-flex items-center justify-center gap-1.5 hover:border-[#E68A8A]/50 disabled:opacity-40 disabled:cursor-not-allowed active:scale-[0.98] transition-all whitespace-nowrap"
          >
            Withdraw
          </button>
          <button
            type="button"
            onClick={() => onToggleComplete(goal)}
            className="min-h-[44px] px-3.5 rounded-xl bg-[#17231F] border border-[#30453B] text-xs font-semibold text-[#A7D9BA] inline-flex items-center justify-center gap-1.5 hover:border-[#69D99D]/50 transition-colors whitespace-nowrap"
          >
            {goal.isCompleted ? (
              <>
                <RotateCcw className="w-3.5 h-3.5" />
                Reopen
              </>
            ) : (
              <>
                <CheckCircle2 className="w-3.5 h-3.5" />
                Complete
              </>
            )}
          </button>
        </div>

        {/* Expandable Contribution History */}
        <div className="pt-3 border-t border-[#30453B]/75">
          <button
            type="button"
            onClick={() => setExpandedGoalId(isExpanded ? null : goal.id)}
            className="w-full min-h-[36px] flex items-center justify-between text-xs font-medium text-[#A7B7AE] hover:text-[#F0F7F1] transition-colors"
          >
            <span className="tabular-nums">
              History ({goalEntries.length} {goalEntries.length === 1 ? 'entry' : 'entries'})
            </span>
            {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>

          {isExpanded && (
            <div className="mt-2.5 divide-y divide-[#30453B]/60">
              {goalEntries.length === 0 ? (
                <p className="py-2 text-xs text-[#A7B7AE]">
                  No contributions or withdrawals recorded yet.
                </p>
              ) : (
                goalEntries.map((entry) => {
                  const isContribution = entry.type === 'contribution';
                  return (
                    <div
                      key={entry.id}
                      className="py-2.5 flex items-center gap-3"
                    >
                      {isContribution ? (
                        <ArrowDownLeft className="w-4 h-4 text-[#69D99D] shrink-0" />
                      ) : (
                        <ArrowUpRight className="w-4 h-4 text-[#E68A8A] shrink-0" />
                      )}
                      <div className="min-w-0 flex-1">
                        <p className="text-sm text-[#F0F7F1] truncate">
                          {isContribution ? 'Contribution' : 'Withdrawal'}
                        </p>
                        <p className="text-xs text-[#A7B7AE] truncate">
                          {formatShortDate(entry.date)}
                          {entry.note ? ` · ${entry.note}` : ''}
                        </p>
                      </div>
                      <span
                        className={`text-sm font-semibold tabular-nums whitespace-nowrap ${
                          isContribution ? 'text-[#69D99D]' : 'text-[#E68A8A]'
                        }`}
                      >
                        {isContribution ? '+' : '-'}
                        {formatCurrency(entry.amount, currency)}
                      </span>
                      <button
                        type="button"
                        onClick={() => onDeleteEntry(entry.id)}
                        className="min-w-[36px] min-h-[36px] -mr-2 inline-flex items-center justify-center rounded-lg text-[#A7B7AE] hover:text-[#E68A8A]"
                        aria-label="Remove savings entry"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  );
                })
              )}
            </div>
          )}
        </div>
      </article>
    );
  };

  return (
    <div className="space-y-5">
      {/* Savings Summary Banner */}
      <section className="rounded-3xl bg-[#1C2C27] border border-[#30453B] p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-[#A7B7AE]">Total Saved Across Goals</p>
          <p className="mt-1 text-3xl font-bold font-display text-[#69D99D] tabular-nums">
            {formatCurrency(totalSavings, currency)}
          </p>
          <p className="mt-1 text-xs text-[#A7B7AE] tabular-nums">
            Available outside goals: {formatCurrency(availableBalance, currency)} · Kept separate from expenses
          </p>
        </div>
        <button
          type="button"
          onClick={onCreateGoal}
          className="min-h-[48px] px-5 rounded-xl bg-[#69D99D] text-[#101B19] text-sm font-semibold inline-flex items-center justify-center gap-2 hover:bg-[#7de0ab] active:scale-[0.98] transition-all whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" strokeWidth={2.4} />
          New Goal
        </button>
      </section>

      {/* Goals Grid */}
      {goals.length === 0 ? (
        <section className="rounded-3xl bg-[#1C2C27] border border-[#30453B] px-5 py-12 text-center space-y-3">
          <h3 className="text-base font-semibold text-[#F0F7F1]">
            Start your first savings goal
          </h3>
          <p className="text-sm text-[#A7B7AE] max-w-sm mx-auto leading-relaxed">
            Set targets for an emergency fund, laptop, travel, or anything else. Contributions track separately from everyday spending.
          </p>
        </section>
      ) : (
        <div className="space-y-6">
          {activeGoals.length > 0 && (
            <div className="space-y-3">
              <h2 className="text-sm font-semibold text-[#A7B7AE] px-1">
                Active Goals ({activeGoals.length})
              </h2>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {activeGoals.map(renderGoalCard)}
              </div>
            </div>
          )}

          {completedGoals.length > 0 && (
            <div className="space-y-3">
              <h2 className="text-sm font-semibold text-[#A7B7AE] px-1">
                Completed ({completedGoals.length})
              </h2>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {completedGoals.map(renderGoalCard)}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
