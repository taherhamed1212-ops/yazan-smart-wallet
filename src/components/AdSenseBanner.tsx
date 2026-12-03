import React from 'react';
import { Crown } from 'lucide-react';

interface AdSenseBannerProps {
  placement: 'sidebar' | 'bottom';
  isProHidden?: boolean;
  onUpgradeClick: () => void;
}

export const AdSenseBanner: React.FC<AdSenseBannerProps> = ({
  placement,
  isProHidden = false,
  onUpgradeClick,
}) => {
  if (isProHidden) return null;

  if (placement === 'sidebar') {
    return (
      <aside
        aria-label="مساحة إعلانية"
        className="rounded-xl border border-dashed border-slate-300 bg-slate-50/70 p-3 text-center dark:border-slate-700 dark:bg-slate-900/60"
      >
        <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
          مساحة إعلانية · Google AdSense
        </p>
        <div
          className="mt-2 flex h-24 items-center justify-center rounded-lg bg-slate-100 text-xs text-slate-400 dark:bg-slate-800/80 dark:text-slate-500"
          data-ad-slot="sidebar-responsive"
        >
          <span>إعلان متجاوب (250×100)</span>
        </div>
        <button
          type="button"
          onClick={onUpgradeClick}
          className="mt-2 inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 hover:underline dark:text-emerald-400"
        >
          <Crown className="h-3 w-3" />
          <span>أزل الإعلانات بالترقية</span>
        </button>
      </aside>
    );
  }

  return (
    <aside
      aria-label="مساحة إعلانية"
      className="rounded-2xl border border-dashed border-slate-300 bg-white/80 px-4 py-3 dark:border-slate-800 dark:bg-slate-900/70"
    >
      <div className="flex flex-col items-center justify-between gap-2 sm:flex-row">
        <div className="flex items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
          <span className="font-semibold">مساحة إعلانية · Google AdSense</span>
          <span aria-hidden="true">·</span>
          <span data-ad-slot="bottom-banner">بانر متجاوب (728×90 / 320×50)</span>
        </div>
        <button
          type="button"
          onClick={onUpgradeClick}
          className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg px-2.5 text-xs font-bold text-emerald-700 transition-colors hover:bg-emerald-50 dark:text-emerald-400 dark:hover:bg-emerald-950/50 whitespace-nowrap shrink-0"
        >
          <Crown className="h-3.5 w-3.5" />
          <span>ترقية لإزالة الإعلانات</span>
        </button>
      </div>
    </aside>
  );
};
