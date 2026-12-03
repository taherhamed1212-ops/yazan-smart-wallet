import React, { useEffect, useMemo, useState } from 'react';
import {
  LayoutDashboard,
  ListOrdered,
  Sparkles,
  BookOpen,
  Settings,
  Plus,
  Sun,
  Moon,
  AlertTriangle,
  Crown,
  LogOut,
} from 'lucide-react';
import { AuthScreen } from './components/AuthScreen';
import { AdSenseBanner } from './components/AdSenseBanner';
import { ExpensePieChart } from './components/ExpensePieChart';
import { FinancialTipsView } from './components/FinancialTipsView';
import { GoalModal } from './components/GoalModal';
import { LegalPagesModal } from './components/LegalPagesModal';
import { MagicQuickAddBar } from './components/MagicQuickAddBar';
import { OfflineIndicator } from './components/OfflineIndicator';
import { ProUpgradeModal } from './components/ProUpgradeModal';
import { PWAInstallButton } from './components/PWAInstallButton';
import { RecurringExpensesSection } from './components/RecurringExpensesSection';
import { SavingsGoalsSection } from './components/SavingsGoalsSection';
import { SettingsView } from './components/SettingsView';
import { ShareAchievementModal, type SharePayload } from './components/ShareAchievementModal';
import { SmartAdvisorView } from './components/SmartAdvisorView';
import { StreakBanner } from './components/StreakBanner';
import { TransactionModal } from './components/TransactionModal';
import { TransactionsSection } from './components/TransactionsSection';
import { createInitialGoals, createInitialTransactions, DEFAULT_SETTINGS } from './constants';
import {
  FREE_MONTHLY_AI_LIMIT,
  getAIQuota,
} from './services/aiQuota';
import { isSupabaseConfigured, requireSupabase } from './services/supabase';
import {
  loadCachedAdvisor,
  loadGoals,
  loadRecurringExpenses,
  loadSettings,
  loadTransactions,
  saveCachedAdvisor,
  saveGoals,
  saveRecurringExpenses,
  saveSettings,
  saveTransactions,
  setStorageUserId,
} from './services/storage';
import type {
  AdvisorResponse,
  AppSettings,
  ExpenseCategory,
  LegalPageId,
  RecurringExpense,
  SavingsGoal,
  TabView,
  Transaction,
  TransactionType,
} from './types';
import { formatAmount } from './utils/format';
import { getMonthKey, synchronizeRecurringExpenses } from './utils/recurring';
import { computeStreakAndMotivation } from './utils/streak';

