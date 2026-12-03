import React, { useMemo, useState } from 'react';
import { PieChart as PieChartIcon } from 'lucide-react';
import { CATEGORIES } from '../constants';
import type { CurrencyCode, ExpenseCategory } from '../types';
import { formatAmount } from '../utils/format';

export interface CategorySlice {
  category: ExpenseCategory;
  amount: number;
  percentage: number;
  color: string;
}

interface ExpensePieChartProps {
  expensesByCategory: Record<ExpenseCategory, number>;
  totalSpent: number;
  currency: CurrencyCode;
  isDarkMode: boolean;
  selectedCategory: ExpenseCategory | 'الكل';
  onSelectCategory?: (category: ExpenseCategory | 'الكل') => void;
}

export const ExpensePieChart: React.FC<ExpensePieChartProps> = ({
  expensesByCategory,
  totalSpent,
  currency,
  isDarkMode,
  selectedCategory,
  onSelectCategory,
}) => {
  const [hoveredCategory, setHoveredCategory] = useState<ExpenseCategory | null>(null);

  const slices = useMemo<CategorySlice[]>(() => {
    if (totalSpent <= 0) return [];
    return CATEGORIES.map((cat) => {
      const amount = expensesByCategory[cat.id] || 0;
      return {
        category: cat.id,
        amount,
        percentage: Math.round((amount / totalSpent) * 1000) / 10,
        color: isDarkMode ? cat.darkColor : cat.color,
      };
    })
      .filter((s) => s.amount > 0)
      .sort((a, b) => b.amount - a.amount);
  }, [expensesByCategory, totalSpent, isDarkMode]);

  const activeCategory =
    hoveredCategory ?? (selectedCategory !== 'الكل' ? selectedCategory : null);

  const activeSlice = slices.find((s) => s.category === activeCategory) ?? null;

  // SVG Donut math
  const radius = 78;
  const strokeWidth = 28;
  const circumference = 2 * Math.PI * radius;

  const segments = useMemo(() => {
    let accumulatedLength = 0;
    return slices.map((slice) => {
      const fraction = slice.amount / totalSpent;
      const dashLength = fraction * circumference;
      const gap = slices.length > 1 ? 3 : 0;
      const visibleLength = Math.max(0, dashLength - gap);
      const offset = -accumulatedLength;
      accumulatedLength += dashLength;
      return {
        ...slice,
        visibleLength,
        offset,
      };
    });
  }, [slices, totalSpent, circumference]);

  if (slices.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-center">
        <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-400 dark:bg-slate-800 dark:text-slate-500">
          <PieChartIcon className="h-6 w-6" />
        </div>
        <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
          لا توجد مصروفات لعرض الرسم البياني
        </p>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          أضف أول مصروف لتظهر تفاصيل التوزيع حسب الفئة هنا.
        </p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 items-center gap-6 md:grid-cols-12">
      {/* Interactive SVG Donut */}
      <div className="relative mx-auto flex h-56 w-56 items-center justify-center md:col-span-5">
        <svg
          viewBox="0 0 210 210"
          className="h-full w-full -rotate-90"
          role="img"
          aria-label="توزيع المصروفات حسب الفئة"
        >
          <circle
            cx="105"
            cy="105"
            r={radius}
            fill="none"
            stroke="currentColor"
            strokeWidth={strokeWidth}
            className="text-slate-100 dark:text-slate-800"
          />
          {segments.map((seg) => {
            const isDimmed = activeCategory !== null && activeCategory !== seg.category;
            const isHighlighted = activeCategory === seg.category;
            return (
              <circle
                key={seg.category}
                cx="105"
                cy="105"
                r={radius}
                fill="none"
                stroke={seg.color}
                strokeWidth={isHighlighted ? strokeWidth + 5 : strokeWidth}
                strokeDasharray={`${seg.visibleLength} ${circumference}`}
                strokeDashoffset={seg.offset}
                strokeLinecap="butt"
                style={{
                  opacity: isDimmed ? 0.35 : 1,
                  transition: 'opacity 180ms ease, stroke-width 180ms ease',
                  cursor: 'pointer',
                }}
                onMouseEnter={() => setHoveredCategory(seg.category)}
                onMouseLeave={() => setHoveredCategory(null)}
                onClick={() => {
                  if (!onSelectCategory) return;
                  onSelectCategory(selectedCategory === seg.category ? 'الكل' : seg.category);
                }}
              />
            );
          })}
        </svg>

        {/* Center Readout */}
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-6 text-center">
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {activeSlice ? activeSlice.category : 'إجمالي المصروف'}
          </span>
          <span className="font-num mt-0.5 text-base font-bold text-slate-900 tabular-nums dark:text-white">
            {formatAmount(activeSlice ? activeSlice.amount : totalSpent, currency)}
          </span>
          {activeSlice && (
            <span className="font-num mt-0.5 text-xs font-semibold text-emerald-600 tabular-nums dark:text-emerald-400">
              {activeSlice.percentage}%
            </span>
          )}
        </div>
      </div>

      {/* Interactive Legend Breakdown */}
      <div className="divide-y divide-slate-100 md:col-span-7 dark:divide-slate-800/80">
        {slices.map((slice) => {
          const isSelected = selectedCategory === slice.category;
          const isHovered = hoveredCategory === slice.category;
          return (
            <button
              key={slice.category}
              type="button"
              onMouseEnter={() => setHoveredCategory(slice.category)}
              onMouseLeave={() => setHoveredCategory(null)}
              onClick={() => {
                if (!onSelectCategory) return;
                onSelectCategory(isSelected ? 'الكل' : slice.category);
              }}
              className={`flex w-full min-h-[44px] items-center justify-between gap-3 px-2.5 py-2 text-right transition-colors first:pt-1 last:pb-1 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-emerald-600 dark:hover:bg-slate-800/60 ${
                isSelected || isHovered ? 'bg-slate-50 dark:bg-slate-800/70' : ''
              } rounded-lg`}
            >
              <div className="flex min-w-0 items-center gap-2.5">
                <span
                  className="h-3 w-3 shrink-0 rounded-xs"
                  style={{ backgroundColor: slice.color }}
                  aria-hidden="true"
                />
                <span className="truncate text-sm font-semibold text-slate-800 dark:text-slate-200">
                  {slice.category}
                </span>
              </div>
              <div className="flex shrink-0 items-center gap-3">
                <span className="font-num text-xs font-medium text-slate-500 tabular-nums dark:text-slate-400">
                  {slice.percentage}%
                </span>
                <span className="font-num text-sm font-bold text-slate-900 tabular-nums dark:text-white">
                  {formatAmount(slice.amount, currency)}
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};
