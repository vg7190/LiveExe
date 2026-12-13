# Phase 2: IST Date Selection & Step Navigation - Pattern Map

**Mapped:** 2026-12-13
**Files analyzed:** 13
**Analogs found:** 13 / 13

## File Classification

| New/Modified File | Role | Data Flow | Closest Analog | Match Quality |
|-------------------|------|-----------|----------------|---------------|
| `src/types/booking.ts` | model / type-contract | transform | `src/types/booking.ts` (extend existing) | exact |
| `src/lib/dates.ts` | utility | transform | `src/lib/format.ts` & `src/lib/pricing.ts` | role-match |
| `src/lib/pricing.ts` | utility | transform | `src/lib/pricing.ts` (extend existing) | exact |
| `src/app/globals.css` | config / stylesheet | static CSS | `src/app/globals.css` (extend existing) | exact |
| `src/components/booking/DateStep.tsx` | component | event-driven | `src/components/booking/CatalogStep.tsx` & `src/components/booking/ServiceCard.tsx` | exact |
| `src/components/booking/StickyBottomBar.tsx` | component | event-driven | `src/components/booking/StickyBottomBar.tsx` (extend existing) | exact |
| `src/components/booking/BookingFunnel.tsx` | component | event-driven | `src/components/booking/BookingFunnel.tsx` (extend existing) | exact |
| `src/lib/__tests__/dates.test.ts` | test | transform | `src/lib/__tests__/pricing.test.ts` & `src/lib/__tests__/format.test.ts` | exact |
| `src/lib/__tests__/pricing.test.ts` | test | transform | `src/lib/__tests__/pricing.test.ts` (extend existing) | exact |
| `src/components/booking/__tests__/DateStep.test.tsx` | test | event-driven | `src/components/booking/__tests__/StickyBottomBar.test.tsx` & `src/components/booking/__tests__/ServiceCard.test.tsx` | exact |
| `src/components/booking/__tests__/StickyBottomBar.test.tsx` | test | event-driven | `src/components/booking/__tests__/StickyBottomBar.test.tsx` (extend existing) | exact |
| `src/components/booking/__tests__/BookingFunnel.test.tsx` | test | event-driven | `src/components/booking/__tests__/CatalogStep.test.tsx` (lines 123-164) | exact |
| `src/components/booking/__tests__/CatalogStep.test.tsx` | test | event-driven | `src/components/booking/__tests__/CatalogStep.test.tsx` (update existing) | exact |

## Pattern Assignments

### `src/types/booking.ts` (model / type-contract, transform)

**Analog:** `src/types/booking.ts` (extend in place)

**Full existing file pattern** (lines 1-16):
```typescript
export interface PublicService {
  id: string;
  name: string;
  image_url: string;
  price_per_day: number;
  max_qty: number | null;
  sort_order: number;
}

export type CatalogQuantities = Record<string, number>;

export interface CatalogEstimate {
  selectedItemCount: number;
  totalUnits: number;
  dailyTotal: number;
}
```

**Extension convention:** Keep existing `PublicService`, `CatalogQuantities`, and `CatalogEstimate` exports untouched; append Phase 2 union/interface contracts (`BookingStep`, `DatePresetId`, `DateValidationErrorCode`, `DateValidationResult`, `DateRangeSelection`, `BookingDraft` with `version: 1` and `phone: string` reserved for Phase 3).

---

### `src/lib/dates.ts` (utility, transform)

**Analogs:** `src/lib/format.ts` (module-level `Intl` formatter instances + safe boundary guards) and `src/lib/pricing.ts` (pure, framework-agnostic TypeScript exports + exported constants, shared with Phase 4 server API)

**Module-level `Intl` singleton + JSDoc pattern** (`src/lib/format.ts`, lines 1-14):
```typescript
const inrFormatter = new Intl.NumberFormat('en-IN', {
  maximumFractionDigits: 0,
});

/** Format a rupee amount using Indian 2-2-3 comma grouping (`Rs 1,25,000`). */
export function formatInr(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.max(0, Math.round(amount)) : 0;
  return `Rs ${inrFormatter.format(safe)}`;
}

/** Format a per-day rental rate (`Rs 1,500 / day`). */
export function formatDailyRate(amount: number): string {
  return `${formatInr(amount)} / day`;
}
```

