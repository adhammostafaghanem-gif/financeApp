import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Calendar, ChevronDown, ChevronUp, Plus, Trash2, X } from 'lucide-react';
import type { Category, CategoryIconKey, Transaction, TransactionType } from '../types/finance';
import { parseDecimalInput, todayISO } from '../lib/format';
import { getCategoryIcon } from '../lib/icons';
import { CategoryFormModal } from './CategoryModals';

interface FastEntrySheetProps {
  open: boolean;
  initialType: TransactionType;
  editingTransaction?: Transaction | null;
  currency: string;
  expenseCategories: Category[];
  incomeCategories: Category[];
  lastExpenseCategoryId: string | null;
  lastIncomeCategoryId: string | null;
  onSave: (payload: {
    id?: string;
    type: TransactionType;
    amount: number;
    categoryId: string;
    date: string;
    note?: string;
  }) => void;
  onDelete?: (id: string) => void;
  onCreateCategory: (payload: {
    type: TransactionType;
    name: string;
    icon: CategoryIconKey;
    color: string;
  }) => Category;
  onClose: () => void;
}

export function FastEntrySheet({
  open,
  initialType,
  editingTransaction,
  currency,
  expenseCategories,
  incomeCategories,
  lastExpenseCategoryId,
  lastIncomeCategoryId,
  onSave,
  onDelete,
  onCreateCategory,
  onClose,
}: FastEntrySheetProps) {
  const amountInputRef = useRef<HTMLInputElement>(null);

  const [type, setType] = useState<TransactionType>(initialType);
  const [amountText, setAmountText] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [date, setDate] = useState(todayISO());
  const [note, setNote] = useState('');
  const [noteExpanded, setNoteExpanded] = useState(false);
  const [error, setError] = useState('');
  const [showNewCategory, setShowNewCategory] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const categories = type === 'expense' ? expenseCategories : incomeCategories;

  const initializedForOpenRef = useRef(false);

  useEffect(() => {
    if (!open) {
      initializedForOpenRef.current = false;
      return;
    }
    if (initializedForOpenRef.current) return;
    initializedForOpenRef.current = true;

    setError('');
    setConfirmDelete(false);
    setShowNewCategory(false);

    if (editingTransaction) {
      setType(editingTransaction.type);
      setAmountText(String(editingTransaction.amount));
      setCategoryId(editingTransaction.categoryId);
      setDate(editingTransaction.date);
      setNote(editingTransaction.note ?? '');
      setNoteExpanded(Boolean(editingTransaction.note));
    } else {
      const targetType = initialType;
      setType(targetType);
      setAmountText('');
      const targetList = targetType === 'expense' ? expenseCategories : incomeCategories;
      const remembered =
        targetType === 'expense' ? lastExpenseCategoryId : lastIncomeCategoryId;
      const validRemembered = targetList.some((c) => c.id === remembered)
        ? remembered!
        : targetList[0]?.id ?? '';
      setCategoryId(validRemembered);
      setDate(todayISO());
      setNote('');
      setNoteExpanded(false);
    }

    // Focus with micro-delay fallback to summon native iPhone decimal keyboard reliably
    const focusTimer = window.setTimeout(() => {
      amountInputRef.current?.focus();
    }, 60);
    return () => window.clearTimeout(focusTimer);
  }, [
    open,
    initialType,
    editingTransaction,
    expenseCategories,
    incomeCategories,
    lastExpenseCategoryId,
    lastIncomeCategoryId,
  ]);

  if (!open) return null;

  const handleTypeSwitch = (nextType: TransactionType) => {
    if (nextType === type) return;
    setType(nextType);
    const nextList = nextType === 'expense' ? expenseCategories : incomeCategories;
    const remembered =
      nextType === 'expense' ? lastExpenseCategoryId : lastIncomeCategoryId;
    const valid = nextList.some((c) => c.id === remembered)
      ? remembered!
      : nextList[0]?.id ?? '';
    setCategoryId(valid);
    setError('');
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const parsed = parseDecimalInput(amountText);
    if (parsed === null || parsed <= 0) {
      setError('Enter an amount greater than 0.');
      amountInputRef.current?.focus();
      return;
    }
    if (!categoryId || !categories.some((c) => c.id === categoryId)) {
      setError('Choose a category.');
      return;
    }
    if (!date) {
      setError('Choose a valid date.');
      return;
    }

    onSave({
      id: editingTransaction?.id,
      type,
      amount: parsed,
      categoryId,
      date,
      note: note.trim() || undefined,
    });
  };

  const handleQuickCreateCategory = (payload: {
    type: TransactionType;
    name: string;
    icon: CategoryIconKey;
    color: string;
  }) => {
    const created = onCreateCategory(payload);
    setCategoryId(created.id);
    setShowNewCategory(false);
  };

  const isExpense = type === 'expense';
  const accentText = isExpense ? 'text-[#E68A8A]' : 'text-[#69D99D]';

  return (
    <>
      <div
        className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center bg-black/65 animate-fade-in p-0 sm:p-4"
        onClick={onClose}
        role="dialog"
        aria-modal="true"
        aria-labelledby="fast-entry-title"
      >
        <div
          className="w-full sm:max-w-lg max-h-[92dvh] flex flex-col rounded-t-3xl sm:rounded-2xl bg-[#1C2C27] border border-[#30453B] animate-sheet-up"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Mobile grab handle */}
          <div className="sm:hidden pt-2.5 flex justify-center shrink-0">
            <span className="w-10 h-1 rounded-full bg-[#30453B]" aria-hidden="true" />
          </div>

          {/* Header */}
          <div className="flex items-center justify-between px-5 pt-3 sm:pt-5 pb-3 shrink-0">
            <h2 id="fast-entry-title" className="text-lg font-semibold text-[#F0F7F1]">
              {editingTransaction ? 'Edit Transaction' : 'Quick Entry'}
            </h2>
            <button
              type="button"
              onClick={onClose}
              className="min-w-[44px] min-h-[44px] -mr-2 inline-flex items-center justify-center rounded-xl text-[#A7B7AE] hover:text-[#F0F7F1] hover:bg-[#253831] transition-colors"
              aria-label="Close"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="flex flex-col flex-1 min-h-0">
            <div className="overflow-y-auto px-5 pb-4 space-y-5 flex-1">
              {/* 1-tap Type Switch */}
              <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[#17231F] border border-[#30453B]/80">
                <button
                  type="button"
                  onClick={() => handleTypeSwitch('expense')}
                  className={`min-h-[44px] rounded-lg text-sm font-semibold transition-colors whitespace-nowrap ${
                    isExpense
                      ? 'bg-[#253831] text-[#E68A8A]'
                      : 'text-[#A7B7AE] hover:text-[#F0F7F1]'
                  }`}
                >
                  Expense
                </button>
                <button
                  type="button"
                  onClick={() => handleTypeSwitch('income')}
                  className={`min-h-[44px] rounded-lg text-sm font-semibold transition-colors whitespace-nowrap ${
                    !isExpense
                      ? 'bg-[#253831] text-[#69D99D]'
                      : 'text-[#A7B7AE] hover:text-[#F0F7F1]'
                  }`}
                >
                  Income
                </button>
              </div>

              {/* Amount Input — auto-focused, native iPhone decimal keyboard */}
              <div className="rounded-2xl bg-[#17231F] border border-[#30453B] px-4 py-3.5 focus-within:border-[#69D99D] transition-colors">
                <label
                  htmlFor="fast-entry-amount"
                  className="block text-xs font-medium text-[#A7B7AE] mb-1"
                >
                  Amount
                </label>
                <div className="flex items-baseline gap-2.5">
                  <span className={`text-lg font-semibold ${accentText} shrink-0`}>
                    {currency}
                  </span>
                  <input
                    ref={amountInputRef}
                    id="fast-entry-amount"
                    type="text"
                    inputMode="decimal"
                    autoComplete="off"
                    autoCorrect="off"
                    spellCheck={false}
                    autoFocus
                    placeholder="0.00"
                    value={amountText}
                    onChange={(e) => {
                      const next = e.target.value.replace(/[^0-9.,]/g, '');
                      setAmountText(next);
                      if (error) setError('');
                    }}
                    className="w-full bg-transparent text-3xl sm:text-4xl font-bold tracking-tight text-[#F0F7F1] placeholder:text-[#A7B7AE]/35 focus:outline-none tabular-nums"
                  />
                </div>
                {error && (
                  <p className="mt-2 text-xs text-[#E68A8A]" role="alert">
                    {error}
                  </p>
                )}
              </div>

              {/* Visual Category Selector */}
              <div>
                <div className="flex items-center justify-between mb-2.5">
                  <span className="text-sm font-medium text-[#A7B7AE]">Category</span>
                  <button
                    type="button"
                    onClick={() => setShowNewCategory(true)}
                    className="min-h-[36px] px-2.5 inline-flex items-center gap-1 rounded-lg text-xs font-semibold text-[#69D99D] hover:bg-[#253831] transition-colors whitespace-nowrap"
                  >
                    <Plus className="w-3.5 h-3.5" strokeWidth={2.4} />
                    New Category
                  </button>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {categories.map((cat) => {
                    const Icon = getCategoryIcon(cat.icon);
                    const selected = cat.id === categoryId;
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => {
                          setCategoryId(cat.id);
                          if (error) setError('');
                        }}
                        aria-pressed={selected}
                        className={`min-h-[46px] px-3 py-2 rounded-xl border flex items-center gap-2.5 text-left transition-colors active:scale-[0.98] ${
                          selected
                            ? 'bg-[#253831] border-[#69D99D] text-[#F0F7F1]'
                            : 'bg-[#17231F] border-[#30453B]/80 text-[#A7B7AE] hover:text-[#F0F7F1]'
                        }`}
                      >
                        <span
                          className="w-7 h-7 rounded-lg shrink-0 inline-flex items-center justify-center"
                          style={{
                            backgroundColor: `${cat.color}22`,
                            color: cat.color,
                          }}
                        >
                          <Icon className="w-4 h-4" strokeWidth={1.85} />
                        </span>
                        <span className="text-[13px] font-medium truncate">
                          {cat.name}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Date + Collapsed Note Row */}
              <div className="space-y-3">
                <div className="flex items-center gap-3 px-3.5 min-h-[48px] rounded-xl bg-[#17231F] border border-[#30453B]/80 focus-within:border-[#69D99D] transition-colors">
                  <Calendar className="w-4 h-4 text-[#A7B7AE] shrink-0" />
                  <label htmlFor="fast-entry-date" className="text-sm text-[#A7B7AE] shrink-0">
                    Date
                  </label>
                  <input
                    id="fast-entry-date"
                    type="date"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="flex-1 bg-transparent text-right text-sm font-medium text-[#F0F7F1] focus:outline-none tabular-nums"
                  />
                </div>

                {/* Optional note — collapsed by default */}
                {!noteExpanded ? (
                  <button
                    type="button"
                    onClick={() => setNoteExpanded(true)}
                    className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#17231F]/60 border border-dashed border-[#30453B] flex items-center justify-between text-sm text-[#A7B7AE] hover:text-[#F0F7F1] hover:border-[#69D99D]/50 transition-colors"
                  >
                    <span>Add optional note</span>
                    <ChevronDown className="w-4 h-4" />
                  </button>
                ) : (
                  <div className="rounded-xl bg-[#17231F] border border-[#30453B] px-3.5 py-2.5 focus-within:border-[#69D99D] transition-colors">
                    <div className="flex items-center justify-between mb-1">
                      <label htmlFor="fast-entry-note" className="text-xs font-medium text-[#A7B7AE]">
                        Note (optional)
                      </label>
                      <button
                        type="button"
                        onClick={() => setNoteExpanded(false)}
                        className="text-xs text-[#A7B7AE] hover:text-[#F0F7F1] inline-flex items-center gap-0.5 py-0.5"
                      >
                        Hide <ChevronUp className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <input
                      id="fast-entry-note"
                      type="text"
                      value={note}
                      onChange={(e) => setNote(e.target.value)}
                      placeholder="Where or what was this for?"
                      maxLength={120}
                      className="w-full min-h-[36px] bg-transparent text-sm text-[#F0F7F1] placeholder:text-[#A7B7AE]/50 focus:outline-none"
                    />
                  </div>
                )}
              </div>
            </div>

            {/* Pinned Save / Delete bar */}
            <div className="px-5 pt-3 pb-4 pb-safe border-t border-[#30453B]/80 bg-[#1C2C27] shrink-0 space-y-2.5 rounded-b-none sm:rounded-b-2xl">
              {confirmDelete && editingTransaction && onDelete ? (
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(false)}
                    className="min-h-[50px] rounded-xl bg-[#253831] border border-[#30453B] text-sm font-medium text-[#F0F7F1]"
                  >
                    Keep
                  </button>
                  <button
                    type="button"
                    onClick={() => onDelete(editingTransaction.id)}
                    className="min-h-[50px] rounded-xl bg-[#E68A8A] text-[#101B19] text-sm font-semibold active:scale-[0.98] transition-transform"
                  >
                    Confirm Delete
                  </button>
                </div>
              ) : (
                <div className="flex items-center gap-2.5">
                  {editingTransaction && onDelete && (
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(true)}
                      className="min-w-[50px] min-h-[50px] rounded-xl bg-[#253831] border border-[#30453B] text-[#E68A8A] inline-flex items-center justify-center hover:border-[#E68A8A]/50 transition-colors"
                      aria-label="Delete transaction"
                    >
                      <Trash2 className="w-[18px] h-[18px]" />
                    </button>
                  )}
                  <button
                    type="submit"
                    className="flex-1 min-h-[50px] rounded-xl bg-[#69D99D] text-[#101B19] text-[15px] font-semibold hover:bg-[#7de0ab] active:scale-[0.98] transition-all"
                  >
                    {editingTransaction
                      ? 'Save Changes'
                      : isExpense
                        ? 'Save Expense'
                        : 'Save Income'}
                  </button>
                </div>
              )}
            </div>
          </form>
        </div>
      </div>

      <CategoryFormModal
        open={showNewCategory}
        type={type}
        existingNames={categories.map((c) => c.name)}
        onSave={handleQuickCreateCategory}
        onClose={() => setShowNewCategory(false)}
      />
    </>
  );
}
