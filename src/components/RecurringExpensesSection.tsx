import React from 'react';
import { CalendarDays, Repeat2, Trash2 } from 'lucide-react';
import type { CurrencyCode, RecurringExpense } from '../types';
import { formatAmount } from '../utils/format';

interface RecurringExpensesSectionProps {
  expenses: RecurringExpense[];
  currency: CurrencyCode;
  onDelete: (id: string) => void;
}

export const RecurringExpensesSection: React.FC<RecurringExpensesSectionProps> = ({
  expenses,
  currency,
  onDelete,
}) => {
  const monthlyTotal = expenses.reduce((total, expense) => total + expense.amount, 0);

  return (
    <section className="mb-6 rounded-2xl border border-amber-200 bg-amber-50/60 p-4 sm:p-5 dark:border-amber-900/60 dark:bg-amber-950/20">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="flex items-center gap-2 text-base font-bold text-slate-900 dark:text-white">
            <CalendarDays className="h-4 w-4 text-amber-600 dark:text-amber-400" />
            الالتزامات الشهرية الثابتة
          </h3>
          <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
            تُسجّل تلقائياً في بداية كل شهر.
          </p>
        </div>
        {expenses.length > 0 && (
          <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
            الإجمالي الشهري:{' '}
            <span className="font-num tabular-nums">{formatAmount(monthlyTotal, currency)}</span>
          </p>
        )}
      </div>

      {expenses.length === 0 ? (
        <p className="rounded-xl border border-dashed border-amber-300/80 px-3 py-4 text-center text-xs text-slate-600 dark:border-amber-900 dark:text-slate-400">
          لا توجد التزامات متكررة. فعّل خيار «مصروف متكرر شهرياً» عند إضافة مصروف.
        </p>
      ) : (
        <ul className="divide-y divide-amber-200/70 dark:divide-amber-900/50">
          {expenses.map((expense) => (
            <li
              key={expense.id}
              className="flex items-center justify-between gap-3 py-3 first:pt-1 last:pb-1"
            >
              <div className="flex min-w-0 items-center gap-2">
                <Repeat2 className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                    {expense.note || expense.category}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{expense.category}</p>
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <span className="font-num text-sm font-bold tabular-nums text-slate-900 dark:text-white">
                  {formatAmount(expense.amount, currency)}
                </span>
                <button
                  type="button"
                  onClick={() => onDelete(expense.id)}
                  aria-label={`إيقاف التكرار لـ ${expense.note || expense.category}`}
                  title="إيقاف التكرار"
                  className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-rose-100 hover:text-rose-600 dark:hover:bg-rose-950/60 dark:hover:text-rose-400"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
};