**Exported constants, type-only `@/` imports, and boundary guards** (`src/lib/pricing.ts`, lines 1-26):
```typescript
import type {
  CatalogEstimate,
  CatalogQuantities,
  PublicService,
} from '@/types/booking';

export const GLOBAL_MAX_QTY = 100;

/** Resolve the effective maximum quantity for a service: min(100, max_qty ?? 100). */
export function getServiceCap(maxQty: number | null | undefined): number {
  if (typeof maxQty !== 'number' || !Number.isFinite(maxQty) || maxQty < 1) {
    return GLOBAL_MAX_QTY;
  }
  return Math.min(GLOBAL_MAX_QTY, Math.floor(maxQty));
}
```

**Apply to `src/lib/dates.ts`:** Keep zero runtime/framework dependencies (no React, no `window`, no Next.js imports) so Phase 4 `POST /api/leads` imports it verbatim. Define module-level `Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', ... })` and `en-IN` UTC label formatters, export domain constants (`IST_TIMEZONE`, `MAX_ADVANCE_DAYS = 365`, `MAX_RENTAL_DAYS = 30`), and validate `Date.UTC` round-trips strictly as specified in `02-RESEARCH.md`.

---

### `src/lib/pricing.ts` (utility, transform)

**Analog:** `src/lib/pricing.ts` (extend in place)

**Core calculation + finite guard pattern** (`src/lib/pricing.ts`, lines 17-47):
```typescript
/** Clamp a raw quantity integer into [0, getServiceCap(maxQty)]. */
export function clampQuantity(
  rawQty: number,
  maxQty: number | null | undefined,
): number {
  if (!Number.isFinite(rawQty)) {
    return 0;
  }
  return Math.min(getServiceCap(maxQty), Math.max(0, Math.floor(rawQty)));
}

/** Sum selected item count, total units, and daily total from clamped quantities. */
export function computeCatalogEstimate(
  services: PublicService[],
  quantities: CatalogQuantities,
): CatalogEstimate {
  let selectedItemCount = 0;
  let totalUnits = 0;
  let dailyTotal = 0;

  for (const service of services) {
    const qty = clampQuantity(quantities[service.id] ?? 0, service.max_qty);
    if (qty > 0) {
      selectedItemCount += 1;
      totalUnits += qty;
      dailyTotal += service.price_per_day * qty;
    }
  }

  return { selectedItemCount, totalUnits, dailyTotal };
}
```

**Apply to `computeMultiDayTotal(dailyTotal, days)`:** Guard non-finite / negative `dailyTotal` and `days` (mirroring `clampQuantity` and `formatInr` guards) and compute `Math.max(0, Math.round(dailyTotal)) * Math.max(0, Math.floor(days))`.

---

### `src/app/globals.css` (config / stylesheet, static CSS)

**Analog:** `src/app/globals.css` (extend in place)

**Full existing file pattern** (lines 1-5):
```css
@import "tailwindcss";

@utility pb-safe {
  padding-bottom: max(0.75rem, env(safe-area-inset-bottom));
}
```

**Apply to `src/app/globals.css`:** Append the WebKit native date-input rule (`input[type='date']::-webkit-date-and-time-value { text-align: left; min-height: 1.5em; }`) beneath `@utility pb-safe` so Tailwind v4 CSS-first `@import "tailwindcss";` stays intact.

---

### `src/components/booking/DateStep.tsx` (component, event-driven)

**Analogs:** `src/components/booking/CatalogStep.tsx` (step-level component structure, explicit `*Props` interface, `role="status"` neutral card pattern) and `src/components/booking/ServiceCard.tsx` (`'use client'`, `min-h-11` tap targets, `text-base` anti-zoom inputs, active `border-blue-600 bg-blue-50/40 ring-1 ring-blue-600/20`, `tabular-nums`, focus ring classes)

