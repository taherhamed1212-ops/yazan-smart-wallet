import { CATEGORIES, DEFAULT_SETTINGS } from '../constants';
import type {
  AppSettings,
  CurrencyCode,
  ExpenseCategory,
  RecurringExpense,
  SavingsGoal,
  Transaction,
  TransactionType,
} from '../types';
import { getTodayISO } from './format';

export interface BackupPayload {
  app: string;
  version: number;
  exportedAt: string;
  transactions: Transaction[];
  recurringExpenses: RecurringExpense[];
  goals: SavingsGoal[];
  settings: AppSettings;
}

export function exportFullBackupJSON(
  transactions: Transaction[],
  recurringExpenses: RecurringExpense[],
  goals: SavingsGoal[],
  settings: AppSettings
): void {
  const payload: BackupPayload = {
    app: 'يَزَن - مساعدك المالي الذكي (Yazan AI)',
    version: 2,
    exportedAt: new Date().toISOString(),
    transactions,
    recurringExpenses,
    goals,
    settings,
  };

  const jsonStr = JSON.stringify(payload, null, 2);
  const blob = new Blob([jsonStr], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);

  const link = document.createElement('a');
  link.href = url;
  link.download = `يَزَن-نسخة-احتياطية-${getTodayISO()}.json`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

const VALID_CATEGORIES = new Set<ExpenseCategory>(CATEGORIES.map((c) => c.id));
const VALID_CURRENCIES = new Set<CurrencyCode>(['EGP', 'SAR', 'AED', 'USD']);

export function parseAndValidateBackupJSON(rawText: string): {
  transactions: Transaction[];
  recurringExpenses: RecurringExpense[];
  goals: SavingsGoal[];
  settings?: AppSettings;
} {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    throw new Error('ملف النسخة الاحتياطية غير صالح أو تالف.');
  }

  if (!parsed || typeof parsed !== 'object') {
    throw new Error('تنسيق ملف النسخة الاحتياطية غير مدعوم.');
  }

  const obj = parsed as Record<string, unknown>;
  if (!Array.isArray(obj.transactions)) {
    throw new Error('لم يتم العثور على سجل معاملات صالح داخل الملف.');
  }

  const sanitizedTransactions: Transaction[] = obj.transactions
    .filter((item): item is Record<string, unknown> => !!item && typeof item === 'object')
    .map((item, idx) => {
      const amount = Number(item.amount);
      const rawCat = String(item.category || 'أخرى') as ExpenseCategory;
      const category: ExpenseCategory = VALID_CATEGORIES.has(rawCat) ? rawCat : 'أخرى';
      const type: TransactionType = item.type === 'income' ? 'income' : 'expense';
      const date =
        typeof item.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(item.date)
          ? item.date
          : getTodayISO();

      return {
        id: typeof item.id === 'string' && item.id ? item.id : `restored-tx-${Date.now()}-${idx}`,
        type,
        amount: Number.isFinite(amount) && amount > 0 ? Math.round(amount * 100) / 100 : 0,
        category,
        note: typeof item.note === 'string' ? item.note.slice(0, 120) : '',
        date,
        createdAt: typeof item.createdAt === 'number' ? item.createdAt : Date.now(),
      };
    })
    .filter((tx) => tx.amount > 0);

  const sanitizedGoals: SavingsGoal[] = Array.isArray(obj.goals)
    ? obj.goals
        .filter((item): item is Record<string, unknown> => !!item && typeof item === 'object')
        .map((item, idx) => {
          const targetAmount = Number(item.targetAmount);
          const currentAmount = Number(item.currentAmount);
          return {
            id:
              typeof item.id === 'string' && item.id
                ? item.id
                : `restored-goal-${Date.now()}-${idx}`,
            title:
              typeof item.title === 'string' && item.title.trim()
                ? item.title.trim().slice(0, 60)
                : 'هدف ادخار',
            emoji: typeof item.emoji === 'string' && item.emoji ? item.emoji : '🎯',
            targetAmount:
              Number.isFinite(targetAmount) && targetAmount > 0
                ? Math.round(targetAmount * 100) / 100
                : 1000,
            currentAmount:
              Number.isFinite(currentAmount) && currentAmount >= 0
                ? Math.round(currentAmount * 100) / 100
                : 0,
            createdAt: typeof item.createdAt === 'number' ? item.createdAt : Date.now(),
          };
        })
    : [];

  const sanitizedRecurringExpenses: RecurringExpense[] = Array.isArray(obj.recurringExpenses)
    ? obj.recurringExpenses
        .filter((item): item is Record<string, unknown> => !!item && typeof item === 'object')
        .map((item, idx) => {
          const amount = Number(item.amount);
          const rawCat = String(item.category || 'أخرى') as ExpenseCategory;
          const lastGeneratedMonth =
            typeof item.lastGeneratedMonth === 'string' &&
            /^\d{4}-(0[1-9]|1[0-2])$/.test(item.lastGeneratedMonth)
              ? item.lastGeneratedMonth
              : getTodayISO().slice(0, 7);
          return {
            id:
              typeof item.id === 'string' && item.id
                ? item.id
                : `restored-recurring-${Date.now()}-${idx}`,
            amount: Number.isFinite(amount) && amount > 0 ? Math.round(amount * 100) / 100 : 0,
            category: VALID_CATEGORIES.has(rawCat) ? rawCat : 'أخرى',
            note: typeof item.note === 'string' ? item.note.slice(0, 120) : '',
            createdAt: typeof item.createdAt === 'number' ? item.createdAt : Date.now(),
            lastGeneratedMonth,
          };
        })
        .filter((expense) => expense.amount > 0)
    : [];

  let sanitizedSettings: AppSettings | undefined;
  if (obj.settings && typeof obj.settings === 'object') {
    const rawSettings = obj.settings as Record<string, unknown>;
    const budget = Number(rawSettings.monthlyBudget);
    const currencyRaw = String(rawSettings.currency || '') as CurrencyCode;
    sanitizedSettings = {
      monthlyBudget:
        Number.isFinite(budget) && budget > 0 ? Math.round(budget) : DEFAULT_SETTINGS.monthlyBudget,
      currency: VALID_CURRENCIES.has(currencyRaw) ? currencyRaw : DEFAULT_SETTINGS.currency,
      darkMode: typeof rawSettings.darkMode === 'boolean' ? rawSettings.darkMode : DEFAULT_SETTINGS.darkMode,
      isProPreview:
        typeof rawSettings.isProPreview === 'boolean'
          ? rawSettings.isProPreview
          : DEFAULT_SETTINGS.isProPreview,
    };
  }

  return {
    transactions: sanitizedTransactions,
    recurringExpenses: sanitizedRecurringExpenses,
    goals: sanitizedGoals,
    settings: sanitizedSettings,
  };
}
