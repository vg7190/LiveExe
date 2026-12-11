'use client';

import { ChevronRight } from 'lucide-react';
import { formatDailyRate } from '@/lib/format';
import type { CatalogEstimate } from '@/types/booking';

export interface StickyBottomBarProps {
  estimate: CatalogEstimate;
  onContinue: () => void;
  ctaLabel?: string;
}

export function StickyBottomBar({
  estimate,
  onContinue,
  ctaLabel = 'Select Dates',
}: StickyBottomBarProps) {
  const hasSelection = estimate.totalUnits > 0;
  const itemLabel = estimate.selectedItemCount === 1 ? 'item' : 'items';
  const unitLabel = estimate.totalUnits === 1 ? 'unit' : 'units';

  return (
    <div className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white/95 backdrop-blur px-3 pt-2.5 pb-safe shadow-[0_-4px_16px_rgba(15,23,42,0.06)]">
      <div className="mx-auto flex max-w-2xl items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate text-xs font-medium text-slate-600">
            {hasSelection
              ? `${estimate.selectedItemCount} ${itemLabel} · ${estimate.totalUnits} ${unitLabel}`
              : 'Select items to begin'}
          </p>
          <div className="flex flex-wrap items-baseline gap-x-1.5">
            <span className="text-xs font-medium text-slate-500">
              Estimated total
            </span>
            <span className="text-base font-bold text-slate-900 tabular-nums">
              {formatDailyRate(estimate.dailyTotal)}
            </span>
          </div>
          <p className="text-[11px] leading-tight text-slate-500">
            Final price confirmed on call
          </p>
        </div>

        <button
          type="button"
          onClick={onContinue}
          disabled={!hasSelection}
          className="inline-flex min-h-11 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-blue-700 active:bg-blue-800 disabled:cursor-not-allowed disabled:bg-slate-300 disabled:text-slate-500"
        >
          <span>{ctaLabel}</span>
          <ChevronRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