**Step component signature & neutral status card pattern** (`src/components/booking/CatalogStep.tsx`, lines 1-39):
```tsx
'use client';

import { ServiceCard } from '@/components/booking/ServiceCard';
import type { CatalogQuantities, PublicService } from '@/types/booking';

export interface CatalogStepProps {
  services: PublicService[];
  quantities: CatalogQuantities;
  onQuantityChange: (serviceId: string, nextQty: number) => void;
  loadError?: string | null;
}

export function CatalogStep({
  services,
  quantities,
  onQuantityChange,
  loadError = null,
}: CatalogStepProps) {
// ...
  if (services.length === 0) {
    return (
      <div
        role="status"
        className="rounded-xl border border-slate-200 bg-white p-4 text-sm text-slate-600"
      >
        No active rental services available right now.
      </div>
    );
  }
```

**Active tint card, `tabular-nums`, `min-h-11` button, & `text-base` input focus ring** (`src/components/booking/ServiceCard.tsx`, lines 62-67, 84-86, 102, 116):
```tsx
      className={`col-span-1 flex flex-col rounded-xl border p-2.5 shadow-xs transition-colors ${
        isSelected
          ? 'border-blue-600 bg-blue-50/40 ring-1 ring-blue-600/20'
          : 'border-slate-200 bg-white'
      }`}
```
```tsx
      <p className="mt-1 text-xs font-medium text-slate-600 tabular-nums">
        {formatDailyRate(service.price_per_day)}
      </p>
```
```tsx
          className="h-11 min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-1 text-center text-base font-semibold text-slate-900 tabular-nums focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
```

**Apply to `DateStep.tsx`:**
- Controlled component accepting `estimate`, `startDate`, `endDate`, `todayIst`, `maxDateIst`, `validation`, `onPresetSelect`, `onStartDateChange`, `onEndDateChange`, `onBack`.
- Equipment recap card (`rounded-xl border border-slate-200 bg-white p-3 flex items-center justify-between gap-3`) with singular/plural item/unit counts (`BookingFunnel.tsx`, lines 62-65) and `"Change"` button (`min-h-11`).
- `2×2` preset grid (`grid grid-cols-2 gap-2`) with `min-h-11` buttons and `aria-pressed={activePreset === id}` (`border-blue-600 bg-blue-50 text-blue-700 ring-1 ring-blue-600/20` when pressed).
- Stacked full-width `<input type="date">` (`space-y-3`) with `min-w-0 w-full max-w-full min-h-11 box-border appearance-none text-base font-semibold` and conditional error border (`border-red-600 focus:border-red-600 focus:ring-red-600/20`) + `aria-invalid` when `validation` fails.
- Breakdown / prompt / `role="alert"` error card below inputs per `02-UI-SPEC.md` Copywriting Contract.

---

### `src/components/booking/StickyBottomBar.tsx` (component, event-driven)

**Analog:** `src/components/booking/StickyBottomBar.tsx` (extend in place)

**Full existing component pattern** (lines 1-56):
```tsx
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
```

**Apply to `StickyBottomBar.tsx`:**
- Upgrade `pt-2.5` → `pt-3` (line 23) per `02-UI-SPEC.md` Spacing Scale.
- Add optional `days?: number | null` and `isCtaDisabled?: boolean` props so all existing Step 1 callers remain backwards-compatible without breaking Phase 1 behavior.
- In Step 2 mode (`days !== undefined`):
  - Valid (`days !== null && days >= 1`): summary `"{selectedItemCount} {itemLabel} · {days} {dayLabel}"`, total `formatInr(computeMultiDayTotal(estimate.dailyTotal, days))`.
  - Invalid/missing (`days === null`): summary `"Select valid dates"`, total `"—"`, CTA disabled (`!hasSelection || isCtaDisabled`).

---

### `src/components/booking/BookingFunnel.tsx` (component, event-driven)

