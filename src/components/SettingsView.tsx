import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  AlertTriangle,
  Download,
  Pencil,
  Plus,
  RotateCcw,
  ShieldCheck,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import type {
  AppState,
  BackupPreview,
  Category,
  CategoryIconKey,
  SafetySnapshotMeta,
  TransactionType,
} from '../types/finance';
import { CURRENCY_OPTIONS } from '../lib/defaults';
import { countTransactionsForCategory } from '../lib/calculations';
import { formatCurrency, formatDateTime, parseDecimalInput } from '../lib/format';
import { CategoryIconBadge } from '../lib/icons';
import { parseBackupFileContent } from '../lib/storage';
import { CategoryFormModal, DeleteCategoryModal } from './CategoryModals';

interface SettingsViewProps {
  state: AppState;
  safetySnapshot: SafetySnapshotMeta | null;
  onUpdateStartingBalance: (amount: number) => void;
  onUpdateCurrency: (currency: string) => void;
  onSaveCategory: (payload: {
    id?: string;
    type: TransactionType;
    name: string;
    icon: CategoryIconKey;
    color: string;
  }) => void;
  onDeleteCategory: (
    type: TransactionType,
    categoryId: string,
    replacementCategoryId?: string
  ) => void;
  onExportBackup: () => void;
  onRestoreBackup: (preview: BackupPreview) => void;
  onRestoreSafetySnapshot: () => void;
  onDownloadSafetySnapshot: () => void;
  onResetAllData: () => void;
}

