import React, { useEffect, useRef, useState } from 'react';
import { Mic, MicOff, ArrowLeft, Loader2, CheckCircle2, RotateCcw, Camera } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import type { CurrencyCode, ExpenseCategory, TransactionType } from '../types';
import { formatAmount, getTodayISO } from '../utils/format';

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  0: SpeechRecognitionAlternativeLike;
  isFinal: boolean;
}

interface SpeechRecognitionEventLike extends Event {
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionLike extends EventTarget {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: Event & { error?: string }) => void) | null;
  onend: (() => void) | null;
}

interface MagicQuickAddBarProps {
  currency: CurrencyCode;
  isPro: boolean;
  remainingAIRequests: number;
  dailyLimit: number;
  onQuotaBlocked: () => void;
  onAIConsumed: () => void;
  onQuickAdd: (data: {
    type: TransactionType;
    amount: number;
    category: ExpenseCategory;
    note: string;
    date: string;
  }) => string;
  onUndoTransaction: (id: string) => void;
}

const EXAMPLE_PHRASES = ['غداء 150', 'مواصلات 35', 'فاتورة نت 220'];

export const MagicQuickAddBar: React.FC<MagicQuickAddBarProps> = ({
  currency,
  isPro,
  remainingAIRequests,
  dailyLimit,
  onQuotaBlocked,
  onAIConsumed,
  onQuickAdd,
  onUndoTransaction,
}) => {
  const isOnline = useOnlineStatus();
  const [text, setText] = useState('');
  const [isParsing, setIsParsing] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [lastAdded, setLastAdded] = useState<{
    id: string;
    type: TransactionType;
    amount: number;
    category: ExpenseCategory;
    note: string;
  } | null>(null);

  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const imageInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    return () => {
      recognitionRef.current?.stop();
    };
  }, []);

  useEffect(() => {
    if (!lastAdded) return;
    const timer = setTimeout(() => setLastAdded(null), 5000);
    return () => clearTimeout(timer);
  }, [lastAdded]);

  const submitPhrase = async (phraseToParse: string) => {
    const cleaned = phraseToParse.trim();
    if (!cleaned || isParsing) return;

    if (!isPro && remainingAIRequests <= 0) {
      onQuotaBlocked();
      return;
    }

    if (!isOnline) {
      setErrorMsg('الإدخال السريع الذكي يتطلب اتصالاً بالإنترنت. يمكنك استخدام زر "+ إضافة معاملة" في وضع عدم الاتصال.');
      return;
    }

    setIsParsing(true);
    setErrorMsg('');

    try {
      const res = await fetch('/api/gemini', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'quick-parse', text: cleaned }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || 'تعذر فهم العبارة. حاول كتابة الوصف والمبلغ بوضوح.');
      }

      const newId = onQuickAdd({
        type: data.type === 'income' ? 'income' : 'expense',
        amount: Number(data.amount),
        category: data.category as ExpenseCategory,
        note: data.note,
        date: getTodayISO(),
      });

      onAIConsumed();
      setLastAdded({
        id: newId,
        type: data.type === 'income' ? 'income' : 'expense',
        amount: Number(data.amount),
        category: data.category as ExpenseCategory,
        note: data.note,
      });
      setText('');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'حدث خطأ غير متوقع.';
      setErrorMsg(msg);
    } finally {
      setIsParsing(false);
    }
  };

  const compressReceiptImage = (file: File): Promise<{ data: string; mimeType: string }> =>
    new Promise((resolve, reject) => {
      if (!file.type.startsWith('image/')) {
        reject(new Error('يرجى اختيار صورة صالحة للفاتورة أو الإيصال.'));
        return;
      }

      const reader = new FileReader();
      reader.onerror = () => reject(new Error('تعذر قراءة الصورة المحددة.'));
      reader.onload = () => {
        const image = new Image();
        image.onerror = () => reject(new Error('تعذر فتح ملف الصورة.'));
        image.onload = () => {
          const maxSize = 1600;
          const scale = Math.min(1, maxSize / Math.max(image.naturalWidth, image.naturalHeight));
          const canvas = document.createElement('canvas');
          canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
          canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
          const context = canvas.getContext('2d');
          if (!context) {
            reject(new Error('تعذر معالجة الصورة على هذا الجهاز.'));
            return;
          }
          context.drawImage(image, 0, 0, canvas.width, canvas.height);
          const mimeType = file.type === 'image/png' ? 'image/png' : 'image/jpeg';
          const dataUrl = canvas.toDataURL(mimeType, 0.82);
          resolve({ data: dataUrl.split(',')[1] ?? '', mimeType });
        };
        image.src = String(reader.result);
      };
      reader.readAsDataURL(file);
    });

  const handleReceiptImage = async (file: File | undefined) => {
    if (!file || isParsing) return;

    if (!isPro && remainingAIRequests <= 0) {
      onQuotaBlocked();
      return;
    }
    if (!isOnline) {
      setErrorMsg('قراءة الفاتورة تتطلب اتصالاً بالإنترنت.');
      return;
    }

    setIsParsing(true);
    setErrorMsg('');

    try {
      const image = await compressReceiptImage(file);
      if (!image.data) throw new Error('تعذر تجهيز الصورة للتحليل.');

      const res = await fetch('/api/gemini', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'quick-parse',
          image: image.data,
          mimeType: image.mimeType,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || 'تعذر قراءة الفاتورة أو الإيصال.');
      }

      const amount = Number(data.amount);
      if (!Number.isFinite(amount) || amount <= 0) {
        throw new Error('لم يتمكن الذكاء الاصطناعي من تحديد المبلغ في الصورة.');
      }

      const newId = onQuickAdd({
        type: data.type === 'income' ? 'income' : 'expense',
        amount,
        category: data.category as ExpenseCategory,
        note: data.note,
        date: getTodayISO(),
      });

      onAIConsumed();
      setLastAdded({
        id: newId,
        type: data.type === 'income' ? 'income' : 'expense',
        amount,
        category: data.category as ExpenseCategory,
        note: data.note,
      });
      setText('');
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'تعذر تحليل الصورة.');
    } finally {
      setIsParsing(false);
      if (imageInputRef.current) imageInputRef.current.value = '';
    }
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void submitPhrase(text);
  };

  const handleToggleVoice = () => {
    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
      return;
    }

    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;

    if (!SpeechRec) {
      setErrorMsg('متصفحك لا يدعم الإملاء الصوتي المباشر. يمكنك كتابة العبارة مباشرة مثل: غداء 150.');
      return;
    }

    setErrorMsg('');
    const recognition = new SpeechRec();
    recognition.lang = 'ar-SA';
    recognition.interimResults = true;
    recognition.maxAlternatives = 1;

    let finalTranscript = '';

    recognition.onresult = (event) => {
      let current = '';
      for (let i = 0; i < event.results.length; i++) {
        const result = event.results[i];
        current += result[0]?.transcript ?? '';
        if (result.isFinal) {
          finalTranscript = current.trim();
        }
      }
      setText(current.trim());
    };

    recognition.onerror = (event) => {
      setIsListening(false);
      if (event.error === 'not-allowed') {
        setErrorMsg('يرجى السماح بالوصول إلى الميكروفون لاستخدام الإدخال الصوتي.');
      } else if (event.error !== 'aborted') {
        setErrorMsg('تعذر التقاط الصوت بوضوح. حاول التحدث مجدداً أو اكتب العبارة.');
      }
    };

    recognition.onend = () => {
      setIsListening(false);
      if (finalTranscript) {
        void submitPhrase(finalTranscript);
      }
    };

    recognitionRef.current = recognition;
    setIsListening(true);
    recognition.start();
  };

  return (
    <section
      aria-label="الإدخال السريع الذكي"
      className="rounded-2xl border border-slate-200 bg-white p-3.5 sm:p-4 dark:border-slate-800 dark:bg-slate-900"
    >
      <form onSubmit={handleFormSubmit} className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
        <div className="relative flex flex-1 items-center">
          <input
            type="text"
            value={text}
            onChange={(e) => {
              setText(e.target.value);
              if (errorMsg) setErrorMsg('');
            }}
            disabled={isParsing}
            placeholder='أضف بسرعة: "غداء 150" أو "مواصلات 35" أو "راتب 5000"...'
            aria-label="الإدخال السريع الذكي"
            className="min-h-[46px] w-full rounded-xl border border-slate-200 bg-slate-50/70 pr-4 pl-12 text-sm font-medium text-slate-900 placeholder:text-slate-400 transition-colors focus:border-emerald-600 focus:bg-white focus:outline-none disabled:opacity-60 dark:border-slate-800 dark:bg-slate-950 dark:text-white dark:placeholder:text-slate-500 dark:focus:border-emerald-500 dark:focus:bg-slate-900"
          />

          <input
            ref={imageInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            aria-label="رفع أو تصوير فاتورة"
            onChange={(event) => {
              void handleReceiptImage(event.target.files?.[0]);
            }}
          />

          <button
            type="button"
            onClick={handleToggleVoice}
            disabled={isParsing}
            aria-label={isListening ? 'إيقاف التسجيل الصوتي' : 'إدخال صوتي'}
            title={isListening ? 'إيقاف الاستماع' : 'إملاء بالصوت'}
            className={`absolute left-1.5 flex h-9 w-9 items-center justify-center rounded-lg transition-colors ${
              isListening
                ? 'bg-rose-600 text-white'
                : 'text-slate-500 hover:bg-slate-200/70 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200'
            }`}
          >
            {isListening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
          </button>

          <button
            type="button"
            onClick={() => imageInputRef.current?.click()}
            disabled={isParsing}
            aria-label="تصوير فاتورة أو رفع صورة إيصال"
            title="تصوير فاتورة أو رفع إيصال"
            className="absolute left-11 flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-200/70 hover:text-emerald-700 disabled:cursor-not-allowed disabled:opacity-50 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-emerald-300"
          >
            {isParsing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Camera className="h-4 w-4" />}
          </button>
        </div>

        <button
          type="submit"
          disabled={isParsing || !text.trim()}
          className="inline-flex min-h-[46px] shrink-0 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 text-sm font-bold text-white transition-colors hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap"
        >
          {isParsing ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>جاري الفهم...</span>
            </>
          ) : (
            <>
              <span>إضافة فورية</span>
              <ArrowLeft className="h-4 w-4" />
            </>
          )}
        </button>
      </form>

      {/* Quick one-tap starter phrases + Listening state */}
      <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
        <div className="flex flex-wrap items-center gap-1.5">
          <span>أمثلة سريعة:</span>
          {EXAMPLE_PHRASES.map((phrase) => (
            <button
              key={phrase}
              type="button"
              onClick={() => setText(phrase)}
              className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700 transition-colors hover:bg-emerald-50 hover:text-emerald-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-emerald-950/60 dark:hover:text-emerald-300"
            >
              {phrase}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          {isListening && (
            <span className="font-semibold text-rose-600 dark:text-rose-400">
              جاري الاستماع... تكلّم الآن
            </span>
          )}
          <span className="font-num tabular-nums">
            {isPro
              ? 'الذكاء الاصطناعي: غير محدود'
              : `المتبقي اليوم: ${remainingAIRequests} من ${dailyLimit}`}
          </span>
        </div>
      </div>

      {/* Inline Feedback / Confirmation */}
      <AnimatePresence mode="wait">
        {errorMsg && (
          <motion.p
            key="quick-error"
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.16 }}
            className="mt-2.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-semibold text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/50 dark:text-rose-300"
          >
            {errorMsg}
          </motion.p>
        )}

        {lastAdded && !errorMsg && (
          <motion.div
            key={lastAdded.id}
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.18 }}
            className="mt-2.5 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50/80 px-3.5 py-2 text-xs text-emerald-900 dark:border-emerald-900/60 dark:bg-emerald-950/50 dark:text-emerald-200"
          >
            <div className="flex items-center gap-2 font-semibold">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
              <span>
                تمت الإضافة: {lastAdded.note} ·{' '}
                <strong className="font-num tabular-nums">
                  {formatAmount(lastAdded.amount, currency)}
                </strong>{' '}
                · {lastAdded.type === 'income' ? 'دخل' : lastAdded.category}
              </span>
            </div>
            <button
              type="button"
              onClick={() => {
                onUndoTransaction(lastAdded.id);
                setLastAdded(null);
              }}
              className="inline-flex items-center gap-1 font-bold text-emerald-700 hover:underline dark:text-emerald-300"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>تراجع</span>
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
};
