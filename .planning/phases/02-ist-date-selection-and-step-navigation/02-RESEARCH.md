# Phase 2: IST Date Selection & Step Navigation - Research

**Researched:** 2026-12-13
**Domain:** Pure IST (`Asia/Kolkata`) calendar date validation, native mobile `<input type="date">` 360px UX, and History API + `sessionStorage` multi-step funnel navigation (Next.js 16 / React 19 / Tailwind CSS v4)
**Confidence:** MEDIUM-HIGH (Core IST `Intl.DateTimeFormat` + `Date.UTC` runtime behavior and all in-repo code contracts verified locally; mobile browser `<input type="date">` and iOS/Android `popstate` quirks grounded in MDN/WebKit web documentation and require physical 360px device verification at end-of-phase UAT)

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions
- **D-01:** Use **native mobile `<input type="date">` controls paired with 1-tap presets** rather than a custom inline calendar grid so iOS/Android users get their familiar OS calendar picker with zero extra bundle bloat.
- **D-02:** Arrange `Start Date` and `End Date` as **stacked full-width fields** (`Start Date` above `End Date`, `>=44px` height, `text-base` `16px` font to prevent iOS auto-zoom) so date text never clips on `360px` screens.
- **D-03:** Render the 4 quick 1-tap presets (`Today (1 day)`, `Tomorrow`, `3 Days`, `7 Days`) in a **2×2 button grid** above the date inputs (`>=44px` tap height, zero horizontal scrolling).
- **D-04:** Display a **clear duration & breakdown card** directly below the date inputs showing the formatted range + inclusive days (e.g., `13 Dec – 15 Dec · 3 days (inclusive)`) and the multiplication breakdown (`Daily rate × 3 days = Estimated total`).
- **D-05:** Anchor "today" strictly to `Asia/Kolkata` (`Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' })`) and perform all calendar math on pure `YYYY-MM-DD` strings using `Date.UTC(y, m - 1, d)` — **Reversibility:** costly — `src/lib/dates.ts` will be imported verbatim by Phase 4 `POST /api/leads` server validation, so client and server date rules must match identically.
- **D-06:** Enforce past dates disabled (`start >= todayIST`), `end >= start`, max 1 year ahead (`todayIST + 365 days`), and max 30 inclusive calendar days (`end - start + 1 <= 30`, same day = `1 day`).
- **D-07:** Support visible `← Back` header/step navigation AND Android/browser hardware Back via `history.pushState` / `popstate`, persisting selected item quantities, dates, and future contact draft fields in `sessionStorage` so navigating back or switching apps preserves selections (`DATE-05`).
- **D-08:** Extend `StickyBottomBar` (`src/components/booking/StickyBottomBar.tsx`) cleanly so on Step 2 it displays the live multi-day `Estimated total` (`Rs X` for `N days`, plus `"Final price confirmed on call"`) and disables its CTA whenever the date range is missing or invalid.

### the agent's Discretion
- **Default Date Pre-Selection & Preset Anchors:** User did not select these optional areas for deep-dive; pre-select `Today (1 day)` by default on first entry to Step 2 (so `1 day` and `Estimated total` show immediately) and anchor `Today (1 day)`, `3 Days`, `7 Days` from `todayIST` (`Tomorrow` = `todayIST + 1 day` for 1 day), keeping both date inputs freely editable afterward.
- **Equipment Recap & Step 2 CTA Preview:** Show a compact selected-items summary banner/pill on Step 2 with a `"Change"` / `← Back` return to Step 1, and when `"Continue"` is tapped in Phase 2, show an accessible inline Phase 2 preview banner (`"Contact step activates in Phase 3"`) mirroring Phase 1's Step 1 preview behavior until Phase 3 adds `ContactStep`.

### Deferred Ideas (OUT OF SCOPE)
None — discussion stayed within phase scope.
</user_constraints>

## Project Constraints (from GEMINI.md)

- **Tech stack:** Next.js (App Router) + TypeScript + Tailwind CSS on Vercel; zero unrequested external libraries.
- **Design & 360px baseline:** Clean, mobile-first light theme (`bg-slate-50`, `bg-white`, `border-slate-200`, `text-slate-900`, `bg-blue-600`), large tap targets (`>=44px` / `min-h-11`), `text-base` (`16px`) inputs to prevent iOS Safari zoom, sticky bottom bar on every step with `pb-safe`, verified at `360px` viewport width with zero horizontal overflow.
- **Shared server-ready domain logic:** `src/lib/dates.ts` and `src/lib/pricing.ts` must remain pure, framework-agnostic TypeScript modules so Phase 4 `POST /api/leads` imports them directly for authoritative server validation.
- **Security:** Client prices/totals are preview-only; Phase 2 `sessionStorage` drafts must validate and re-clamp restored values against current `initialServices` and `todayIst` on hydration (never trusting stale or tampered storage blindly).
- **Scope discipline:** Do not build `ContactStep` (Phase 3), `POST /api/leads` (Phase 4), or `visualViewport` keyboard hiding (Phase 5) in Phase 2; only reserve clean types (`BookingStep`, `BookingDraft` with `phone: string`) and the Phase 2 inline preview banner on `"Continue"`.

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|------------------|
| DATE-01 | User can pick start and end dates anchored to India Standard Time (`Asia/Kolkata`) so past dates before today IST are always disabled | `getTodayIst()` via `Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' })`, `min={todayIst}` on `<input type="date">`, and `validateDateRange()` rejecting `startDate < todayIst` (`START_IN_PAST`) even on browsers that ignore `min`. |
| DATE-02 | User cannot pick an end date earlier than the start date (`end >= start`), dates more than 1 year ahead, or rentals exceeding 30 inclusive days | `max={maxDateIst}` (`addDaysIst(todayIst, 365)`), dynamic `min={endMinDate}` on End Date, `validateDateRange()` enforcing `end >= start`, `start <= maxDateIst`, `end <= maxDateIst`, and `1 <= days <= 30`, disabling `StickyBottomBar` CTA and showing inline `role="alert"` when invalid. |
| DATE-03 | User sees the inclusive rental day count (`end - start + 1`, where same-day = `1 day`) and the `Estimated total` (`sum(price_per_day × qty) × days`) update live | `getInclusiveDays()` using `Date.UTC(y, m - 1, d)` (`Math.round((endMs - startMs) / 86_400_000) + 1`), `computeMultiDayTotal()` in `src/lib/pricing.ts`, live breakdown card (`D-04`), and multi-day mode in `StickyBottomBar` (`D-08`). |
| DATE-04 | User can tap quick 1-tap date presets (`Today (1 day)`, `Tomorrow`, `3 Days`, `7 Days`) to fill start/end dates instantly while keeping date inputs editable | `2×2` preset grid (`D-03`) calling `buildPresetRange()`, with active highlight derived purely from `(startDate, endDate, todayIst)` via `getMatchingPresetId()` so manual input edits immediately deselect mismatched presets. |
| DATE-05 | User can move back between steps via a visible `← Back` control or phone/browser Back button without losing selected items, quantities, dates, or phone number (preserved via History API + `sessionStorage`) | Single `BookingFunnel` state + guarded `history.pushState`/`replaceState` + `popstate` listener + SSR-safe `useEffect` `sessionStorage` draft sync (`BookingDraft`), plus `← Back` header/banner controls calling `history.back()` when a pushed entry exists. |
</phase_requirements>

