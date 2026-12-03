import type { AppSettings, CurrencyCode, ExpenseCategory, SavingsGoal, Transaction } from './types';

export interface CategoryMeta {
  id: ExpenseCategory;
  label: ExpenseCategory;
  color: string;
  darkColor: string;
  softBg: string;
  textColor: string;
}

export const CATEGORIES: CategoryMeta[] = [
  {
    id: 'طعام ومشروبات',
    label: 'طعام ومشروبات',
    color: '#059669', // Emerald 600
    darkColor: '#10b981',
    softBg: 'bg-emerald-50 dark:bg-emerald-950/60',
    textColor: 'text-emerald-700 dark:text-emerald-300',
  },
  {
    id: 'مواصلات',
    label: 'مواصلات',
    color: '#0284c7', // Sky 600
    darkColor: '#38bdf8',
    softBg: 'bg-sky-50 dark:bg-sky-950/60',
    textColor: 'text-sky-700 dark:text-sky-300',
  },
  {
    id: 'فواتير',
    label: 'فواتير',
    color: '#d97706', // Amber 600
    darkColor: '#fbbf24',
    softBg: 'bg-amber-50 dark:bg-amber-950/60',
    textColor: 'text-amber-700 dark:text-amber-300',
  },
  {
    id: 'تسوق',
    label: 'تسوق',
    color: '#7c3aed', // Violet 600
    darkColor: '#a78bfa',
    softBg: 'bg-violet-50 dark:bg-violet-950/60',
    textColor: 'text-violet-700 dark:text-violet-300',
  },
  {
    id: 'صحة',
    label: 'صحة',
    color: '#e11d48', // Rose 600
    darkColor: '#fb7185',
    softBg: 'bg-rose-50 dark:bg-rose-950/60',
    textColor: 'text-rose-700 dark:text-rose-300',
  },
  {
    id: 'ترفيه',
    label: 'ترفيه',
    color: '#0d9488', // Teal 600
    darkColor: '#2dd4bf',
    softBg: 'bg-teal-50 dark:bg-teal-950/60',
    textColor: 'text-teal-700 dark:text-teal-300',
  },
  {
    id: 'أخرى',
    label: 'أخرى',
    color: '#64748b', // Slate 500
    darkColor: '#94a3b8',
    softBg: 'bg-slate-100 dark:bg-slate-800',
    textColor: 'text-slate-700 dark:text-slate-300',
  },
];

export const CATEGORY_MAP: Record<ExpenseCategory, CategoryMeta> = CATEGORIES.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<ExpenseCategory, CategoryMeta>
);

export interface CurrencyMeta {
  code: CurrencyCode;
  nameAr: string;
  symbol: string;
}

export const CURRENCIES: Record<CurrencyCode, CurrencyMeta> = {
  EGP: { code: 'EGP', nameAr: 'جنيه مصري', symbol: 'ج.م' },
  SAR: { code: 'SAR', nameAr: 'ريال سعودي', symbol: 'ر.س' },
  AED: { code: 'AED', nameAr: 'درهم إماراتي', symbol: 'د.إ' },
  USD: { code: 'USD', nameAr: 'دولار أمريكي', symbol: '$' },
};

export const DEFAULT_SETTINGS: AppSettings = {
  monthlyBudget: 8000,
  currency: 'SAR',
  darkMode: false,
  isProPreview: false,
};

function getCurrentMonthDate(dayOffset: number): string {
  const now = new Date();
  const d = new Date(now.getFullYear(), now.getMonth(), Math.max(1, now.getDate() - dayOffset));
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function createInitialTransactions(): Transaction[] {
  const now = Date.now();
  return [
    {
      id: 'tx-seed-1',
      type: 'income',
      amount: 11500,
      category: 'أخرى',
      note: 'الراتب الشهري',
      date: getCurrentMonthDate(10),
      createdAt: now - 1000 * 60 * 60 * 240,
    },
    {
      id: 'tx-seed-2',
      type: 'expense',
      amount: 1450,
      category: 'فواتير',
      note: 'فاتورة الكهرباء والإنترنت المنزلي',
      date: getCurrentMonthDate(8),
      createdAt: now - 1000 * 60 * 60 * 192,
    },
    {
      id: 'tx-seed-3',
      type: 'expense',
      amount: 920,
      category: 'طعام ومشروبات',
      note: 'مقاضي الأسبوع والسوبرماركت',
      date: getCurrentMonthDate(6),
      createdAt: now - 1000 * 60 * 60 * 144,
    },
    {
      id: 'tx-seed-4',
      type: 'expense',
      amount: 640,
      category: 'مواصلات',
      note: 'وقود السيارة ومشاوير العمل',
      date: getCurrentMonthDate(4),
      createdAt: now - 1000 * 60 * 60 * 96,
    },
    {
      id: 'tx-seed-5',
      type: 'expense',
      amount: 1180,
      category: 'تسوق',
      note: 'مستلزمات منزلية وملابس',
      date: getCurrentMonthDate(3),
      createdAt: now - 1000 * 60 * 60 * 72,
    },
    {
      id: 'tx-seed-6',
      type: 'expense',
      amount: 480,
      category: 'طعام ومشروبات',
      note: 'غداء عمل وقهوة مختصة',
      date: getCurrentMonthDate(2),
      createdAt: now - 1000 * 60 * 60 * 48,
    },
    {
      id: 'tx-seed-7',
      type: 'expense',
      amount: 550,
      category: 'صحة',
      note: 'صيدلية وفحص دوري',
      date: getCurrentMonthDate(1),
      createdAt: now - 1000 * 60 * 60 * 24,
    },
    {
      id: 'tx-seed-8',
      type: 'expense',
      amount: 420,
      category: 'ترفيه',
      note: 'نزهة عائلية وتذاكر سينما',
      date: getCurrentMonthDate(0),
      createdAt: now - 1000 * 60 * 60 * 3,
    },
  ];
}

export const GOAL_EMOJIS = ['📱', '✈️', '🚗', '🏠', '💻', '🎓', '💍', '🏖️', '🛡️', '🎁'];

export function createInitialGoals(): SavingsGoal[] {
  const now = Date.now();
  return [
    {
      id: 'goal-seed-1',
      title: 'شراء هاتف جديد',
      emoji: '📱',
      targetAmount: 4500,
      currentAmount: 2950,
      createdAt: now - 1000 * 60 * 60 * 72,
    },
    {
      id: 'goal-seed-2',
      title: 'رحلة نهاية العام',
      emoji: '✈️',
      targetAmount: 6000,
      currentAmount: 2400,
      createdAt: now - 1000 * 60 * 60 * 24,
    },
  ];
}