**Analog:** `src/components/booking/BookingFunnel.tsx` (extend in place)

**Imports, clamping handler, sticky header, inline notice banner, & footer wiring** (lines 1-95):
```tsx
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
```
```tsx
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
```
```tsx
        {previewNotice && estimate.totalUnits > 0 ? (
          <div
            role="status"
            className="mb-3 flex items-start justify-between gap-3 rounded-xl border border-blue-200 bg-blue-50 p-3 text-xs text-blue-950"
          >
            <div>
              ...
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
```

**Apply to `BookingFunnel.tsx`:**
- Add `step`, `startDate`, `endDate`, `phone` state (pure empty defaults on initial SSR/client render).
- On Step 1 → Step 2 (`Select Dates`): initialize `Today (1 day)` when `startDate === '' && endDate === ''`, call `window.history.pushState({ bookingStep: 'dates' }, '')` if `state?.bookingStep !== 'dates'`, set `step = 'dates'`.
- On Step 2 header: swap `{brandName}` on left for `<button type="button" aria-label="Back to equipment selection" ...><ArrowLeft className="h-4 w-4" aria-hidden="true" /><span>Back</span></button>` (`min-h-11`) and pill to `Step 2 of 3 · Select Dates` per `02-UI-SPEC.md`.
- Move the `role="status"` preview notice pattern to Step 2 (`"Continue to Contact"` click → `"Contact step activates in Phase 3. Your selected dates and equipment are saved."`), giving its `Dismiss` button `min-h-11` per `02-UI-SPEC.md`.
- Wire `sessionStorage` draft load/save (`hasHydratedRef`, `sanitizeQuantities`, `validateDateRange` stale-date reset) and `popstate` cleanup as specified in `02-RESEARCH.md` Pattern 3.

---

### `src/lib/__tests__/dates.test.ts` (test, transform)

**Analogs:** `src/lib/__tests__/pricing.test.ts` (lines 1-117) and `src/lib/__tests__/format.test.ts` (lines 1-37)

**Unit test structure & `@/` alias imports** (`src/lib/__tests__/format.test.ts`, lines 1-26):
```typescript
import { describe, expect, it } from 'vitest';
import { formatDailyRate, formatInr } from '@/lib/format';

describe('formatInr', () => {
  it('formats zero as Rs 0', () => {
    expect(formatInr(0)).toBe('Rs 0');
  });
  // ...
});
```

**Apply to `dates.test.ts`:** Pure Vitest `describe`/`it` suites covering `getTodayIst` across UTC/IST midnight (`2026-12-13T18:29:59Z` vs `18:30:00Z` vs `23:59:59Z`), `parseYmdToUtcMs` (including invalid calendar rollover `'2026-02-30'`, leap day `'2024-02-29'`), `addDaysIst`, `getInclusiveDays`, `validateDateRange` (every `DateValidationErrorCode`), `buildPresetRange` (`+0`, `+1..+1`, `+0..+2`, `+0..+6`), `getMatchingPresetId`, and `formatDateRangeLabel`.

---

### `src/lib/__tests__/pricing.test.ts` (test, transform)

**Analog:** `src/lib/__tests__/pricing.test.ts` (extend in place)

**Existing test style** (lines 80-117):
```typescript
describe('computeCatalogEstimate', () => {
  it('returns zeroes when no items are selected', () => {
    expect(computeCatalogEstimate(sampleServices, {})).toEqual({
      selectedItemCount: 0,
      totalUnits: 0,
      dailyTotal: 0,
    });
  });
  // ...
});
```

**Apply to `pricing.test.ts`:** Add a `describe('computeMultiDayTotal', ...)` block testing `1` day, `3` days, `30` days, `0` / negative / `NaN` guards.

---

### `src/components/booking/__tests__/DateStep.test.tsx` (test, event-driven)

**Analogs:** `src/components/booking/__tests__/StickyBottomBar.test.tsx` (lines 1-60) and `src/components/booking/__tests__/ServiceCard.test.tsx` (lines 1-167)

