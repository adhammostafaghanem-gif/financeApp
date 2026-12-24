import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AlertTriangle } from 'lucide-react';
import type {
  AppState,
  BackupPreview,
  Category,
  CategoryIconKey,
  SafetySnapshotMeta,
  SavingsEntryType,
  SavingsGoal,
  TabId,
  ToastMessage,
  Transaction,
  TransactionType,
} from './types/finance';
import { createDefaultState, generateId } from './lib/defaults';
import { currentMonthKey, formatCurrency } from './lib/format';
import {
  computeFinancialSummary,
  getGoalBalance,
  roundMoney,
  sortTransactionsNewest,
} from './lib/calculations';
import {
  clearAllStorage,
  downloadBackupFile,
  loadAppState,
  loadSafetySnapshot,
  saveAppState,
  saveSafetySnapshot,
} from './lib/storage';
import { AppShell } from './components/AppShell';
import { DashboardView } from './components/DashboardView';
import { ActivityView } from './components/ActivityView';
import { GoalsView } from './components/GoalsView';
import { SettingsView } from './components/SettingsView';
import { FastEntrySheet } from './components/FastEntrySheet';
import { GoalFormModal, SavingsEntryModal } from './components/GoalModals';
import { ConfirmDialog } from './components/ConfirmDialog';
import { Toast } from './components/Toast';