<architectural_responsibility_map>
## Architectural Responsibility Map

| Capability | Primary Tier | Secondary Tier | Rationale |
|------------|-------------|----------------|-----------|
| IST date derivation, bounds validation, & inclusive-day math (`src/lib/dates.ts`) | Browser / Client (live Step 2 UX) | API / Backend (Phase 4 `POST /api/leads`) | Pure TypeScript + `Intl.DateTimeFormat` + `Date.UTC` runs identically in browser and Node.js UTC serverless runtime, preventing client/server midnight drift. |
| Multi-day pricing calculation (`src/lib/pricing.ts`) | Browser / Client (preview total) | API / Backend (Phase 4 authoritative recompute) | Shared `dailyTotal * days` helper guarantees preview math matches server math; server still re-fetches `price_per_day` from Supabase in Phase 4. |
| Date presets, native `<input type="date">`, & breakdown card (`DateStep.tsx`) | Browser / Client | — | Interactive DOM state, native OS date picker bindings, and instant inline error feedback live in the client boundary. |
| Multi-day sticky footer & CTA gating (`StickyBottomBar.tsx`) | Browser / Client | — | Reflects live `quantities` + `days` + `dateValidation.valid` state at the bottom of the mobile viewport. |
| Step transitions, History API (`pushState`/`popstate`), & `sessionStorage` draft (`BookingFunnel.tsx`) | Browser / Client | — | Browser `window.history` and `window.sessionStorage` are client-only APIs that must hydrate cleanly after SSR. |
</architectural_responsibility_map>

<research_summary>
## Summary

Phase 2 builds the IST (`Asia/Kolkata`) date selection domain and multi-step backward navigation on top of Phase 1's existing `BookingFunnel`, `pricing.ts`, `format.ts`, and `StickyBottomBar` foundation. Because all requirements are satisfied using standard TypeScript, React 19 state/effects, Tailwind CSS v4, and built-in Web/ECMAScript APIs (`Intl.DateTimeFormat`, `Date.UTC`, `history.pushState`/`popstate`, `sessionStorage`), **zero new external npm packages are needed**.

The central technical risks are: (1) UTC vs. IST midnight drift (`00:00`–`05:29 IST` is still yesterday in UTC) and off-by-one preset intervals (`3 Days` starting today is `today` to `today + 2`, not `today + 3`); (2) mobile `<input type="date">` quirks on 360px iOS Safari and Android Chrome (flexbox blowout without `min-w-0 w-full`, `<16px` auto-zoom, iOS WebKit centered text / shrunken empty input height without `appearance-none` and `::-webkit-date-and-time-value`, iOS allowing scrolling past `min`/`max`, and Android/iOS clearing inputs to `""`); and (3) Next.js 16 SSR hydration mismatches, React 19 Strict Mode duplicate `popstate` listeners, and orphan history entries if `← Back` and browser Back diverge.

**Primary recommendation:** Implement `src/lib/dates.ts` as a zero-dependency pure `YYYY-MM-DD` module (`Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' })` + `Date.UTC` integer day math), render stacked full-width `min-w-0 w-full min-h-11 text-base` `<input type="date">` fields beneath a `2×2` preset grid whose active state is derived from `(startDate, endDate)`, and synchronize `BookingFunnel` steps with guarded `history.pushState`/`popstate` plus post-hydration `sessionStorage` persistence (`version: 1`) that re-validates stale dates on load.
</research_summary>

<standard_stack>
## Standard Stack

Phase 2 introduces **no new third-party dependencies**. All functionality uses packages already installed in `package.json` `[VERIFIED: package.json:13-37]` and standard ECMAScript / Web Platform APIs.

### Core (Already Installed)
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| `next` | `16.5.1` `[VERIFIED: package.json:16]` | App Router shell (`'use client'` boundary under `src/app/page.tsx`) | Already scaffolded in Phase 1; `page.tsx` uses `export const dynamic = 'force-dynamic'` `[VERIFIED: src/app/page.tsx:5]`. |
| `react` / `react-dom` | `19.3.1` `[VERIFIED: package.json:17-18]` | Component state, `useEffect` hydration/history sync | Already installed; React 19 Strict Mode requires proper `popstate` cleanup. |
| `tailwindcss` | `4.3.3` `[VERIFIED: package.json:33]` | 360px responsive grid/stacking, `min-h-11`, `text-base`, `tabular-nums`, `pb-safe` | Already configured via `@import "tailwindcss";` and `@utility pb-safe` `[VERIFIED: src/app/globals.css:1-5]`. |
| `lucide-react` | `^1.90.0` `[VERIFIED: package.json:15]` | `ArrowLeft`, `Calendar`, `ChevronRight`, `AlertCircle` icons | Already installed and used in `ServiceCard.tsx` and `StickyBottomBar.tsx`. |
| Native `Intl.DateTimeFormat` + `Date.UTC` | Built-in ES/Web | Deterministic `Asia/Kolkata` `YYYY-MM-DD` today & DST-free UTC calendar math | Zero bundle size, identical output in browser and Node.js 24 (`v24.21.0`) `[VERIFIED: local Node 24 check]`. |
| Web `History` API + `sessionStorage` | Built-in Web | Step navigation (`pushState`/`popstate`) & tab-scoped draft persistence | Zero external router/store dependencies; clean browser/Android Back support. |

### Alternatives Considered
| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| Pure `Intl` + `Date.UTC` (`src/lib/dates.ts`) | `date-fns` + `@date-fns/tz` | Adds ~10–20KB and extra dependencies for 5 small pure functions (`getTodayIst`, `addDaysIst`, `getInclusiveDays`, `validateDateRange`, `formatDateRangeLabel`); pure `Date.UTC` is simpler and has zero dependency surface for Phase 4 API. |
| Native `<input type="date">` + presets (`D-01`) | `react-day-picker` custom calendar | Locked decision `D-01` explicitly selects native `<input type="date">` + 1-tap presets for zero bundle bloat and native mobile OS date pickers. |
| React state + `window.history.pushState` + `sessionStorage` | URL search params (`?step=dates`) or Zustand | URL query strings expose partial booking state on page-share/copy-link and trigger Next.js router reconciliation; `history.state` + `sessionStorage` keeps URL clean while preserving full Back gesture support (`D-07`). |

**Installation:**
```bash
# No new npm packages required for Phase 2.
```
</standard_stack>

## Package Legitimacy Audit

Phase 2 installs **zero** external packages. All runtime and test dependencies (`next`, `react`, `react-dom`, `lucide-react`, `tailwindcss`, `vitest`, `@testing-library/react`, `@testing-library/jest-dom`) were installed and audited in Phase 1 `[VERIFIED: package.json:13-37]`.

