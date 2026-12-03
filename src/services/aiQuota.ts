import { getTodayISO } from '../utils/format';

export const FREE_DAILY_AI_LIMIT = 3;
const QUOTA_STORAGE_KEY = 'masarifi_ai_quota_v1';

interface DailyQuotaState {
  date: string;
  count: number;
}

export function getDailyAIQuotaState(): DailyQuotaState {
  const today = getTodayISO();
  try {
    const raw = localStorage.getItem(QUOTA_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<DailyQuotaState>;
      if (parsed.date === today && typeof parsed.count === 'number' && parsed.count >= 0) {
        return { date: today, count: parsed.count };
      }
    }
  } catch {
    // ignore storage read errors
  }
  const fresh: DailyQuotaState = { date: today, count: 0 };
  saveDailyAIQuotaState(fresh);
  return fresh;
}

function saveDailyAIQuotaState(state: DailyQuotaState): void {
  try {
    localStorage.setItem(QUOTA_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore storage write errors
  }
}

export function getRemainingFreeAIRequests(isPro: boolean): number {
  if (isPro) return Infinity;
  const current = getDailyAIQuotaState();
  return Math.max(0, FREE_DAILY_AI_LIMIT - current.count);
}

export function consumeAIRequest(): DailyQuotaState {
  const current = getDailyAIQuotaState();
  const next: DailyQuotaState = {
    date: getTodayISO(),
    count: current.count + 1,
  };
  saveDailyAIQuotaState(next);
  return next;
}
