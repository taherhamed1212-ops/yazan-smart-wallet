import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { CURRENCIES, GOAL_EMOJIS } from '../constants';
import type { CurrencyCode } from '../types';

interface GoalModalProps {
  isOpen: boolean;
  currency: CurrencyCode;
  onClose: () => void;
  onSave: (data: {
    title: string;
    emoji: string;
    targetAmount: number;
    currentAmount: number;
  }) => void;
}

export const GoalModal: React.FC<GoalModalProps> = ({
  isOpen,
  currency,
  onClose,
  onSave,
}) => {
  const [title, setTitle] = useState('');
  const [emoji, setEmoji] = useState('📱');
  const [targetStr, setTargetStr] = useState('');
  const [currentStr, setCurrentStr] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setTitle('');
    setEmoji('📱');
    setTargetStr('');
    setCurrentStr('');
    setError('');
  }, [isOpen]);

  if (!isOpen) return null;

  const symbol = CURRENCIES[currency].symbol;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedTitle = title.trim();
    const target = parseFloat(targetStr);
    const current = currentStr.trim() ? parseFloat(currentStr) : 0;

    if (!cleanedTitle) {
      setError('يرجى إدخال اسم الهدف (مثل: شراء هاتف جديد).');
      return;
    }
    if (!Number.isFinite(target) || target <= 0) {
      setError('يرجى إدخال مبلغ مستهدف صحيح أكبر من الصفر.');
      return;
    }
    if (!Number.isFinite(current) || current < 0) {
      setError('المبلغ المدخر المبدئي يجب أن يكون صفراً أو أكبر.');
      return;
    }

    onSave({
      title: cleanedTitle,
      emoji,
      targetAmount: Math.round(target * 100) / 100,
      currentAmount: Math.round(current * 100) / 100,
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/60 p-0 backdrop-blur-xs sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="goal-modal-title"
    >
      <div className="max-h-[92vh] w-full max-w-md overflow-y-auto rounded-t-3xl border border-slate-200 bg-white p-6 shadow-2xl sm:rounded-2xl dark:border-slate-800 dark:bg-slate-900">
        <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-slate-200 sm:hidden dark:bg-slate-700" />

        <div className="mb-5 flex items-center justify-between">
          <h2 id="goal-modal-title" className="text-lg font-bold text-slate-900 dark:text-white">
            إضافة هدف ادخار جديد
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <span className="mb-2 block text-sm font-semibold text-slate-700 dark:text-slate-300">
              اختر رمزاً للهدف
            </span>
            <div className="grid grid-cols-5 gap-2">
              {GOAL_EMOJIS.map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => setEmoji(item)}
                  className={`flex min-h-[44px] items-center justify-center rounded-xl border text-xl transition-colors ${
                    emoji === item
                      ? 'border-emerald-600 bg-emerald-50 dark:border-emerald-500 dark:bg-emerald-950/60'
                      : 'border-slate-200 bg-white hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-950 dark:hover:bg-slate-800'
                  }`}
                >
                  {item}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label
              htmlFor="goal-title"
              className="mb-1.5 block text-sm font-semibold text-slate-700 dark:text-slate-300"
            >
              اسم الهدف
            </label>
            <input
              id="goal-title"
              type="text"
              maxLength={50}
              placeholder="مثال: شراء هاتف جديد أو رحلة"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (error) setError('');
              }}
              className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white dark:placeholder:text-slate-500"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="goal-target"
                className="mb-1.5 block text-sm font-semibold text-slate-700 dark:text-slate-300"
              >
                المبلغ المطلوب ({symbol})
              </label>
              <input
                id="goal-target"
                type="number"
                inputMode="decimal"
                min="1"
                step="0.01"
                placeholder="4500"
                value={targetStr}
                onChange={(e) => {
                  setTargetStr(e.target.value);
                  if (error) setError('');
                }}
                className="font-num min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm font-bold text-slate-900 tabular-nums focus:border-emerald-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              />
            </div>

            <div>
              <label
                htmlFor="goal-current"
                className="mb-1.5 block text-sm font-semibold text-slate-700 dark:text-slate-300"
              >
                المدخر حالياً ({symbol})
              </label>
              <input
                id="goal-current"
                type="number"
                inputMode="decimal"
                min="0"
                step="0.01"
                placeholder="0"
                value={currentStr}
                onChange={(e) => setCurrentStr(e.target.value)}
                className="font-num min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm font-bold text-slate-900 tabular-nums focus:border-emerald-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              />
            </div>
          </div>

          {error && (
            <p className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-semibold text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/60 dark:text-rose-300">
              {error}
            </p>
          )}

          <div className="flex items-center gap-3 pt-2">
            <button
              type="submit"
              className="min-h-[46px] flex-1 rounded-xl bg-emerald-600 px-4 text-sm font-bold text-white transition-colors hover:bg-emerald-700"
            >
              إنشاء الهدف
            </button>
            <button
              type="button"
              onClick={onClose}
              className="min-h-[46px] rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              إلغاء
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
