import { useEffect, useRef, useState, type FormEvent } from 'react';
import { X, Calendar } from 'lucide-react';
import type { CategoryIconKey, SavingsEntryType, SavingsGoal } from '../types/finance';
import { CATEGORY_COLOR_OPTIONS } from '../lib/defaults';
import { formatCurrency, parseDecimalInput, todayISO } from '../lib/format';
import { getCategoryIcon } from '../lib/icons';

const GOAL_ICON_KEYS: CategoryIconKey[] = [
  'piggy-bank',
  'target',
  'shield',
  'laptop',
  'smartphone',
  'plane',
  'home',
  'car',
  'graduation-cap',
  'heart-pulse',
  'landmark',
  'trending-up',
];

interface GoalFormModalProps {
  open: boolean;
  currency: string;
  initialGoal?: SavingsGoal | null;
  onSave: (payload: {
    id?: string;
    name: string;
    targetAmount: number;
    icon: CategoryIconKey;
    color: string;
    targetDate?: string;
  }) => void;
  onClose: () => void;
}

export function GoalFormModal({
  open,
  currency,
  initialGoal,
  onSave,
  onClose,
}: GoalFormModalProps) {
  const [name, setName] = useState('');
  const [targetText, setTargetText] = useState('');
  const [icon, setIcon] = useState<CategoryIconKey>('piggy-bank');
  const [color, setColor] = useState('#69D99D');
  const [targetDate, setTargetDate] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    if (initialGoal) {
      setName(initialGoal.name);
      setTargetText(String(initialGoal.targetAmount));
      setIcon(initialGoal.icon);
      setColor(initialGoal.color);
      setTargetDate(initialGoal.targetDate ?? '');
    } else {
      setName('');
      setTargetText('');
      setIcon('piggy-bank');
      setColor('#69D99D');
      setTargetDate('');
    }
    setError('');
  }, [open, initialGoal]);

  if (!open) return null;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setError('Enter a goal name.');
      return;
    }
    const amount = parseDecimalInput(targetText);
    if (amount === null || amount <= 0) {
      setError('Enter a target amount greater than 0.');
      return;
    }
    onSave({
      id: initialGoal?.id,
      name: trimmed,
      targetAmount: amount,
      icon,
      color,
      targetDate: targetDate || undefined,
    });
  };

  return (
    <div
      className="fixed inset-0 z-[70] flex items-end sm:items-center justify-center bg-black/65 animate-fade-in p-0 sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="goal-modal-title"
    >
      <div
        className="w-full sm:max-w-md max-h-[90dvh] flex flex-col rounded-t-3xl sm:rounded-2xl bg-[#1C2C27] border border-[#30453B] animate-sheet-up"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 pt-5 pb-3 border-b border-[#30453B]/80 shrink-0">
          <h3 id="goal-modal-title" className="text-lg font-semibold text-[#F0F7F1]">
            {initialGoal ? 'Edit Savings Goal' : 'New Savings Goal'}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="min-w-[44px] min-h-[44px] -mr-2 inline-flex items-center justify-center rounded-xl text-[#A7B7AE] hover:text-[#F0F7F1]"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="overflow-y-auto px-5 py-4 space-y-4 flex-1">
          <div>
            <label htmlFor="goal-name-input" className="block text-sm font-medium text-[#A7B7AE] mb-1.5">
              Goal name
            </label>
            <input
              id="goal-name-input"
              type="text"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (error) setError('');
              }}
              placeholder="e.g. Emergency Fund, New Laptop"
              maxLength={40}
              autoFocus
              className="w-full min-h-[48px] px-4 rounded-xl bg-[#17231F] border border-[#30453B] text-[#F0F7F1] placeholder:text-[#A7B7AE]/50 focus:outline-none focus:border-[#69D99D]"
            />
          </div>

          <div>
            <label htmlFor="goal-target-input" className="block text-sm font-medium text-[#A7B7AE] mb-1.5">
              Target amount ({currency})
            </label>
            <input
              id="goal-target-input"
              type="text"
              inputMode="decimal"
              value={targetText}
              onChange={(e) => {
                setTargetText(e.target.value.replace(/[^0-9.,]/g, ''));
                if (error) setError('');
              }}
              placeholder="0.00"
              className="w-full min-h-[48px] px-4 rounded-xl bg-[#17231F] border border-[#30453B] text-lg font-semibold text-[#F0F7F1] placeholder:text-[#A7B7AE]/40 focus:outline-none focus:border-[#69D99D] tabular-nums"
            />
          </div>

          <div>
            <label htmlFor="goal-date-input" className="block text-sm font-medium text-[#A7B7AE] mb-1.5">
              Target date (optional)
            </label>
            <div className="flex items-center gap-2.5 px-3.5 min-h-[48px] rounded-xl bg-[#17231F] border border-[#30453B]">
              <Calendar className="w-4 h-4 text-[#A7B7AE] shrink-0" />
              <input
                id="goal-date-input"
                type="date"
                value={targetDate}
                onChange={(e) => setTargetDate(e.target.value)}
                className="flex-1 bg-transparent text-sm text-[#F0F7F1] focus:outline-none tabular-nums"
              />
            </div>
          </div>

          <div>
            <span className="block text-sm font-medium text-[#A7B7AE] mb-2">Icon</span>
            <div className="grid grid-cols-6 gap-2">
              {GOAL_ICON_KEYS.map((key) => {
                const IconComp = getCategoryIcon(key);
                const active = icon === key;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setIcon(key)}
                    className={`min-h-[44px] rounded-xl flex items-center justify-center border transition-colors ${
                      active
                        ? 'bg-[#253831] border-[#69D99D] text-[#69D99D]'
                        : 'bg-[#17231F] border-[#30453B]/70 text-[#A7B7AE]'
                    }`}
                    aria-pressed={active}
                  >
                    <IconComp className="w-[18px] h-[18px]" strokeWidth={1.85} />
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <span className="block text-sm font-medium text-[#A7B7AE] mb-2">Accent color</span>
            <div className="flex flex-wrap gap-2">
              {CATEGORY_COLOR_OPTIONS.slice(0, 7).map((opt) => (
                <button
                  key={opt.hex}
                  type="button"
                  onClick={() => setColor(opt.hex)}
                  className={`w-9 h-9 rounded-xl ${
                    color === opt.hex
                      ? 'ring-2 ring-[#F0F7F1] ring-offset-2 ring-offset-[#1C2C27]'
                      : ''
                  }`}
                  style={{ backgroundColor: opt.hex }}
                  aria-label={opt.label}
                />
              ))}
            </div>
          </div>

          {error && <p className="text-xs text-[#E68A8A]">{error}</p>}

          <div className="pt-2 pb-safe">
            <button
              type="submit"
              className="w-full min-h-[50px] rounded-xl bg-[#69D99D] text-[#101B19] text-sm font-semibold hover:bg-[#7de0ab] active:scale-[0.98] transition-all"
            >
              {initialGoal ? 'Save Changes' : 'Create Goal'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

interface SavingsEntryModalProps {
  open: boolean;
  goals: SavingsGoal[];
  goalBalances: Record<string, number>;
  availableBalance: number;
  initialGoalId: string | null;
  initialType: SavingsEntryType;
  currency: string;
  onSave: (payload: {
    goalId: string;
    type: SavingsEntryType;
    amount: number;
    date: string;
    note?: string;
  }) => void;
  onClose: () => void;
}

export function SavingsEntryModal({
  open,
  goals,
  goalBalances,
  availableBalance,
  initialGoalId,
  initialType,
  currency,
  onSave,
  onClose,
}: SavingsEntryModalProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [goalId, setGoalId] = useState('');
  const [type, setType] = useState<SavingsEntryType>(initialType);
  const [amountText, setAmountText] = useState('');
  const [date, setDate] = useState(todayISO());
  const [note, setNote] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    const defaultGoal =
      initialGoalId && goals.some((g) => g.id === initialGoalId)
        ? initialGoalId
        : goals.find((g) => !g.isCompleted)?.id ?? goals[0]?.id ?? '';
    setGoalId(defaultGoal);
    setType(initialType);
    setAmountText('');
    setDate(todayISO());
    setNote('');
    setError('');
    const t = window.setTimeout(() => inputRef.current?.focus(), 60);
    return () => window.clearTimeout(t);
  }, [open, initialGoalId, initialType, goals]);

  if (!open) return null;

  const selectedBalance = goalId ? goalBalances[goalId] ?? 0 : 0;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!goalId) {
      setError('Select a savings goal first.');
      return;
    }
    const parsed = parseDecimalInput(amountText);
    if (parsed === null || parsed <= 0) {
      setError('Enter an amount greater than 0.');
      return;
    }
    if (type === 'withdrawal' && parsed > selectedBalance) {
      setError(
        `Cannot withdraw more than the goal balance (${formatCurrency(selectedBalance, currency)}).`
      );
      return;
    }
    onSave({
      goalId,
      type,
      amount: parsed,
      date: date || todayISO(),
      note: note.trim() || undefined,
    });
  };

  return (
    <div
      className="fixed inset-0 z-[70] flex items-end sm:items-center justify-center bg-black/65 animate-fade-in p-0 sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="savings-entry-title"
    >
      <div
        className="w-full sm:max-w-md max-h-[90dvh] flex flex-col rounded-t-3xl sm:rounded-2xl bg-[#1C2C27] border border-[#30453B] animate-sheet-up"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 pt-5 pb-3 border-b border-[#30453B]/80 shrink-0">
          <h3 id="savings-entry-title" className="text-lg font-semibold text-[#F0F7F1]">
            {type === 'contribution' ? 'Add Savings' : 'Withdraw from Goal'}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="min-w-[44px] min-h-[44px] -mr-2 inline-flex items-center justify-center rounded-xl text-[#A7B7AE] hover:text-[#F0F7F1]"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="overflow-y-auto px-5 py-4 space-y-4 flex-1">
          {/* Type Switch */}
          <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[#17231F] border border-[#30453B]/80">
            <button
              type="button"
              onClick={() => {
                setType('contribution');
                setError('');
              }}
              className={`min-h-[44px] rounded-lg text-sm font-semibold transition-colors ${
                type === 'contribution'
                  ? 'bg-[#253831] text-[#69D99D]'
                  : 'text-[#A7B7AE]'
              }`}
            >
              Contribute
            </button>
            <button
              type="button"
              onClick={() => {
                setType('withdrawal');
                setError('');
              }}
              className={`min-h-[44px] rounded-lg text-sm font-semibold transition-colors ${
                type === 'withdrawal'
                  ? 'bg-[#253831] text-[#E68A8A]'
                  : 'text-[#A7B7AE]'
              }`}
            >
              Withdraw
            </button>
          </div>

          {/* Goal selector */}
          <div>
            <label htmlFor="savings-goal-select" className="block text-sm font-medium text-[#A7B7AE] mb-1.5">
              Goal
            </label>
            <select
              id="savings-goal-select"
              value={goalId}
              onChange={(e) => {
                setGoalId(e.target.value);
                setError('');
              }}
              className="w-full min-h-[48px] px-3.5 rounded-xl bg-[#17231F] border border-[#30453B] text-sm font-medium text-[#F0F7F1] focus:outline-none focus:border-[#69D99D]"
            >
              {goals.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.name} ({formatCurrency(goalBalances[g.id] ?? 0, currency)})
                </option>
              ))}
            </select>
            <p className="mt-1.5 text-xs text-[#A7B7AE] tabular-nums">
              {type === 'contribution'
                ? `Available balance: ${formatCurrency(availableBalance, currency)}`
                : `Current goal balance: ${formatCurrency(selectedBalance, currency)}`}
            </p>
          </div>

          {/* Amount */}
          <div className="rounded-2xl bg-[#17231F] border border-[#30453B] px-4 py-3 focus-within:border-[#69D99D]">
            <label htmlFor="savings-amount-input" className="block text-xs font-medium text-[#A7B7AE] mb-1">
              Amount
            </label>
            <div className="flex items-baseline gap-2.5">
              <span className={`text-base font-semibold ${type === 'contribution' ? 'text-[#69D99D]' : 'text-[#E68A8A]'}`}>
                {currency}
              </span>
              <input
                ref={inputRef}
                id="savings-amount-input"
                type="text"
                inputMode="decimal"
                placeholder="0.00"
                value={amountText}
                onChange={(e) => {
                  setAmountText(e.target.value.replace(/[^0-9.,]/g, ''));
                  if (error) setError('');
                }}
                className="w-full bg-transparent text-3xl font-bold text-[#F0F7F1] placeholder:text-[#A7B7AE]/35 focus:outline-none tabular-nums"
              />
            </div>
          </div>

          {/* Date & optional note */}
          <div className="flex items-center gap-3 px-3.5 min-h-[48px] rounded-xl bg-[#17231F] border border-[#30453B]/80">
            <Calendar className="w-4 h-4 text-[#A7B7AE] shrink-0" />
            <label htmlFor="savings-date-input" className="text-sm text-[#A7B7AE]">
              Date
            </label>
            <input
              id="savings-date-input"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="flex-1 bg-transparent text-right text-sm font-medium text-[#F0F7F1] focus:outline-none tabular-nums"
            />
          </div>

          <input
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Optional note (e.g. Monthly transfer)"
            maxLength={100}
            className="w-full min-h-[46px] px-4 rounded-xl bg-[#17231F] border border-[#30453B]/80 text-sm text-[#F0F7F1] placeholder:text-[#A7B7AE]/50 focus:outline-none focus:border-[#69D99D]"
          />

          <p className="text-xs text-[#A7B7AE] leading-relaxed">
            Savings transfers stay separate from ordinary expenses, so your total balance is never double-counted.
          </p>

          {error && <p className="text-xs text-[#E68A8A]" role="alert">{error}</p>}

          <div className="pt-1 pb-safe">
            <button
              type="submit"
              className={`w-full min-h-[50px] rounded-xl text-[#101B19] text-sm font-semibold active:scale-[0.98] transition-all ${
                type === 'contribution'
                  ? 'bg-[#69D99D] hover:bg-[#7de0ab]'
                  : 'bg-[#E68A8A] hover:bg-[#eba0a0]'
              }`}
            >
              {type === 'contribution' ? 'Save Contribution' : 'Confirm Withdrawal'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