export function SettingsView({
  state,
  safetySnapshot,
  onUpdateStartingBalance,
  onUpdateCurrency,
  onSaveCategory,
  onDeleteCategory,
  onExportBackup,
  onRestoreBackup,
  onRestoreSafetySnapshot,
  onDownloadSafetySnapshot,
  onResetAllData,
}: SettingsViewProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [startingBalanceText, setStartingBalanceText] = useState(
    String(state.startingBalance)
  );
  const [balanceError, setBalanceError] = useState('');

  useEffect(() => {
    setStartingBalanceText(String(state.startingBalance));
  }, [state.startingBalance]);

  const [catTab, setCatTab] = useState<TransactionType>('expense');
  const [categoryModalOpen, setCategoryModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [deletingCategory, setDeletingCategory] = useState<Category | null>(null);

  const [importError, setImportError] = useState('');
  const [backupPreview, setBackupPreview] = useState<BackupPreview | null>(null);

  const activeCategories =
    catTab === 'expense' ? state.expenseCategories : state.incomeCategories;

  const handleBalanceSubmit = (e: FormEvent) => {
    e.preventDefault();
    const parsed = parseDecimalInput(startingBalanceText);
    if (parsed === null) {
      setBalanceError('Enter a valid number.');
      return;
    }
    setBalanceError('');
    onUpdateStartingBalance(parsed);
  };

  const handleFileSelected = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    // Reset input value so re-selecting the same file always triggers onChange on iOS Safari
    e.target.value = '';
    if (!file) return;

    setImportError('');
    if (file.size > 15 * 1024 * 1024) {
      setImportError('File is too large. Please select a valid Adham Finance JSON backup.');
      return;
    }

    try {
      const text = await file.text();
      const result = parseBackupFileContent(text, file.name);
      if (!result.ok) {
        setImportError(result.error);
        return;
      }
      setBackupPreview(result.preview);
    } catch {
      setImportError('Could not read the selected file. Existing data was not modified.');
    }
  };

  const confirmRestore = () => {
    if (!backupPreview) return;
    onRestoreBackup(backupPreview);
    setStartingBalanceText(String(backupPreview.startingBalance));
    setBackupPreview(null);
    setImportError('');
  };

  const replacementOptions = deletingCategory
    ? activeCategories.filter((c) => c.id !== deletingCategory.id)
    : [];
  const deleteTxCount = deletingCategory
    ? countTransactionsForCategory(state.transactions, deletingCategory.id)
    : 0;

  return (
    <div className="space-y-5">
      {/* Backup & Restore — Critical Feature */}
      <section className="rounded-3xl bg-[#1C2C27] border border-[#30453B] p-5 sm:p-6 space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-[#F0F7F1]">Backup & Restore</h2>
            <p className="mt-1 text-sm text-[#A7B7AE] leading-relaxed">
              Your data lives only in this browser. Export a JSON file regularly so you can restore everything anytime from iPhone Files.
            </p>
          </div>
          <ShieldCheck className="w-5 h-5 text-[#69D99D] shrink-0 mt-0.5" />
        </div>

        {/* Live data summary */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
          <div className="p-3 rounded-xl bg-[#17231F] border border-[#30453B]/75">
            <p className="text-xs text-[#A7B7AE]">Transactions</p>
            <p className="mt-0.5 text-lg font-semibold text-[#F0F7F1] tabular-nums">
              {state.transactions.length}
            </p>
          </div>
          <div className="p-3 rounded-xl bg-[#17231F] border border-[#30453B]/75">
            <p className="text-xs text-[#A7B7AE]">Categories</p>
            <p className="mt-0.5 text-lg font-semibold text-[#F0F7F1] tabular-nums">
              {state.expenseCategories.length + state.incomeCategories.length}
            </p>
          </div>
          <div className="p-3 rounded-xl bg-[#17231F] border border-[#30453B]/75">
            <p className="text-xs text-[#A7B7AE]">Savings Goals</p>
            <p className="mt-0.5 text-lg font-semibold text-[#F0F7F1] tabular-nums">
              {state.savingsGoals.length}
            </p>
          </div>
          <div className="p-3 rounded-xl bg-[#17231F] border border-[#30453B]/75">
            <p className="text-xs text-[#A7B7AE]">Savings Entries</p>
            <p className="mt-0.5 text-lg font-semibold text-[#F0F7F1] tabular-nums">
              {state.savingsEntries.length}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
          <button
            type="button"
            onClick={onExportBackup}
            className="min-h-[50px] px-4 rounded-xl bg-[#69D99D] text-[#101B19] text-sm font-semibold inline-flex items-center justify-center gap-2 hover:bg-[#7de0ab] active:scale-[0.98] transition-all"
          >
            <Download className="w-4 h-4" strokeWidth={2.2} />
            Export Backup (.json)
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="min-h-[50px] px-4 rounded-xl bg-[#253831] border border-[#30453B] text-[#F0F7F1] text-sm font-semibold inline-flex items-center justify-center gap-2 hover:border-[#69D99D]/60 active:scale-[0.98] transition-all"
          >
            <Upload className="w-4 h-4" strokeWidth={2.2} />
            Import Backup
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            onChange={handleFileSelected}
            className="hidden"
            aria-label="Import Adham Finance JSON backup file"
          />
        </div>

        {importError && (
          <div
            className="p-3.5 rounded-xl bg-[#253831] border border-[#E68A8A]/50 flex items-start gap-2.5"
            role="alert"
          >
            <AlertTriangle className="w-4 h-4 text-[#E68A8A] shrink-0 mt-0.5" />
            <p className="text-sm text-[#F0F7F1] leading-relaxed flex-1">
              {importError}
            </p>
            <button
              type="button"
              onClick={() => setImportError('')}
              className="text-[#A7B7AE] hover:text-[#F0F7F1]"
              aria-label="Dismiss error"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Automatic pre-restore safety snapshot */}
        {safetySnapshot && (
          <div className="pt-3 border-t border-[#30453B]/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="text-xs text-[#A7B7AE] leading-relaxed">
              <p className="text-[#F0F7F1] font-medium">
                Previous safety backup saved
              </p>
              <p className="mt-0.5 tabular-nums">
                {formatDateTime(safetySnapshot.savedAt)} · {safetySnapshot.transactionCount} transactions · {safetySnapshot.goalCount} goals
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={onDownloadSafetySnapshot}
                className="min-h-[40px] px-3 rounded-lg bg-[#17231F] border border-[#30453B] text-xs font-medium text-[#F0F7F1] hover:border-[#69D99D]/50 whitespace-nowrap"
              >
                Download
              </button>
              <button
                type="button"
                onClick={onRestoreSafetySnapshot}
                className="min-h-[40px] px-3 rounded-lg bg-[#253831] border border-[#30453B] text-xs font-medium text-[#A7D9BA] inline-flex items-center gap-1.5 hover:border-[#69D99D]/50 whitespace-nowrap"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Revert
              </button>
            </div>
          </div>
        )}
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Starting Balance & Currency */}
        <section className="lg:col-span-5 rounded-3xl bg-[#1C2C27] border border-[#30453B] p-5 space-y-5">
          <h2 className="text-base font-semibold text-[#F0F7F1]">Preferences</h2>

          <form onSubmit={handleBalanceSubmit} className="space-y-2.5">
            <label
              htmlFor="settings-starting-balance"
              className="block text-sm font-medium text-[#A7B7AE]"
            >
              Starting balance ({state.settings.currency})
            </label>
            <div className="flex gap-2">
              <input
                id="settings-starting-balance"
                type="text"
                inputMode="decimal"
                value={startingBalanceText}
                onChange={(e) => {
                  setStartingBalanceText(e.target.value.replace(/[^0-9.,-]/g, ''));
                  if (balanceError) setBalanceError('');
                }}
                className="flex-1 min-h-[48px] px-3.5 rounded-xl bg-[#17231F] border border-[#30453B] text-base font-semibold text-[#F0F7F1] focus:outline-none focus:border-[#69D99D] tabular-nums"
              />
              <button
                type="submit"
                className="min-h-[48px] px-4 rounded-xl bg-[#253831] border border-[#30453B] text-sm font-semibold text-[#69D99D] hover:border-[#69D99D]/60 transition-colors whitespace-nowrap"
              >
                Update
              </button>
            </div>
            {balanceError && <p className="text-xs text-[#E68A8A]">{balanceError}</p>}
            <p className="text-xs text-[#A7B7AE] leading-relaxed">
              Your total balance equals starting balance plus income minus expenses.
            </p>
          </form>

          <div className="pt-4 border-t border-[#30453B]/75">
            <label
              htmlFor="settings-currency"
              className="block text-sm font-medium text-[#A7B7AE] mb-2"
            >
              Currency
            </label>
            <select
              id="settings-currency"
              value={state.settings.currency}
              onChange={(e) => onUpdateCurrency(e.target.value)}
              className="w-full min-h-[48px] px-3.5 rounded-xl bg-[#17231F] border border-[#30453B] text-sm font-medium text-[#F0F7F1] focus:outline-none focus:border-[#69D99D]"
            >
              {CURRENCY_OPTIONS.map((opt) => (
                <option key={opt.code} value={opt.code}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        </section>

        {/* Custom Categories Manager */}
        <section className="lg:col-span-7 rounded-3xl bg-[#1C2C27] border border-[#30453B] p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-semibold text-[#F0F7F1]">Categories</h2>
            <button
              type="button"
              onClick={() => {
                setEditingCategory(null);
                setCategoryModalOpen(true);
              }}
              className="min-h-[40px] px-3.5 rounded-xl bg-[#69D99D] text-[#101B19] text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-[#7de0ab] whitespace-nowrap"
            >
              <Plus className="w-4 h-4" strokeWidth={2.4} />
              Add Category
            </button>
          </div>

          <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[#17231F] border border-[#30453B]/80">
            <button
              type="button"
              onClick={() => setCatTab('expense')}
              className={`min-h-[42px] rounded-lg text-sm font-semibold transition-colors whitespace-nowrap ${
                catTab === 'expense'
                  ? 'bg-[#253831] text-[#E68A8A]'
                  : 'text-[#A7B7AE] hover:text-[#F0F7F1]'
              }`}
            >
              Expense ({state.expenseCategories.length})
            </button>
            <button
              type="button"
              onClick={() => setCatTab('income')}
              className={`min-h-[42px] rounded-lg text-sm font-semibold transition-colors whitespace-nowrap ${
                catTab === 'income'
                  ? 'bg-[#253831] text-[#69D99D]'
                  : 'text-[#A7B7AE] hover:text-[#F0F7F1]'
              }`}
            >
              Income ({state.incomeCategories.length})
            </button>
          </div>

          <div className="divide-y divide-[#30453B]/65 rounded-2xl bg-[#17231F] border border-[#30453B]/75 overflow-hidden">
            {activeCategories.map((cat) => {
              const count = countTransactionsForCategory(state.transactions, cat.id);
              return (
                <div
                  key={cat.id}
                  className="px-3.5 py-2.5 min-h-[58px] flex items-center gap-3"
                >
                  <CategoryIconBadge icon={cat.icon} color={cat.color} size="sm" />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-[#F0F7F1] truncate">
                      {cat.name}
                    </p>
                    <p className="text-xs text-[#A7B7AE] tabular-nums">
                      {count} {count === 1 ? 'transaction' : 'transactions'}
                    </p>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingCategory(cat);
                        setCategoryModalOpen(true);
                      }}
                      className="min-w-[40px] min-h-[40px] inline-flex items-center justify-center rounded-xl text-[#A7B7AE] hover:text-[#F0F7F1] hover:bg-[#253831]"
                      aria-label={`Edit ${cat.name}`}
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeletingCategory(cat)}
                      className="min-w-[40px] min-h-[40px] inline-flex items-center justify-center rounded-xl text-[#A7B7AE] hover:text-[#E68A8A] hover:bg-[#253831]"
                      aria-label={`Delete ${cat.name}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {/* Danger Zone */}
      <section className="rounded-3xl bg-[#1C2C27] border border-[#30453B] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h3 className="text-base font-semibold text-[#F0F7F1]">Reset All Local Data</h3>
          <p className="mt-1 text-xs text-[#A7B7AE] leading-relaxed">
            Clears all transactions, custom categories, savings goals, and resets your starting balance to 0. Export a backup first.
          </p>
        </div>
        <button
          type="button"
          onClick={onResetAllData}
          className="min-h-[46px] px-4 rounded-xl bg-[#253831] border border-[#E68A8A]/45 text-sm font-semibold text-[#E68A8A] hover:bg-[#E68A8A]/15 active:scale-[0.98] transition-all whitespace-nowrap shrink-0"
        >
          Reset Data
        </button>
      </section>

      {/* Category Add/Edit Modal */}
      <CategoryFormModal
        open={categoryModalOpen}
        type={catTab}
        initialCategory={editingCategory}
        existingNames={activeCategories.map((c) => c.name)}
        onSave={(payload) => {
          onSaveCategory(payload);
          setCategoryModalOpen(false);
          setEditingCategory(null);
        }}
        onClose={() => {
          setCategoryModalOpen(false);
          setEditingCategory(null);
        }}
      />

      {/* Safe Delete Category Modal */}
      <DeleteCategoryModal
        open={Boolean(deletingCategory)}
        category={deletingCategory}
        replacementOptions={replacementOptions}
        transactionCount={deleteTxCount}
        onConfirmDelete={(categoryId, replacementCategoryId) => {
          onDeleteCategory(catTab, categoryId, replacementCategoryId);
          setDeletingCategory(null);
        }}
        onClose={() => setDeletingCategory(null)}
      />

      {/* Backup Preview & Explicit Restore Confirmation Modal */}
      {backupPreview && (
        <div
          className="fixed inset-0 z-[75] flex items-end sm:items-center justify-center bg-black/75 animate-fade-in p-0 sm:p-4"
          onClick={() => setBackupPreview(null)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="restore-preview-title"
        >
          <div
            className="w-full sm:max-w-md max-h-[90dvh] flex flex-col rounded-t-3xl sm:rounded-2xl bg-[#1C2C27] border border-[#30453B] animate-sheet-up"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 px-5 pt-5 pb-3 border-b border-[#30453B]/80 shrink-0">
              <div className="min-w-0">
                <h3 id="restore-preview-title" className="text-lg font-semibold text-[#F0F7F1]">
                  Backup Preview
                </h3>
                <p className="text-xs text-[#A7B7AE] truncate mt-0.5">
                  {backupPreview.fileName}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setBackupPreview(null)}
                className="min-w-[40px] min-h-[40px] -mt-1 -mr-2 inline-flex items-center justify-center rounded-xl text-[#A7B7AE] hover:text-[#F0F7F1]"
                aria-label="Close preview"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="overflow-y-auto px-5 py-4 space-y-4 flex-1">
              <p className="text-xs text-[#A7B7AE] tabular-nums">
                Created {formatDateTime(backupPreview.exportedAt)} · Schema v{backupPreview.schemaVersion}
              </p>

              <div className="rounded-2xl bg-[#17231F] border border-[#30453B]/80 divide-y divide-[#30453B]/65">
                <div className="px-4 py-2.5 flex justify-between text-sm">
                  <span className="text-[#A7B7AE]">Starting balance</span>
                  <span className="font-semibold text-[#F0F7F1] tabular-nums">
                    {formatCurrency(backupPreview.startingBalance, backupPreview.currency)}
                  </span>
                </div>
                <div className="px-4 py-2.5 flex justify-between text-sm">
                  <span className="text-[#A7B7AE]">Transactions</span>
                  <span className="font-semibold text-[#F0F7F1] tabular-nums">
                    {backupPreview.counts.transactions}
                  </span>
                </div>
                <div className="px-4 py-2.5 flex justify-between text-sm">
                  <span className="text-[#A7B7AE]">Expense categories</span>
                  <span className="font-semibold text-[#F0F7F1] tabular-nums">
                    {backupPreview.counts.expenseCategories}
                  </span>
                </div>
                <div className="px-4 py-2.5 flex justify-between text-sm">
                  <span className="text-[#A7B7AE]">Income categories</span>
                  <span className="font-semibold text-[#F0F7F1] tabular-nums">
                    {backupPreview.counts.incomeCategories}
                  </span>
                </div>
                <div className="px-4 py-2.5 flex justify-between text-sm">
                  <span className="text-[#A7B7AE]">Savings goals</span>
                  <span className="font-semibold text-[#F0F7F1] tabular-nums">
                    {backupPreview.counts.savingsGoals}
                  </span>
                </div>
                <div className="px-4 py-2.5 flex justify-between text-sm">
                  <span className="text-[#A7B7AE]">Savings history entries</span>
                  <span className="font-semibold text-[#F0F7F1] tabular-nums">
                    {backupPreview.counts.savingsEntries}
                  </span>
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-[#253831] border border-[#69D99D]/35 text-xs text-[#F0F7F1] leading-relaxed">
                Restoring will replace your current data with this backup. A safety snapshot of your current data will be saved automatically first.
              </div>
            </div>

            <div className="px-5 pt-3 pb-4 pb-safe border-t border-[#30453B]/80 grid grid-cols-2 gap-3 shrink-0">
              <button
                type="button"
                onClick={() => setBackupPreview(null)}
                className="min-h-[48px] rounded-xl bg-[#253831] border border-[#30453B] text-sm font-medium text-[#F0F7F1]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmRestore}
                className="min-h-[48px] rounded-xl bg-[#69D99D] text-[#101B19] text-sm font-semibold hover:bg-[#7de0ab] active:scale-[0.98] transition-all"
              >
                Confirm Restore
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
