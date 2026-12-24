import type {
  AppState,
  BackupEnvelope,
  BackupPreview,
  Category,
  SafetySnapshotMeta,
  SavingsEntry,
  SavingsGoal,
  Transaction,
} from '../types/finance';
import {
  CURRENT_SCHEMA_VERSION,
  SAFETY_BACKUP_KEY,
  STORAGE_KEY,
  createDefaultState,
} from './defaults';
import { backupFilename, isValidISODate } from './format';
import { isValidIconKey } from './icons';
import { roundMoney } from './calculations';

export interface LoadStateResult {
  state: AppState;
  recoveredFromError: boolean;
  errorMessage?: string;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isHexColor(value: unknown): value is string {
  return typeof value === 'string' && /^#[0-9a-fA-F]{6}$/.test(value);
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

function validateCategory(raw: unknown): Category | null {
  if (!isRecord(raw)) return null;
  if (typeof raw.id !== 'string' || raw.id.trim().length === 0) return null;
  if (typeof raw.name !== 'string' || raw.name.trim().length === 0) return null;

  return {
    id: raw.id.trim(),
    name: raw.name.trim(),
    icon: typeof raw.icon === 'string' && isValidIconKey(raw.icon) ? raw.icon : 'more-horizontal',
    color: isHexColor(raw.color) ? raw.color : '#69D99D',
    isDefault: Boolean(raw.isDefault),
  };
}

function validateTransaction(raw: unknown): Transaction | null {
  if (!isRecord(raw)) return null;
  if (typeof raw.id !== 'string' || raw.id.trim().length === 0) return null;
  if (raw.type !== 'income' && raw.type !== 'expense') return null;
  if (!isFiniteNumber(raw.amount) || raw.amount <= 0) return null;
  if (typeof raw.categoryId !== 'string' || raw.categoryId.trim().length === 0) return null;
  if (typeof raw.date !== 'string' || !isValidISODate(raw.date)) return null;

  const nowIso = new Date().toISOString();
  const note = typeof raw.note === 'string' && raw.note.trim().length > 0 ? raw.note.trim() : undefined;

  return {
    id: raw.id.trim(),
    type: raw.type,
    amount: roundMoney(raw.amount),
    categoryId: raw.categoryId.trim(),
    date: raw.date,
    ...(note ? { note } : {}),
    createdAt: typeof raw.createdAt === 'string' ? raw.createdAt : nowIso,
    updatedAt: typeof raw.updatedAt === 'string' ? raw.updatedAt : nowIso,
  };
}

function validateSavingsGoal(raw: unknown): SavingsGoal | null {
  if (!isRecord(raw)) return null;
  if (typeof raw.id !== 'string' || raw.id.trim().length === 0) return null;
  if (typeof raw.name !== 'string' || raw.name.trim().length === 0) return null;
  if (!isFiniteNumber(raw.targetAmount) || raw.targetAmount <= 0) return null;

  const nowIso = new Date().toISOString();
  const targetDate =
    typeof raw.targetDate === 'string' && isValidISODate(raw.targetDate)
      ? raw.targetDate
      : undefined;

  return {
    id: raw.id.trim(),
    name: raw.name.trim(),
    targetAmount: roundMoney(raw.targetAmount),
    icon: typeof raw.icon === 'string' && isValidIconKey(raw.icon) ? raw.icon : 'piggy-bank',
    color: isHexColor(raw.color) ? raw.color : '#69D99D',
    ...(targetDate ? { targetDate } : {}),
    isCompleted: Boolean(raw.isCompleted),
    ...(typeof raw.completedAt === 'string' ? { completedAt: raw.completedAt } : {}),
    createdAt: typeof raw.createdAt === 'string' ? raw.createdAt : nowIso,
  };
}

function validateSavingsEntry(raw: unknown): SavingsEntry | null {
  if (!isRecord(raw)) return null;
  if (typeof raw.id !== 'string' || raw.id.trim().length === 0) return null;
  if (typeof raw.goalId !== 'string' || raw.goalId.trim().length === 0) return null;
  if (raw.type !== 'contribution' && raw.type !== 'withdrawal') return null;
  if (!isFiniteNumber(raw.amount) || raw.amount <= 0) return null;
  if (typeof raw.date !== 'string' || !isValidISODate(raw.date)) return null;

  const nowIso = new Date().toISOString();
  const note = typeof raw.note === 'string' && raw.note.trim().length > 0 ? raw.note.trim() : undefined;

  return {
    id: raw.id.trim(),
    goalId: raw.goalId.trim(),
    type: raw.type,
    amount: roundMoney(raw.amount),
    date: raw.date,
    ...(note ? { note } : {}),
    createdAt: typeof raw.createdAt === 'string' ? raw.createdAt : nowIso,
  };
}

export function validateAppState(
  raw: unknown,
  options?: { strict?: boolean }
): { ok: true; state: AppState } | { ok: false; error: string } {
  const strict = Boolean(options?.strict);
  if (!isRecord(raw)) {
    return { ok: false, error: 'Invalid file format: expected a JSON object.' };
  }

  const version = raw.schemaVersion;
  if (!isFiniteNumber(version) || version < 1) {
    return { ok: false, error: 'Missing or invalid schema version.' };
  }
  if (version > CURRENT_SCHEMA_VERSION) {
    return {
      ok: false,
      error: `This backup uses schema version ${version}, which is newer than supported version ${CURRENT_SCHEMA_VERSION}.`,
    };
  }

  if (!Array.isArray(raw.expenseCategories) || !Array.isArray(raw.incomeCategories)) {
    return { ok: false, error: 'Backup is missing income or expense categories.' };
  }
  if (!Array.isArray(raw.transactions)) {
    return { ok: false, error: 'Backup is missing transactions list.' };
  }
  if (!Array.isArray(raw.savingsGoals) || !Array.isArray(raw.savingsEntries)) {
    return { ok: false, error: 'Backup is missing savings goals or contribution history.' };
  }

  const fallback = createDefaultState();

  const expenseCategories: Category[] = [];
  const expenseIds = new Set<string>();
  for (const item of raw.expenseCategories) {
    const valid = validateCategory(item);
    if (!valid) {
      if (strict) return { ok: false, error: 'One or more expense categories are invalid.' };
      continue;
    }
    if (!expenseIds.has(valid.id)) {
      expenseIds.add(valid.id);
      expenseCategories.push(valid);
    }
  }

  const incomeCategories: Category[] = [];
  const incomeIds = new Set<string>();
  for (const item of raw.incomeCategories) {
    const valid = validateCategory(item);
    if (!valid) {
      if (strict) return { ok: false, error: 'One or more income categories are invalid.' };
      continue;
    }
    if (!incomeIds.has(valid.id)) {
      incomeIds.add(valid.id);
      incomeCategories.push(valid);
    }
  }

  if (expenseCategories.length === 0) {
    if (strict) return { ok: false, error: 'Backup must include at least one expense category.' };
    expenseCategories.push(...fallback.expenseCategories);
    expenseCategories.forEach((c) => expenseIds.add(c.id));
  }

  if (incomeCategories.length === 0) {
    if (strict) return { ok: false, error: 'Backup must include at least one income category.' };
    incomeCategories.push(...fallback.incomeCategories);
    incomeCategories.forEach((c) => incomeIds.add(c.id));
  }

  const transactions: Transaction[] = [];
  const txIds = new Set<string>();
  for (const item of raw.transactions) {
    const valid = validateTransaction(item);
    if (!valid) {
      if (strict) return { ok: false, error: 'One or more transactions are invalid or corrupted.' };
      continue;
    }
    if (txIds.has(valid.id)) continue;
    // Remap orphaned category ID safely if encountered
    const validCatSet = valid.type === 'expense' ? expenseIds : incomeIds;
    const fallbackCat = valid.type === 'expense' ? expenseCategories[0].id : incomeCategories[0].id;
    txIds.add(valid.id);
    transactions.push({
      ...valid,
      categoryId: validCatSet.has(valid.categoryId) ? valid.categoryId : fallbackCat,
    });
  }

  const savingsGoals: SavingsGoal[] = [];
  const goalIds = new Set<string>();
  for (const item of raw.savingsGoals) {
    const valid = validateSavingsGoal(item);
    if (!valid) {
      if (strict) return { ok: false, error: 'One or more savings goals are invalid.' };
      continue;
    }
    if (!goalIds.has(valid.id)) {
      goalIds.add(valid.id);
      savingsGoals.push(valid);
    }
  }

  const savingsEntries: SavingsEntry[] = [];
  const entryIds = new Set<string>();
  for (const item of raw.savingsEntries) {
    const valid = validateSavingsEntry(item);
    if (!valid) {
      if (strict) return { ok: false, error: 'One or more savings history entries are invalid.' };
      continue;
    }
    if (!goalIds.has(valid.goalId)) {
      if (strict) return { ok: false, error: 'A savings history entry references a missing goal.' };
      continue;
    }
    if (!entryIds.has(valid.id)) {
      entryIds.add(valid.id);
      savingsEntries.push(valid);
    }
  }

  const startingBalance = isFiniteNumber(raw.startingBalance)
    ? roundMoney(raw.startingBalance)
    : 0;

  const rawSettings = isRecord(raw.settings) ? raw.settings : {};
  const currency =
    typeof rawSettings.currency === 'string' && rawSettings.currency.trim().length > 0
      ? rawSettings.currency.trim().toUpperCase().slice(0, 6)
      : 'EGP';

  const lastExpenseCategoryId =
    typeof rawSettings.lastExpenseCategoryId === 'string' &&
    expenseIds.has(rawSettings.lastExpenseCategoryId)
      ? rawSettings.lastExpenseCategoryId
      : expenseCategories[0].id;

  const lastIncomeCategoryId =
    typeof rawSettings.lastIncomeCategoryId === 'string' &&
    incomeIds.has(rawSettings.lastIncomeCategoryId)
      ? rawSettings.lastIncomeCategoryId
      : incomeCategories[0].id;

  const startingBalanceConfigured =
    typeof rawSettings.startingBalanceConfigured === 'boolean'
      ? rawSettings.startingBalanceConfigured
      : startingBalance !== 0 || transactions.length > 0 || savingsGoals.length > 0;

  return {
    ok: true,
    state: {
      schemaVersion: CURRENT_SCHEMA_VERSION,
      startingBalance,
      settings: {
        currency,
        lastExpenseCategoryId,
        lastIncomeCategoryId,
        startingBalanceConfigured,
      },
      expenseCategories,
      incomeCategories,
      transactions,
      savingsGoals,
      savingsEntries,
    },
  };
}

export function loadAppState(): LoadStateResult {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return { state: createDefaultState(), recoveredFromError: false };
    }
    const parsed = JSON.parse(raw);
    const validated = validateAppState(parsed, { strict: false });
    if (!validated.ok) {
      return {
        state: createDefaultState(),
        recoveredFromError: true,
        errorMessage: 'Stored data was corrupted and could not be loaded safely.',
      };
    }
    return { state: validated.state, recoveredFromError: false };
  } catch {
    return {
      state: createDefaultState(),
      recoveredFromError: true,
      errorMessage: 'Browser storage could not be read. You can restore from a backup file below.',
    };
  }
}