**Packages removed due to [SLOP] verdict:** none
**Packages flagged as suspicious [SUS]:** none

<architecture_patterns>
## Architecture Patterns

### System Architecture Diagram

```
[SSR: src/app/page.tsx (force-dynamic)]
  └─ passes initialServices, loadError, brandName ──▶ [BookingFunnel ('use client')]
                                                          │
       ┌──────────────────────────────────────────────────┴──────────────────────────────────────────────────┐
       ▼                                                                                                     ▼
[Mount Hydration Effect]                                                                             [Step State Machine]
  • Read sessionStorage('rental_booking_draft_v1')                                                    step: 'catalog' | 'dates' | 'contact' | 'done'
  • Clamp quantities against initialServices                                                           │
  • Re-validate draft dates vs getTodayIst()                                                           ├─ step === 'catalog': CatalogStep
  • Restore step ('dates' only if totalUnits > 0)                                                      │     └─ Tap "Select Dates" ──▶ init default Today (if empty)
  • Attach popstate listener (cleanup on unmount)                                                      │         ──▶ pushState({ bookingStep: 'dates' })
       │                                                                                               │
       ▼                                                                                               └─ step === 'dates': DateStep
[Draft Persist Effect (post-hydration only)]                                                                 ├─ Selected items recap pill + "Change" / ← Back
  • Write { version: 1, step, quantities, startDate, endDate, phone }                                        ├─ 2×2 Preset Grid (Today / Tomorrow / 3 Days / 7 Days)
    to sessionStorage                                                                                        ├─ Stacked <input type="date"> (Start Date, End Date)
                                                                                                             ├─ validateDateRange(startDate, endDate, todayIst)
[StickyBottomBar]                                                                                            │     ├─ Invalid / empty ──▶ inline error + CTA disabled
  • Step 1: "{N} items · {M} units" | Rs X / day | CTA "Select Dates"                                        │     └─ Valid (1..30d) ──▶ Breakdown Card + CTA enabled
  • Step 2 (valid): "{N} items · {D} days" | Rs (dailyTotal × D) | CTA "Continue"                            ├─ ← Back / Android Back ──▶ popstate ──▶ step = 'catalog'
  • Step 2 (invalid): "Select valid dates" | — | CTA "Continue" (disabled)                                   └─ Tap "Continue" ──▶ Phase 2 inline notice ("Phase 3")
```

### Recommended Project Structure
```
src/
├── app/
│   └── globals.css                              # Add Safari date-input WebKit alignment utility/rule
├── types/
│   └── booking.ts                               # Extend with BookingStep, DatePresetId, DateValidationResult, BookingDraft
├── lib/
│   ├── dates.ts                                 # Pure IST (Asia/Kolkata) calendar math & validation (shared with Phase 4)
│   ├── pricing.ts                               # Add computeMultiDayTotal(dailyTotal, days)
│   └── __tests__/
│       ├── dates.test.ts                        # Unit tests for IST midnight, leap years, presets, 1-yr & 30-day caps
│       └── pricing.test.ts                      # Add tests for multi-day estimate calculation
└── components/
    └── booking/
        ├── BookingFunnel.tsx                    # Step orchestrator, History API sync, sessionStorage draft, ← Back header
        ├── DateStep.tsx                         # Equipment recap, 2×2 preset grid, stacked native date inputs, breakdown card
        ├── StickyBottomBar.tsx                  # Extend cleanly with optional days / isCtaDisabled props for Step 2 mode
        └── __tests__/
            ├── CatalogStep.test.tsx             # Keep CatalogStep unit tests; update BookingFunnel test for Step 2 transition
            ├── DateStep.test.tsx                # Presets, stacked inputs, live validation errors, breakdown card
            ├── StickyBottomBar.test.tsx         # Keep Phase 1 tests + add Step 2 multi-day & invalid-date disabled tests
            └── BookingFunnel.test.tsx           # Step 1 <-> Step 2 flow, ← Back, popstate, sessionStorage restore
```

### Existing In-Repo Contracts (Verified Verbatim)

All Phase 2 extensions must preserve compatibility with existing Phase 1 exports:

- `src/types/booking.ts:1-16` `[VERIFIED: src/types/booking.ts:1-16]`:
  > `export interface PublicService { id: string; name: string; image_url: string; price_per_day: number; max_qty: number | null; sort_order: number; }`
  > `export type CatalogQuantities = Record<string, number>;`
  > `export interface CatalogEstimate { selectedItemCount: number; totalUnits: number; dailyTotal: number; }`
- `src/lib/format.ts:6-14` `[VERIFIED: src/lib/format.ts:6-14]`:
  > `export function formatInr(amount: number): string`
  > `export function formatDailyRate(amount: number): string`
- `src/lib/pricing.ts:29-47` `[VERIFIED: src/lib/pricing.ts:29-47]`:
  > `export function computeCatalogEstimate(services: PublicService[], quantities: CatalogQuantities): CatalogEstimate`
- `src/components/booking/StickyBottomBar.tsx:7-18` `[VERIFIED: src/components/booking/StickyBottomBar.tsx:7-18]`:
  > `export interface StickyBottomBarProps { estimate: CatalogEstimate; onContinue: () => void; ctaLabel?: string; }`
- `src/components/booking/BookingFunnel.tsx:10-23` `[VERIFIED: src/components/booking/BookingFunnel.tsx:10-23]`:
  > `export interface BookingFunnelProps { initialServices: PublicService[]; loadError: string | null; brandName: string; }`
  > `const [quantities, setQuantities] = useState<CatalogQuantities>({});`
  > `const [previewNotice, setPreviewNotice] = useState(false);`
- `src/app/layout.tsx:5-10` `[VERIFIED: src/app/layout.tsx:5-10]`:
  > `export const viewport: Viewport = { width: 'device-width', initialScale: 1, viewportFit: 'cover', interactiveWidget: 'resizes-content', };`

### Pattern 1: Pure `YYYY-MM-DD` IST (`Asia/Kolkata`) Calendar Domain (`src/lib/dates.ts`)
**What:** Represent all calendar dates strictly as `YYYY-MM-DD` strings, derive "today" using `Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' })`, and perform every addition/difference with `Date.UTC(y, m - 1, d)` plus a strict calendar round-trip check.
**When to use:** Both in `DateStep.tsx` / `BookingFunnel.tsx` (Phase 2) and in `POST /api/leads` Zod/route validation (Phase 4).
**Why:** `new Date("2026-12-13")` or `new Date().toISOString().slice(0, 10)` breaks between `00:00` and `05:29 IST` on UTC servers (`18:30`–`23:59 UTC` previous day), and `new Date(y, m - 1, d)` shifts across DST in client regions outside India. Verified in Node `v24.21.0`: `Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' })` returns `'2026-12-13'` at `2026-12-13T18:29:59Z` and `'2026-12-14'` at `2026-12-13T18:30:00Z` `[VERIFIED: local Node 24 check]`.

