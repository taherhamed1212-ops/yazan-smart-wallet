import React from 'react';
import { Flame, CheckCircle2, Share2 } from 'lucide-react';
import { motion } from 'motion/react';
import type { CurrencyCode } from '../types';
import { formatAmount } from '../utils/format';
import type { StreakInfo } from '../utils/streak';

interface StreakBannerProps {
  streakInfo: StreakInfo;
  currency: CurrencyCode;
  onShareStreak: () => void;
}

export const StreakBanner: React.FC<StreakBannerProps> = ({
  streakInfo,
  currency,
  onShareStreak,
}) => {
  const { streakDays, todaySpent, dailyBudget, isUnderDailyBudget, motivationalMessage } =
    streakInfo;

  const dayWord =
    streakDays === 1 ? 'يوم' : streakDays === 2 ? 'يومان' : streakDays <= 10 ? 'أيام' : 'يوماً';

  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
      className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 sm:flex-row sm:items-center dark:border-slate-800 dark:bg-slate-900"
    >
      <div className="flex items-center gap-3">
        <div
          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
            streakDays > 0
              ? 'bg-amber-50 text-amber-600 dark:bg-amber-950/60 dark:text-amber-400'
              : 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
          }`}
        >
          <Flame className="h-4.5 w-4.5" />
        </div>

        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-slate-900 dark:text-white">
            <span>
              سلسلة الالتزام:{' '}
              <span className="font-num text-emerald-600 tabular-nums dark:text-emerald-400">
                {streakDays}
              </span>{' '}
              {streakDays === 0 ? 'أيام' : dayWord}
            </span>
            {dailyBudget > 0 && (
              <>
                <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">
                  ·
                </span>
                <span className="font-normal text-slate-500 dark:text-slate-400">
                  إنفاق اليوم:{' '}
                  <strong className="font-num text-slate-700 tabular-nums dark:text-slate-200">
                    {formatAmount(todaySpent, currency)}
                  </strong>{' '}
                  من حد يومي{' '}
                  <strong className="font-num text-slate-700 tabular-nums dark:text-slate-200">
                    {formatAmount(dailyBudget, currency)}
                  </strong>
                </span>
              </>
            )}
          </div>
          <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">
            {motivationalMessage}
          </p>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-2.5 self-start sm:self-auto">
        {isUnderDailyBudget && dailyBudget > 0 && (
          <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span className="whitespace-nowrap">تحت الحد اليومي</span>
          </div>
        )}

        <button
          type="button"
          onClick={onShareStreak}
          className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-700 transition-colors hover:bg-emerald-50 hover:text-emerald-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-emerald-950/60 dark:hover:text-emerald-300 whitespace-nowrap shrink-0"
        >
          <Share2 className="h-3.5 w-3.5" />
          <span>شارك إنجازك</span>
        </button>
      </div>
    </motion.div>
  );
};