export function saveAppState(state: AppState): { ok: true } | { ok: false; error: string } {
  try {
    const payload = JSON.stringify({
      ...state,
      schemaVersion: CURRENT_SCHEMA_VERSION,
    });
    window.localStorage.setItem(STORAGE_KEY, payload);
    return { ok: true };
  } catch {
    return {
      ok: false,
      error: 'Could not save to browser storage. Please check available device storage and export a backup.',
    };
  }
}

export function buildBackupEnvelope(state: AppState): BackupEnvelope {
  return {
    app: 'Adham Finance',
    schemaVersion: CURRENT_SCHEMA_VERSION,
    exportedAt: new Date().toISOString(),
    counts: {
      transactions: state.transactions.length,
      expenseCategories: state.expenseCategories.length,
      incomeCategories: state.incomeCategories.length,
      savingsGoals: state.savingsGoals.length,
      savingsEntries: state.savingsEntries.length,
    },
    data: {
      ...state,
      schemaVersion: CURRENT_SCHEMA_VERSION,
    },
  };
}

export function downloadBackupFile(state: AppState, customFilename?: string): string {
  const envelope = buildBackupEnvelope(state);
  const json = JSON.stringify(envelope, null, 2);
  const filename = customFilename ?? backupFilename();
  const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);

  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.rel = 'noopener';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);

  // Give iOS Safari time to finish reading the Blob URL before revoking
  window.setTimeout(() => {
    URL.revokeObjectURL(url);
  }, 4000);

  return filename;
}

