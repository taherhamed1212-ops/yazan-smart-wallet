import React, { useState } from 'react';
import { X, Download, Share2, Copy, Check, Wallet } from 'lucide-react';

export type SharePayload =
  | {
      kind: 'streak';
      streakDays: number;
      subtitle: string;
    }
  | {
      kind: 'goal';
      title: string;
      emoji: string;
      percentage: number;
      currentFormatted: string;
      targetFormatted: string;
    };

interface ShareAchievementModalProps {
  payload: SharePayload | null;
  onClose: () => void;
}

export const ShareAchievementModal: React.FC<ShareAchievementModalProps> = ({
  payload,
  onClose,
}) => {
  const [copied, setCopied] = useState(false);

  if (!payload) return null;

  const dayWord =
    payload.kind === 'streak'
      ? payload.streakDays === 1
        ? 'يوم'
        : payload.streakDays === 2
          ? 'يومان'
          : payload.streakDays <= 10
            ? 'أيام'
            : 'يوماً'
      : '';

  const headline =
    payload.kind === 'streak'
      ? `${payload.streakDays} ${dayWord} من الالتزام المالي`
      : `${payload.emoji} ${payload.title}`;

  const metricText =
    payload.kind === 'streak'
      ? `سلسلة تتبع متواصلة عبر تطبيق يَزَن - مساعدك المالي الذكي`
      : payload.percentage >= 100
        ? `تم تحقيق الهدف بنسبة 100% (${payload.targetFormatted})`
        : `تقدم الادخار: ${payload.percentage}% (${payload.currentFormatted} من ${payload.targetFormatted})`;

  const shareText =
    payload.kind === 'streak'
      ? `🔥 أنجزت ${payload.streakDays} ${dayWord} من الالتزام بتسجيل مصاريفي يومياً على تطبيق «يَزَن - مساعدك المالي الذكي» (Yazan AI)!`
      : `🎯 ${payload.percentage >= 100 ? 'حققت هدف الادخار' : 'أقترب من تحقيق هدفي'} «${payload.title}» (${payload.percentage}%) على تطبيق «يَزَن - مساعدك المالي الذكي» (Yazan AI)!`;

  const renderCardCanvas = (): HTMLCanvasElement => {
    const canvas = document.createElement('canvas');
    canvas.width = 1080;
    canvas.height = 640;
    const ctx = canvas.getContext('2d');
    if (!ctx) return canvas;

    // Background gradient (emerald to deep slate)
    const grad = ctx.createLinearGradient(0, 0, 1080, 640);
    grad.addColorStop(0, '#065f46');
    grad.addColorStop(0.55, '#0f172a');
    grad.addColorStop(1, '#020617');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1080, 640);

    // Subtle geometric circle accent
    ctx.fillStyle = 'rgba(16, 185, 129, 0.12)';
    ctx.beginPath();
    ctx.arc(160, 120, 220, 0, Math.PI * 2);
    ctx.fill();

    // Inner card frame
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.15)';
    ctx.lineWidth = 2;
    ctx.strokeRect(48, 48, 984, 544);

    // Direction RTL
    ctx.direction = 'rtl';
    ctx.textAlign = 'right';

    // App Brand Name
    ctx.fillStyle = '#34d399';
    ctx.font = 'bold 34px Cairo, system-ui, sans-serif';
    ctx.fillText('يَزَن - مساعدك المالي الذكي', 960, 125);

    // Badge kicker
    ctx.fillStyle = '#cbd5e1';
    ctx.font = '600 26px Cairo, system-ui, sans-serif';
    ctx.fillText(
      payload.kind === 'streak' ? 'إنجاز الالتزام اليومي' : 'إنجاز هدف ادخار',
      960,
      180
    );

    // Main Headline
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 58px Cairo, system-ui, sans-serif';
    ctx.fillText(headline, 960, 315);

    // Sub-metric
    ctx.fillStyle = '#a7f3d0';
    ctx.font = '600 32px Cairo, system-ui, sans-serif';
    ctx.fillText(metricText, 960, 395);

    // Progress bar for goal
    if (payload.kind === 'goal') {
      const barX = 120;
      const barY = 445;
      const barW = 840;
      const barH = 22;
      ctx.fillStyle = 'rgba(255,255,255,0.14)';
      ctx.fillRect(barX, barY, barW, barH);
      const fillW = Math.max(20, (Math.min(100, payload.percentage) / 100) * barW);
      ctx.fillStyle = '#10b981';
      ctx.fillRect(barX + (barW - fillW), barY, fillW, barH);
    }

    // Footer tagline
    ctx.fillStyle = '#94a3b8';
    ctx.font = '500 24px Cairo, system-ui, sans-serif';
    ctx.fillText('Yazan AI · يَزَن - مساعدك المالي الذكي', 960, 540);

    return canvas;
  };

  const handleDownloadPNG = () => {
    const canvas = renderCardCanvas();
    const url = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    a.download = 'انجاز-يَزَن.png';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const handleNativeShare = async () => {
    try {
      if (navigator.share) {
        const canvas = renderCardCanvas();
        const blob = await new Promise<Blob | null>((resolve) =>
          canvas.toBlob((b) => resolve(b), 'image/png')
        );
        if (blob && navigator.canShare) {
          const file = new File([blob], 'yazan-achievement.png', { type: 'image/png' });
          if (navigator.canShare({ files: [file] })) {
            await navigator.share({
              title: 'يَزَن - مساعدك المالي الذكي',
              text: shareText,
              files: [file],
            });
            return;
          }
        }
        await navigator.share({
          title: 'يَزَن - مساعدك المالي الذكي',
          text: shareText,
        });
        return;
      }
    } catch {
      // Fallback to clipboard copy if share cancelled or unsupported
    }
    await handleCopyText();
  };

  const handleCopyText = async () => {
    try {
      await navigator.clipboard.writeText(shareText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/60 p-0 backdrop-blur-xs sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="share-modal-title"
    >
      <div className="w-full max-w-lg rounded-t-3xl border border-slate-200 bg-white p-5 shadow-2xl sm:rounded-2xl sm:p-6 dark:border-slate-800 dark:bg-slate-900">
        <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-slate-200 sm:hidden dark:bg-slate-700" />

        <div className="mb-4 flex items-center justify-between">
          <h2 id="share-modal-title" className="text-lg font-bold text-slate-900 dark:text-white">
            شارك إنجازك
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Shareable Visual Preview Card */}
        <div className="overflow-hidden rounded-2xl border border-emerald-800/40 bg-gradient-to-bl from-emerald-800 via-slate-900 to-slate-950 p-6 text-white">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500/20 text-emerald-300">
                <Wallet className="h-4 w-4" />
              </div>
              <span className="py-0.5 text-sm font-bold leading-normal text-emerald-300">
                يَزَن - مساعدك المالي الذكي
              </span>
            </div>
            <span className="text-xs font-medium text-slate-300">
              {payload.kind === 'streak' ? 'إنجاز الالتزام اليومي' : 'هدف ادخار'}
            </span>
          </div>

          <div className="mt-6">
            <p className="text-2xl font-bold leading-snug text-white sm:text-3xl">{headline}</p>
            <p className="mt-2 text-sm font-medium text-emerald-200">{metricText}</p>

            {payload.kind === 'goal' && (
              <div className="mt-4 h-2.5 w-full overflow-hidden rounded-full bg-white/15">
                <div
                  className="h-full rounded-full bg-emerald-400"
                  style={{ width: `${Math.min(100, payload.percentage)}%` }}
                />
              </div>
            )}
          </div>

          <p className="mt-6 border-t border-white/10 pt-3 text-xs text-slate-400">
            تتبّع مصاريفك بذكاء وحقّق أهدافك المالية
          </p>
        </div>

        {/* Action Buttons */}
        <div className="mt-5 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
          <button
            type="button"
            onClick={handleNativeShare}
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 text-xs font-bold text-white transition-colors hover:bg-emerald-700"
          >
            <Share2 className="h-4 w-4" />
            <span>مشاركة الآن</span>
          </button>

          <button
            type="button"
            onClick={handleDownloadPNG}
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-xs font-bold text-slate-800 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
          >
            <Download className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
            <span>حفظ كصورة</span>
          </button>

          <button
            type="button"
            onClick={handleCopyText}
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-xs font-bold text-slate-800 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
          >
            {copied ? (
              <>
                <Check className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                <span>تم النسخ</span>
              </>
            ) : (
              <>
                <Copy className="h-4 w-4 text-slate-500" />
                <span>نسخ النص</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
