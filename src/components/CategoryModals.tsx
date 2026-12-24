import { useEffect, useState, type FormEvent } from 'react';
import { X, AlertTriangle } from 'lucide-react';
import type { Category, CategoryIconKey, TransactionType } from '../types/finance';
import { CATEGORY_COLOR_OPTIONS, CATEGORY_ICON_OPTIONS } from '../lib/defaults';
import { CategoryIconBadge, getCategoryIcon } from '../lib/icons';

interface CategoryFormModalProps {
  open: boolean;
  type: TransactionType;
  initialCategory?: Category | null;
  existingNames: string[];
  onSave: (payload: {
    id?: string;
    type: TransactionType;
    name: string;
    icon: CategoryIconKey;
    color: string;
  }) => void;
  onClose: () => void;
}

export function CategoryFormModal({
  open,
  type,
  initialCategory,
  existingNames,
  onSave,
  onClose,
}: CategoryFormModalProps) {
  const [name, setName] = useState('');
  const [icon, setIcon] = useState<CategoryIconKey>(type === 'income' ? 'wallet' : 'utensils');
  const [color, setColor] = useState('#69D99D');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    if (initialCategory) {
      setName(initialCategory.name);
      setIcon(initialCategory.icon);
      setColor(initialCategory.color);
    } else {
      setName('');
      setIcon(type === 'income' ? 'wallet' : 'shopping-bag');
      setColor(type === 'income' ? '#69D99D' : '#A7D9BA');
    }
    setError('');
  }, [open, initialCategory, type]);

  if (!open) return null;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setError('Please enter a category name.');
      return;
    }
    if (trimmed.length > 28) {
      setError('Keep the category name under 28 characters.');
      return;
    }
    const lower = trimmed.toLowerCase();
    const duplicate = existingNames.some((n) => {
      if (initialCategory && n.toLowerCase() === initialCategory.name.toLowerCase()) {
        return false;
      }
      return n.toLowerCase() === lower;
    });
    if (duplicate) {
      setError(`A ${type} category with this name already exists.`);
      return;
    }

    onSave({
      id: initialCategory?.id,
      type,
      name: trimmed,
      icon,
      color,
    });
  };

  return (
    <div
      className="fixed inset-0 z-[75] flex items-end sm:items-center justify-center bg-black/70 animate-fade-in p-0 sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="category-modal-title"
    >
      <div
        className="w-full sm:max-w-md max-h-[90dvh] flex flex-col rounded-t-3xl sm:rounded-2xl bg-[#1C2C27] border border-[#30453B] animate-sheet-up"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 pt-5 pb-3 border-b border-[#30453B]/80 shrink-0">
          <h3 id="category-modal-title" className="text-lg font-semibold text-[#F0F7F1]">
            {initialCategory ? 'Edit Category' : `New ${type === 'income' ? 'Income' : 'Expense'} Category`}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="min-w-[44px] min-h-[44px] -mr-2 inline-flex items-center justify-center rounded-xl text-[#A7B7AE] hover:text-[#F0F7F1] hover:bg-[#253831] transition-colors"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="overflow-y-auto px-5 py-4 space-y-5 flex-1">
          {/* Preview row */}
          <div className="flex items-center gap-3 p-3 rounded-2xl bg-[#17231F] border border-[#30453B]/80">
            <CategoryIconBadge icon={icon} color={color} size="lg" />
            <div className="min-w-0">
              <p className="text-sm font-semibold text-[#F0F7F1] truncate">
                {name.trim() || 'Category name'}
              </p>
              <p className="text-xs text-[#A7B7AE]">
                {type === 'income' ? 'Income category' : 'Expense category'}
              </p>
            </div>
          </div>

          {/* Name */}
          <div>
            <label
              htmlFor="category-name-input"
              className="block text-sm font-medium text-[#A7B7AE] mb-2"
            >
              Name
            </label>
            <input
              id="category-name-input"
              type="text"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (error) setError('');
              }}
              placeholder={type === 'income' ? 'e.g. Freelance, Bonus' : 'e.g. Coffee, Gym'}
              maxLength={28}
              autoFocus
              className="w-full min-h-[48px] px-4 rounded-xl bg-[#17231F] border border-[#30453B] text-[#F0F7F1] placeholder:text-[#A7B7AE]/50 focus:outline-none focus:border-[#69D99D] transition-colors"
            />
            {error && <p className="mt-2 text-xs text-[#E68A8A]">{error}</p>}
          </div>

          {/* Color picker */}
          <div>
            <span className="block text-sm font-medium text-[#A7B7AE] mb-2">Color</span>
            <div className="flex flex-wrap gap-2.5">
              {CATEGORY_COLOR_OPTIONS.map((option) => {
                const active = option.hex.toLowerCase() === color.toLowerCase();
                return (
                  <button
                    key={option.hex}
                    type="button"
                    onClick={() => setColor(option.hex)}
                    className={`w-10 h-10 rounded-xl flex items-center justify-center transition-transform active:scale-95 ${
                      active ? 'ring-2 ring-[#F0F7F1] ring-offset-2 ring-offset-[#1C2C27]' : ''
                    }`}
                    style={{ backgroundColor: option.hex }}
                    aria-label={option.label}
                    aria-pressed={active}
                  />
                );
              })}
            </div>
          </div>

          {/* Icon picker */}
          <div>
            <span className="block text-sm font-medium text-[#A7B7AE] mb-2">Icon</span>
            <div className="grid grid-cols-7 gap-2">
              {CATEGORY_ICON_OPTIONS.map((option) => {
                const IconComp = getCategoryIcon(option.key);
                const active = icon === option.key;
                return (
                  <button
                    key={option.key}
                    type="button"
                    onClick={() => setIcon(option.key)}
                    className={`min-h-[44px] rounded-xl flex items-center justify-center border transition-colors ${
                      active
                        ? 'bg-[#253831] border-[#69D99D] text-[#69D99D]'
                        : 'bg-[#17231F] border-[#30453B]/70 text-[#A7B7AE] hover:text-[#F0F7F1]'
                    }`}
                    aria-label={option.label}
                    aria-pressed={active}
                  >
                    <IconComp className="w-[18px] h-[18px]" strokeWidth={1.8} />
                  </button>
                );
              })}
            </div>
          </div>

          <div className="pt-2 pb-safe">
            <button
              type="submit"
              className="w-full min-h-[50px] rounded-xl bg-[#69D99D] text-[#101B19] text-sm font-semibold hover:bg-[#7de0ab] active:scale-[0.98] transition-all"
            >
              {initialCategory ? 'Save Changes' : 'Add Category'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

interface DeleteCategoryModalProps {
  open: boolean;
  category: Category | null;
  replacementOptions: Category[];
  transactionCount: number;
  onConfirmDelete: (categoryId: string, replacementCategoryId?: string) => void;
  onClose: () => void;
}

export function DeleteCategoryModal({
  open,
  category,
  replacementOptions,
  transactionCount,
  onConfirmDelete,
  onClose,
}: DeleteCategoryModalProps) {
  const [replacementId, setReplacementId] = useState('');

  useEffect(() => {
    if (!open) return;
    setReplacementId(replacementOptions[0]?.id ?? '');
  }, [open, replacementOptions]);

  if (!open || !category) return null;

  const isOnlyCategory = replacementOptions.length === 0;
  const needsRemap = transactionCount > 0;

  return (
    <div
      className="fixed inset-0 z-[75] flex items-end sm:items-center justify-center bg-black/70 animate-fade-in p-0 sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="delete-category-title"
    >
      <div
        className="w-full sm:max-w-sm rounded-t-3xl sm:rounded-2xl bg-[#1C2C27] border border-[#30453B] p-6 pb-safe animate-sheet-up"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <CategoryIconBadge icon={category.icon} color={category.color} size="md" />
            <h3 id="delete-category-title" className="text-lg font-semibold text-[#F0F7F1]">
              Delete &ldquo;{category.name}&rdquo;?
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-w-[40px] min-h-[40px] -mt-1 -mr-2 inline-flex items-center justify-center rounded-xl text-[#A7B7AE] hover:text-[#F0F7F1]"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {isOnlyCategory ? (
          <div className="mt-4 p-3.5 rounded-xl bg-[#253831] border border-[#E68A8A]/40 flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 text-[#E68A8A] shrink-0 mt-0.5" />
            <p className="text-sm text-[#F0F7F1] leading-relaxed">
              This is the last remaining category in this group. Add another category before deleting it.
            </p>
          </div>
        ) : needsRemap ? (
          <div className="mt-4 space-y-3">
            <p className="text-sm text-[#A7B7AE] leading-relaxed">
              <span className="text-[#F0F7F1] font-medium tabular-nums">{transactionCount}</span>{' '}
              existing {transactionCount === 1 ? 'transaction uses' : 'transactions use'} this category. Choose a replacement so your history stays intact.
            </p>
            <div>
              <label
                htmlFor="replacement-category-select"
                className="block text-xs font-medium text-[#A7B7AE] mb-1.5"
              >
                Move transactions to
              </label>
              <select
                id="replacement-category-select"
                value={replacementId}
                onChange={(e) => setReplacementId(e.target.value)}
                className="w-full min-h-[48px] px-3.5 rounded-xl bg-[#17231F] border border-[#30453B] text-sm text-[#F0F7F1] focus:outline-none focus:border-[#69D99D]"
              >
                {replacementOptions.map((option) => (
                  <option key={option.id} value={option.id}>
                    {option.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
        ) : (
          <p className="mt-4 text-sm text-[#A7B7AE] leading-relaxed">
            No transactions use this category. It will be removed from your list immediately.
          </p>
        )}

        <div className="mt-6 grid grid-cols-2 gap-3 pb-2">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[48px] rounded-xl bg-[#253831] border border-[#30453B] text-sm font-medium text-[#F0F7F1] hover:bg-[#2d433b]"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={isOnlyCategory || (needsRemap && !replacementId)}
            onClick={() => onConfirmDelete(category.id, needsRemap ? replacementId : undefined)}
            className="min-h-[48px] rounded-xl bg-[#E68A8A] text-[#101B19] text-sm font-semibold hover:bg-[#eba0a0] disabled:opacity-40 disabled:cursor-not-allowed active:scale-[0.98] transition-all"
          >
            Delete
          </button>
        </div>
      </div>
    </div>
  );
}
