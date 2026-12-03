import { createInitialGoals, createInitialTransactions, DEFAULT_SETTINGS } from '../constants';
import type {
  AdvisorResponse,
  AppSettings,
  RecurringExpense,
  SavingsGoal,
  Transaction,
} from '../types';

const DB_NAME = 'smart_expenses_db';
const DB_VERSION = 1;
const STORE_KV = 'kv_store';

const KEY_TRANSACTIONS = 'masarifi_transactions_v1';
const KEY_SETTINGS = 'masarifi_settings_v1';
const KEY_ADVISOR = 'masarifi_advisor_v1';
const KEY_GOALS = 'masarifi_goals_v1';
const KEY_RECURRING_EXPENSES = 'masarifi_recurring_expenses_v1';

function openDB(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') {
    return Promise.resolve(null);
  }
  return new Promise((resolve) => {
    try {
      const request = indexedDB.open(DB_NAME, DB_VERSION);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(STORE_KV)) {
          db.createObjectStore(STORE_KV);
        }
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function idbGet<T>(key: string): Promise<T | null> {
  const db = await openDB();
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_KV, 'readonly');
      const store = tx.objectStore(STORE_KV);
      const req = store.get(key);
      req.onsuccess = () => resolve((req.result as T) ?? null);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function idbSet<T>(key: string, value: T): Promise<void> {
  const db = await openDB();
  if (!db) return;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_KV, 'readwrite');
      const store = tx.objectStore(STORE_KV);
      store.put(value, key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

function lsGet<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

function lsSet<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors
  }
}

export async function loadTransactions(): Promise<Transaction[]> {
  const fromIdb = await idbGet<Transaction[]>(KEY_TRANSACTIONS);
  if (Array.isArray(fromIdb)) {
    return fromIdb;
  }
  const fromLs = lsGet<Transaction[]>(KEY_TRANSACTIONS);
  if (Array.isArray(fromLs)) {
    await idbSet(KEY_TRANSACTIONS, fromLs);
    return fromLs;
  }
  const seeded = createInitialTransactions();
  await saveTransactions(seeded);
  return seeded;
}

export async function saveTransactions(transactions: Transaction[]): Promise<void> {
  lsSet(KEY_TRANSACTIONS, transactions);
  await idbSet(KEY_TRANSACTIONS, transactions);
}

export async function loadRecurringExpenses(): Promise<RecurringExpense[]> {
  const fromIdb = await idbGet<RecurringExpense[]>(KEY_RECURRING_EXPENSES);
  if (Array.isArray(fromIdb)) {
    return fromIdb;
  }
  const fromLs = lsGet<RecurringExpense[]>(KEY_RECURRING_EXPENSES);
  if (Array.isArray(fromLs)) {
    await idbSet(KEY_RECURRING_EXPENSES, fromLs);
    return fromLs;
  }
  return [];
}

export async function saveRecurringExpenses(expenses: RecurringExpense[]): Promise<void> {
  lsSet(KEY_RECURRING_EXPENSES, expenses);
  await idbSet(KEY_RECURRING_EXPENSES, expenses);
}

export async function loadSettings(): Promise<AppSettings> {
  const fromIdb = await idbGet<AppSettings>(KEY_SETTINGS);
  if (fromIdb && typeof fromIdb.monthlyBudget === 'number') {
    return { ...DEFAULT_SETTINGS, ...fromIdb };
  }
  const fromLs = lsGet<AppSettings>(KEY_SETTINGS);
  if (fromLs && typeof fromLs.monthlyBudget === 'number') {
    const merged = { ...DEFAULT_SETTINGS, ...fromLs };
    await idbSet(KEY_SETTINGS, merged);
    return merged;
  }
  await saveSettings(DEFAULT_SETTINGS);
  return DEFAULT_SETTINGS;
}

export async function saveSettings(settings: AppSettings): Promise<void> {
  lsSet(KEY_SETTINGS, settings);
  await idbSet(KEY_SETTINGS, settings);
}

export async function loadCachedAdvisor(): Promise<AdvisorResponse | null> {
  const fromIdb = await idbGet<AdvisorResponse>(KEY_ADVISOR);
  if (fromIdb) return fromIdb;
  return lsGet<AdvisorResponse>(KEY_ADVISOR);
}

export async function saveCachedAdvisor(data: AdvisorResponse | null): Promise<void> {
  if (data === null) {
    try {
      localStorage.removeItem(KEY_ADVISOR);
    } catch {
      // ignore
    }
    const db = await openDB();
    if (db) {
      try {
        const tx = db.transaction(STORE_KV, 'readwrite');
        tx.objectStore(STORE_KV).delete(KEY_ADVISOR);
      } catch {
        // ignore
      }
    }
    return;
  }
  lsSet(KEY_ADVISOR, data);
  await idbSet(KEY_ADVISOR, data);
}

export async function loadGoals(): Promise<SavingsGoal[]> {
  const fromIdb = await idbGet<SavingsGoal[]>(KEY_GOALS);
  if (Array.isArray(fromIdb)) {
    return fromIdb;
  }
  const fromLs = lsGet<SavingsGoal[]>(KEY_GOALS);
  if (Array.isArray(fromLs)) {
    await idbSet(KEY_GOALS, fromLs);
    return fromLs;
  }
  const seeded = createInitialGoals();
  await saveGoals(seeded);
  return seeded;
}

export async function saveGoals(goals: SavingsGoal[]): Promise<void> {
  lsSet(KEY_GOALS, goals);
  await idbSet(KEY_GOALS, goals);
}