### Pattern 2: Derived Preset Highlighting & Smart Start/End Synchronization
**What:** Never store a separate `selectedPreset` state variable. Instead, compute `activePreset = getMatchingPresetId(startDate, endDate, todayIst)` dynamically from the current `(startDate, endDate)` strings:
- `'today'`: `start === todayIst && end === todayIst` (`1 day`)
- `'tomorrow'`: `tomorrow = addDaysIst(todayIst, 1)`, `start === tomorrow && end === tomorrow` (`1 day`)
- `'3days'`: `start === todayIst && end === addDaysIst(todayIst, 2)` (`3 days` inclusive!)
- `'7days'`: `start === todayIst && end === addDaysIst(todayIst, 6)` (`7 days` inclusive!)

**When user edits `<input type="date">` manually:**
1. If user changes `Start Date` to `nextStart` (valid `YYYY-MM-DD`) and `endDate` is non-empty with `nextStart > endDate`: auto-advance `endDate` to `nextStart` (syncing to a 1-day range instead of flashing an avoidable `end < start` error when moving a trip forward).
2. If user changes `Start Date` or `End Date` to `""` (cleared on Android/iOS): keep `""` in state without auto-rewriting, disable the CTA, and show a calm prompt (`"Select both start and end dates to continue"`).
3. If user picks `End Date < Start Date`, `days > 30`, `start < todayIst`, or `date > maxDateIst` (which iOS Safari's scroll-wheel allows despite `min`/`max` `[CITED: mdn/websearch]`): keep the entered value visible and render an accessible inline `role="alert"` error explaining the exact rule while keeping the StickyBottomBar CTA disabled.

### Pattern 3: SSR-Safe `sessionStorage` Draft + Duplicate-Free `history.pushState`/`popstate`
**What:** Render the initial SSR pass and first client paint identically (`step = 'catalog'`, `quantities = {}`, `startDate = ''`, `endDate = ''`, `phone = ''`) to guarantee zero React hydration mismatches `[CITED: nextjs.org/websearch]`. Immediately after mount in `useEffect`:
1. Read and sanitize `sessionStorage.getItem('rental_booking_draft_v1')` inside `try/catch`:
   - Clamp every quantity via `clampQuantity` against `initialServices` (dropping unknown/deactivated service IDs).
   - Validate stored `startDate`/`endDate` against `getTodayIst()`. If the saved draft is from a previous IST calendar day (`startDate < todayIst`), discard the stale dates (reset to `''` or `Today (1 day)` when entering Step 2) rather than restoring an invalid past booking.
   - Restore `step: 'dates'` only if `totalUnits > 0`; otherwise fall back to `'catalog'`.
   - Set a `hasHydratedRef.current = true` flag so the persistence `useEffect` never overwrites `sessionStorage` with empty initial state before the restore effect commits.
2. Synchronize browser history cleanly:
   - On forward transition (`catalog -> dates`): call `window.history.pushState({ bookingStep: 'dates' }, '')` **only if** `window.history.state?.bookingStep !== 'dates'` (prevents duplicate history entries on rapid double-taps `[CITED: websearch]`).
   - On `popstate`: read `event.state?.bookingStep` (default `'catalog'`), enforce `totalUnits > 0` guard for `'dates'`, and call `setStep(...)` — **never** call `pushState` inside the `popstate` callback `[CITED: websearch]`.
   - On UI `← Back` click (`DateStep` header or `"Change"` pill): if `window.history.state?.bookingStep === 'dates'`, call `window.history.back()` so the single `popstate` handler transitions cleanly and leaves zero orphan history entries on the stack. If `window.history.state?.bookingStep !== 'dates'` (e.g., page was refreshed while on Step 2 or running in a shallow test environment), fall back to `window.history.replaceState({ bookingStep: 'catalog' }, '')` + `setStep('catalog')` so the user is never trapped on Step 2.
   - Always return `() => window.removeEventListener('popstate', handlePopState)` from `useEffect` for React 19 Strict Mode double-mount safety `[CITED: websearch]`.

### Anti-Patterns to Avoid
- **`addDaysIst(todayIst, 3)` for "3 Days" preset:** Adding `3` days to `today` produces a **4-day** inclusive rental (`today`, `+1`, `+2`, `+3`). Inclusive `N`-day presets starting today end on `today + (N - 1)`.
- **Using `new Date(ymd)` or `toISOString().slice(0, 10)`:** Breaks between `00:00` and `05:29 IST` on UTC servers and fails round-trip validation on non-UTC devices.
- **Unconstrained `<input type="date">` inside flex/grid on iOS Safari:** Omitting `min-w-0 w-full` causes horizontal overflow past `360px`; omitting `text-base` (`16px`) triggers iOS Safari zoom; omitting `appearance-none` / `-webkit-date-and-time-value` leaves iOS Safari centering text or shrinking an empty date input `[CITED: webkit.org/websearch]`.
- **Reading `sessionStorage` in `useState(() => ...)` initializer:** Causes Next.js SSR/client hydration mismatch errors when `sessionStorage` contains a saved draft.
- **UI `← Back` calling `setStep('catalog')` without popping the pushed history entry:** Leaves `{ bookingStep: 'dates' }` on the history stack, causing Android's hardware Back button on Step 1 to behave inconsistently or trap the user.

<dont_hand_roll>
## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Mobile calendar popup grid | Custom 7-column JS month-grid calendar UI | Native `<input type="date">` + 4 quick presets (`D-01`) | Native OS date pickers handle locale accessibility, touch scrolling, and zero JS payload; locked by `D-01`. |
| IST timezone offset arithmetic (`+ 5.5 * 3600 * 1000`) | Manual millisecond offset hacks on `Date` | `Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' })` + `Date.UTC` | Built-in IANA `Asia/Kolkata` formatting is immune to host TZ differences (`UTC` vs `IST`) and standardizes `YYYY-MM-DD`. |
| Indian currency formatting | Regex comma insertion | Existing `formatInr()` / `formatDailyRate()` in `src/lib/format.ts` | Already tested with `en-IN` 2-2-3 grouping (`Rs 1,25,000`) `[VERIFIED: src/lib/__tests__/format.test.ts:13-15]`. |
| Quantity cap / daily estimate logic | Inline reducers inside `DateStep` | Existing `computeCatalogEstimate()` + new `computeMultiDayTotal()` in `src/lib/pricing.ts` | Single authoritative pricing module shared across Steps 1–3 and Phase 4 API. |

**Key insight:** Keep calendar date handling strictly as `YYYY-MM-DD` strings with `Date.UTC` day-index arithmetic — the moment you mix local `Date` instances with `YYYY-MM-DD` strings, `00:00–05:29 IST` and browser timezone bugs appear.
</dont_hand_roll>

<common_pitfalls>
## Common Pitfalls

### Pitfall 1: Inclusive Preset Off-by-One (`3 Days` = `+2`, `7 Days` = `+6`)
**What goes wrong:** Implementing `"3 Days"` as `endDate = addDaysIst(todayIst, 3)` yields `4 days (inclusive)` (e.g., Dec 13 to Dec 16 = 13, 14, 15, 16 = 4 days), contradicting the button label and charging an extra day.
**Why it happens:** Confusing exclusive elapsed nights (`end - start = 3`) with inclusive rental days (`end - start + 1 = 3`).
**How to avoid:** Anchor presets with `addDaysIst(todayIst, days - 1)`: `Today (1 day)` → `0` offset, `3 Days` → `+2` offset, `7 Days` → `+6` offset, `Tomorrow` → `start = +1`, `end = +1` (`1 day`). Assert exact `getInclusiveDays(start, end)` values (`1, 1, 3, 7`) in `dates.test.ts`.
**Warning signs:** Breakdown card displays `4 days (inclusive)` right after tapping `3 Days`.

### Pitfall 2: iOS Safari `<input type="date">` `min`/`max`, Alignment, Empty Height & Clear Quirks
**What goes wrong:** On iOS Safari: (a) scroll-wheel picker still allows scrolling past `min`/`max` attributes until validation runs `[CITED: mdn/websearch]`; (b) `<input type="date">` ignores `text-align: left` and centers text or collapses vertically when empty (`""`) `[CITED: webkit.org/websearch]`; (c) inputs inside flex containers blow past `360px` width without `min-w-0` `[CITED: websearch]`; (d) fonts `< 16px` trigger Safari auto-zoom `[CITED: websearch]`.
**Why it happens:** WebKit styles native date inputs via shadow DOM (`::-webkit-date-and-time-value`) and intrinsic minimum widths.
**How to avoid:**
1. Set `min-w-0 w-full max-w-full box-border min-h-11 text-base appearance-none` on both `<input type="date">` controls.
2. Add WebKit pseudo-element normalization in `src/app/globals.css`:
   ```css
   input[type='date']::-webkit-date-and-time-value {
     text-align: left;
     min-height: 1.5em;
   }
   ```
3. Treat `min` / `max` HTML attributes as progressive UX hints only, and always run `validateDateRange(startDate, endDate, todayIst)` in JS on every change so out-of-range iOS selections immediately show an inline error and disable the StickyBottomBar CTA.
**Warning signs:** Date text shifts center on iOS, empty field shrinks to a thin strip, or `scrollWidth > 360`.

### Pitfall 3: Impossible Calendar Dates (`2026-02-30`) Rolling Over Silently in `Date.UTC`
**What goes wrong:** `Date.UTC(2026, 1, 30)` does not throw — ECMAScript silently overflows it to `2026-03-02`.
**Why it happens:** `Date.UTC` normalizes out-of-bounds month/day arguments automatically.
**How to avoid:** In `parseYmdStrict(ymd)`, construct `const d = new Date(Date.UTC(y, m - 1, day))` and verify `d.getUTCFullYear() === y && d.getUTCMonth() === m - 1 && d.getUTCDate() === day`. Reject anything else as `INVALID_FORMAT`. This protects both Phase 2 and Phase 4 (`POST /api/leads`).
**Warning signs:** Passing `'2026-02-30'` to `getInclusiveDays` returns a number instead of `null`.

### Pitfall 4: React 19 Strict Mode, Hydration Mismatch, & Stale Overnight `sessionStorage`
**What goes wrong:** (a) Initializing `useState` from `sessionStorage` triggers Next.js hydration errors because SSR sees `{}` while client sees saved items; (b) React 19 Strict Mode runs `useEffect` twice in dev, causing a naive persistence effect to overwrite `sessionStorage` with `{}` before the restore effect runs, or registering duplicate `popstate` listeners; (c) a draft saved at `11:55 PM IST` becomes invalid at `12:05 AM IST` (`startDate < todayIst`).
**Why it happens:** Effects run post-mount and twice in dev Strict Mode; calendar midnight rolls over independently of browser tab lifetime.
**How to avoid:**
- Keep initial `useState` pure/empty (identical to SSR).
- Use a single `hasHydratedRef` guard before persisting to `sessionStorage`.
- Always clean up `window.removeEventListener('popstate', handlePopState)`.
- On restore from `sessionStorage`, check `startDate >= todayIst && endDate <= maxDateIst`; if stale, clear `startDate`/`endDate` so entering Step 2 defaults cleanly to `Today (1 day)`.
**Warning signs:** Hydration warning in Next.js dev console, saved items disappearing on refresh in dev mode, or `← Back` skipping two steps at once.

### Pitfall 5: Phase 1 `CatalogStep.test.tsx` `BookingFunnel` Assertion Breakage
**What goes wrong:** In Phase 1, `src/components/booking/__tests__/CatalogStep.test.tsx:124-164` tests `BookingFunnel` by clicking `Select Dates` and asserting `expect(notice).toHaveTextContent(/Phase 2/i)` `[VERIFIED: src/components/booking/__tests__/CatalogStep.test.tsx:157-160]`.
**Why it happens:** Phase 1 used a temporary `previewNotice` on Step 1 until Phase 2 implemented `DateStep`.
**How to avoid:** Explicitly update `CatalogStep.test.tsx` (moving/expanding `BookingFunnel` integration tests into `BookingFunnel.test.tsx`) as part of the Phase 2 plan so clicking `Select Dates` asserts transition to `Step 2 of 3 · Select Dates` and clicking `Continue` on Step 2 renders the Phase 2 preview banner (`"Contact step activates in Phase 3"`).
**Warning signs:** `vitest run` fails on `CatalogStep.test.tsx` after wiring Step 2 in `BookingFunnel.tsx`.

<code_examples>
## Code Examples

### 1. Pure IST Date Module (`src/lib/dates.ts`)
```typescript
// Source: MDN Intl.DateTimeFormat ('en-CA' + 'Asia/Kolkata') & Date.UTC pattern,
// verified against Node v24.21.0 UTC/IST midnight boundary behavior.

const MS_PER_DAY = 86_400_000;
const YMD_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

export const IST_TIMEZONE = 'Asia/Kolkata';
export const MAX_ADVANCE_DAYS = 365;
export const MAX_RENTAL_DAYS = 30;

export type DatePresetId = 'today' | 'tomorrow' | '3days' | '7days';

export type DateValidationErrorCode =
  | 'MISSING_DATES'
  | 'INVALID_FORMAT'
  | 'START_IN_PAST'
  | 'OUTSIDE_ONE_YEAR'
  | 'END_BEFORE_START'
  | 'EXCEEDS_MAX_DAYS';

export type DateValidationResult =
  | {
      valid: true;
      startDate: string;
      endDate: string;
      days: number;
    }
  | {
      valid: false;
      code: DateValidationErrorCode;
      message: string;
    };

const istYmdFormatter = new Intl.DateTimeFormat('en-CA', {
  timeZone: IST_TIMEZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

const utcShortLabelFormatter = new Intl.DateTimeFormat('en-IN', {
  timeZone: 'UTC',
  day: 'numeric',
  month: 'short',
});

const utcYearLabelFormatter = new Intl.DateTimeFormat('en-IN', {
  timeZone: 'UTC',
  day: 'numeric',
  month: 'short',
  year: 'numeric',
});

export function getTodayIst(now: Date = new Date()): string {
  return istYmdFormatter.format(now);
}

export function parseYmdToUtcMs(ymd: string): number | null {
  const match = YMD_PATTERN.exec(ymd);
  if (!match) return null;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const utcMs = Date.UTC(year, month - 1, day);
  const check = new Date(utcMs);

  if (
    check.getUTCFullYear() !== year ||
    check.getUTCMonth() !== month - 1 ||
    check.getUTCDate() !== day
  ) {
    return null;
  }
  return utcMs;
}

export function addDaysIst(ymd: string, days: number): string {
  const baseMs = parseYmdToUtcMs(ymd);
  if (baseMs === null || !Number.isFinite(days)) {
    throw new RangeError(`Invalid YYYY-MM-DD or days offset: ${ymd}, ${days}`);
  }
  const shifted = new Date(baseMs + Math.trunc(days) * MS_PER_DAY);
  const y = shifted.getUTCFullYear();
  const m = String(shifted.getUTCMonth() + 1).padStart(2, '0');
  const d = String(shifted.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getMaxAdvanceDateIst(todayIst: string = getTodayIst()): string {
  return addDaysIst(todayIst, MAX_ADVANCE_DAYS);
}

export function getInclusiveDays(startYmd: string, endYmd: string): number | null {
  const startMs = parseYmdToUtcMs(startYmd);
  const endMs = parseYmdToUtcMs(endYmd);
  if (startMs === null || endMs === null || endMs < startMs) {
    return null;
  }
  return Math.round((endMs - startMs) / MS_PER_DAY) + 1;
}

export function validateDateRange(
  startYmd: string,
  endYmd: string,
  todayIst: string = getTodayIst(),
): DateValidationResult {
  if (!startYmd || !endYmd) {
    return {
      valid: false,
      code: 'MISSING_DATES',
      message: 'Select both start and end dates to continue.',
    };
  }

  const startMs = parseYmdToUtcMs(startYmd);
  const endMs = parseYmdToUtcMs(endYmd);
  if (startMs === null || endMs === null) {
    return {
      valid: false,
      code: 'INVALID_FORMAT',
      message: 'Please enter valid rental dates.',
    };
  }

  if (startYmd < todayIst) {
    return {
      valid: false,
      code: 'START_IN_PAST',
      message: 'Start date cannot be in the past (IST).',
    };
  }

  const maxDateIst = getMaxAdvanceDateIst(todayIst);
  if (startYmd > maxDateIst || endYmd > maxDateIst) {
    return {
      valid: false,
      code: 'OUTSIDE_ONE_YEAR',
      message: 'Rental dates can be booked up to 1 year ahead.',
    };
  }

  if (endYmd < startYmd) {
    return {
      valid: false,
      code: 'END_BEFORE_START',
      message: 'End date cannot be earlier than start date.',
    };
  }

  const days = Math.round((endMs - startMs) / MS_PER_DAY) + 1;
  if (days > MAX_RENTAL_DAYS) {
    return {
      valid: false,
      code: 'EXCEEDS_MAX_DAYS',
      message: 'Maximum rental duration is 30 days. Call us for longer shoots.',
    };
  }

  return { valid: true, startDate: startYmd, endDate: endYmd, days };
}

export function buildPresetRange(
  preset: DatePresetId,
  todayIst: string = getTodayIst(),
): { startDate: string; endDate: string } {
  switch (preset) {
    case 'today':
      return { startDate: todayIst, endDate: todayIst };
    case 'tomorrow': {
      const tomorrow = addDaysIst(todayIst, 1);
      return { startDate: tomorrow, endDate: tomorrow };
    }
    case '3days':
      return { startDate: todayIst, endDate: addDaysIst(todayIst, 2) };
    case '7days':
      return { startDate: todayIst, endDate: addDaysIst(todayIst, 6) };
  }
}

export function getMatchingPresetId(
  startYmd: string,
  endYmd: string,
  todayIst: string = getTodayIst(),
): DatePresetId | null {
  const candidates: DatePresetId[] = ['today', 'tomorrow', '3days', '7days'];
  for (const id of candidates) {
    const range = buildPresetRange(id, todayIst);
    if (range.startDate === startYmd && range.endDate === endYmd) {
      return id;
    }
  }
  return null;
}

export function formatDateRangeLabel(startYmd: string, endYmd: string): string {
  const startMs = parseYmdToUtcMs(startYmd);
  const endMs = parseYmdToUtcMs(endYmd);
  if (startMs === null || endMs === null || endMs < startMs) {
    return '';
  }
  const days = Math.round((endMs - startMs) / MS_PER_DAY) + 1;
  const dayUnit = days === 1 ? 'day' : 'days';
  const sameYear = startYmd.slice(0, 4) === endYmd.slice(0, 4);
  const fmt = sameYear ? utcShortLabelFormatter : utcYearLabelFormatter;

  if (startYmd === endYmd) {
    return `${fmt.format(new Date(startMs))} · 1 day (inclusive)`;
  }
  return `${fmt.format(new Date(startMs))} – ${fmt.format(new Date(endMs))} · ${days} ${dayUnit} (inclusive)`;
}
```

### 2. Mobile 360px Native Date Input Styling (`src/app/globals.css` + `DateStep.tsx`)
```css
/* src/app/globals.css — prevent iOS Safari centered text and empty height collapse */
input[type='date']::-webkit-date-and-time-value {
  text-align: left;
  min-height: 1.5em;
}
```
```tsx
// Stacked full-width <input type="date"> in DateStep.tsx
<div className="min-w-0 w-full">
  <label
    htmlFor="rental-start-date"
    className="mb-1.5 block text-sm font-semibold text-slate-800"
  >
    Start Date
  </label>
  <input
    id="rental-start-date"
    type="date"
    min={todayIst}
    max={maxDateIst}
    value={startDate}
    onChange={(e) => onStartDateChange(e.target.value)}
    className="block w-full max-w-full min-w-0 min-h-11 appearance-none rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-base font-medium text-slate-900 box-border focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
  />
</div>
```

### 3. Safe `sessionStorage` + `History` API Sync Pattern (`BookingFunnel.tsx`)
```typescript
// Guarded hydration + duplicate-free pushState + popstate listener
const DRAFT_STORAGE_KEY = 'rental_booking_draft_v1';

// Inside BookingFunnel:
const hasHydratedRef = useRef(false);

useEffect(() => {
  const todayIst = getTodayIst();
  try {
    const raw = window.sessionStorage.getItem(DRAFT_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<BookingDraft>;
      if (parsed && parsed.version === 1) {
        const sanitizedQty = sanitizeQuantities(initialServices, parsed.quantities ?? {});
        const hasUnits = Object.values(sanitizedQty).some((q) => q > 0);
        setQuantities(sanitizedQty);
        if (typeof parsed.phone === 'string') setPhone(parsed.phone);

        const s = typeof parsed.startDate === 'string' ? parsed.startDate : '';
        const e = typeof parsed.endDate === 'string' ? parsed.endDate : '';
        const dateCheck = validateDateRange(s, e, todayIst);
        if (dateCheck.valid) {
          setStartDate(s);
          setEndDate(e);
        }

        if (parsed.step === 'dates' && hasUnits) {
          setStep('dates');
          if (!dateCheck.valid) {
            const def = buildPresetRange('today', todayIst);
            setStartDate(def.startDate);
            setEndDate(def.endDate);
          }
        }
      }
    }
  } catch {
    // Ignore storage quota or malformed JSON errors gracefully
  } finally {
    hasHydratedRef.current = true;
  }

  const handlePopState = (event: PopStateEvent) => {
    const target = event.state?.bookingStep;
    setPreviewNotice(false);
    setStep(target === 'dates' ? 'dates' : 'catalog');
  };

  window.addEventListener('popstate', handlePopState);
  return () => {
    window.removeEventListener('popstate', handlePopState);
  };
}, [initialServices]);
```

<sota_updates>
## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| `moment-timezone` / heavy calendar widgets for IST | Native `Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' })` + `Date.UTC` | Node 18+ / Baseline modern browsers | Zero bundle size, 100% deterministic `YYYY-MM-DD` output across client and Vercel UTC functions. |
| URL query string sync via `next/router` for funnel steps | Client state + `window.history.pushState`/`popstate` + `sessionStorage` | App Router (`next/navigation`) | Avoids server roundtrips or Next.js router reloads between funnel steps while honoring Android/browser Back natively. |
</sota_updates>

<open_questions>
## Open Questions (RESOLVED)

1. **RESOLVED: Default date pre-selection & preset anchor rules** — *(by `02-CONTEXT.md` Agent's Discretion)*
   - Pre-select `Today (1 day)` (`startDate = todayIst, endDate = todayIst`) when entering Step 2 if no dates are currently selected, so `1 day` and `Estimated total` display immediately; anchor `Today (1 day)`, `3 Days`, `7 Days` to `todayIst` (`Tomorrow` = `todayIst + 1 day` for 1 day).
2. **RESOLVED: Step 2 `"Continue"` behavior prior to Phase 3 (`ContactStep`)** — *(by `02-CONTEXT.md` Agent's Discretion)*
   - Render an accessible inline Phase 2 preview banner (`role="status"`, `"Contact step activates in Phase 3"`) mirroring Phase 1's Step 1 preview notice until Phase 3 wires `ContactStep`.
3. **RESOLVED: Auto-syncing `End Date` when `Start Date` advances past `End Date`**
   - If `nextStart >= todayIst && nextStart <= maxDateIst` and current `endDate` is non-empty with `nextStart > endDate`, auto-set `endDate = nextStart` (clamped cleanly to 1 day) to avoid momentary mobile error flashes; if user explicitly edits `End Date` to `< startDate` or `> 30 days`, display the inline `role="alert"` error and disable the CTA (`DATE-02`).
4. **RESOLVED: Physical 360px iOS Safari / Android Chrome rendering of `<input type="date">`**
   - Mitigated by `min-w-0 w-full max-w-full min-h-11 text-base appearance-none` + `::-webkit-date-and-time-value` CSS rules, paired with mandatory 360px real-phone verification checks in Phase 2 human QA / UAT before phase sign-off.
</open_questions>

## Environment Availability

| Dependency | Required By | Available | Version | Fallback |
|------------|------------|-----------|---------|----------|
| Node.js | Next.js 16 & Vitest | ✓ `[VERIFIED: local run]` | `v24.21.0` | — |
| npm | Script execution (`test:ci`, `build`, `lint`) | ✓ `[VERIFIED: local run]` | `11.19.0` | — |
| Vitest + Testing Library (`jsdom`) | Unit & component test suite | ✓ `[VERIFIED: npm run test:ci]` | `vitest 5.1.2` | — |
| Physical 360px iOS / Android device | Native `<input type="date">` & hardware Back QA | Manual UAT | — | Chrome DevTools 360×640 emulation during dev + real-phone QA at phase end |

**Missing dependencies with no fallback:**
- None for automated implementation and test verification.

## Validation Architecture

### Test Framework
| Property | Value |
|----------|-------|
| Framework | Vitest `5.1.2` + `@testing-library/react` `16.3.3` + `@testing-library/jest-dom` `8.0.0` `[VERIFIED: package.json:24-36]` |
| Config file | `vitest.config.mts` (`environment: 'jsdom'`, `setupFiles: ['./vitest.setup.ts']`) `[VERIFIED: vitest.config.mts:1-11]` |
| Quick run command | `npx vitest run src/lib/__tests__/dates.test.ts` |
| Full suite command | `npm run test:ci` (`vitest run`) `[VERIFIED: package.json:11]` |

### Phase Requirements → Test Map
| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| DATE-01 | `getTodayIst()` handles `18:29Z` vs `18:30Z` (`00:00 IST`) & `23:59Z` (`05:29 IST`); `validateDateRange` rejects `startDate < todayIst` (`START_IN_PAST`); `DateStep` sets `min={todayIst}` | unit + component | `npx vitest run src/lib/__tests__/dates.test.ts src/components/booking/__tests__/DateStep.test.tsx` | ❌ Wave 0 |
| DATE-02 | `validateDateRange` rejects `end < start` (`END_BEFORE_START`), `> +365` days (`OUTSIDE_ONE_YEAR`), `> 30` inclusive days (`EXCEEDS_MAX_DAYS`), impossible dates (`2026-02-30`), and empty `""` (`MISSING_DATES`); `StickyBottomBar` disables CTA on invalid dates | unit + component | `npx vitest run src/lib/__tests__/dates.test.ts src/components/booking/__tests__/DateStep.test.tsx src/components/booking/__tests__/StickyBottomBar.test.tsx` | ❌ Wave 0 (`StickyBottomBar.test.tsx` exists ✅, extend) |
| DATE-03 | `getInclusiveDays` returns `1` for same day & `3` for 3-day span across month/leap boundaries; `computeMultiDayTotal` multiplies `dailyTotal * days`; `DateStep` breakdown card & `StickyBottomBar` update live | unit + component | `npx vitest run src/lib/__tests__/dates.test.ts src/lib/__tests__/pricing.test.ts src/components/booking/__tests__/DateStep.test.tsx src/components/booking/__tests__/StickyBottomBar.test.tsx` | ❌ Wave 0 (`pricing.test.ts` & `StickyBottomBar.test.tsx` exist ✅, extend) |
| DATE-04 | 2×2 preset grid (`Today (1 day)`, `Tomorrow`, `3 Days`, `7 Days`) sets exact IST ranges (`+0`, `+1..+1`, `+0..+2`, `+0..+6`), exposes `aria-pressed`, and clears active preset highlight when inputs are edited manually | unit + component | `npx vitest run src/lib/__tests__/dates.test.ts src/components/booking/__tests__/DateStep.test.tsx` | ❌ Wave 0 |
| DATE-05 | `BookingFunnel` transitions `catalog -> dates` via `pushState`, returns `dates -> catalog` on both `← Back` click (`history.back`) and `popstate` without losing `quantities` or `startDate`/`endDate`, and restores/sanitizes `BookingDraft` from `sessionStorage` cleanly | component integration | `npx vitest run src/components/booking/__tests__/BookingFunnel.test.tsx` | ❌ Wave 0 (update `CatalogStep.test.tsx` Phase 1 notice test) |

### Sampling Rate
- **Per task commit:** `npx vitest run <affected-test-files>`
- **Per wave merge:** `npm run test:ci && npm run lint`
- **Phase gate:** `npm run test:ci && npm run lint && npm run build` green before `/gsd-verify-work` + manual 360px real-phone check

### Wave 0 Gaps
- [ ] `src/lib/__tests__/dates.test.ts` — covers `DATE-01`, `DATE-02`, `DATE-03`, `DATE-04` pure IST utilities (including `TZ` UTC boundary tests, leap years, `2026-02-30` strict rejection, presets)
- [ ] `src/lib/__tests__/pricing.test.ts` — add test cases for `computeMultiDayTotal` (`dailyTotal * days`)
- [ ] `src/components/booking/__tests__/DateStep.test.tsx` — covers `D-01`..`D-04` (`min`/`max`, `text-base` `min-h-11` inputs, `2×2` presets, breakdown card, `role="alert"` inline errors, equipment recap `"Change"` button)
- [ ] `src/components/booking/__tests__/StickyBottomBar.test.tsx` — add Step 2 multi-day `Rs X` display and `isCtaDisabled` invalid-date test cases while keeping existing Phase 1 tests passing
- [ ] `src/components/booking/__tests__/BookingFunnel.test.tsx` — covers Step 1 → Step 2 transition, `← Back`, `popstate`, `sessionStorage` draft save/restore + stale-date reset, and Phase 2 inline `"Contact step activates in Phase 3"` preview banner
- [ ] `src/components/booking/__tests__/CatalogStep.test.tsx` — update lines 123–164 so Phase 1 `BookingFunnel` preview assertion reflects Phase 2's Step 2 transition cleanly (or keep `CatalogStep` unit tests in `CatalogStep.test.tsx` and move `BookingFunnel` tests to `BookingFunnel.test.tsx`)

## Security Domain

### Applicable ASVS Categories

| ASVS Category | Applies | Standard Control |
|---------------|---------|-----------------|
| V2 Authentication | no | Unauthenticated public lead-capture flow in v1 |
| V3 Session Management | no | Tab-scoped `sessionStorage` holds only non-sensitive draft UI selections (`quantities`, `startDate`, `endDate`, `phone`) |
| V4 Access Control | no | No DB mutations or admin endpoints in Phase 2 |
| V5 Input Validation | yes | Strict `YYYY-MM-DD` regex + calendar round-trip check (`parseYmdToUtcMs`), bounded `1..30` day and `+365` advance checks (`validateDateRange`), and re-sanitization/clamping of `sessionStorage` drafts on restore |
| V6 Cryptography | no | No cryptographic operations in Phase 2 |

### Known Threat Patterns for Client Date & Draft Flow

| Pattern | STRIDE | Standard Mitigation |
|---------|--------|---------------------|
| Client `sessionStorage` / DevTools tampering (`price_per_day`, negative `days`, `qty > max_qty`) | Tampering | Re-clamp restored quantities via `clampQuantity` against server-fetched `initialServices`; re-validate restored dates via `validateDateRange`; Phase 4 server route re-fetches DB prices and re-runs `dates.ts` |
| Calendar overflow / malformed date strings (`2026-02-30`) | Tampering / Validation Bypass | `parseYmdToUtcMs` verifies `UTCFullYear`/`UTCMonth`/`UTCDate` match input parts identically before arithmetic |

<sources>
## Sources

### Primary (HIGH confidence)
- In-repo files read this session: `src/types/booking.ts`, `src/lib/format.ts`, `src/lib/pricing.ts`, `src/components/booking/BookingFunnel.tsx`, `src/components/booking/StickyBottomBar.tsx`, `src/components/booking/ServiceCard.tsx`, `src/app/page.tsx`, `src/app/layout.tsx`, `src/app/globals.css`, `package.json`, `vitest.config.mts`, and existing `__tests__` files.
- Local Node.js `v24.21.0` runtime verification of `Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' })` across `18:29:59Z`, `18:30:00Z`, `23:59:59Z`, and leap-year `Date.UTC(2024, 1, 29 + 365)`.

### Secondary (MEDIUM confidence)
- `.planning/research/PITFALLS.md`, `.planning/research/ARCHITECTURE.md`, `.planning/research/FEATURES.md`, `.planning/research/SUMMARY.md` (prior session official-doc synthesis for MDN `Date`/`Intl`, WebKit `VisualViewport`, and Next.js App Router).

### Tertiary (LOW confidence - needs real-device validation)
- Web search results for `<input type="date">` `min`/`max` enforcement on iOS Safari vs Android Chrome, `-webkit-date-and-time-value` alignment/empty-height CSS, `min-w-0 w-full` flex/grid fix, and Next.js App Router `history.pushState`/`popstate` + `sessionStorage` hydration patterns (require 360px physical device UAT at end of Phase 2).
</sources>

<metadata>
## Metadata

**Research scope:**
- Core domain: `Asia/Kolkata` `YYYY-MM-DD` date math & validation (`src/lib/dates.ts`)
- Mobile UI: 360px stacked native `<input type="date">` + `2×2` preset grid + live breakdown card (`DateStep.tsx`) + `StickyBottomBar` multi-day mode
- Navigation & State: `BookingFunnel` History API (`pushState`/`popstate`), `← Back`, and SSR-safe `sessionStorage` draft sync
- Validation: Complete Nyquist Vitest + Testing Library test architecture

**Confidence breakdown:**
- IST Date Math (`src/lib/dates.ts`): HIGH — verified directly against Node `v24.21.0` and `pricing.ts` contracts
- Architecture & Step Navigation: HIGH — grounded in existing `BookingFunnel.tsx` / `StickyBottomBar.tsx` code and React 19 / Next.js 16 SSR boundaries
- Mobile Browser `<input type="date">` Quirks: MEDIUM-LOW — grounded in web documentation; iOS Safari & Android Chrome visual rendering must be confirmed during end-of-phase 360px UAT

**Research date:** 2026-12-13
**Valid until:** 2027-01-12 (30 days — stable web platform & Next.js 16/React 19 stack)
</metadata>

---

*Phase: 02-ist-date-selection-and-step-navigation*
*Research completed: 2026-12-13*
*Ready for planning: yes*
