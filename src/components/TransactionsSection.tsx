import React from 'react';
import { Search, Pencil, Trash2, Plus, FilterX } from 'lucide-react';
import { CATEGORIES } from '../constants';
import type { CurrencyCode, ExpenseCategory, Transaction } from '../types';
import { formatAmount, formatArabicDate } from '../utils/format';
import { CategoryIcon } from './CategoryIcon';

interface TransactionsSectionProps {
  transactions: Transaction[];
  currency: CurrencyCode;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  selectedCategory: ExpenseCategory | 'الكل';
  onCategoryChange: (cat: ExpenseCategory | 'الكل') => void;
  typeFilter: 'all' | 'expense' | 'income';
  onTypeFilterChange: (t: 'all' | 'expense' | 'income') => void;
  onEdit: (tx: Transaction) => void;
  onDelete: (id: string) => void;
  onAddNew: () => void;
  limit?: number;
  onViewAll?: () => void;
}

export const TransactionsSection: React.FC<TransactionsSectionProps> = ({
  transactions,
  currency,
  searchQuery,
  onSearchChange,
  selectedCategory,
  onCategoryChange,
  typeFilter,
  onTypeFilterChange,
  onEdit,
  onDelete,
  onAddNew,
  limit,
  onViewAll,
}) => {
  const filtered = transactions.filter((tx) => {
    if (typeFilter !== 'all' && tx.type !== typeFilter) return false;
    if (selectedCategory !== 'الكل' && tx.category !== selectedCategory) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase();
      const matchNote = tx.note.toLowerCase().includes(q);
      const matchCat = tx.category.toLowerCase().includes(q);
      const matchAmt = String(tx.amount).includes(q);
      if (!matchNote && !matchCat && !matchAmt) return false;
    }
    return true;
  });

  const visibleTransactions = limit ? filtered.slice(0, limit) : filtered;
  const hasFilters = searchQuery.trim() !== '' || selectedCategory !== 'الكل' || typeFilter !== 'all';

  return (
    <div className="space-y-4">
      {/* Search & Filter Controls */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute top-1/2 right-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="ابحث بالملاحظة، الفئة، أو المبلغ..."
            aria-label="البحث في المعاملات"
            className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-slate-50/70 pr-10 pl-3.5 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:border-emerald-600 focus:bg-white focus:outline-none dark:border-slate-800 dark:bg-slate-950 dark:text-white dark:placeholder:text-slate-500 dark:focus:border-emerald-500 dark:focus:bg-slate-900"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Segmented Type Filter */}
          <div className="flex items-center rounded-xl bg-slate-100 p-1 dark:bg-slate-800">
            {(
              [
                { id: 'all', label: 'الكل' },
                { id: 'expense', label: 'مصروف' },
                { id: 'income', label: 'دخل' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => onTypeFilterChange(opt.id)}
                className={`min-h-[36px] rounded-lg px-3 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  typeFilter === opt.id
                    ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-white'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {/* Category Select */}
          <select
            aria-label="تصفية حسب الفئة"
            value={selectedCategory}
            onChange={(e) => onCategoryChange(e.target.value as ExpenseCategory | 'الكل')}
            className="min-h-[44px] rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 focus:border-emerald-600 focus:outline-none dark:border-slate-800 dark:bg-slate-950 dark:text-slate-200"
          >
            <option value="الكل">كل الفئات</option>
            {CATEGORIES.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Transactions List */}
      {visibleTransactions.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200 py-10 text-center dark:border-slate-800">
          <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
            {hasFilters ? 'لا توجد معاملات تطابق البحث الحالي' : 'لم تقم بإضافة أي معاملات بعد'}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {hasFilters
              ? 'جرّب تغيير كلمات البحث أو إعادة ضبط الفلاتر.'
              : 'سجّل أول مصروف أو دخل لتبدأ متابعة ميزانيتك.'}
          </p>
          {hasFilters ? (
            <button
              type="button"
              onClick={() => {
                onSearchChange('');
                onCategoryChange('الكل');
                onTypeFilterChange('all');
              }}
              className="mt-4 inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <FilterX className="h-4 w-4" />
              <span>مسح الفلاتر</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onAddNew}
              className="mt-4 inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700"
            >
              <Plus className="h-4 w-4" />
              <span>إضافة معاملة</span>
            </button>
          )}
        </div>
      ) : (
        <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
          {visibleTransactions.map((tx) => {
            const isIncome = tx.type === 'income';
            return (
              <div
                key={tx.id}
                className="flex items-center justify-between gap-3 py-3 transition-colors hover:bg-slate-50/70 sm:px-2 dark:hover:bg-slate-800/40 rounded-xl"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <CategoryIcon category={tx.category} type={tx.type} />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-slate-900 dark:text-white">
                      {tx.note || (isIncome ? 'دخل إضافي' : tx.category)}
                    </p>
                    {/* Unboxed inline metadata with typographic separator */}
                    <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                      <span>{isIncome ? 'دخل' : tx.category}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-num tabular-nums">{formatArabicDate(tx.date)}</span>
                    </div>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-1 sm:gap-2">
                  <span
                    className={`font-num text-sm font-bold tabular-nums sm:text-base ${
                      isIncome
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : 'text-slate-900 dark:text-slate-100'
                    }`}
                    dir="ltr"
                  >
                    {isIncome ? '+' : '-'}
                    {formatAmount(tx.amount, currency)}
                  </span>

                  <div className="flex items-center">
                    <button
                      type="button"
                      onClick={() => onEdit(tx)}
                      aria-label="تعديل المعاملة"
                      title="تعديل"
                      className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDelete(tx.id)}
                      aria-label="حذف المعاملة"
                      title="حذف"
                      className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/60 dark:hover:text-rose-400"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {limit && filtered.length > limit && onViewAll && (
        <div className="pt-1 text-center">
          <button
            type="button"
            onClick={onViewAll}
            className="inline-flex min-h-[40px] items-center justify-center rounded-xl px-4 py-2 text-xs font-bold text-emerald-700 transition-colors hover:bg-emerald-50 dark:text-emerald-400 dark:hover:bg-emerald-950/50"
          >
            عرض جميع المعاملات ({filtered.length})
          </button>
        </div>
      )}
    </div>
  );
};
