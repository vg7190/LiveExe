'use client';

import { useState } from 'react';
import { CatalogStep } from '@/components/booking/CatalogStep';
import { StickyBottomBar } from '@/components/booking/StickyBottomBar';
import { formatDailyRate } from '@/lib/format';
import { clampQuantity, computeCatalogEstimate } from '@/lib/pricing';
import type { CatalogQuantities, PublicService } from '@/types/booking';

export interface BookingFunnelProps {
  initialServices: PublicService[];
  loadError: string | null;
  brandName: string;
}

export function BookingFunnel({
  initialServices,
  loadError,
  brandName,
}: BookingFunnelProps) {
  const [quantities, setQuantities] = useState<CatalogQuantities>({});
  const [previewNotice, setPreviewNotice] = useState(false);

  const handleQuantityChange = (serviceId: string, nextQty: number) => {
    const service = initialServices.find((item) => item.id === serviceId);
    const clamped = clampQuantity(nextQty, service?.max_qty);
    setQuantities((prev) => ({
      ...prev,
      [serviceId]: clamped,
    }));
  };

  const estimate = computeCatalogEstimate(initialServices, quantities);

  const handleContinue = () => {
    if (estimate.totalUnits > 0) {
      setPreviewNotice(true);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-2xl items-center justify-between gap-2 px-3 py-3">
          <h1 className="truncate text-base font-bold tracking-tight text-slate-900">
            {brandName}
          </h1>
          <span className="shrink-0 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600">
            Step 1 of 3 · Select Equipment
          </span>
        </div>
      </header>

      <main className="mx-auto max-w-2xl px-3 pt-4 pb-32">
        {previewNotice && estimate.totalUnits > 0 ? (
          <div
            role="status"
            className="mb-3 flex items-start justify-between gap-3 rounded-xl border border-blue-200 bg-blue-50 p-3 text-xs text-blue-950"
          >
            <div>
              <p className="font-semibold">
                Selection ready: {estimate.selectedItemCount}{' '}
                {estimate.selectedItemCount === 1 ? 'item' : 'items'} (
                {estimate.totalUnits}{' '}
                {estimate.totalUnits === 1 ? 'unit' : 'units'}) ·{' '}
                <span className="tabular-nums">
                  {formatDailyRate(estimate.dailyTotal)}
                </span>
              </p>
              <p className="mt-0.5 text-blue-800">
                Date Selection activates in Phase 2. You can continue adjusting
                equipment quantities below.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setPreviewNotice(false)}
              className="shrink-0 rounded-lg border border-blue-200 bg-white px-2.5 py-1 text-xs font-medium text-blue-900 hover:bg-blue-100"
            >
              Dismiss
            </button>
          </div>
        ) : null}

        <CatalogStep
          services={initialServices}
          quantities={quantities}
          onQuantityChange={handleQuantityChange}
          loadError={loadError}
        />
      </main>

      <StickyBottomBar estimate={estimate} onContinue={handleContinue} />
    </div>
  );
}