export function saveSafetySnapshot(
  state: AppState,
  reason: 'pre-restore' | 'manual'
): SafetySnapshotMeta | null {
  try {
    const envelope = buildBackupEnvelope(state);
    const meta: SafetySnapshotMeta = {
      savedAt: envelope.exportedAt,
      reason,
      transactionCount: envelope.counts.transactions,
      goalCount: envelope.counts.savingsGoals,
    };
    window.localStorage.setItem(
      SAFETY_BACKUP_KEY,
      JSON.stringify({ meta, envelope })
    );
    return meta;
  } catch {
    return null;
  }
}

export function loadSafetySnapshot(): {
  meta: SafetySnapshotMeta;
  state: AppState;
} | null {
  try {
    const raw = window.localStorage.getItem(SAFETY_BACKUP_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!isRecord(parsed) || !isRecord(parsed.meta) || !isRecord(parsed.envelope)) {
      return null;
    }
    const validated = validateAppState(parsed.envelope.data, { strict: false });
    if (!validated.ok) return null;
    return {
      meta: {
        savedAt: typeof parsed.meta.savedAt === 'string' ? parsed.meta.savedAt : new Date().toISOString(),
        reason: parsed.meta.reason === 'manual' ? 'manual' : 'pre-restore',
        transactionCount: validated.state.transactions.length,
        goalCount: validated.state.savingsGoals.length,
      },
      state: validated.state,
    };
  } catch {
    return null;
  }
}