export default function App() {
  const [authReady, setAuthReady] = useState(false);
  const [authUser, setAuthUser] = useState<{ id: string; email: string } | null>(null);
  const [authError, setAuthError] = useState('');
  const [dataLoadError, setDataLoadError] = useState('');
  const [syncError, setSyncError] = useState('');
  const [isPro, setIsPro] = useState(false);
  const [remainingAIRequests, setRemainingAIRequests] = useState(FREE_MONTHLY_AI_LIMIT);
  const [isReady, setIsReady] = useState(false);
  const [activeTab, setActiveTab] = useState<TabView>('dashboard');
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [recurringExpenses, setRecurringExpenses] = useState<RecurringExpense[]>([]);
  const [goals, setGoals] = useState<SavingsGoal[]>([]);
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [cachedAdvisor, setCachedAdvisor] = useState<AdvisorResponse | null>(null);

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<ExpenseCategory | 'الكل'>('الكل');
  const [typeFilter, setTypeFilter] = useState<'all' | 'expense' | 'income'>('all');

  // Modals & Quota
  const [isTxModalOpen, setIsTxModalOpen] = useState(false);
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);
  const [isGoalModalOpen, setIsGoalModalOpen] = useState(false);
  const [isProModalOpen, setIsProModalOpen] = useState(false);
  const [proLimitTrigger, setProLimitTrigger] = useState(false);
  const [sharePayload, setSharePayload] = useState<SharePayload | null>(null);
  const [activeLegalPage, setActiveLegalPage] = useState<LegalPageId | null>(null);

  useEffect(() => {
    if (!isSupabaseConfigured) {
      setAuthReady(true);
      return;
    }

    let mounted = true;
    const client = requireSupabase();
    const { data: authListener } = client.auth.onAuthStateChange((_event, session) => {
      if (!mounted) return;
      setAuthUser(session?.user ? { id: session.user.id, email: session.user.email ?? '' } : null);
      setIsReady(false);
      setAuthReady(true);
      setAuthError('');
    });

    void client.auth.getSession().then(({ data, error }) => {
      if (error) throw error;
      if (!mounted) return;
      const user = data.session?.user;
      setAuthUser(user ? { id: user.id, email: user.email ?? '' } : null);
      setIsReady(false);
      setAuthReady(true);
    }).catch((error: unknown) => {
      if (!mounted) return;
      setAuthError(error instanceof Error ? error.message : 'تعذر التحقق من جلسة الدخول.');
      setAuthReady(true);
    });

    return () => {
      mounted = false;
      authListener.subscription.unsubscribe();
    };
  }, []);

  // Load a separate cloud data set for each authenticated account.
  useEffect(() => {
    if (!authUser) {
      setStorageUserId(null);
      setIsReady(false);
      setTransactions([]);
      setRecurringExpenses([]);
      setGoals([]);
      setCachedAdvisor(null);
      return;
    }

    let mounted = true;
    setIsReady(false);
    setDataLoadError('');
    setStorageUserId(authUser.id);
    Promise.all([
      loadTransactions(),
      loadSettings(),
      loadCachedAdvisor(),
      loadGoals(),
      loadRecurringExpenses(),
      getAIQuota(),
    ]).then(([loadedTx, loadedSettings, loadedAdvisor, loadedGoals, loadedRecurringExpenses, quota]) => {
      if (!mounted) return;
      const synchronized = synchronizeRecurringExpenses(loadedTx, loadedRecurringExpenses);
      setTransactions(synchronized.transactions);
      setRecurringExpenses(synchronized.recurringExpenses);
      if (synchronized.changed) {
        void saveTransactions(synchronized.transactions);
        void saveRecurringExpenses(synchronized.recurringExpenses);
      }
      setSettings(loadedSettings);
      setCachedAdvisor(loadedAdvisor);
      setGoals(loadedGoals);
      setIsPro(quota.isPro);
      setRemainingAIRequests(quota.remaining);
      setIsReady(true);
    }).catch((error: unknown) => {
      if (!mounted) return;
      setDataLoadError(error instanceof Error ? error.message : 'تعذر تحميل بيانات الحساب.');
      setIsReady(true);
    });
    return () => {
      mounted = false;
    };
  }, [authUser?.id]);

  useEffect(() => {
    const showStorageError = (event: Event) => {
      const message = (event as CustomEvent<string>).detail;
      setSyncError(message || 'تعذر حفظ البيانات في السحابة.');
    };
    window.addEventListener('app-storage-error', showStorageError);
    return () => window.removeEventListener('app-storage-error', showStorageError);
  }, []);

  useEffect(() => {
    if (!isReady) return;

    const synchronize = () => {
      const result = synchronizeRecurringExpenses(transactions, recurringExpenses);
      if (!result.changed) return;
      setTransactions(result.transactions);
      setRecurringExpenses(result.recurringExpenses);
      void saveTransactions(result.transactions);
      void saveRecurringExpenses(result.recurringExpenses);
    };
    const synchronizeWhenVisible = () => {
      if (document.visibilityState === 'visible') synchronize();
    };

    window.addEventListener('focus', synchronize);
    document.addEventListener('visibilitychange', synchronizeWhenVisible);
    const intervalId = window.setInterval(synchronize, 60_000);
    return () => {
      window.removeEventListener('focus', synchronize);
      document.removeEventListener('visibilitychange', synchronizeWhenVisible);
      window.clearInterval(intervalId);
    };
  }, [isReady, recurringExpenses, transactions]);

  // Sync dark mode class on <html>
  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', settings.darkMode);
    const themeMeta = document.querySelector('meta[name="theme-color"]');
    if (themeMeta) {
      themeMeta.setAttribute('content', settings.darkMode ? '#0f172a' : '#059669');
    }
  }, [settings.darkMode]);

  const updateSettings = (partial: Partial<AppSettings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...partial };
      void saveSettings(next);
      return next;
    });
  };

  const handleSaveTransaction = (data: {
    id?: string;
    type: TransactionType;
    amount: number;
    category: ExpenseCategory;
    note: string;
    date: string;
    isRecurringMonthly: boolean;
  }) => {
    if (data.id) {
      setTransactions((prev) => {
        const next = prev.map((tx) =>
          tx.id === data.id
            ? {
                ...tx,
                type: data.type,
                amount: data.amount,
                category: data.category,
                note: data.note,
                date: data.date,
              }
            : tx
        );
        next.sort((a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt);
        void saveTransactions(next);
        return next;
      });
      return;
    }

    const createdAt = Date.now();
    const newTx: Transaction = {
      id: `tx-${createdAt}-${Math.random().toString(36).slice(2, 7)}`,
      type: data.type,
      amount: data.amount,
      category: data.category,
      note: data.note,
      date: data.date,
      createdAt,
    };
    setTransactions((prev) => {
      const next = [newTx, ...prev];
      next.sort((a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt);
      void saveTransactions(next);
      return next;
    });

    if (data.isRecurringMonthly && data.type === 'expense') {
      const recurringExpense: RecurringExpense = {
        id: `recurring-${newTx.id}`,
        amount: newTx.amount,
        category: newTx.category,
        note: newTx.note,
        createdAt,
        lastGeneratedMonth: getMonthKey(new Date(createdAt)),
      };
      setRecurringExpenses((prev) => {
        const next = [recurringExpense, ...prev];
        void saveRecurringExpenses(next);
        return next;
      });
    }
  };

  const handleQuickAddTransaction = (data: {
    type: TransactionType;
    amount: number;
    category: ExpenseCategory;
    note: string;
    date: string;
  }): string => {
    const newId = `tx-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const newTx: Transaction = {
      id: newId,
      type: data.type,
      amount: data.amount,
      category: data.category,
      note: data.note,
      date: data.date,
      createdAt: Date.now(),
    };
    setTransactions((prev) => {
      const next = [newTx, ...prev];
      next.sort((a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt);
      void saveTransactions(next);
      return next;
    });
    return newId;
  };

  const handleDeleteTransaction = (id: string) => {
    setTransactions((prev) => {
      const next = prev.filter((tx) => tx.id !== id);
      void saveTransactions(next);
      return next;
    });
  };

  const handleCreateGoal = (data: {
    title: string;
    emoji: string;
    targetAmount: number;
    currentAmount: number;
  }) => {
    const newGoal: SavingsGoal = {
      id: `goal-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      title: data.title,
      emoji: data.emoji,
      targetAmount: data.targetAmount,
      currentAmount: data.currentAmount,
      createdAt: Date.now(),
    };
    setGoals((prev) => {
      const next = [newGoal, ...prev];
      void saveGoals(next);
      return next;
    });
  };

  const handleAddGoalContribution = (goalId: string, amount: number) => {
    setGoals((prev) => {
      const next = prev.map((g) =>
        g.id === goalId
          ? {
              ...g,
              currentAmount: Math.round((g.currentAmount + amount) * 100) / 100,
            }
          : g
      );
      void saveGoals(next);
      return next;
    });
  };

  const handleDeleteGoal = (goalId: string) => {
    setGoals((prev) => {
      const next = prev.filter((g) => g.id !== goalId);
      void saveGoals(next);
      return next;
    });
  };

  const handleResetSampleData = () => {
    const seeded = createInitialTransactions();
    const seededGoals = createInitialGoals();
    setTransactions(seeded);
    setRecurringExpenses([]);
    setGoals(seededGoals);
    void saveTransactions(seeded);
    void saveRecurringExpenses([]);
    void saveGoals(seededGoals);
  };

  const handleClearAllData = () => {
    setTransactions([]);
    setRecurringExpenses([]);
    setGoals([]);
    setCachedAdvisor(null);
    void saveTransactions([]);
    void saveRecurringExpenses([]);
    void saveGoals([]);
    void saveCachedAdvisor(null);
  };

  const handleDeleteRecurringExpense = (id: string) => {
    setRecurringExpenses((prev) => {
      const next = prev.filter((expense) => expense.id !== id);
      void saveRecurringExpenses(next);
      return next;
    });
  };

  const handleAdvisorUpdate = (data: AdvisorResponse) => {
    setCachedAdvisor(data);
    void saveCachedAdvisor(data);
  };

  const handleRestoreBackup = (data: {
    transactions: Transaction[];
    recurringExpenses?: RecurringExpense[];
    goals: SavingsGoal[];
    settings?: AppSettings;
  }) => {
    const sortedTx = [...data.transactions].sort(
      (a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt
    );
    const synchronized = synchronizeRecurringExpenses(sortedTx, data.recurringExpenses ?? []);
    setTransactions(synchronized.transactions);
    setRecurringExpenses(synchronized.recurringExpenses);
    setGoals(data.goals);
    void saveTransactions(synchronized.transactions);
    void saveRecurringExpenses(synchronized.recurringExpenses);
    void saveGoals(data.goals);

    if (data.settings) {
      setSettings(data.settings);
      void saveSettings(data.settings);
    }
  };

  const handleAIConsumed = () => {
    void getAIQuota().then((quota) => {
      setIsPro(quota.isPro);
      setRemainingAIRequests(quota.remaining);
    }).catch((error: unknown) => {
      setSyncError(error instanceof Error ? error.message : 'تعذر تحديث حد الاستخدام الشهري.');
    });
  };

  const openProUpgrade = (fromLimit = false) => {
    setProLimitTrigger(fromLimit);
    setIsProModalOpen(true);
  };

  useEffect(() => {
    const handleQuotaReached = () => openProUpgrade(true);
    const handleQuotaUpdated = (event: Event) => {
      const quota = (event as CustomEvent<{ remaining: number; isPro: boolean }>).detail;
      if (typeof quota?.remaining === 'number' && typeof quota.isPro === 'boolean') {
        setRemainingAIRequests(quota.remaining);
        setIsPro(quota.isPro);
      }
    };
    window.addEventListener('ai-quota-reached', handleQuotaReached);
    window.addEventListener('ai-quota-updated', handleQuotaUpdated);
    return () => {
      window.removeEventListener('ai-quota-reached', handleQuotaReached);
      window.removeEventListener('ai-quota-updated', handleQuotaUpdated);
    };
  }, []);

  const handleSignOut = async () => {
    const { error } = await requireSupabase().auth.signOut();
    if (error) setAuthError(error.message);
  };

  // Financial Metrics
  const { totalSpent, totalIncome, expensesByCategory } = useMemo(() => {
    let spent = 0;
    let income = 0;
    const byCat: Record<ExpenseCategory, number> = {
      'طعام ومشروبات': 0,
      مواصلات: 0,
      فواتير: 0,
      تسوق: 0,
      صحة: 0,
      ترفيه: 0,
      أخرى: 0,
    };

    for (const tx of transactions) {
      if (tx.type === 'expense') {
        spent += tx.amount;
        if (byCat[tx.category] !== undefined) {
          byCat[tx.category] += tx.amount;
        } else {
          byCat['أخرى'] += tx.amount;
        }
      } else {
        income += tx.amount;
      }
    }

    return {
      totalSpent: Math.round(spent * 100) / 100,
      totalIncome: Math.round(income * 100) / 100,
      expensesByCategory: byCat,
    };
  }, [transactions]);

  const remainingBudget = settings.monthlyBudget - totalSpent;
  const budgetPercentage =
    settings.monthlyBudget > 0 ? Math.round((totalSpent / settings.monthlyBudget) * 100) : 0;
  const progressWidth = Math.min(100, Math.max(0, budgetPercentage));
  const isOverBudget = budgetPercentage >= 100;
  const isNearBudget = budgetPercentage >= 80 && budgetPercentage < 100;

  const streakInfo = useMemo(
    () => computeStreakAndMotivation(transactions, settings.monthlyBudget),
    [transactions, settings.monthlyBudget]
  );

  const navItems: Array<{
    id: TabView;
    label: string;
    mobileLabel: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    { id: 'dashboard', label: 'الشاشة الرئيسية', mobileLabel: 'الرئيسية', icon: LayoutDashboard },
    { id: 'transactions', label: 'سجل المعاملات', mobileLabel: 'المعاملات', icon: ListOrdered },
    { id: 'advisor', label: 'المستشار الذكي', mobileLabel: 'المستشار', icon: Sparkles },
    { id: 'tips', label: 'نصائح مالية', mobileLabel: 'نصائح', icon: BookOpen },
    { id: 'settings', label: 'الإعدادات', mobileLabel: 'الإعدادات', icon: Settings },
  ];

  const currentTabTitle = navItems.find((n) => n.id === activeTab)?.label ?? 'يَزَن - مساعدك المالي الذكي';

  const openAddModal = () => {
    setEditingTx(null);
    setIsTxModalOpen(true);
  };

  const openEditModal = (tx: Transaction) => {
    setEditingTx(tx);
    setIsTxModalOpen(true);
  };

  if (!authReady) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 dark:bg-slate-950">
        <div className="text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-600 text-white">
            <img src="/logo.jpg" alt="شعار يَزَن" className="h-12 w-12 rounded-full object-cover" />
          </div>
          <p className="text-sm font-bold leading-normal text-slate-700 dark:text-slate-300">
            جاري تحميل يَزَن - مساعدك المالي الذكي...
          </p>
        </div>
      </div>
    );
  }

  if (!isSupabaseConfigured) {
    return (
      <AuthScreen configurationError="أضف رابط مشروع Supabase ومفتاح anon/publishable إلى متغيري VITE_SUPABASE_URL وVITE_SUPABASE_ANON_KEY، ثم أعد تشغيل التطبيق." />
    );
  }
  if (authError) return <AuthScreen configurationError={authError} />;
  if (!authUser) return <AuthScreen />;
  if (dataLoadError) {
    return (
      <main dir="rtl" className="flex min-h-screen items-center justify-center bg-slate-50 p-5 dark:bg-slate-950">
        <section className="max-w-lg rounded-2xl border border-rose-200 bg-white p-6 text-center dark:border-rose-900 dark:bg-slate-900">
          <p role="alert" className="text-sm leading-6 text-rose-700 dark:text-rose-300">
            تعذر تحميل بيانات الحساب: {dataLoadError}
          </p>
          <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
            تأكد من تشغيل ملف supabase/schema.sql في SQL Editor ثم أعد تحميل الصفحة.
          </p>
          <button type="button" onClick={() => void handleSignOut()} className="mt-4 rounded-xl bg-slate-900 px-4 py-2 text-sm font-bold text-white dark:bg-emerald-600">
            تسجيل الخروج
          </button>
        </section>
      </main>
    );
  }
  if (!isReady) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 dark:bg-slate-950">
        <p className="text-sm font-bold text-slate-700 dark:text-slate-300">جاري تحميل بيانات حسابك...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100 lg:flex">
      {/* Desktop Right Sidebar (RTL) */}
      <aside className="hidden lg:sticky lg:top-0 lg:flex lg:h-screen lg:w-64 lg:shrink-0 lg:flex-col lg:justify-between lg:border-l lg:border-slate-200 lg:bg-white lg:p-5 dark:lg:border-slate-800 dark:lg:bg-slate-900">
        <div className="space-y-6">
          {/* Brand Wordmark */}
          <div className="flex items-center gap-3 px-1">
            <img
              src="/logo.jpg"
              alt="شعار يَزَن"
              className="h-10 w-10 shrink-0 rounded-full object-cover"
            />
            <div className="min-w-0 leading-normal">
              <span className="block text-xl font-bold leading-snug text-slate-900 dark:text-white whitespace-nowrap">
                يَزَن
              </span>
              <span className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 whitespace-nowrap">
                مساعدك المالي الذكي
              </span>
            </div>
          </div>

          {/* Primary Navigation Links */}
          <nav aria-label="التنقل الرئيسي" className="space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`flex w-full min-h-[44px] items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-colors whitespace-nowrap ${
                    isActive
                      ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100'
                  }`}
                >
                  <Icon className="h-5 w-5 shrink-0" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Sidebar Bottom Utilities & Monetization */}
        <div className="space-y-3 pt-4">
          <PWAInstallButton variant="sidebar" />

          <button
            type="button"
            onClick={() => openProUpgrade(false)}
            className="flex w-full min-h-[44px] items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-bold text-white transition-colors hover:bg-slate-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 whitespace-nowrap"
          >
            <Crown className="h-4 w-4 shrink-0" />
            <span>الترقية للنسخة الاحترافية</span>
          </button>

          <AdSenseBanner
            placement="sidebar"
            isProHidden={isPro}
            onUpgradeClick={() => openProUpgrade(false)}
          />
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col pb-20 lg:pb-8">
        {/* Compact Sticky Mobile Top Bar (48px) & Clean Desktop Top Bar */}
        <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/90">
          <div className="mx-auto flex h-12 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:h-16">
            <div className="flex min-w-0 items-center gap-2.5">
              <img
                src="/logo.jpg"
                alt="شعار يَزَن"
                className="h-8 w-8 shrink-0 rounded-full object-cover lg:hidden"
              />
              <h1 className="truncate py-0.5 text-base font-bold leading-normal text-slate-900 lg:text-xl dark:text-white">
                <span className="lg:hidden">يَزَن - مساعدك المالي الذكي</span>
                <span className="hidden lg:inline">{currentTabTitle}</span>
              </h1>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              <span className="hidden max-w-36 truncate text-xs text-slate-500 sm:inline dark:text-slate-400">
                {authUser?.email}
              </span>
              <button
                type="button"
                onClick={() => void handleSignOut()}
                aria-label="تسجيل الخروج"
                title="تسجيل الخروج"
                className="inline-flex min-h-10 min-w-10 items-center justify-center rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                <LogOut className="h-4 w-4" />
              </button>
              <div className="lg:hidden">
                <PWAInstallButton variant="compact" />
              </div>

              <button
                type="button"
                onClick={() => updateSettings({ darkMode: !settings.darkMode })}
                aria-label={settings.darkMode ? 'تفعيل الوضع الفاتح' : 'تفعيل الوضع الداكن'}
                title={settings.darkMode ? 'الوضع الفاتح' : 'الوضع الداكن'}
                className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                {settings.darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
              </button>

              <button
                type="button"
                onClick={openAddModal}
                className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white transition-colors hover:bg-emerald-700 sm:min-h-[44px] sm:px-5 sm:text-sm whitespace-nowrap shrink-0"
              >
                <Plus className="h-4 w-4 shrink-0" />
                <span className="sm:hidden">إضافة</span>
                <span className="hidden sm:inline">إضافة معاملة</span>
              </button>
            </div>
          </div>
        </header>

        {/* Main Viewport */}
        <main className="mx-auto w-full max-w-7xl flex-1 space-y-6 px-4 py-5 sm:px-6 lg:py-7">
          {syncError && (
            <div role="alert" className="flex items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-800 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-200">
              <span>{syncError}</span>
              <button type="button" onClick={() => setSyncError('')} className="shrink-0 underline">إخفاء</button>
            </div>
          )}
          {activeTab === 'dashboard' && (
            <div className="space-y-5">
              {/* 1. Magic Quick-Add Bar */}
              <MagicQuickAddBar
                currency={settings.currency}
                isPro={isPro}
                remainingAIRequests={remainingAIRequests}
                monthlyLimit={FREE_MONTHLY_AI_LIMIT}
                onQuotaBlocked={() => openProUpgrade(true)}
                onAIConsumed={handleAIConsumed}
                onQuickAdd={handleQuickAddTransaction}
                onUndoTransaction={handleDeleteTransaction}
              />

              {/* 2. Daily Streak & Motivation Strip */}
              <StreakBanner
                streakInfo={streakInfo}
                currency={settings.currency}
                onShareStreak={() =>
                  setSharePayload({
                    kind: 'streak',
                    streakDays: streakInfo.streakDays,
                    subtitle: streakInfo.motivationalMessage,
                  })
                }
              />

              {/* 80% Budget Warning Alert */}
              {(isNearBudget || isOverBudget) && (
                <div
                  role="alert"
                  className={`flex flex-col gap-3 rounded-2xl border p-4 sm:flex-row sm:items-center sm:justify-between ${
                    isOverBudget
                      ? 'border-rose-200 bg-rose-50 text-rose-900 dark:border-rose-900/60 dark:bg-rose-950/50 dark:text-rose-200'
                      : 'border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/50 dark:text-amber-200'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <AlertTriangle
                      className={`mt-0.5 h-5 w-5 shrink-0 ${
                        isOverBudget
                          ? 'text-rose-600 dark:text-rose-400'
                          : 'text-amber-600 dark:text-amber-400'
                      }`}
                    />
                    <div>
                      <p className="text-sm font-bold">
                        {isOverBudget
                          ? `تنبيه: تجاوزت الميزانية الشهرية (${budgetPercentage}%)`
                          : `تنبيه الميزانية: استهلكت ${budgetPercentage}% من الحد الشهري`}
                      </p>
                      <p className="mt-0.5 text-xs opacity-90">
                        {isOverBudget
                          ? 'ننصح بمراجعة المستشار الذكي لاقتراح خطوات خفض الإنفاق فوراً.'
                          : 'اقتربت من الحد الأقصى (80%). راقب مصاريفك القادمة للحفاظ على توازن الميزانية.'}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveTab('advisor')}
                    className={`min-h-[40px] shrink-0 self-start rounded-xl px-4 py-2 text-xs font-bold sm:self-auto whitespace-nowrap ${
                      isOverBudget
                        ? 'bg-rose-600 text-white hover:bg-rose-700'
                        : 'bg-amber-600 text-white hover:bg-amber-700'
                    }`}
                  >
                    استشارة الذكاء الاصطناعي
                  </button>
                </div>
              )}

              {/* Primary KPIs + Progress Bar */}
              <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 dark:border-slate-800 dark:bg-slate-900">
                <div className="grid grid-cols-1 gap-5 sm:grid-cols-3 sm:divide-x sm:divide-x-reverse sm:divide-slate-100 dark:sm:divide-slate-800">
                  {/* Monthly Budget */}
                  <div className="sm:pl-5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                        الميزانية الشهرية
                      </span>
                      <button
                        type="button"
                        onClick={() => setActiveTab('settings')}
                        className="text-xs font-bold text-emerald-700 hover:underline dark:text-emerald-400"
                      >
                        تعديل
                      </button>
                    </div>
                    <p className="font-num mt-1.5 text-2xl font-bold text-slate-900 tabular-nums sm:text-3xl dark:text-white">
                      {formatAmount(settings.monthlyBudget, settings.currency)}
                    </p>
                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                      حد التنبيه عند 80% ({formatAmount(settings.monthlyBudget * 0.8, settings.currency)})
                    </p>
                  </div>

                  {/* Total Spent */}
                  <div className="border-t border-slate-100 pt-4 sm:border-t-0 sm:px-5 sm:pt-0 dark:border-slate-800">
                    <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                      إجمالي المصروفات
                    </span>
                    <p className="font-num mt-1.5 text-2xl font-bold text-slate-900 tabular-nums sm:text-3xl dark:text-white">
                      {formatAmount(totalSpent, settings.currency)}
                    </p>
                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                      الدخل المسجل:{' '}
                      <span className="font-num font-semibold text-emerald-600 tabular-nums dark:text-emerald-400">
                        {formatAmount(totalIncome, settings.currency)}
                      </span>
                    </p>
                  </div>

                  {/* Remaining Balance */}
                  <div className="border-t border-slate-100 pt-4 sm:border-t-0 sm:pr-5 sm:pt-0 dark:border-slate-800">
                    <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                      المتبقي من الميزانية
                    </span>
                    <p
                      className={`font-num mt-1.5 text-2xl font-bold tabular-nums sm:text-3xl ${
                        remainingBudget < 0
                          ? 'text-rose-600 dark:text-rose-400'
                          : 'text-emerald-600 dark:text-emerald-400'
                      }`}
                      dir="ltr"
                      style={{ textAlign: 'right' }}
                    >
                      {formatAmount(remainingBudget, settings.currency)}
                    </p>
                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                      {remainingBudget >= 0 ? 'ضمن النطاق الآمن للإنفاق' : 'تجاوزت الميزانية المحددة'}
                    </p>
                  </div>
                </div>

                {/* Budget Consumption Progress Bar */}
                <div className="mt-6 border-t border-slate-100 pt-4 dark:border-slate-800">
                  <div className="mb-2 flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-600 dark:text-slate-300">
                      نسبة استهلاك الميزانية
                    </span>
                    <span
                      className={`font-num font-bold tabular-nums ${
                        isOverBudget
                          ? 'text-rose-600 dark:text-rose-400'
                          : isNearBudget
                            ? 'text-amber-600 dark:text-amber-400'
                            : 'text-emerald-600 dark:text-emerald-400'
                      }`}
                    >
                      {budgetPercentage}%
                    </span>
                  </div>
                  <div
                    className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800"
                    role="progressbar"
                    aria-valuenow={progressWidth}
                    aria-valuemin={0}
                    aria-valuemax={100}
                  >
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        isOverBudget
                          ? 'bg-rose-600'
                          : isNearBudget
                            ? 'bg-amber-500'
                            : 'bg-emerald-600'
                      }`}
                      style={{ width: `${progressWidth}%` }}
                    />
                  </div>
                </div>
              </section>

              {/* Main Analytics + Recent Transactions Split */}
              <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
                {/* Interactive Category Pie Chart */}
                <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 xl:col-span-5 dark:border-slate-800 dark:bg-slate-900">
                  <div className="mb-4 flex items-center justify-between gap-2">
                    <div>
                      <h2 className="text-base font-bold text-slate-900 dark:text-white">
                        المصروفات حسب الفئة
                      </h2>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        اضغط على أي فئة لتصفية المعاملات
                      </p>
                    </div>
                    {selectedCategory !== 'الكل' && (
                      <button
                        type="button"
                        onClick={() => setSelectedCategory('الكل')}
                        className="text-xs font-bold text-emerald-700 hover:underline dark:text-emerald-400"
                      >
                        عرض الكل
                      </button>
                    )}
                  </div>

                  <ExpensePieChart
                    expensesByCategory={expensesByCategory}
                    totalSpent={totalSpent}
                    currency={settings.currency}
                    isDarkMode={settings.darkMode}
                    selectedCategory={selectedCategory}
                    onSelectCategory={setSelectedCategory}
                  />
                </section>

                {/* Recent Transactions List */}
                <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 xl:col-span-7 dark:border-slate-800 dark:bg-slate-900">
                  <div className="mb-4 flex items-center justify-between gap-3">
                    <div>
                      <h2 className="text-base font-bold text-slate-900 dark:text-white">
                        أحدث المعاملات
                      </h2>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        إجمالي السجلات: <span className="font-num tabular-nums">{transactions.length}</span>
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={openAddModal}
                      className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white transition-colors hover:bg-emerald-700 whitespace-nowrap shrink-0"
                    >
                      <Plus className="h-4 w-4" />
                      <span>+ إضافة معاملة</span>
                    </button>
                  </div>

                  <RecurringExpensesSection
                    expenses={recurringExpenses}
                    currency={settings.currency}
                    onDelete={handleDeleteRecurringExpense}
                  />

                  <TransactionsSection
                    transactions={transactions}
                    currency={settings.currency}
                    searchQuery={searchQuery}
                    onSearchChange={setSearchQuery}
                    selectedCategory={selectedCategory}
                    onCategoryChange={setSelectedCategory}
                    typeFilter={typeFilter}
                    onTypeFilterChange={setTypeFilter}
                    onEdit={openEditModal}
                    onDelete={handleDeleteTransaction}
                    onAddNew={openAddModal}
                    limit={6}
                    onViewAll={() => setActiveTab('transactions')}
                  />
                </section>
              </div>

              {/* 3. Visual Savings Goals ("أهدافي") */}
              <SavingsGoalsSection
                goals={goals}
                currency={settings.currency}
                onOpenNewGoal={() => setIsGoalModalOpen(true)}
                onAddContribution={handleAddGoalContribution}
                onDeleteGoal={handleDeleteGoal}
                onShareGoal={(goal, percentage) =>
                  setSharePayload({
                    kind: 'goal',
                    title: goal.title,
                    emoji: goal.emoji,
                    percentage,
                    currentFormatted: formatAmount(goal.currentAmount, settings.currency),
                    targetFormatted: formatAmount(goal.targetAmount, settings.currency),
                  })
                }
              />
            </div>
          )}

          {activeTab === 'transactions' && (
            <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 dark:border-slate-800 dark:bg-slate-900">
              <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                    جميع المعاملات المالية
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    إجمالي الدخل{' '}
                    <strong className="font-num text-emerald-600 tabular-nums dark:text-emerald-400">
                      {formatAmount(totalIncome, settings.currency)}
                    </strong>{' '}
                    · إجمالي المصروف{' '}
                    <strong className="font-num text-slate-900 tabular-nums dark:text-white">
                      {formatAmount(totalSpent, settings.currency)}
                    </strong>
                  </p>
                </div>

                <button
                  type="button"
                  onClick={openAddModal}
                  className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-2 text-sm font-bold text-white transition-colors hover:bg-emerald-700 whitespace-nowrap shrink-0"
                >
                  <Plus className="h-4 w-4" />
                  <span>+ إضافة معاملة</span>
                </button>
              </div>

              <TransactionsSection
                transactions={transactions}
                currency={settings.currency}
                searchQuery={searchQuery}
                onSearchChange={setSearchQuery}
                selectedCategory={selectedCategory}
                onCategoryChange={setSelectedCategory}
                typeFilter={typeFilter}
                onTypeFilterChange={setTypeFilter}
                onEdit={openEditModal}
                onDelete={handleDeleteTransaction}
                onAddNew={openAddModal}
              />
            </section>
          )}

          {activeTab === 'advisor' && (
            <SmartAdvisorView
              transactions={transactions}
              monthlyBudget={settings.monthlyBudget}
              currency={settings.currency}
              totalSpent={totalSpent}
              totalIncome={totalIncome}
              expensesByCategory={expensesByCategory}
              cachedAdvisor={cachedAdvisor}
              isPro={isPro}
              remainingAIRequests={remainingAIRequests}
              monthlyLimit={FREE_MONTHLY_AI_LIMIT}
              onQuotaBlocked={() => openProUpgrade(true)}
              onAIConsumed={handleAIConsumed}
              onAdvisorUpdate={handleAdvisorUpdate}
              onAddTransaction={openAddModal}
            />
          )}

          {activeTab === 'tips' && <FinancialTipsView />}

          {activeTab === 'settings' && (
            <SettingsView
              settings={settings}
              transactions={transactions}
              recurringExpenses={recurringExpenses}
              goals={goals}
              onUpdateSettings={updateSettings}
              onRestoreBackup={handleRestoreBackup}
              onOpenProModal={() => openProUpgrade(false)}
              onOpenLegalPage={setActiveLegalPage}
              onResetSampleData={handleResetSampleData}
              onClearAllData={handleClearAllData}
            />
          )}

          {/* Reserved Bottom Google AdSense Banner */}
          <AdSenseBanner
            placement="bottom"
            isProHidden={isPro}
            onUpgradeClick={() => openProUpgrade(false)}
          />

          {/* Minimalist App Footer with Copyright & Legal Links */}
          <footer className="flex flex-col items-center justify-between gap-3 border-t border-slate-200/80 pt-4 text-xs text-slate-500 sm:flex-row dark:border-slate-800/80 dark:text-slate-400">
            <span>© 2026 تطبيق يَزَن (Yazan AI). جميع الحقوق محفوظة.</span>
            <div className="flex flex-wrap items-center justify-center gap-4 font-semibold">
              <button
                type="button"
                onClick={() => setActiveLegalPage('privacy')}
                className="transition-colors hover:text-emerald-700 dark:hover:text-emerald-400"
              >
                سياسة الخصوصية
              </button>
              <button
                type="button"
                onClick={() => setActiveLegalPage('terms')}
                className="transition-colors hover:text-emerald-700 dark:hover:text-emerald-400"
              >
                شروط الاستخدام
              </button>
              <button
                type="button"
                onClick={() => setActiveLegalPage('about')}
                className="transition-colors hover:text-emerald-700 dark:hover:text-emerald-400"
              >
                من نحن
              </button>
              <button
                type="button"
                onClick={() => setActiveLegalPage('contact')}
                className="transition-colors hover:text-emerald-700 dark:hover:text-emerald-400"
              >
                اتصل بنا
              </button>
            </div>
          </footer>
        </main>
      </div>

      {/* Mobile Fixed Bottom Navigation Bar (56px height) */}
      <nav
        aria-label="التنقل السفلي"
        className="fixed right-0 bottom-0 left-0 z-40 border-t border-slate-200 bg-white/95 pb-safe backdrop-blur-md lg:hidden dark:border-slate-800 dark:bg-slate-900/95"
      >
        <div className="grid h-14 grid-cols-5 items-center">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`flex min-h-[44px] flex-col items-center justify-center gap-0.5 transition-colors ${
                  isActive
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                }`}
              >
                <Icon className="h-5 w-5" />
                <span className="text-[11px] font-semibold leading-none">{item.mobileLabel}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Add/Edit Transaction Modal */}
      <TransactionModal
        isOpen={isTxModalOpen}
        editingTransaction={editingTx}
        currency={settings.currency}
        onClose={() => {
          setIsTxModalOpen(false);
          setEditingTx(null);
        }}
        onSave={handleSaveTransaction}
      />

      {/* Add Savings Goal Modal */}
      <GoalModal
        isOpen={isGoalModalOpen}
        currency={settings.currency}
        onClose={() => setIsGoalModalOpen(false)}
        onSave={handleCreateGoal}
      />

      {/* Upgrade to Pro Modal */}
      <ProUpgradeModal
        isOpen={isProModalOpen}
        currency={settings.currency}
        isPro={isPro}
        limitReachedReason={proLimitTrigger}
        onClose={() => {
          setIsProModalOpen(false);
          setProLimitTrigger(false);
        }}
      />

      {/* Share Achievement Card Modal */}
      <ShareAchievementModal
        payload={sharePayload}
        onClose={() => setSharePayload(null)}
      />

      {/* Legal Pages Modal (Privacy, About, Contact) */}
      <LegalPagesModal
        activePage={activeLegalPage}
        onSelectPage={setActiveLegalPage}
        onClose={() => setActiveLegalPage(null)}
      />

      {/* Non-intrusive Offline Indicator */}
      <OfflineIndicator />
    </div>
  );
}