**RTL setup, `afterEach(cleanup)`, & class/a11y assertion pattern** (`src/components/booking/__tests__/StickyBottomBar.test.tsx`, lines 1-30):
```tsx
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { StickyBottomBar } from '@/components/booking/StickyBottomBar';

afterEach(cleanup);

describe('StickyBottomBar', () => {
  it('renders safe-area bottom padding, empty summary, Rs 0 / day, disclaimer, and disabled CTA at 0 units', () => {
    const onContinue = vi.fn();
    const { container } = render(
      <StickyBottomBar
        estimate={{ selectedItemCount: 0, totalUnits: 0, dailyTotal: 0 }}
        onContinue={onContinue}
      />,
    );
    // ...
    expect(cta).toBeDisabled();
    expect(cta.className).toContain('min-h-11');
  });
```

**Apply to `DateStep.test.tsx`:** Assert `2×2` preset grid (`grid-cols-2`), `min-h-11` on presets/inputs/`Change`, `text-base` & `min-w-0` & `min`/`max` on both `<input type="date">` fields, `aria-pressed` transitions, breakdown card text (`13 Dec – 15 Dec · 3 days (inclusive)` and `Rs 7,500 / day × 3 days`), `role="status"` when dates cleared, and `role="alert"` + `aria-invalid="true"` for every invalid date boundary.

---

### `src/components/booking/__tests__/StickyBottomBar.test.tsx` (test, event-driven)

**Analog:** `src/components/booking/__tests__/StickyBottomBar.test.tsx` (extend in place)

**Existing assertions** (lines 32-59):
```tsx
  it('renders compact item/unit summary, formatted daily total, and fires onContinue when enabled', () => {
    const onContinue = vi.fn();
    render(
      <StickyBottomBar
        estimate={{ selectedItemCount: 2, totalUnits: 5, dailyTotal: 125000 }}
        onContinue={onContinue}
      />,
    );

    expect(screen.getByText('2 items · 5 units')).toBeInTheDocument();
    expect(screen.getByText('Rs 1,25,000 / day')).toBeInTheDocument();
    // ...
  });
```

**Apply to `StickyBottomBar.test.tsx`:** Keep all 3 existing Step 1 tests green; add Step 2 tests passing `days={1}`, `days={3}`, and `days={null}` + `isCtaDisabled={true}` with `ctaLabel="Continue to Contact"`.

---

### `src/components/booking/__tests__/BookingFunnel.test.tsx` & `CatalogStep.test.tsx` (test, event-driven)

**Analog:** `src/components/booking/__tests__/CatalogStep.test.tsx` (lines 1-165)

**Existing `BookingFunnel` test block & fixture** (`src/components/booking/__tests__/CatalogStep.test.tsx`, lines 9-66, 123-164):
```tsx
const seededServices: PublicService[] = [
  {
    id: '11111111-1111-4111-8111-111111111101',
    name: 'Cameras',
    image_url: '/images/services/cameras.svg',
    price_per_day: 2500,
    max_qty: 20,
    sort_order: 1,
  },
  // ... 7 seeded services
];
```
```tsx
describe('BookingFunnel', () => {
  it('renders brand header, pb-32 clearance, live sticky bar updates, and Phase 1 preview notice', () => {
    render(
      <BookingFunnel
        initialServices={seededServices}
        loadError={null}
        brandName="Apex Studio Rentals"
      />,
    );
    // ...
    fireEvent.click(cta);
    const notice = screen.getByRole('status');
    expect(notice).toHaveTextContent('Rs 7,500 / day');
    expect(notice).toHaveTextContent(/Phase 2/i);
```

