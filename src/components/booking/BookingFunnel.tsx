'use client';

import { useEffect, useRef, useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { CatalogStep } from '@/components/booking/CatalogStep';
import { DateStep } from '@/components/booking/DateStep';
import { StickyBottomBar } from '@/components/booking/StickyBottomBar';
import {
  buildPresetRange,
  getMaxAdvanceDateIst,
  getTodayIst,
  parseYmdToUtcMs,
  validateDateRange,
} from '@/lib/dates';
import { clampQuantity, computeCatalogEstimate } from '@/lib/pricing';
import type {
  BookingDraft,
  CatalogQuantities,
  DatePresetId,
  PublicService,
} from '@/types/booking';

export const DRAFT_STORAGE_KEY = 'rental_booking_draft_v1';

export interface BookingFunnelProps {
  initialServices: PublicService[];
  loadError: string | null;
  brandName: string;
}

function sanitizeQuantities(
  services: PublicService[],
  raw: unknown,
): CatalogQuantities {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) {
    return {};
  }

  const rawRecord = raw as Record<string, unknown>;
  const next: CatalogQuantities = {};

  for (const service of services) {
    const value = rawRecord[service.id];
    if (typeof value === 'number' || typeof value === 'string') {
      const clamped = clampQuantity(Number(value), service.max_qty);
      if (clamped > 0) {
        next[service.id] = clamped;
      }
    }
  }

  return next;
}

