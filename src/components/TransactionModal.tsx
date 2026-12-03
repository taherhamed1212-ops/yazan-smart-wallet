import React, { useEffect, useState } from 'react';
import { X, ArrowDownLeft, ArrowUpRight, Check } from 'lucide-react';
import { CATEGORIES, CURRENCIES } from '../constants';
import type { CurrencyCode, ExpenseCategory, Transaction, TransactionType } from '../types';
import { getTodayISO } from '../utils/format';
import { CategoryIcon } from './CategoryIcon';

interface TransactionModalProps {
  isOpen: boolean;
  editingTransaction: Transaction | null;
  currency: CurrencyCode;
  onClose: () => void;
  onSave: (data: {
    id?: string;
    type: TransactionType;
    amount: number;
    category: ExpenseCategory;
    note: string;
    date: string;
    isRecurringMonthly: boolean;
  }) => void;
}

export const TransactionModal: React.FC<TransactionModalProps> = ({
  isOpen,
  editingTransaction,
  currency,
  onClose,
  onSave,
}) => {
  const [type, setType] = useState<TransactionType>('expense');
  const [amountStr, setAmountStr] = useState('');
  const [category, setCategory] = useState<ExpenseCategory>('طعام ومشروبات');
  const [note, setNote] = useState('');
  const [date, setDate] = useState(getTodayISO());
  const [isRecurringMonthly, setIsRecurringMonthly] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    if (editingTransaction) {
      setType(editingTransaction.type);
      setAmountStr(String(editingTransaction.amount));
      setCategory(editingTransaction.category);
      setNote(editingTransaction.note);
      setDate(editingTransaction.date);
      setIsRecurringMonthly(false);
    } else {
      setType('expense');
      setAmountStr('');
      setCategory('طعام ومشروبات');
      setNote('');
      setDate(getTodayISO());
      setIsRecurringMonthly(false);
    }
    setError('');
  }, [isOpen, editingTransaction]);

  if (!isOpen) return null;

  const currencySymbol = CURRENCIES[currency]?.symbol ?? currency;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const numericAmount = parseFloat(amountStr);
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      setError('يرجى إدخال مبلغ صحيح أكبر من الصفر.');
      return;
    }
    if (!date) {
      setError('يرجى تحديد تاريخ المعاملة.');
      return;
    }
    onSave({
      id: editingTransaction?.id,
      type,
      amount: Math.round(numericAmount * 100) / 100,
      category,
      note: note.trim(),
      date,
      isRecurringMonthly: !editingTransaction && type === 'expense' && isRecurringMonthly,
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/60 p-0 backdrop-blur-xs sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="tx-modal-title"
    >
      <div className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-t-3xl border border-slate-200 bg-white p-5 shadow-2xl sm:rounded-2xl sm:p-6 dark:border-slate-800 dark:bg-slate-900">
        {/* Mobile grab handle */}
        <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-slate-200 sm:hidden dark:bg-slate-700" />

        <div className="mb-5 flex items-center justify-between">
          <h2 id="tx-modal-title" className="text-lg font-bold text-slate-900 dark:text-white">
            {editingTransaction ? 'تعديل المعاملة' : 'إضافة معاملة جديدة'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق النافذة"
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-slate-500 transition-colors hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Segmented Type Toggle: Expense vs Income */}
          <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-slate-100 p-1 dark:bg-slate-800">
            <button
              type="button"
              onClick={() => setType('expense')}
              className={`flex min-h-[44px] items-center justify-center gap-2 rounded-lg text-sm font-semibold transition-colors ${
                type === 'expense'
                  ? 'bg-white text-rose-600 shadow-xs dark:bg-slate-900 dark:text-rose-400'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
              }`}
            >
              <ArrowUpRight className="h-4 w-4" />
              <span>مصروف</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setType('income');
                setIsRecurringMonthly(false);
              }}
              className={`flex min-h-[44px] items-center justify-center gap-2 rounded-lg text-sm font-semibold transition-colors ${
                type === 'income'
                  ? 'bg-white text-emerald-600 shadow-xs dark:bg-slate-900 dark:text-emerald-400'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
              }`}
            >
              <ArrowDownLeft className="h-4 w-4" />
              <span>دخل</span>
            </button>
          </div>

          {!editingTransaction && type === 'expense' && (
            <label className="flex min-h-[48px] cursor-pointer items-center gap-3 rounded-xl border border-slate-200 px-3.5 py-3 dark:border-slate-800">
              <input
                type="checkbox"
                checked={isRecurringMonthly}
                onChange={(e) => setIsRecurringMonthly(e.target.checked)}
                className="h-4 w-4 accent-emerald-600"
              />
              <span className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                مصروف متكرر شهرياً
              </span>
            </label>
          )}

          {/* Amount Input */}
          <div>
            <label
              htmlFor="tx-amount"
              className="mb-1.5 block text-sm font-semibold text-slate-700 dark:text-slate-300"
            >
              المبلغ ({currencySymbol})
            </label>
            <div className="relative">
              <input
                id="tx-amount"
                type="number"
                inputMode="decimal"
                step="0.01"
                min="0"
                placeholder="0.00"
                value={amountStr}
                onChange={(e) => {
                  setAmountStr(e.target.value);
                  if (error) setError('');
                }}
                autoFocus
                className="font-num w-full rounded-xl border border-slate-300 bg-white py-3 pr-4 pl-16 text-xl font-bold text-slate-900 tabular-nums transition-colors focus:border-emerald-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white dark:focus:border-emerald-500"
              />
              <span className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-sm font-semibold text-slate-500 dark:text-slate-400">
                {currencySymbol}
              </span>
            </div>
          </div>

          {/* Category Selector Grid */}
          <div>
            <span className="mb-2 block text-sm font-semibold text-slate-700 dark:text-slate-300">
              الفئة
            </span>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {CATEGORIES.map((cat) => {
                const isSelected = category === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setCategory(cat.id)}
                    className={`flex min-h-[44px] items-center justify-between gap-2 rounded-xl border px-3 py-2 text-right text-xs font-semibold transition-colors ${
                      isSelected
                        ? 'border-emerald-600 bg-emerald-50/70 text-emerald-900 dark:border-emerald-500 dark:bg-emerald-950/60 dark:text-emerald-200'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300 dark:hover:bg-slate-800'
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-2">
                      <CategoryIcon category={cat.id} size="sm" />
                      <span className="truncate">{cat.label}</span>
                    </div>
                    {isSelected && (
                      <Check className="h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Date & Note */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="tx-date"
                className="mb-1.5 block text-sm font-semibold text-slate-700 dark:text-slate-300"
              >
                التاريخ
              </label>
              <input
                id="tx-date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="font-num min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white dark:focus:border-emerald-500"
              />
            </div>

            <div>
              <label
                htmlFor="tx-note"
                className="mb-1.5 block text-sm font-semibold text-slate-700 dark:text-slate-300"
              >
                ملاحظة (اختياري)
              </label>
              <input
                id="tx-note"
                type="text"
                maxLength={80}
                placeholder="مثال: قهوة، فاتورة، راتب..."
                value={note}
                onChange={(e) => setNote(e.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white dark:placeholder:text-slate-500 dark:focus:border-emerald-500"
              />
            </div>
          </div>

          {error && (
            <p className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-semibold text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/60 dark:text-rose-300">
              {error}
            </p>
          )}

          <div className="flex items-center gap-3 pt-1">
            <button
              type="submit"
              className="min-h-[48px] flex-1 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-bold text-white transition-colors hover:bg-emerald-700 focus-visible:outline-2 focus-visible:outline-emerald-600"
            >
              {editingTransaction ? 'حفظ التعديلات' : 'إضافة المعاملة'}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="min-h-[48px] rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              إلغاء
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
