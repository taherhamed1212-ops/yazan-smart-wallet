import type { Transaction } from '../types';
import { getTodayISO } from './format';

export interface StreakInfo {
  streakDays: number;
  loggedToday: boolean;
  todaySpent: number;
  dailyBudget: number;
  isUnderDailyBudget: boolean;
  motivationalMessage: string;
}

function toISODate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function computeStreakAndMotivation(
  transactions: Transaction[],
  monthlyBudget: number
): StreakInfo {
  const todayStr = getTodayISO();
  const dateSet = new Set(transactions.map((tx) => tx.date));
  const loggedToday = dateSet.has(todayStr);

  // Compute consecutive tracking days ending today (or yesterday if today hasn't been logged yet)
  const cursor = new Date();
  if (!loggedToday) {
    cursor.setDate(cursor.getDate() - 1);
  }

  let streakDays = 0;
  while (dateSet.has(toISODate(cursor))) {
    streakDays += 1;
    cursor.setDate(cursor.getDate() - 1);
  }

  const now = new Date();
  const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  const dailyBudget = monthlyBudget > 0 ? Math.round(monthlyBudget / daysInMonth) : 0;

  const todaySpent = transactions
    .filter((tx) => tx.type === 'expense' && tx.date === todayStr)
    .reduce((sum, tx) => sum + tx.amount, 0);

  const isUnderDailyBudget = dailyBudget > 0 ? todaySpent <= dailyBudget : true;

  let motivationalMessage = 'سجّل مصروفك اليوم لتبدأ سلسلة التزام جديدة!';
  if (streakDays >= 7 && isUnderDailyBudget) {
    motivationalMessage = 'انضباط مالي ممتاز! أسبوع كامل من المتابعة الذكية والبقاء ضمن الميزانية.';
  } else if (streakDays >= 3 && isUnderDailyBudget) {
    motivationalMessage = 'أداء رائع! استمرارك في التسجيل اليومي وضمن الحد اليومي يقربك من أهدافك.';
  } else if (loggedToday && isUnderDailyBudget) {
    motivationalMessage = 'أنت ضمن الميزانية اليومية المحددة — خطوة موفقة نحو ادخار أفضل.';
  } else if (loggedToday && !isUnderDailyBudget) {
    motivationalMessage = 'تم تسجيل مصروف اليوم! حاول موازنة الإنفاق غداً لتعويض الفارق.';
  } else if (streakDays > 0) {
    motivationalMessage = 'أنت على بُعد معاملة واحدة للحفاظ على سلسلة التزامك اليوم.';
  }

  return {
    streakDays,
    loggedToday,
    todaySpent,
    dailyBudget,
    isUnderDailyBudget,
    motivationalMessage,
  };
}