export default function App() {
  const initialLoad = useMemo(() => loadAppState(), []);
  const [state, setState] = useState<AppState>(initialLoad.state);
  const [storageWarning, setStorageWarning] = useState<string | null>(
    initialLoad.recoveredFromError ? initialLoad.errorMessage ?? 'Storage recovery triggered.' : null
  );
  const [safetySnapshot, setSafetySnapshot] = useState<SafetySnapshotMeta | null>(
    () => loadSafetySnapshot()?.meta ?? null
  );

  const [activeTab, setActiveTab] = useState<TabId>('home');
  const [selectedMonth, setSelectedMonth] = useState<string>(() => currentMonthKey());
  const thisMonth = currentMonthKey();

  // Fast transaction entry sheet state
  const [entryOpen, setEntryOpen] = useState(false);
  const [entryInitialType, setEntryInitialType] = useState<TransactionType>('expense');
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);

  // Savings goals modal state
  const [goalModalOpen, setGoalModalOpen] = useState(false);
  const [editingGoal, setEditingGoal] = useState<SavingsGoal | null>(null);
  const [savingsModalOpen, setSavingsModalOpen] = useState(false);
  const [savingsInitialGoalId, setSavingsInitialGoalId] = useState<string | null>(null);
  const [savingsInitialType, setSavingsInitialType] = useState<SavingsEntryType>('contribution');

  // Confirmation dialogs
  const [goalToDelete, setGoalToDelete] = useState<SavingsGoal | null>(null);
  const [resetDialogStep, setResetDialogStep] = useState<0 | 1 | 2>(0);

  // Toast feedback
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((message: string, tone: ToastMessage['tone'] = 'success') => {
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    setToast({ id: generateId('toast'), message, tone });
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
    }, 3200);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  // Persist every state change automatically to localStorage (skip overwriting corrupt data until dismissed/acted on)
  const hasMountedRef = useRef(false);
  useEffect(() => {
    if (!hasMountedRef.current) {
      hasMountedRef.current = true;
      return;
    }
    const result = saveAppState(state);
    if (!result.ok) {
      showToast(result.error, 'error');
    }
  }, [state, showToast]);

  // Derived data & totals (zero double counting)
  const summary = useMemo(
    () => computeFinancialSummary(state, thisMonth),
    [state, thisMonth]
  );

  const categoriesById = useMemo(() => {
    const map = new Map<string, Category>();
    for (const c of state.expenseCategories) map.set(c.id, c);
    for (const c of state.incomeCategories) map.set(c.id, c);
    return map;
  }, [state.expenseCategories, state.incomeCategories]);

  const goalBalances = useMemo(() => {
    const balances: Record<string, number> = {};
    for (const goal of state.savingsGoals) {
      balances[goal.id] = getGoalBalance(goal.id, state.savingsEntries);
    }
    return balances;
  }, [state.savingsGoals, state.savingsEntries]);

  const recentTransactions = useMemo(
    () => sortTransactionsNewest(state.transactions).slice(0, 6),
    [state.transactions]
  );

  // Transaction handlers
  const openAddTransaction = (type: TransactionType) => {
    setEditingTx(null);
    setEntryInitialType(type);
    setEntryOpen(true);
  };

  const openEditTransaction = (tx: Transaction) => {
    setEditingTx(tx);
    setEntryInitialType(tx.type);
    setEntryOpen(true);
  };

  const handleSaveTransaction = (payload: {
    id?: string;
    type: TransactionType;
    amount: number;
    categoryId: string;
    date: string;
    note?: string;
  }) => {
    const nowIso = new Date().toISOString();
    setState((prev) => {
      const nextSettings = {
        ...prev.settings,
        ...(payload.type === 'expense'
          ? { lastExpenseCategoryId: payload.categoryId }
          : { lastIncomeCategoryId: payload.categoryId }),
      };

      if (payload.id) {
        return {
          ...prev,
          settings: nextSettings,
          transactions: prev.transactions.map((tx) =>
            tx.id === payload.id
              ? {
                  ...tx,
                  type: payload.type,
                  amount: roundMoney(payload.amount),
                  categoryId: payload.categoryId,
                  date: payload.date,
                  note: payload.note,
                  updatedAt: nowIso,
                }
              : tx
          ),
        };
      }

      const created: Transaction = {
        id: generateId('tx'),
        type: payload.type,
        amount: roundMoney(payload.amount),
        categoryId: payload.categoryId,
        date: payload.date,
        ...(payload.note ? { note: payload.note } : {}),
        createdAt: nowIso,
        updatedAt: nowIso,
      };

      return {
        ...prev,
        settings: nextSettings,
        transactions: [created, ...prev.transactions],
      };
    });

    setEntryOpen(false);
    setEditingTx(null);
    const label = payload.type === 'expense' ? 'Expense' : 'Income';
    showToast(
      payload.id
        ? `${label} updated`
        : `${label} saved · ${formatCurrency(payload.amount, state.settings.currency)}`
    );
  };

  const handleDeleteTransaction = (id: string) => {
    setState((prev) => ({
      ...prev,
      transactions: prev.transactions.filter((tx) => tx.id !== id),
    }));
    setEntryOpen(false);
    setEditingTx(null);
    showToast('Transaction deleted', 'info');
  };

  // Category handlers
  const handleCreateOrUpdateCategory = (payload: {
    id?: string;
    type: TransactionType;
    name: string;
    icon: CategoryIconKey;
    color: string;
  }): Category => {
    const key = payload.type === 'expense' ? 'expenseCategories' : 'incomeCategories';

    if (payload.id) {
      const updated: Category = {
        id: payload.id,
        name: payload.name,
        icon: payload.icon,
        color: payload.color,
        isDefault:
          state[key].find((c) => c.id === payload.id)?.isDefault ?? false,
      };
      setState((prev) => ({
        ...prev,
        [key]: prev[key].map((c) => (c.id === payload.id ? updated : c)),
      }));
      showToast('Category updated');
      return updated;
    }

    const created: Category = {
      id: generateId(payload.type === 'expense' ? 'exp' : 'inc'),
      name: payload.name,
      icon: payload.icon,
      color: payload.color,
      isDefault: false,
    };

    setState((prev) => ({
      ...prev,
      [key]: [...prev[key], created],
    }));
    showToast(`Added "${created.name}"`);
    return created;
  };

  const handleDeleteCategory = (
    type: TransactionType,
    categoryId: string,
    replacementCategoryId?: string
  ) => {
    setState((prev) => {
      const key = type === 'expense' ? 'expenseCategories' : 'incomeCategories';
      const remaining = prev[key].filter((c) => c.id !== categoryId);
      if (remaining.length === 0) return prev;

      const fallbackId = replacementCategoryId ?? remaining[0].id;
      const nextTransactions = prev.transactions.map((tx) =>
        tx.categoryId === categoryId && tx.type === type
          ? { ...tx, categoryId: fallbackId }
          : tx
      );

      const nextSettings = {
        ...prev.settings,
        lastExpenseCategoryId:
          type === 'expense' && prev.settings.lastExpenseCategoryId === categoryId
            ? fallbackId
            : prev.settings.lastExpenseCategoryId,
        lastIncomeCategoryId:
          type === 'income' && prev.settings.lastIncomeCategoryId === categoryId
            ? fallbackId
            : prev.settings.lastIncomeCategoryId,
      };

      return {
        ...prev,
        [key]: remaining,
        transactions: nextTransactions,
        settings: nextSettings,
      };
    });
    showToast('Category deleted', 'info');
  };

  // Savings goal handlers
  const openQuickSavings = (goalId?: string, type: SavingsEntryType = 'contribution') => {
    if (state.savingsGoals.length === 0) {
      setEditingGoal(null);
      setGoalModalOpen(true);
      showToast('Create a savings goal first', 'info');
      return;
    }
    setSavingsInitialGoalId(goalId ?? null);
    setSavingsInitialType(type);
    setSavingsModalOpen(true);
  };

  const handleSaveGoal = (payload: {
    id?: string;
    name: string;
    targetAmount: number;
    icon: CategoryIconKey;
    color: string;
    targetDate?: string;
  }) => {
    if (payload.id) {
      setState((prev) => ({
        ...prev,
        savingsGoals: prev.savingsGoals.map((g) =>
          g.id === payload.id
            ? {
                ...g,
                name: payload.name,
                targetAmount: roundMoney(payload.targetAmount),
                icon: payload.icon,
                color: payload.color,
                targetDate: payload.targetDate,
              }
            : g
        ),
      }));
      showToast('Goal updated');
    } else {
      const created: SavingsGoal = {
        id: generateId('goal'),
        name: payload.name,
        targetAmount: roundMoney(payload.targetAmount),
        icon: payload.icon,
        color: payload.color,
        ...(payload.targetDate ? { targetDate: payload.targetDate } : {}),
        isCompleted: false,
        createdAt: new Date().toISOString(),
      };
      setState((prev) => ({
        ...prev,
        savingsGoals: [created, ...prev.savingsGoals],
      }));
      showToast(`Goal "${created.name}" created`);
    }
    setGoalModalOpen(false);
    setEditingGoal(null);
  };

  const handleConfirmDeleteGoal = () => {
    if (!goalToDelete) return;
    setState((prev) => ({
      ...prev,
      savingsGoals: prev.savingsGoals.filter((g) => g.id !== goalToDelete.id),
      savingsEntries: prev.savingsEntries.filter((e) => e.goalId !== goalToDelete.id),
    }));
    showToast(`Deleted "${goalToDelete.name}"`, 'info');
    setGoalToDelete(null);
  };

  const handleToggleGoalComplete = (goal: SavingsGoal) => {
    const nextCompleted = !goal.isCompleted;
    setState((prev) => ({
      ...prev,
      savingsGoals: prev.savingsGoals.map((g) =>
        g.id === goal.id
          ? {
              ...g,
              isCompleted: nextCompleted,
              completedAt: nextCompleted ? new Date().toISOString() : undefined,
            }
          : g
      ),
    }));
    showToast(nextCompleted ? `"${goal.name}" completed` : `"${goal.name}" reopened`);
  };

  const handleSaveSavingsEntry = (payload: {
    goalId: string;
    type: SavingsEntryType;
    amount: number;
    date: string;
    note?: string;
  }) => {
    const created = {
      id: generateId('sav'),
      goalId: payload.goalId,
      type: payload.type,
      amount: roundMoney(payload.amount),
      date: payload.date,
      ...(payload.note ? { note: payload.note } : {}),
      createdAt: new Date().toISOString(),
    };
    setState((prev) => ({
      ...prev,
      savingsEntries: [created, ...prev.savingsEntries],
    }));
    setSavingsModalOpen(false);
    showToast(
      payload.type === 'contribution'
        ? `Saved ${formatCurrency(payload.amount, state.settings.currency)}`
        : `Withdrew ${formatCurrency(payload.amount, state.settings.currency)}`
    );
  };

  const handleDeleteSavingsEntry = (entryId: string) => {
    setState((prev) => ({
      ...prev,
      savingsEntries: prev.savingsEntries.filter((e) => e.id !== entryId),
    }));
    showToast('Savings entry removed', 'info');
  };

  // Starting balance & currency
  const handleSaveStartingBalance = (amount: number) => {
    setState((prev) => ({
      ...prev,
      startingBalance: roundMoney(amount),
      settings: {
        ...prev.settings,
        startingBalanceConfigured: true,
      },
    }));
    showToast('Starting balance saved');
  };

  const handleUpdateCurrency = (currency: string) => {
    setState((prev) => ({
      ...prev,
      settings: { ...prev.settings, currency },
    }));
    showToast(`Currency set to ${currency}`);
  };

  // Backup & Restore
  const handleExportBackup = () => {
    const filename = downloadBackupFile(state);
    showToast(`Exported ${filename}`);
  };

  const handleRestoreBackup = (preview: BackupPreview) => {
    // Automatically save a safety backup of the current data before overwriting
    const savedMeta = saveSafetySnapshot(state, 'pre-restore');
    if (savedMeta) setSafetySnapshot(savedMeta);

    const writeResult = saveAppState(preview.data);
    if (!writeResult.ok) {
      showToast(writeResult.error, 'error');
      return;
    }

    setState(preview.data);
    setStorageWarning(null);
    showToast(
      `Backup restored · ${preview.counts.transactions} transactions, ${preview.counts.savingsGoals} goals`
    );
  };

  const handleRestoreSafetySnapshot = () => {
    const snapshot = loadSafetySnapshot();
    if (!snapshot) {
      showToast('No safety snapshot available.', 'error');
      return;
    }
    setState(snapshot.state);
    setStorageWarning(null);
    showToast('Restored previous safety snapshot');
  };

  const handleDownloadSafetySnapshot = () => {
    const snapshot = loadSafetySnapshot();
    if (!snapshot) return;
    const filename = downloadBackupFile(snapshot.state, 'adham-finance-safety-backup.json');
    showToast(`Downloaded ${filename}`);
  };

  const handleConfirmReset = () => {
    if (resetDialogStep === 1) {
      setResetDialogStep(2);
      return;
    }
    const savedMeta = saveSafetySnapshot(state, 'manual');
    if (savedMeta) setSafetySnapshot(savedMeta);
    clearAllStorage();
    const fresh = createDefaultState();
    saveAppState(fresh);
    setState(fresh);
    setStorageWarning(null);
    setResetDialogStep(0);
    setActiveTab('home');
    showToast('All local data cleared', 'info');
  };

  return (
    <AppShell
      activeTab={activeTab}
      onSelectTab={setActiveTab}
      onQuickAdd={() => openAddTransaction('expense')}
    >
      {/* Corrupted storage recovery notice */}
      {storageWarning && (
        <div className="mb-5 rounded-2xl bg-[#253831] border border-[#E68A8A]/50 p-4 flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-[#E68A8A] shrink-0 mt-0.5" />
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-[#F0F7F1]">{storageWarning}</p>
            <div className="mt-2.5 flex flex-wrap gap-2">
              {safetySnapshot && (
                <button
                  type="button"
                  onClick={handleRestoreSafetySnapshot}
                  className="min-h-[38px] px-3 rounded-lg bg-[#69D99D] text-[#101B19] text-xs font-semibold"
                >
                  Restore Safety Snapshot
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setActiveTab('settings');
                  setStorageWarning(null);
                }}
                className="min-h-[38px] px-3 rounded-lg bg-[#1C2C27] border border-[#30453B] text-xs font-medium text-[#F0F7F1]"
              >
                Import Backup
              </button>
              <button
                type="button"
                onClick={() => setStorageWarning(null)}
                className="min-h-[38px] px-2 text-xs text-[#A7B7AE] hover:text-[#F0F7F1]"
              >
                Dismiss
              </button>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'home' && (
        <DashboardView
          currency={state.settings.currency}
          currentMonth={thisMonth}
          summary={summary}
          startingBalanceConfigured={state.settings.startingBalanceConfigured}
          hasAnyTransactions={state.transactions.length > 0}
          categoriesById={categoriesById}
          recentTransactions={recentTransactions}
          savingsGoals={state.savingsGoals}
          goalBalances={goalBalances}
          onSaveStartingBalance={handleSaveStartingBalance}
          onQuickAddTransaction={openAddTransaction}
          onQuickAddSavings={(goalId) => openQuickSavings(goalId, 'contribution')}
          onEditTransaction={openEditTransaction}
          onViewAllActivity={() => setActiveTab('activity')}
          onViewGoals={() => setActiveTab('goals')}
        />
      )}

      {activeTab === 'activity' && (
        <ActivityView
          currency={state.settings.currency}
          selectedMonth={selectedMonth}
          transactions={state.transactions}
          expenseCategories={state.expenseCategories}
          incomeCategories={state.incomeCategories}
          categoriesById={categoriesById}
          onMonthChange={setSelectedMonth}
          onEditTransaction={openEditTransaction}
          onAddTransaction={openAddTransaction}
        />
      )}

      {activeTab === 'goals' && (
        <GoalsView
          currency={state.settings.currency}
          totalSavings={summary.totalSavings}
          availableBalance={summary.availableBalance}
          goals={state.savingsGoals}
          entries={state.savingsEntries}
          goalBalances={goalBalances}
          onCreateGoal={() => {
            setEditingGoal(null);
            setGoalModalOpen(true);
          }}
          onEditGoal={(goal) => {
            setEditingGoal(goal);
            setGoalModalOpen(true);
          }}
          onDeleteGoal={(goal) => setGoalToDelete(goal)}
          onToggleComplete={handleToggleGoalComplete}
          onAddEntry={(goalId, type) => openQuickSavings(goalId, type)}
          onDeleteEntry={handleDeleteSavingsEntry}
        />
      )}

      {activeTab === 'settings' && (
        <SettingsView
          state={state}
          safetySnapshot={safetySnapshot}
          onUpdateStartingBalance={handleSaveStartingBalance}
          onUpdateCurrency={handleUpdateCurrency}
          onSaveCategory={handleCreateOrUpdateCategory}
          onDeleteCategory={handleDeleteCategory}
          onExportBackup={handleExportBackup}
          onRestoreBackup={handleRestoreBackup}
          onRestoreSafetySnapshot={handleRestoreSafetySnapshot}
          onDownloadSafetySnapshot={handleDownloadSafetySnapshot}
          onResetAllData={() => setResetDialogStep(1)}
        />
      )}

      {/* Fast Transaction Entry Sheet */}
      <FastEntrySheet
        open={entryOpen}
        initialType={entryInitialType}
        editingTransaction={editingTx}
        currency={state.settings.currency}
        expenseCategories={state.expenseCategories}
        incomeCategories={state.incomeCategories}
        lastExpenseCategoryId={state.settings.lastExpenseCategoryId}
        lastIncomeCategoryId={state.settings.lastIncomeCategoryId}
        onSave={handleSaveTransaction}
        onDelete={handleDeleteTransaction}
        onCreateCategory={handleCreateOrUpdateCategory}
        onClose={() => {
          setEntryOpen(false);
          setEditingTx(null);
        }}
      />

      {/* Goal Create / Edit Modal */}
      <GoalFormModal
        open={goalModalOpen}
        currency={state.settings.currency}
        initialGoal={editingGoal}
        onSave={handleSaveGoal}
        onClose={() => {
          setGoalModalOpen(false);
          setEditingGoal(null);
        }}
      />

      {/* Savings Contribution / Withdrawal Modal */}
      <SavingsEntryModal
        open={savingsModalOpen}
        goals={state.savingsGoals}
        goalBalances={goalBalances}
        availableBalance={summary.availableBalance}
        initialGoalId={savingsInitialGoalId}
        initialType={savingsInitialType}
        currency={state.settings.currency}
        onSave={handleSaveSavingsEntry}
        onClose={() => setSavingsModalOpen(false)}
      />

      {/* Confirm Delete Goal */}
      <ConfirmDialog
        open={Boolean(goalToDelete)}
        title={`Delete "${goalToDelete?.name ?? ''}"?`}
        description="This removes the goal and its contribution history. Your total balance will remain accurate and those funds return to Available balance."
        confirmLabel="Delete Goal"
        onConfirm={handleConfirmDeleteGoal}
        onCancel={() => setGoalToDelete(null)}
      />

      {/* Double Confirmation for Full Reset */}
      <ConfirmDialog
        open={resetDialogStep === 1}
        title="Reset all local data?"
        description="This will remove every transaction, custom category, and savings goal stored in this browser. Have you exported a JSON backup?"
        confirmLabel="Continue"
        onConfirm={handleConfirmReset}
        onCancel={() => setResetDialogStep(0)}
      />

      <ConfirmDialog
        open={resetDialogStep === 2}
        title="Confirm permanent reset"
        description="All active data will be cleared immediately. A safety snapshot will still be kept temporarily in Settings so you can revert if needed."
        confirmLabel="Clear Everything"
        onConfirm={handleConfirmReset}
        onCancel={() => setResetDialogStep(0)}
      />

      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </AppShell>
  );
}
