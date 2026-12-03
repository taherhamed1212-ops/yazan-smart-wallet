import React, { useRef, useState } from 'react';
import {
  Sun,
  Moon,
  Download,
  Crown,
  RotateCcw,
  Trash2,
  AlertTriangle,
  CheckCircle2,
  HardDriveDownload,
  Upload,
} from 'lucide-react';
import { CURRENCIES } from '../constants';
import type {
  AppSettings,
  CurrencyCode,
  LegalPageId,
  RecurringExpense,
  SavingsGoal,
  Transaction,
} from '../types';
import { exportFullBackupJSON, parseAndValidateBackupJSON } from '../utils/backup';
import { exportTransactionsToCSV, formatAmount } from '../utils/format';
import { PWAInstallButton } from './PWAInstallButton';

interface SettingsViewProps {
  settings: AppSettings;
  transactions: Transaction[];
  recurringExpenses: RecurringExpense[];
  goals: SavingsGoal[];
  onUpdateSettings: (next: Partial<AppSettings>) => void;
  onRestoreBackup: (data: {
    transactions: Transaction[];
    recurringExpenses?: RecurringExpense[];
    goals: SavingsGoal[];
    settings?: AppSettings;
  }) => void;
  onOpenProModal: () => void;
  onOpenLegalPage: (page: LegalPageId) => void;
  onResetSampleData: () => void;
  onClearAllData: () => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  settings,
  transactions,
  recurringExpenses,
  goals,
  onUpdateSettings,
  onRestoreBackup,
  onOpenProModal,
  onOpenLegalPage,
  onResetSampleData,
  onClearAllData,
}) => {
  const [budgetInput, setBudgetInput] = useState(String(settings.monthlyBudget));
  const [savedNotice, setSavedNotice] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);
  const [backupStatus, setBackupStatus] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleSaveBudget = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = parseFloat(budgetInput);
    if (!Number.isFinite(parsed) || parsed <= 0) return;
    onUpdateSettings({ monthlyBudget: Math.round(parsed) });
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2500);
  };

  const handleExportBackup = () => {
    exportFullBackupJSON(transactions, recurringExpenses, goals, settings);
    setBackupStatus({
      type: 'success',
      text: 'تم تنزيل ملف النسخة الاحتياطية (JSON) بنجاح.',
    });
    setTimeout(() => setBackupStatus(null), 3500);
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    try {
      const content = await file.text();
      const restored = parseAndValidateBackupJSON(content);
      onRestoreBackup(restored);
      if (restored.settings) {
        setBudgetInput(String(restored.settings.monthlyBudget));
      }
      setBackupStatus({
        type: 'success',
        text: `تمت استعادة ${restored.transactions.length} معاملة و ${restored.goals.length} هدف ادخار بنجاح.`,
      });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'تعذر قراءة ملف النسخة الاحتياطية.';
      setBackupStatus({ type: 'error', text: msg });
    }
    setTimeout(() => setBackupStatus(null), 4500);
  };

  const warningThreshold = Math.round(settings.monthlyBudget * 0.8);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Budget & Currency Card */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 dark:border-slate-800 dark:bg-slate-900">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            الميزانية والعملة
          </h2>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            يتم تنبيهك تلقائياً عند الوصول إلى 80% من الحد الشهري المحدد.
          </p>

          <form onSubmit={handleSaveBudget} className="mt-5 space-y-4">
            <div>
              <label
                htmlFor="budget-limit"
                className="mb-1.5 block text-sm font-semibold text-slate-700 dark:text-slate-300"
              >
                حد الميزانية الشهرية ({CURRENCIES[settings.currency].symbol})
              </label>
              <div className="flex items-center gap-2">
                <input
                  id="budget-limit"
                  type="number"
                  min="1"
                  step="1"
                  inputMode="numeric"
                  value={budgetInput}
                  onChange={(e) => setBudgetInput(e.target.value)}
                  className="font-num min-h-[44px] flex-1 rounded-xl border border-slate-300 bg-white px-3.5 text-base font-bold text-slate-900 tabular-nums focus:border-emerald-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white dark:focus:border-emerald-500"
                />
                <button
                  type="submit"
                  className="min-h-[44px] shrink-0 rounded-xl bg-emerald-600 px-5 text-sm font-bold text-white transition-colors hover:bg-emerald-700"
                >
                  حفظ
                </button>
              </div>
              <div className="mt-2 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                <span className="flex items-center gap-1.5">
                  <AlertTriangle className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />
                  حد التنبيه (80%):{' '}
                  <strong className="font-num tabular-nums text-slate-700 dark:text-slate-200">
                    {formatAmount(warningThreshold, settings.currency)}
                  </strong>
                </span>
                {savedNotice && (
                  <span className="flex items-center gap-1 font-semibold text-emerald-600 dark:text-emerald-400">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    تم الحفظ
                  </span>
                )}
              </div>
            </div>

            <div>
              <span className="mb-2 block text-sm font-semibold text-slate-700 dark:text-slate-300">
                العملة الأساسية
              </span>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {(Object.keys(CURRENCIES) as CurrencyCode[]).map((code) => {
                  const curr = CURRENCIES[code];
                  const active = settings.currency === code;
                  return (
                    <button
                      key={code}
                      type="button"
                      onClick={() => onUpdateSettings({ currency: code })}
                      className={`flex min-h-[44px] flex-col items-center justify-center rounded-xl border px-3 py-2 text-center transition-colors ${
                        active
                          ? 'border-emerald-600 bg-emerald-50 text-emerald-900 dark:border-emerald-500 dark:bg-emerald-950/60 dark:text-emerald-200'
                          : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300 dark:hover:bg-slate-800'
                      }`}
                    >
                      <span className="font-num text-sm font-bold">{curr.code}</span>
                      <span className="text-[11px] opacity-80">{curr.nameAr}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </form>
        </section>

        {/* Appearance, Export & PWA Install Card */}
        <section className="space-y-5 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 dark:border-slate-800 dark:bg-slate-900">
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              المظهر والبيانات والتثبيت
            </h2>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              تحكّم بوضع العرض ونسختك الاحتياطية وتثبيت التطبيق على جهازك.
            </p>
          </div>

          {/* Theme Switch */}
          <div className="flex items-center justify-between gap-4 border-b border-slate-100 pb-4 dark:border-slate-800">
            <div>
              <p className="text-sm font-bold text-slate-900 dark:text-white">وضع العرض</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {settings.darkMode ? 'الوضع الليلي الداكن مفعّل' : 'الوضع النهاري الفاتح مفعّل'}
              </p>
            </div>
            <div className="flex items-center rounded-xl bg-slate-100 p-1 dark:bg-slate-800">
              <button
                type="button"
                onClick={() => onUpdateSettings({ darkMode: false })}
                className={`flex min-h-[38px] items-center gap-1.5 rounded-lg px-3 text-xs font-semibold transition-colors ${
                  !settings.darkMode
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-500 hover:text-slate-900 dark:text-slate-400'
                }`}
              >
                <Sun className="h-4 w-4" />
                <span>فاتح</span>
              </button>
              <button
                type="button"
                onClick={() => onUpdateSettings({ darkMode: true })}
                className={`flex min-h-[38px] items-center gap-1.5 rounded-lg px-3 text-xs font-semibold transition-colors ${
                  settings.darkMode
                    ? 'bg-slate-900 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Moon className="h-4 w-4" />
                <span>داكن</span>
              </button>
            </div>
          </div>

          {/* Export CSV */}
          <div className="flex flex-col gap-3 border-b border-slate-100 pb-4 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800">
            <div>
              <p className="text-sm font-bold text-slate-900 dark:text-white">
                تصدير إلى Excel / CSV
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                تنزيل جميع معاملاتك ({transactions.length}) بترميز متوافق مع اللغة العربية.
              </p>
            </div>
            <button
              type="button"
              disabled={transactions.length === 0}
              onClick={() => exportTransactionsToCSV(transactions, settings.currency)}
              className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-800 transition-colors hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
            >
              <Download className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
              <span>تصدير ملف CSV</span>
            </button>
          </div>

          {/* PWA Install */}
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm font-bold text-slate-900 dark:text-white">
                تثبيت التطبيق (PWA)
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                أضف «يَزَن - مساعدك المالي الذكي» إلى شاشتك الرئيسية للوصول السريع والعمل بدون إنترنت.
              </p>
            </div>
            <PWAInstallButton variant="settings" />
          </div>
        </section>
      </div>

      {/* Pro Upgrade Banner + Data Management */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Pro Monetization Card */}
        <section className="flex flex-col justify-between gap-4 rounded-2xl border border-emerald-200 bg-emerald-50/70 p-5 sm:flex-row sm:items-center sm:p-6 dark:border-emerald-900/70 dark:bg-emerald-950/35">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-400">
              <Crown className="h-5 w-5" />
              <span className="text-xs font-bold">يَزَن برو · Yazan Pro</span>
            </div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              الترقية للنسخة الاحترافية
            </h3>
            <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
              مزامنة سحابية متعددة الأجهزة، تقارير PDF شهرية، وإزالة كاملة للإعلانات.
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenProModal}
            className="min-h-[44px] shrink-0 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-bold text-white transition-colors hover:bg-slate-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 whitespace-nowrap"
          >
            استكشف المزايا
          </button>
        </section>

        {/* Local Data Backup & Restore */}
        <section className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 dark:border-slate-800 dark:bg-slate-900">
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              النسخ الاحتياطي واستعادة البيانات
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
              احفظ نسخة احتياطية كاملة (JSON) من معاملاتك وأهدافك وإعداداتك لنقلها بسهولة عند تغيير جهازك.
            </p>
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            onChange={handleFileChange}
            className="hidden"
          />

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleExportBackup}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-emerald-700"
            >
              <HardDriveDownload className="h-4 w-4" />
              <span>حفظ نسخة احتياطية</span>
            </button>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-800 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
            >
              <Upload className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
              <span>استعادة البيانات</span>
            </button>

            <button
              type="button"
              onClick={onResetSampleData}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              <RotateCcw className="h-4 w-4" />
              <span>بيانات تجريبية</span>
            </button>

            {!confirmClear ? (
              <button
                type="button"
                onClick={() => setConfirmClear(true)}
                className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100 dark:border-rose-900/60 dark:bg-rose-950/50 dark:text-rose-300"
              >
                <Trash2 className="h-4 w-4" />
                <span>مسح الكل</span>
              </button>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onClearAllData();
                    setConfirmClear(false);
                  }}
                  className="min-h-[42px] rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white hover:bg-rose-700"
                >
                  تأكيد المسح النهائي
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmClear(false)}
                  className="min-h-[42px] rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 dark:border-slate-700 dark:text-slate-300"
                >
                  إلغاء
                </button>
              </div>
            )}
          </div>

          {backupStatus && (
            <p
              className={`rounded-xl border px-3.5 py-2 text-xs font-semibold ${
                backupStatus.type === 'success'
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-200'
                  : 'border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-300'
              }`}
            >
              {backupStatus.text}
            </p>
          )}
        </section>
      </div>

      {/* Legal, Copyright & About Links for AdSense and Payment Gateway Readiness */}
      <section className="space-y-3 rounded-2xl border border-slate-200 bg-white px-5 py-4 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              معلومات قانونية والتواصل
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              الشفافية وحماية الخصوصية وشروط الاستخدام في «يَزَن - مساعدك المالي الذكي»
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-4 text-xs font-bold text-emerald-700 dark:text-emerald-400">
            <button type="button" onClick={() => onOpenLegalPage('privacy')} className="hover:underline">
              سياسة الخصوصية
            </button>
            <button type="button" onClick={() => onOpenLegalPage('terms')} className="hover:underline">
              شروط الاستخدام
            </button>
            <button type="button" onClick={() => onOpenLegalPage('about')} className="hover:underline">
              من نحن
            </button>
            <button type="button" onClick={() => onOpenLegalPage('contact')} className="hover:underline">
              اتصل بنا
            </button>
          </div>
        </div>

        <p className="border-t border-slate-100 pt-3 text-center text-xs text-slate-500 sm:text-right dark:border-slate-800 dark:text-slate-400">
          © 2026 تطبيق يَزَن (Yazan AI). جميع الحقوق محفوظة.
        </p>
      </section>
    </div>
  );
};
