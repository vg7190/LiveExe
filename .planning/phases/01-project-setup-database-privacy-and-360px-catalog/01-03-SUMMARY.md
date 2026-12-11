---
phase: 01-project-setup-database-privacy-and-360px-catalog
plan: 03
subsystem: ui
tags: [nextjs, react, tailwind, vitest, testing-library, intl, mobile-first]

# Dependency graph
requires:
  - phase: 01-project-setup-database-privacy-and-360px-catalog
    provides: Next.js 16 + Tailwind v4 + Vitest scaffold, PublicService types, fetchPublicServices(), getBrandName(), pb-safe utility, and 7 seeded 4:3 SVG assets
provides:
  - en-IN Indian currency formatting helpers (formatInr, formatDailyRate)
  - Quantity cap and catalog daily estimate helpers (GLOBAL_MAX_QTY, getServiceCap, clampQuantity, computeCatalogEstimate)
  - Mobile-first 360px 2-column catalog UI (ServiceCard, StickyBottomBar, CatalogStep, BookingFunnel)
  - force-dynamic SSR catalog wiring in src/app/page.tsx
  - 5 passing Vitest + React Testing Library test suites (29 tests)
affects: [phase-2-date-selection, phase-3-contact-lead-capture, phase-1-verification]

# Actuals
actuals:
  tokens: 8874
  tasks: 3
  commits: 6
plan_head_before: caa87310535617283dcdc7435cede8d6001dc05a
plan_head_after: f90b3e35c681ebe928b410b6f8cca35e73ed217c

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Focused-only draftText state in ServiceCard so controlled props never desync on external updates"
    - "en-IN Intl.NumberFormat with Rs X / day formatting and tabular-nums alignment"
    - "Uniform 2-column col-span-1 grid with pb-32 scroll clearance above pb-safe StickyBottomBar"

key-files:
  created:
    - src/lib/format.ts
    - src/lib/pricing.ts
    - src/lib/__tests__/format.test.ts
    - src/lib/__tests__/pricing.test.ts
    - src/components/booking/ServiceCard.tsx
    - src/components/booking/StickyBottomBar.tsx
    - src/components/booking/CatalogStep.tsx
    - src/components/booking/BookingFunnel.tsx
    - src/components/booking/__tests__/ServiceCard.test.tsx
    - src/components/booking/__tests__/StickyBottomBar.test.tsx
    - src/components/booking/__tests__/CatalogStep.test.tsx
  modified:
    - src/app/page.tsx

key-decisions:
  - "Added explicit afterEach(cleanup) in component test files because vitest.config.mts does not enable globals: true"
  - "Rendered ServiceCard inside semantic <article> elements within the 2-column div grid and kept subtotal slot fixed height (min-h-[1.25rem]) for row alignment"

patterns-established:
  - "TDD RED -> GREEN commits per task with atomic file staging"
  - "Component tests run in jsdom via Vitest + React Testing Library with explicit cleanup"

requirements-completed: [CAT-01, CAT-02, CAT-03, CAT-04, CAT-05, LAUN-01]

