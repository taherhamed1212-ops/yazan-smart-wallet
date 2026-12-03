import React, { useState } from 'react';
import { Lightbulb, RefreshCw, AlertCircle, WifiOff, ArrowLeft, Send, Bot, User } from 'lucide-react';
import { CATEGORIES } from '../constants';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import type { AdvisorResponse, CurrencyCode, ExpenseCategory, Transaction } from '../types';
import { formatAmount } from '../utils/format';

interface SmartAdvisorViewProps {
  transactions: Transaction[];
  monthlyBudget: number;
  currency: CurrencyCode;
  totalSpent: number;
  totalIncome: number;
  expensesByCategory: Record<ExpenseCategory, number>;
  cachedAdvisor: AdvisorResponse | null;
  isPro: boolean;
  remainingAIRequests: number;
  dailyLimit: number;
  onQuotaBlocked: () => void;
  onAIConsumed: () => void;
  onAdvisorUpdate: (data: AdvisorResponse) => void;
  onAddTransaction: () => void;
}

export const SmartAdvisorView: React.FC<SmartAdvisorViewProps> = ({
  transactions,
  monthlyBudget,
  currency,
  totalSpent,
  totalIncome,
  expensesByCategory,
  cachedAdvisor,
  isPro,
  remainingAIRequests,
  dailyLimit,
  onQuotaBlocked,
  onAIConsumed,
  onAdvisorUpdate,
  onAddTransaction,
}) => {
  const isOnline = useOnlineStatus();
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [question, setQuestion] = useState('');
  const [isChatLoading, setIsChatLoading] = useState(false);
  const [chatError, setChatError] = useState('');
  const [messages, setMessages] = useState<Array<{ role: 'user' | 'assistant'; content: string }>>([]);

  const sendQuestion = async (questionText: string) => {
    const cleanedQuestion = questionText.trim();
    if (!cleanedQuestion || isChatLoading) return;
    if (!isPro && remainingAIRequests <= 0) {
      onQuotaBlocked();
      return;
    }
    if (!isOnline) {
      setChatError('يتطلب المحادثة الذكية اتصالاً بالإنترنت.');
      return;
    }
    if (transactions.length === 0) {
      setChatError('أضف معاملاتك أولاً حتى تتمكن المحادثة من تحليل مصاريفك.');
      return;
    }

    const nextHistory = [...messages, { role: 'user' as const, content: cleanedQuestion }];
    setMessages(nextHistory);
    setQuestion('');
    setChatError('');
    setIsChatLoading(true);

    try {
      const categoryBreakdown = CATEGORIES.map((c) => {
        const amount = expensesByCategory[c.id] || 0;
        const percentage = totalSpent > 0 ? Math.round((amount / totalSpent) * 1000) / 10 : 0;
        return { category: c.id, amount, percentage };
      }).filter((item) => item.amount > 0);

      const response = await fetch('/api/gemini', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'advisor-chat',
          question: cleanedQuestion,
          transactions: transactions.map((transaction) => ({
            type: transaction.type,
            amount: transaction.amount,
            category: transaction.category,
            note: transaction.note,
            date: transaction.date,
          })),
          monthlyBudget,
          currency,
          totalSpent,
          totalIncome,
          categoryBreakdown,
          history: messages,
        }),
      });
      const payload = await response.json();
      if (!response.ok) {
        throw new Error(payload?.error || 'تعذر الحصول على رد المستشار الذكي.');
      }
      setMessages((current) => [
        ...current,
        { role: 'assistant', content: String(payload.answer || '') },
      ]);
      onAIConsumed();
    } catch (err: unknown) {
      setChatError(err instanceof Error ? err.message : 'تعذر إرسال سؤالك للمستشار.');
      setMessages((current) => current.slice(0, -1));
    } finally {
      setIsChatLoading(false);
    }
  };

  const handleAnalyze = async () => {
    if (!isPro && remainingAIRequests <= 0) {
      onQuotaBlocked();
      return;
    }
    if (!isOnline) {
      setErrorMsg('يتطلب تحليل البيانات عبر المستشار الذكي اتصالاً بالإنترنت.');
      return;
    }
    if (transactions.length === 0) {
      setErrorMsg('أضف معاملة واحدة على الأقل ليتمكن المستشار من تحليل إنفاقك.');
      return;
    }

    setIsLoading(true);
    setErrorMsg('');

    try {
      const categoryBreakdown = CATEGORIES.map((c) => {
        const amount = expensesByCategory[c.id] || 0;
        const percentage = totalSpent > 0 ? Math.round((amount / totalSpent) * 1000) / 10 : 0;
        return { category: c.id, amount, percentage };
      }).filter((item) => item.amount > 0);

      const response = await fetch('/api/gemini', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'advisor',
          transactions: transactions.map((t) => ({
            type: t.type,
            amount: t.amount,
            category: t.category,
            note: t.note,
            date: t.date,
          })),
          monthlyBudget,
          currency,
          totalSpent,
          totalIncome,
          categoryBreakdown,
        }),
      });

      const payload = await response.json();
      if (!response.ok) {
        throw new Error(payload?.error || 'تعذر الاتصال بخدمة المستشار الذكي.');
      }

      onAIConsumed();
      onAdvisorUpdate(payload as AdvisorResponse);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'حدث خطأ غير متوقع أثناء التحليل.';
      setErrorMsg(msg);
    } finally {
      setIsLoading(false);
    }
  };

  const budgetUsagePct = monthlyBudget > 0 ? Math.round((totalSpent / monthlyBudget) * 100) : 0;
  const totalEstimatedSaving =
    cachedAdvisor?.tips?.reduce((acc, tip) => acc + (Number(tip.estimatedMonthlySaving) || 0), 0) ?? 0;

  return (
    <div className="space-y-6">
      {/* Advisor Overview Header Card */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-2">
            <h2 className="text-xl font-bold text-slate-900 dark:text-white">
              المستشار المالي الذكي
            </h2>
            <p className="max-w-2xl text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              يحلّل معاملاتك المسجلة وتوزيع مصاريفك مقارنةً بميزانيتك الشهرية ليقترح 3 خطوات عملية ومخصصة لتوفير المال.
            </p>
            <div className="flex flex-wrap items-center gap-2 pt-1 text-xs font-medium text-slate-500 dark:text-slate-400">
              <span>المعاملات المحللة: <strong className="font-num text-slate-800 tabular-nums dark:text-slate-200">{transactions.length}</strong></span>
              <span aria-hidden="true">·</span>
              <span>نسبة استهلاك الميزانية: <strong className="font-num text-slate-800 tabular-nums dark:text-slate-200">{budgetUsagePct}%</strong></span>
              <span aria-hidden="true">·</span>
              <span>الميزانية: <strong className="font-num text-slate-800 tabular-nums dark:text-slate-200">{formatAmount(monthlyBudget, currency)}</strong></span>
              <span aria-hidden="true">·</span>
              <span className="font-num tabular-nums">
                {isPro
                  ? 'استخدامات الذكاء الاصطناعي: غير محدودة'
                  : `المتبقي اليوم: ${remainingAIRequests} من ${dailyLimit}`}
              </span>
            </div>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-3">
            {transactions.length === 0 ? (
              <button
                type="button"
                onClick={onAddTransaction}
                className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-bold text-white transition-colors hover:bg-emerald-700"
              >
                <span>أضف معاملتك الأولى</span>
                <ArrowLeft className="h-4 w-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={handleAnalyze}
                disabled={isLoading || !isOnline}
                className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-emerald-600 px-6 py-2.5 text-sm font-bold text-white transition-colors hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                <RefreshCw className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} />
                <span>
                  {isLoading
                    ? 'جاري تحليل مصاريفك...'
                    : cachedAdvisor
                      ? 'تحديث التحليل والنصائح'
                      : 'تحليل مصاريفي وتوليد 3 نصائح'}
                </span>
              </button>
            )}
          </div>
        </div>

        {!isOnline && (
          <div className="mt-4 flex items-center gap-2.5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs font-semibold text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/60 dark:text-amber-200">
            <WifiOff className="h-4 w-4 shrink-0" />
            <span>أنت غير متصل بالإنترنت حالياً. يمكنك مراجعة آخر نصائح محفوظة أدناه، أو الاتصال لتوليد تحليل جديد.</span>
          </div>
        )}

        {errorMsg && (
          <div className="mt-4 flex flex-col gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800 sm:flex-row sm:items-center sm:justify-between dark:border-rose-900/60 dark:bg-rose-950/60 dark:text-rose-200">
            <div className="flex items-center gap-2.5">
              <AlertCircle className="h-5 w-5 shrink-0 text-rose-600 dark:text-rose-400" />
              <span className="font-medium">{errorMsg}</span>
            </div>
            <button
              type="button"
              onClick={handleAnalyze}
              className="min-h-[36px] shrink-0 self-start rounded-lg border border-rose-300 bg-white px-3 py-1.5 text-xs font-bold text-rose-700 hover:bg-rose-100 sm:self-auto dark:border-rose-800 dark:bg-slate-900 dark:text-rose-300"
            >
              إعادة المحاولة
            </button>
          </div>
        )}
      </section>

      {/* Loading Skeleton */}
      {isLoading && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3" aria-busy="true">
          {[1, 2, 3].map((idx) => (
            <div
              key={idx}
              className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
            >
              <div className="h-4 w-24 animate-pulse rounded bg-slate-200 dark:bg-slate-800" />
              <div className="mt-4 h-5 w-3/4 animate-pulse rounded bg-slate-200 dark:bg-slate-800" />
              <div className="mt-3 space-y-2">
                <div className="h-3.5 w-full animate-pulse rounded bg-slate-100 dark:bg-slate-800/70" />
                <div className="h-3.5 w-5/6 animate-pulse rounded bg-slate-100 dark:bg-slate-800/70" />
                <div className="h-3.5 w-2/3 animate-pulse rounded bg-slate-100 dark:bg-slate-800/70" />
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Results View */}
      {!isLoading && cachedAdvisor && (
        <div className="space-y-5">
          {/* Executive Summary Strip */}
          <div className="rounded-2xl border border-emerald-200/80 bg-emerald-50/60 p-5 dark:border-emerald-900/60 dark:bg-emerald-950/30">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="space-y-1">
                <p className="text-xs font-bold text-emerald-700 dark:text-emerald-400">
                  ملخص التحليل المالي
                </p>
                <p className="text-sm font-medium leading-relaxed text-slate-800 dark:text-slate-100">
                  {cachedAdvisor.summary}
                </p>
              </div>
              {totalEstimatedSaving > 0 && (
                <div className="shrink-0 rounded-xl border border-emerald-200 bg-white px-4 py-2.5 text-right dark:border-emerald-800 dark:bg-slate-900">
                  <span className="block text-xs text-slate-500 dark:text-slate-400">
                    الوفر الشهري المتوقع
                  </span>
                  <span className="font-num text-lg font-bold text-emerald-600 tabular-nums dark:text-emerald-400">
                    {formatAmount(totalEstimatedSaving, currency)}
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* 3 Actionable Tips Grid */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {cachedAdvisor.tips.map((tip, index) => (
              <article
                key={`${tip.title}-${index}`}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
              >
                <div>
                  <div className="mb-3 flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <span className="font-bold text-emerald-700 dark:text-emerald-400">
                      0{index + 1}. {tip.category}
                    </span>
                    <span>أولوية {tip.priority}</span>
                  </div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">
                    {tip.title}
                  </h3>
                  <p className="mt-2.5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                    {tip.description}
                  </p>
                </div>

                <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-3 text-xs dark:border-slate-800">
                  <span className="text-slate-500 dark:text-slate-400">توفير شهري مقترح</span>
                  <span className="font-num text-sm font-bold text-emerald-600 tabular-nums dark:text-emerald-400">
                    {formatAmount(tip.estimatedMonthlySaving || 0, currency)}
                  </span>
                </div>
              </article>
            ))}
          </div>
        </div>
      )}

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        <div className="border-b border-slate-100 px-4 py-3.5 dark:border-slate-800 sm:px-5">
          <div className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400">
              <Bot className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">محادثة المستشار</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">اسأل عن مصاريفك وخطة توفيرك</p>
            </div>
          </div>
        </div>

        <div className="max-h-[420px] min-h-[220px] space-y-4 overflow-y-auto p-4 sm:p-5" aria-live="polite">
          {messages.length === 0 && (
            <div className="flex min-h-[190px] flex-col items-center justify-center text-center">
              <Lightbulb className="mb-3 h-7 w-7 text-emerald-600 dark:text-emerald-400" />
              <p className="text-sm font-bold text-slate-800 dark:text-slate-100">اسأل المستشار عن مالك</p>
              <p className="mt-1 max-w-md text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                يعتمد الرد على المعاملات المسجلة لديك وميزانيتك ودخلك الحالي.
              </p>
            </div>
          )}

          {messages.map((message, index) => (
            <div
              key={`${message.role}-${index}`}
              className={`flex items-start gap-2 ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              {message.role === 'assistant' && (
                <div className="mt-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400">
                  <Bot className="h-4 w-4" />
                </div>
              )}
              <div
                className={`max-w-[82%] whitespace-pre-wrap rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                  message.role === 'user'
                    ? 'rounded-tl-md bg-emerald-600 text-white'
                    : 'rounded-tr-md bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-100'
                }`}
              >
                {message.content}
              </div>
              {message.role === 'user' && (
                <div className="mt-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-slate-200 text-slate-600 dark:bg-slate-700 dark:text-slate-200">
                  <User className="h-4 w-4" />
                </div>
              )}
            </div>
          ))}

          {isChatLoading && (
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-500 dark:text-slate-400">
              <Bot className="h-4 w-4 text-emerald-600" />
              <span>المستشار يفكّر ويحلّل معاملاتك...</span>
            </div>
          )}
        </div>

        {chatError && (
          <div className="mx-4 mb-3 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/50 dark:text-rose-300 sm:mx-5">
            {chatError}
          </div>
        )}

        {messages.length === 0 && (
          <div className="flex flex-wrap gap-2 px-4 pb-3 sm:px-5">
            {['كم صرفت على الطعام هذا الشهر؟', 'كيف أوفر 20% من دخلي؟', 'ما الفئة التي أنفق عليها الأكثر؟'].map(
              (suggestion) => (
                <button
                  key={suggestion}
                  type="button"
                  onClick={() => void sendQuestion(suggestion)}
                  disabled={isChatLoading || transactions.length === 0}
                  className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 transition-colors hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-700 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                >
                  {suggestion}
                </button>
              )
            )}
          </div>
        )}

        <form
          onSubmit={(event) => {
            event.preventDefault();
            void sendQuestion(question);
          }}
          className="flex items-center gap-2 border-t border-slate-100 p-3 dark:border-slate-800 sm:p-4"
        >
          <input
            value={question}
            onChange={(event) => {
              setQuestion(event.target.value);
              if (chatError) setChatError('');
            }}
            disabled={isChatLoading}
            placeholder="اسأل المستشار عن مصاريفك..."
            aria-label="سؤال للمستشار المالي"
            className="min-h-[46px] min-w-0 flex-1 rounded-xl border border-slate-200 bg-slate-50 px-4 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 focus:outline-none disabled:opacity-60 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
          />
          <button
            type="submit"
            disabled={isChatLoading || !question.trim()}
            aria-label="إرسال السؤال"
            className="flex h-[46px] w-[46px] shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white transition-colors hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isChatLoading ? (
              <RefreshCw className="h-5 w-5 animate-spin" />
            ) : (
              <Send className="h-5 w-5" />
            )}
          </button>
        </form>
      </section>
    </div>
  );
};
