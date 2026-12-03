import { requireSupabase } from './supabase';

export const FREE_MONTHLY_AI_LIMIT = 5;

export interface AIQuotaState {
  remaining: number;
  isPro: boolean;
}

export async function getAIQuota(): Promise<AIQuotaState> {
  const { data, error } = await requireSupabase().rpc('use_ai_quota', { p_consume: false });
  if (error) throw error;
  const row = Array.isArray(data) ? data[0] : data;
  if (!row || typeof row.remaining !== 'number' || typeof row.is_pro !== 'boolean') {
    throw new Error('تعذر قراءة حالة باقة الذكاء الاصطناعي.');
  }
  return { remaining: row.remaining, isPro: row.is_pro };
}