export function BookingFunnel({
  initialServices,
  loadError,
  brandName,
}: BookingFunnelProps) {
  const [step, setStep] = useState<'catalog' | 'dates'>('catalog');
  const [quantities, setQuantities] = useState<CatalogQuantities>({});
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [phone, setPhone] = useState('');
  const [previewNotice, setPreviewNotice] = useState(false);
  const [hasHydrated, setHasHydrated] = useState(false);

  const hasSelectionRef = useRef(false);
  const estimate = computeCatalogEstimate(initialServices, quantities);

  useEffect(() => {
    hasSelectionRef.current = estimate.totalUnits > 0;
  }, [estimate.totalUnits]);

  useEffect(() => {
    const mountTodayIst = getTodayIst();
    try {
      const raw = window.sessionStorage.getItem(DRAFT_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<BookingDraft>;
        if (parsed && parsed.version === 1) {
          const sanitizedQty = sanitizeQuantities(
            initialServices,
            parsed.quantities,
          );
          const hasUnits = Object.values(sanitizedQty).some((qty) => qty > 0);
          hasSelectionRef.current = hasUnits;
          // eslint-disable-next-line react-hooks/set-state-in-effect -- Post-mount sessionStorage hydration must run after SSR hydration to avoid mismatch
          setQuantities(sanitizedQty);

          if (typeof parsed.phone === 'string') {
            setPhone(parsed.phone);
          }

          const storedStart =
            typeof parsed.startDate === 'string' ? parsed.startDate : '';
          const storedEnd =
            typeof parsed.endDate === 'string' ? parsed.endDate : '';
          const dateCheck = validateDateRange(
            storedStart,
            storedEnd,
            mountTodayIst,
          );

          if (dateCheck.valid) {
            setStartDate(storedStart);
            setEndDate(storedEnd);
          }

          if (parsed.step === 'dates' && hasUnits) {
            setStep('dates');
            if (!dateCheck.valid) {
              const defaultRange = buildPresetRange('today', mountTodayIst);
              setStartDate(defaultRange.startDate);
              setEndDate(defaultRange.endDate);
            }
          }
        }
      }
    } catch {
      // Ignore storage quota or malformed JSON errors gracefully
    } finally {
      setHasHydrated(true);
    }

    const handlePopState = (event: PopStateEvent) => {
      const target = (event.state as { bookingStep?: unknown } | null)
        ?.bookingStep;
      setPreviewNotice(false);
      if (target === 'dates' && hasSelectionRef.current) {
        setStep('dates');
      } else {
        setStep('catalog');
      }
    };

    window.addEventListener('popstate', handlePopState);
    return () => {
      window.removeEventListener('popstate', handlePopState);
    };
  }, [initialServices]);

  useEffect(() => {
    if (!hasHydrated) {
      return;
    }

    const draft: BookingDraft = {
      version: 1,
      step,
      quantities,
      startDate,
      endDate,
      phone,
    };

    try {
      window.sessionStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(draft));
    } catch {
      // Ignore storage write failures (e.g. private browsing quota)
    }
  }, [hasHydrated, step, quantities, startDate, endDate, phone]);

  const todayIst = getTodayIst();
  const maxDateIst = getMaxAdvanceDateIst(todayIst);
  const dateValidation = validateDateRange(startDate, endDate, todayIst);

  const handleQuantityChange = (serviceId: string, nextQty: number) => {
    const service = initialServices.find((item) => item.id === serviceId);
    const clamped = clampQuantity(nextQty, service?.max_qty);
    setQuantities((prev) => ({
      ...prev,
      [serviceId]: clamped,
    }));
  };

  const handleStartDateChange = (nextStart: string) => {
    setPreviewNotice(false);
    setStartDate(nextStart);
    if (
      parseYmdToUtcMs(nextStart) !== null &&
      nextStart >= todayIst &&
      nextStart <= maxDateIst &&
      endDate !== '' &&
      nextStart > endDate
    ) {
      setEndDate(nextStart);
    }
  };

  const handleEndDateChange = (nextEnd: string) => {
    setPreviewNotice(false);
    setEndDate(nextEnd);
  };

  const handlePresetSelect = (preset: DatePresetId) => {
    setPreviewNotice(false);
    const range = buildPresetRange(preset, todayIst);
    setStartDate(range.startDate);
    setEndDate(range.endDate);
  };

  const handleBackToCatalog = () => {
    setPreviewNotice(false);
    if (window.history.state?.bookingStep === 'dates') {
      window.history.back();
      return;
    }
    window.history.replaceState({ bookingStep: 'catalog' }, '');
    setStep('catalog');
  };

  const handleContinue = () => {
    if (step === 'catalog') {
      if (estimate.totalUnits <= 0) {
        return;
      }
      if (startDate === '' && endDate === '') {
        const defaultRange = buildPresetRange('today', todayIst);
        setStartDate(defaultRange.startDate);
        setEndDate(defaultRange.endDate);
      }
      setPreviewNotice(false);
      if (window.history.state?.bookingStep !== 'dates') {
        window.history.pushState({ bookingStep: 'dates' }, '');
      }
      setStep('dates');
      return;
    }

    if (step === 'dates' && dateValidation.valid) {
      setPreviewNotice(true);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-2xl items-center justify-between gap-2 px-3 py-3">
          {step === 'dates' ? (
            <button
              type="button"
              onClick={handleBackToCatalog}
              aria-label="Back to equipment selection"
              className="inline-flex min-h-11 items-center gap-1 rounded-lg px-3 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-100 active:bg-slate-200"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              <span>Back</span>
            </button>
          ) : (
            <h1 className="truncate text-base font-bold tracking-tight text-slate-900">
              {brandName}
            </h1>
          )}
          <span
            className={`shrink-0 rounded-full bg-slate-100 py-1 text-xs text-slate-600 ${
              step === 'dates' ? 'px-3 font-normal' : 'px-2.5 font-medium'
            }`}
          >
            {step === 'dates'
              ? 'Step 2 of 3 · Select Dates'
              : 'Step 1 of 3 · Select Equipment'}
          </span>
        </div>
      </header>

      <main className="mx-auto max-w-2xl px-3 pt-4 pb-32">
        {previewNotice && step === 'dates' ? (
          <div
            role="status"
            className="mb-4 flex items-center justify-between gap-3 rounded-xl border border-blue-200 bg-blue-50 p-3 text-sm text-blue-950"
          >
            <p className="font-normal">
              Contact step activates in Phase 3. Your selected dates and
              equipment are saved.
            </p>
            <button
              type="button"
              onClick={() => setPreviewNotice(false)}
              className="min-h-11 shrink-0 rounded-lg border border-blue-200 bg-white px-3 text-sm font-semibold text-blue-900 hover:bg-blue-100"
            >
              Dismiss
            </button>
          </div>
        ) : null}

        {step === 'dates' ? (
          <DateStep
            estimate={estimate}
            startDate={startDate}
            endDate={endDate}
            todayIst={todayIst}
            maxDateIst={maxDateIst}
            validation={dateValidation}
            onPresetSelect={handlePresetSelect}
            onStartDateChange={handleStartDateChange}
            onEndDateChange={handleEndDateChange}
            onBack={handleBackToCatalog}
          />
        ) : (
          <CatalogStep
            services={initialServices}
            quantities={quantities}
            onQuantityChange={handleQuantityChange}
            loadError={loadError}
          />
        )}
      </main>

      <StickyBottomBar
        estimate={estimate}
        onContinue={handleContinue}
        ctaLabel={step === 'dates' ? 'Continue to Contact' : 'Select Dates'}
        days={
          step === 'dates'
            ? dateValidation.valid
              ? dateValidation.days
              : null
            : undefined
        }
        isCtaDisabled={step === 'dates' ? !dateValidation.valid : false}
      />
    </div>
  );
}