coverage:
  - id: D1
    description: "Indian comma-grouped currency formatting (Rs X / day) with non-finite and negative guards"
    requirement: "CAT-01"
    verification:
      - kind: unit
        ref: "src/lib/__tests__/format.test.ts#formatInr & formatDailyRate"
        status: pass
    human_judgment: false
  - id: D2
    description: "Service quantity cap min(100, max_qty ?? 100), integer clamping, and live catalog daily estimate computation without stock badges"
    requirement: "CAT-03"
    verification:
      - kind: unit
        ref: "src/lib/__tests__/pricing.test.ts#getServiceCap, clampQuantity & computeCatalogEstimate"
        status: pass
    human_judgment: false
  - id: D3
    description: "ServiceCard 4:3 image, 44x44px +/- steppers, 16px inputMode=numeric input with focus auto-select, transient empty state, blur-to-0 coercion, and active subtotal highlight"
    requirement: "CAT-02"
    verification:
      - kind: unit
        ref: "src/components/booking/__tests__/ServiceCard.test.tsx#ServiceCard"
        status: pass
    human_judgment: false
  - id: D4
    description: "Selected card active highlight and per-card daily subtotal when qty > 0"
    requirement: "CAT-04"
    verification:
      - kind: unit
        ref: "src/components/booking/__tests__/ServiceCard.test.tsx#shows active card highlight and per-card daily subtotal when qty > 0"
        status: pass
    human_judgment: false
  - id: D5
    description: "StickyBottomBar with pb-safe clearance, compact item/unit summary, Estimated total, Final price confirmed on call disclaimer, and disabled CTA at 0 units"
    requirement: "CAT-05"
    verification:
      - kind: unit
        ref: "src/components/booking/__tests__/StickyBottomBar.test.tsx#StickyBottomBar"
        status: pass
    human_judgment: false
  - id: D6
    description: "Uniform 2-column CatalogStep grid rendering all 7 seeded services with empty/error fallbacks and BookingFunnel SSR wiring"
    requirement: "LAUN-01"
    verification:
      - kind: unit
        ref: "src/components/booking/__tests__/CatalogStep.test.tsx#CatalogStep & BookingFunnel"
        status: pass
    human_judgment: false
  - id: D7
    description: "Real-phone 360px viewport layout, zero horizontal overflow, iOS Safari input non-zoom, and safe-area clearance visual verification"
    requirement: "CAT-01"
    verification: []
    human_judgment: true
    rationale: "Visual rendering, touch ergonomics, iOS Safari auto-zoom behavior, and device safe-area inset require manual verification on a real 360px phone or mobile emulator in Plan 01-04."

# Metrics
duration: 4min
completed: 2026-12-11
status: complete
---

# Phase 01 Plan 03: 360px Catalog UI and Tests Summary

**Indian comma-grouped pricing utilities, 360px 2-column mobile catalog UI (`ServiceCard`, `StickyBottomBar`, `CatalogStep`, `BookingFunnel`), SSR `page.tsx` wiring, and 29 passing Vitest unit/component tests**

## Performance

- **Duration:** 4 min
- **Started:** 2026-12-11T20:22:20Z
- **Completed:** 2026-12-11T20:26:30Z
- **Tasks:** 3
- **Files modified:** 12

## Accomplishments
- Implemented `formatInr` / `formatDailyRate` (`en-IN` grouping) and `getServiceCap` / `clampQuantity` / `computeCatalogEstimate` (`min(100, max_qty ?? 100)`) with full edge-case test coverage.
- Built `ServiceCard` (`aspect-[4/3]`, `h-11 w-11` steppers, `text-base` `inputMode="numeric"` input with focus select, transient `""`, blur-to-`0`, active ring & per-card subtotal, zero stock badges) and `StickyBottomBar` (`pb-safe`, live estimate, `"Final price confirmed on call"`, disabled CTA when empty).
- Built uniform 2-column `CatalogStep` (`grid-cols-2 gap-2.5`, `col-span-1` on all tiles including the 7th, graceful empty/error fallbacks) and `BookingFunnel` (`pb-32` clearance, brand header, Phase 1 date preview banner), wired into `force-dynamic` `src/app/page.tsx`.
- Verified `npx tsc --noEmit`, `npm run lint`, and `npm run test:ci` pass with 0 errors across all 5 suites (29 tests).

## Task Commits

Each task was committed atomically following TDD RED -> GREEN:

1. **Task 1: Indian comma formatting and quantity clamping/estimate utilities**
   - `e1b2844` `test(01-03): add failing unit tests for INR formatting and quantity pricing` (RED)
   - `a6be9ab` `feat(01-03): implement Indian comma formatting and quantity clamping utilities` (GREEN)
2. **Task 2: ServiceCard and StickyBottomBar components**
   - `9b71e10` `test(01-03): add failing component tests for ServiceCard and StickyBottomBar` (RED)
   - `691fd88` `feat(01-03): implement ServiceCard and StickyBottomBar components` (GREEN)
3. **Task 3: CatalogStep, BookingFunnel, and SSR page wiring**
   - `28940a3` `test(01-03): add failing tests for CatalogStep and BookingFunnel` (RED)
   - `f90b3e3` `feat(01-03): implement CatalogStep, BookingFunnel, and SSR page wiring` (GREEN)

