import { requireSupabase } from './supabase';

export async function requestAI(payload: Record<string, unknown>) {
  const { data, error } = await requireSupabase().auth.getSession();
  if (error) throw error;
  const token = data.session?.access_token;
  if (!token) throw new Error('انتهت جلسة الدخول. سجّل الدخول مجدداً للمتابعة.');

  const response = await fetch('/api/gemini', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(payload),
  });
  const remainingHeader = response.headers.get('X-AI-Remaining');
  const remaining = remainingHeader === null ? Number.NaN : Number(remainingHeader);
  const isPro = response.headers.get('X-AI-Pro') === 'true';
  if (Number.isFinite(remaining)) {
    window.dispatchEvent(new CustomEvent('ai-quota-updated', {
      detail: { remaining, isPro },
    }));
  }
  const result = await response.json();

  if (response.status === 429) {
    window.dispatchEvent(new CustomEvent('ai-quota-reached'));
    throw new Error('انتهت محاولاتك المجانية لهذا الشهر. يمكنك الترقية إلى Pro للمتابعة.');
  }
  if (!response.ok) {
    throw new Error(result?.error || 'تعذر إكمال طلب الذكاء الاصطناعي.');
  }
  return result;
}