export function parseBackupFileContent(
  text: string,
  fileName: string
): { ok: true; preview: BackupPreview } | { ok: false; error: string } {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return {
      ok: false,
      error: 'The selected file is not valid JSON. Please choose an Adham Finance backup file.',
    };
  }

  if (!isRecord(parsed)) {
    return {
      ok: false,
      error: 'Invalid backup structure. Existing data was not modified.',
    };
  }

  // Support standard envelope ({ app, schemaVersion, exportedAt, data })
  const hasEnvelope = isRecord(parsed.data);
  if (parsed.app !== undefined && parsed.app !== 'Adham Finance') {
    return {
      ok: false,
      error: 'This JSON file does not belong to Adham Finance. Existing data was not modified.',
    };
  }

  const candidateData = hasEnvelope ? parsed.data : parsed;
  const envelopeVersion = hasEnvelope ? parsed.schemaVersion : (parsed as Record<string, unknown>).schemaVersion;
  if (isFiniteNumber(envelopeVersion) && envelopeVersion > CURRENT_SCHEMA_VERSION) {
    return {
      ok: false,
      error: `Backup schema version ${envelopeVersion} is newer than supported version ${CURRENT_SCHEMA_VERSION}.`,
    };
  }

  const validated = validateAppState(candidateData, { strict: true });
  if (!validated.ok) {
    return { ok: false, error: `${validated.error} Existing data was not modified.` };
  }

  const exportedAt =
    hasEnvelope && typeof parsed.exportedAt === 'string'
      ? parsed.exportedAt
      : new Date().toISOString();

  return {
    ok: true,
    preview: {
      fileName,
      exportedAt,
      schemaVersion: validated.state.schemaVersion,
      startingBalance: validated.state.startingBalance,
      currency: validated.state.settings.currency,
      counts: {
        transactions: validated.state.transactions.length,
        expenseCategories: validated.state.expenseCategories.length,
        incomeCategories: validated.state.incomeCategories.length,
        savingsGoals: validated.state.savingsGoals.length,
        savingsEntries: validated.state.savingsEntries.length,
      },
      data: validated.state,
    },
  };
}

export function clearAllStorage(): void {
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // ignore storage errors
  }
}
