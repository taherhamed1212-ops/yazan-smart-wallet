import React, { useState } from 'react';
import { Crown, Check, X, ShieldCheck } from 'lucide-react';
import { CURRENCIES } from '../constants';
import type { CurrencyCode } from '../types';

interface ProUpgradeModalProps {
  isOpen: boolean;
  currency: CurrencyCode;
  isPro: boolean;
  limitReachedReason?: boolean;
  onClose: () => void;
}

const PRO_FEATURES = [
  'استخدام غير محدود للمستشار الذكي والإدخال السريع بالذكاء الاصطناعي',
  'مزامنة سحابية مشفّرة تلقائياً عبر Android و iPhone والكمبيوتر',
  'تصدير تقارير شهرية وسنوية احترافية بصيغتي PDF و Excel',
  'إزالة تامة لجميع الإعلانات والمساحات الترويجية',
  'تحديد ميزانيات فرعية مخصصة لكل فئة إنفاق مع تنبيهات فورية',
];

export const ProUpgradeModal: React.FC<ProUpgradeModalProps> = ({
  isOpen,
  currency,
  isPro,
  limitReachedReason = false,
  onClose,
}) => {
  const [billing, setBilling] = useState<'monthly' | 'annual'>('annual');
  const [checkoutNotice, setCheckoutNotice] = useState('');

  if (!isOpen) return null;

  const priceTable: Record<CurrencyCode, { monthly: string; annual: string }> = {
    EGP: { monthly: '79', annual: '650' },
    SAR: { monthly: '19', annual: '169' },
    AED: { monthly: '19', annual: '169' },
    USD: { monthly: '4.99', annual: '44.99' },
  };

  const symbol = CURRENCIES[currency].symbol;
  const price = priceTable[currency][billing];

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/60 p-0 backdrop-blur-xs sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pro-modal-title"
    >
      <div className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-t-3xl border border-slate-200 bg-white p-6 shadow-2xl sm:rounded-2xl dark:border-slate-800 dark:bg-slate-900">
        <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-slate-200 sm:hidden dark:bg-slate-700" />

        {limitReachedReason && (
          <div className="mb-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs leading-relaxed font-semibold text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/50 dark:text-amber-200">
            استنفدت المحاولات المجانية الخمس لهذا الشهر. يمكنك مواصلة إضافة المعاملات يدوياً أو الترقية إلى Pro.
          </div>
        )}

        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-600 text-white">
              <Crown className="h-5 w-5" />
            </div>
            <div>
              <h2 id="pro-modal-title" className="text-lg font-bold text-slate-900 dark:text-white">
                الترقية للنسخة الاحترافية (Pro)
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                ذكاء اصطناعي بلا حدود وتجربة خالية من الإعلانات
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Billing Cycle Toggle inside Modal */}
        <div className="mt-5 flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-950">
          <div className="grid grid-cols-2 gap-1 rounded-lg bg-slate-200/70 p-1 dark:bg-slate-800">
            <button
              type="button"
              onClick={() => setBilling('monthly')}
              className={`min-h-[36px] rounded-md px-3 text-xs font-bold transition-colors ${
                billing === 'monthly'
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-white'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              شهري
            </button>
            <button
              type="button"
              onClick={() => setBilling('annual')}
              className={`min-h-[36px] rounded-md px-3 text-xs font-bold transition-colors ${
                billing === 'annual'
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-white'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              سنوي (وفر 25%)
            </button>
          </div>

          <div className="text-left">
            <span className="font-num text-2xl font-bold text-slate-900 tabular-nums dark:text-white">
              {price} {symbol}
            </span>
            <span className="block text-[11px] text-slate-500 dark:text-slate-400">
              {billing === 'annual' ? 'تُدفع سنوياً' : 'تُدفع شهرياً'}
            </span>
          </div>
        </div>

        {/* Benefits List */}
        <ul className="mt-5 space-y-3">
          {PRO_FEATURES.map((feat) => (
            <li key={feat} className="flex items-start gap-2.5 text-sm text-slate-700 dark:text-slate-200">
              <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-400">
                <Check className="h-3.5 w-3.5" />
              </span>
              <span>{feat}</span>
            </li>
          ))}
        </ul>

        <div className="mt-6 space-y-3">
          {isPro ? (
            <div className="flex items-center justify-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-bold text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/60 dark:text-emerald-300">
              <ShieldCheck className="h-5 w-5" />
              <span>اشتراك Pro مفعّل على حسابك</span>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => {
                const checkoutUrl = import.meta.env.VITE_PRO_UPGRADE_URL;
                if (checkoutUrl) {
                  window.location.assign(checkoutUrl);
                } else {
                  setCheckoutNotice('بوابة الدفع غير مهيأة بعد. أضف VITE_PRO_UPGRADE_URL بعد ربط مزود الدفع.');
                }
              }}
              className="w-full min-h-[48px] rounded-xl bg-emerald-600 px-5 py-3 text-sm font-bold text-white transition-colors hover:bg-emerald-700"
            >
              الترقية إلى Pro
            </button>
          )}

          {checkoutNotice && (
            <p role="status" className="rounded-xl bg-amber-50 px-3 py-2 text-center text-xs text-amber-900 dark:bg-amber-950/50 dark:text-amber-200">
              {checkoutNotice}
            </p>
          )}
          <p className="text-center text-xs text-slate-500 dark:text-slate-400">
            يتطلب تفعيل الاشتراك إعداد رابط دفع موثوق وتحديث باقة المستخدم عبر خادم آمن.
          </p>
        </div>
      </div>
    </div>
  );
};
