import React, { useEffect, useRef, useState } from 'react';
import { Plus, Trash2, CheckCircle2, Target, Share2 } from 'lucide-react';
import { motion } from 'motion/react';
import { CURRENCIES } from '../constants';
import type { CurrencyCode, SavingsGoal } from '../types';
import { formatAmount } from '../utils/format';

interface ConfettiPiece {
  id: number;
  x: number;
  y: number;
  rotate: number;
  color: string;
}

const CONFETTI_COLORS = ['#10b981', '#059669', '#f59e0b', '#0ea5e9', '#ec4899', '#8b5cf6'];

interface SavingsGoalsSectionProps {
  goals: SavingsGoal[];
  currency: CurrencyCode;
  onOpenNewGoal: () => void;
  onAddContribution: (goalId: string, amount: number) => void;
  onDeleteGoal: (goalId: string) => void;
  onShareGoal: (goal: SavingsGoal, percentage: number) => void;
}

export const SavingsGoalsSection: React.FC<SavingsGoalsSectionProps> = ({
  goals,
  currency,
  onOpenNewGoal,
  onAddContribution,
  onDeleteGoal,
  onShareGoal,
}) => {
  const [activeDepositGoalId, setActiveDepositGoalId] = useState<string | null>(null);
  const [customAmountStr, setCustomAmountStr] = useState('');
  const [celebratingGoalId, setCelebratingGoalId] = useState<string | null>(null);
  const [confettiPieces, setConfettiPieces] = useState<ConfettiPiece[]>([]);
  const prevCompletionRef = useRef<Record<string, boolean>>({});

  useEffect(() => {
    const prevMap = prevCompletionRef.current;
    let newlyCompletedId: string | null = null;

    for (const g of goals) {
      const isComplete = g.targetAmount > 0 && g.currentAmount >= g.targetAmount;
      if (isComplete && prevMap[g.id] === false) {
        newlyCompletedId = g.id;
      }
      prevMap[g.id] = isComplete;
    }

    if (newlyCompletedId) {
      const pieces: ConfettiPiece[] = Array.from({ length: 28 }, (_, i) => {
        const angle = (i / 28) * Math.PI * 2;
        const distance = 60 + ((i * 37) % 90);
        return {
          id: i,
          x: Math.cos(angle) * distance,
          y: Math.sin(angle) * distance - 20,
          rotate: (i * 47) % 360,
          color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
        };
      });
      setCelebratingGoalId(newlyCompletedId);
      setConfettiPieces(pieces);
      const timer = setTimeout(() => {
        setCelebratingGoalId(null);
        setConfettiPieces([]);
      }, 2400);
      return () => clearTimeout(timer);
    }
  }, [goals]);

  const symbol = CURRENCIES[currency].symbol;

  const handleCustomDeposit = (goalId: string) => {
    const val = parseFloat(customAmountStr);
    if (!Number.isFinite(val) || val <= 0) return;
    onAddContribution(goalId, Math.round(val * 100) / 100);
    setCustomAmountStr('');
    setActiveDepositGoalId(null);
  };

  return (
    <section
      aria-label="أهداف الادخار"
      className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 dark:border-slate-800 dark:bg-slate-900"
    >
      <div className="mb-4 flex items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-slate-900 dark:text-white">أهدافي للادخار</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            تابع تقدمك نحو أهدافك وأضف مدخراتك بضغطة واحدة
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenNewGoal}
          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50/80 px-3.5 py-2 text-xs font-bold text-emerald-800 transition-colors hover:bg-emerald-100 dark:border-emerald-900/60 dark:bg-emerald-950/60 dark:text-emerald-300 dark:hover:bg-emerald-900/60 whitespace-nowrap shrink-0"
        >
          <Plus className="h-4 w-4" />
          <span>هدف جديد</span>
        </button>
      </div>

      {goals.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200 py-8 text-center dark:border-slate-800">
          <div className="mb-2.5 flex h-11 w-11 items-center justify-center rounded-2xl bg-slate-100 text-slate-400 dark:bg-slate-800">
            <Target className="h-5 w-5" />
          </div>
          <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
            لم تضف أي أهداف ادخار بعد
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            أنشئ هدفاً مثل «شراء هاتف جديد» أو «رحلة» وابدأ بالادخار تدريجياً.
          </p>
          <button
            type="button"
            onClick={onOpenNewGoal}
            className="mt-4 inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700"
          >
            <Plus className="h-4 w-4" />
            <span>أنشئ هدفك الأول</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {goals.map((goal) => {
            const pct =
              goal.targetAmount > 0
                ? Math.min(100, Math.round((goal.currentAmount / goal.targetAmount) * 100))
                : 0;
            const isComplete = goal.targetAmount > 0 && goal.currentAmount >= goal.targetAmount;
            const isCelebrating = celebratingGoalId === goal.id;
            const isDepositing = activeDepositGoalId === goal.id;

            return (
              <div
                key={goal.id}
                className={`relative overflow-hidden rounded-xl border p-4 transition-colors ${
                  isComplete
                    ? 'border-emerald-300 bg-emerald-50/40 dark:border-emerald-800/80 dark:bg-emerald-950/25'
                    : 'border-slate-200 bg-slate-50/40 dark:border-slate-800 dark:bg-slate-950/40'
                }`}
              >
                {/* Celebratory Confetti Burst on 100% Completion */}
                {isCelebrating && (
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center overflow-hidden"
                  >
                    {confettiPieces.map((piece) => (
                      <motion.span
                        key={piece.id}
                        initial={{ x: 0, y: 0, opacity: 1, scale: 1, rotate: 0 }}
                        animate={{
                          x: piece.x,
                          y: piece.y,
                          opacity: 0,
                          scale: 0.7,
                          rotate: piece.rotate,
                        }}
                        transition={{ duration: 1.4, ease: [0.16, 1, 0.3, 1] }}
                        className="absolute h-2.5 w-2.5 rounded-xs"
                        style={{ backgroundColor: piece.color }}
                      />
                    ))}
                  </div>
                )}

                <div className="flex items-start justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-xl shadow-2xs dark:bg-slate-800"
                      aria-hidden="true"
                    >
                      {goal.emoji}
                    </span>
                    <div className="min-w-0">
                      <h3 className="truncate text-sm font-bold text-slate-900 dark:text-white">
                        {goal.title}
                      </h3>
                      <p className="font-num mt-0.5 text-xs text-slate-500 tabular-nums dark:text-slate-400">
                        {formatAmount(goal.currentAmount, currency)} /{' '}
                        {formatAmount(goal.targetAmount, currency)}
                      </p>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-1">
                    <span
                      className={`font-num text-xs font-bold tabular-nums ${
                        isComplete
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      {pct}%
                    </span>
                    <button
                      type="button"
                      onClick={() => onDeleteGoal(goal.id)}
                      aria-label={`حذف هدف ${goal.title}`}
                      className="flex min-h-[36px] min-w-[36px] items-center justify-center rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/60 dark:hover:text-rose-400"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                {/* Animated Progress Bar */}
                <div
                  className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-slate-200/80 dark:bg-slate-800"
                  role="progressbar"
                  aria-valuenow={pct}
                  aria-valuemin={0}
                  aria-valuemax={100}
                >
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${pct}%` }}
                    transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                    className={`h-full rounded-full ${
                      isComplete ? 'bg-emerald-500' : 'bg-emerald-600'
                    }`}
                  />
                </div>

                {/* Action Row */}
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                  {isComplete ? (
                    <div className="flex w-full items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-700 dark:text-emerald-400">
                        <CheckCircle2 className="h-4 w-4 shrink-0" />
                        <span>مبارك! تم تحقيق الهدف بالكامل</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => onShareGoal(goal, pct)}
                        className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg bg-emerald-600 px-3 text-xs font-bold text-white transition-colors hover:bg-emerald-700 whitespace-nowrap shrink-0"
                      >
                        <Share2 className="h-3.5 w-3.5" />
                        <span>شارك إنجازك</span>
                      </button>
                    </div>
                  ) : isDepositing ? (
                    <div className="flex w-full items-center gap-2">
                      <input
                        type="number"
                        inputMode="decimal"
                        min="1"
                        step="1"
                        placeholder={`المبلغ (${symbol})`}
                        value={customAmountStr}
                        onChange={(e) => setCustomAmountStr(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleCustomDeposit(goal.id);
                          }
                        }}
                        className="font-num min-h-[38px] flex-1 rounded-lg border border-slate-300 bg-white px-2.5 text-xs font-bold text-slate-900 tabular-nums focus:border-emerald-600 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                      />
                      <button
                        type="button"
                        onClick={() => handleCustomDeposit(goal.id)}
                        className="min-h-[38px] rounded-lg bg-emerald-600 px-3 text-xs font-bold text-white hover:bg-emerald-700"
                      >
                        إيداع
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setActiveDepositGoalId(null);
                          setCustomAmountStr('');
                        }}
                        className="min-h-[38px] rounded-lg px-2 text-xs font-semibold text-slate-500 hover:text-slate-800 dark:text-slate-400"
                      >
                        إلغاء
                      </button>
                    </div>
                  ) : (
                    <>
                      <div className="flex items-center gap-1.5">
                        {[100, 500].map((preset) => (
                          <button
                            key={preset}
                            type="button"
                            onClick={() => onAddContribution(goal.id, preset)}
                            className="font-num min-h-[34px] rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-bold text-slate-700 tabular-nums transition-colors hover:border-emerald-500 hover:text-emerald-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-emerald-500 dark:hover:text-emerald-300"
                          >
                            +{preset}
                          </button>
                        ))}
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            setActiveDepositGoalId(goal.id);
                            setCustomAmountStr('');
                          }}
                          className="min-h-[34px] rounded-lg px-2.5 text-xs font-bold text-emerald-700 transition-colors hover:bg-emerald-50 dark:text-emerald-400 dark:hover:bg-emerald-950/60"
                        >
                          + مبلغ مخصص
                        </button>
                        <button
                          type="button"
                          onClick={() => onShareGoal(goal, pct)}
                          aria-label={`مشاركة تقدم هدف ${goal.title}`}
                          title="شارك إنجازك"
                          className="flex min-h-[34px] min-w-[34px] items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-200/70 hover:text-emerald-700 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-emerald-400"
                        >
                          <Share2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
};