**Apply to `CatalogStep.test.tsx` & `BookingFunnel.test.tsx`:**
- Update `CatalogStep.test.tsx` (remove or update lines 123–164 so Phase 1's obsolete `"Date Selection activates in Phase 2"` expectation no longer fails when Step 1 advances into `DateStep`).
- Create `BookingFunnel.test.tsx` reusing the `seededServices` fixture pattern to test Step 1 → Step 2 (`Today (1 day)` pre-selected), `← Back` + `"Change"` + `window` `popstate` back-navigation preserving quantities and dates, `sessionStorage` draft save/restore + stale overnight date reset + tampering clamp, and the Step 2 `"Continue to Contact"` Phase 3 preview banner. Always clear `window.sessionStorage.clear()` and reset `window.history.replaceState(null, '')` in `beforeEach`/`afterEach` alongside `cleanup`.

## Shared Patterns

### Path Aliases & Type-Only Imports
**Source:** `src/lib/pricing.ts` (lines 1-5), `src/components/booking/BookingFunnel.tsx` (lines 4-8)
**Apply to:** All Phase 2 files in `src/lib/`, `src/components/booking/`, and `__tests__/`
```typescript
import { formatDailyRate } from '@/lib/format';
import { clampQuantity, computeCatalogEstimate } from '@/lib/pricing';
import type { CatalogQuantities, PublicService } from '@/types/booking';
```

### 360px Mobile Controls, Light Theme, & Tabular Numbers
**Source:** `src/components/booking/ServiceCard.tsx` (lines 62-67, 84-86, 102, 116), `src/components/booking/StickyBottomBar.tsx` (lines 23-49)
**Apply to:** `DateStep.tsx`, `StickyBottomBar.tsx`, `BookingFunnel.tsx`
- Canvas & cards: `bg-slate-50`, `bg-white`, `border-slate-200` / `border-slate-300`, `text-slate-900` / `text-slate-600`, `rounded-xl`.
- Primary / active accent: `bg-blue-600`, `border-blue-600`, `bg-blue-50`, `text-blue-700`, `ring-1 ring-blue-600/20`.
- Touch & anti-zoom floor: `min-h-11` (`44px`) on every interactive `<button>` and `<input type="date">`, `text-base` (`16px`) on inputs, `tabular-nums` on all `Rs` amounts and day counts.

### Pure Defensive Formatting & Math Guards
**Source:** `src/lib/format.ts` (lines 6-9), `src/lib/pricing.ts` (lines 10-26)
**Apply to:** `src/lib/dates.ts`, `src/lib/pricing.ts`
- Guard `Number.isFinite(...)` and clamp bounds before arithmetic (`Math.max(0, Math.round(...))`, `Math.floor(...)`).
- Keep `src/lib/` modules pure TypeScript with zero browser/React imports so Phase 4 API routes can share them directly.

### Vitest + React Testing Library Conventions
**Source:** `vitest.config.mts` (lines 1-11), `vitest.setup.ts` (line 1), `src/components/booking/__tests__/StickyBottomBar.test.tsx` (lines 1-6)
**Apply to:** All new/updated test files
- `@testing-library/jest-dom/vitest` is loaded globally via `vitest.setup.ts`.
- Explicitly import `{ afterEach, describe, expect, it, vi } from 'vitest'` and call `afterEach(cleanup)` in every component test file (`vitest` globals are not enabled).

## No Analog Found

Capabilities with no existing implementation in the codebase (planner should follow `02-RESEARCH.md` patterns directly):

| File / Capability | Role | Data Flow | Reason |
|-------------------|------|-----------|--------|
| `src/lib/dates.ts` (IST `Asia/Kolkata` + `Date.UTC` domain) | utility | transform | No date/time module exists in `src/lib/` yet; follow `02-RESEARCH.md` Pattern 1 & Code Example 1 |
| `BookingFunnel.tsx` (`history.pushState`/`popstate` + `sessionStorage` draft hydration) | component | event-driven | Phase 1 `BookingFunnel.tsx` only held local `useState` for Step 1; follow `02-RESEARCH.md` Pattern 3 & Code Example 3 |

## Metadata

**Analog search scope:** `src/types/`, `src/lib/`, `src/lib/__tests__/`, `src/components/booking/`, `src/components/booking/__tests__/`, `src/app/`, `vitest.config.mts`, `vitest.setup.ts`
**Files scanned:** 16
**Pattern extraction date:** 2026-12-13
