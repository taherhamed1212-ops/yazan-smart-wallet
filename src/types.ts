export type TransactionType = 'expense' | 'income';

export type ExpenseCategory =
  | 'طعام ومشروبات'
  | 'مواصلات'
  | 'فواتير'
  | 'تسوق'
  | 'صحة'
  | 'ترفيه'
  | 'أخرى';

export type CurrencyCode = 'EGP' | 'SAR' | 'AED' | 'USD';

export type TabView = 'dashboard' | 'transactions' | 'advisor' | 'tips' | 'settings';

export type LegalPageId = 'privacy' | 'terms' | 'about' | 'contact';

export interface Transaction {
  id: string;
  type: TransactionType;
  amount: number;
  category: ExpenseCategory;
  note: string;
  date: string; // YYYY-MM-DD
  createdAt: number;
}

export interface RecurringExpense {
  id: string;
  amount: number;
  category: ExpenseCategory;
  note: string;
  createdAt: number;
  lastGeneratedMonth: string;
}

export interface AppSettings {
  monthlyBudget: number;
  currency: CurrencyCode;
  darkMode: boolean;
  isProPreview: boolean;
}

export interface AdvisorTip {
  title: string;
  description: string;
  category: string;
  estimatedMonthlySaving: number;
  priority: string;
}

export interface AdvisorResponse {
  summary: string;
  tips: AdvisorTip[];
  generatedAt: string;
}

export interface SavingsGoal {
  id: string;
  title: string;
  emoji: string;
  targetAmount: number;
  currentAmount: number;
  createdAt: number;
}