## Files Created/Modified
- `src/lib/format.ts` - Exports `formatInr` and `formatDailyRate` using `Intl.NumberFormat('en-IN')`
- `src/lib/pricing.ts` - Exports `GLOBAL_MAX_QTY`, `getServiceCap`, `clampQuantity`, and `computeCatalogEstimate`
- `src/lib/__tests__/format.test.ts` - Unit tests for `formatInr` and `formatDailyRate` (7 tests)
- `src/lib/__tests__/pricing.test.ts` - Unit tests for `getServiceCap`, `clampQuantity`, and `computeCatalogEstimate` (10 tests)
- `src/components/booking/ServiceCard.tsx` - Uniform 2-col card with 4:3 image, 44x44 steppers, 16px numeric input, and active subtotal
- `src/components/booking/StickyBottomBar.tsx` - Safe-area fixed bottom bar with selection summary, daily total, disclaimer, and CTA
- `src/components/booking/CatalogStep.tsx` - Uniform 2-column grid with load-error and empty-catalog fallback banners
- `src/components/booking/BookingFunnel.tsx` - Client shell holding quantities state, brand header, `pb-32` clearance, and Phase 1 preview notice
- `src/components/booking/__tests__/ServiceCard.test.tsx` - React Testing Library tests for `ServiceCard` (5 tests)
- `src/components/booking/__tests__/StickyBottomBar.test.tsx` - React Testing Library tests for `StickyBottomBar` (3 tests)
- `src/components/booking/__tests__/CatalogStep.test.tsx` - React Testing Library tests for `CatalogStep` and `BookingFunnel` (4 tests)
- `src/app/page.tsx` - Updated `force-dynamic` SSR entry passing `initialServices`, `loadError`, and `brandName` to `BookingFunnel`

## Decisions Made
- Used explicit `afterEach(cleanup)` in component test files so `vitest.config.mts` remains clean without enabling global test hooks.
- Wrapped the transient empty-input blur test in a stateful `ControlledCard` harness inside `ServiceCard.test.tsx` so the controlled `quantity` prop reflects the `onQuantityChange(id, 0)` callback accurately on blur.

## Deviations from Plan

None - plan executed as written.

## Issues Encountered
- Initial React Testing Library run showed DOM nodes persisting across tests because `vitest.config.mts` runs without `globals: true`; resolved cleanly by adding `afterEach(cleanup)` in the component test files and wrapping the blur coercion test in a stateful harness.

## User Setup Required

None - no external service configuration required in this plan (handled in Plan 01-04 verification).

## Next Phase Readiness
- Wave 2 (`01-03`) catalog UI and test suite are complete and verified green (`npx tsc --noEmit`, `npm run lint`, `npm run test:ci`).
- Ready for Wave 3 (`01-04-PLAN.md`) production build verification, `.next/static` secret scan, live Supabase migrations, and 360px real-phone QA.

## Self-Check: PASSED

- Verified all 12 created/modified files exist on disk (`src/lib/format.ts`, `src/lib/pricing.ts`, `src/lib/__tests__/format.test.ts`, `src/lib/__tests__/pricing.test.ts`, `src/components/booking/ServiceCard.tsx`, `src/components/booking/StickyBottomBar.tsx`, `src/components/booking/CatalogStep.tsx`, `src/components/booking/BookingFunnel.tsx`, `src/components/booking/__tests__/ServiceCard.test.tsx`, `src/components/booking/__tests__/StickyBottomBar.test.tsx`, `src/components/booking/__tests__/CatalogStep.test.tsx`, `src/app/page.tsx`).
- Verified all 6 TDD commits (`e1b2844`, `a6be9ab`, `9b71e10`, `691fd88`, `28940a3`, `f90b3e3`) exist in git history with zero unintended file deletions.
- Verified `npx tsc --noEmit`, `npm run lint`, and `npm run test:ci` (5 test files, 29 tests) pass cleanly.

---
*Phase: 01-project-setup-database-privacy-and-360px-catalog*
*Completed: 2026-12-11*
