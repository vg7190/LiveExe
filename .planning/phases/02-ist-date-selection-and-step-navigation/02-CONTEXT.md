# Phase 2: IST Date Selection & Step Navigation - Context

**Gathered:** 2026-12-13
**Status:** Ready for planning

<domain>
## Phase Boundary

Deliver Step 2 (`DateStep`) of the booking funnel with India Standard Time (`Asia/Kolkata`) date boundaries, 1-tap quick presets, inclusive calendar-day calculation, live `Estimated total` recalculation (`dailyTotal × days`), and backward step navigation (`← Back` button, browser/Android hardware Back via `history.pushState`/`popstate`, and `sessionStorage` draft preservation) across steps without losing user selections.

</domain>

<decisions>
## Implementation Decisions

### Date Picker Layout on 360px
- **D-01:** Use **native mobile `<input type="date">` controls paired with 1-tap presets** rather than a custom inline calendar grid so iOS/Android users get their familiar OS calendar picker with zero extra bundle bloat.
- **D-02:** Arrange `Start Date` and `End Date` as **stacked full-width fields** (`Start Date` above `End Date`, `>=44px` height, `text-base` `16px` font to prevent iOS auto-zoom) so date text never clips on `360px` screens.
- **D-03:** Render the 4 quick 1-tap presets (`Today (1 day)`, `Tomorrow`, `3 Days`, `7 Days`) in a **2×2 button grid** above the date inputs (`>=44px` tap height, zero horizontal scrolling).
- **D-04:** Display a **clear duration & breakdown card** directly below the date inputs showing the formatted range + inclusive days (e.g., `13 Dec – 15 Dec · 3 days (inclusive)`) and the multiplication breakdown (`Daily rate × 3 days = Estimated total`).

### Shared IST Date Domain & Bounds (from Project Init & Research)
- **D-05:** Anchor "today" strictly to `Asia/Kolkata` (`Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' })`) and perform all calendar math on pure `YYYY-MM-DD` strings using `Date.UTC(y, m - 1, d)` — **Reversibility:** costly — `src/lib/dates.ts` will be imported verbatim by Phase 4 `POST /api/leads` server validation, so client and server date rules must match identically.
- **D-06:** Enforce past dates disabled (`start >= todayIST`), `end >= start`, max 1 year ahead (`todayIST + 365 days`), and max 30 inclusive calendar days (`end - start + 1 <= 30`, same day = `1 day`).

### Step Navigation & Draft Preservation
- **D-07:** Support visible `← Back` header/step navigation AND Android/browser hardware Back via `history.pushState` / `popstate`, persisting selected item quantities, dates, and future contact draft fields in `sessionStorage` so navigating back or switching apps preserves selections (`DATE-05`).
- **D-08:** Extend `StickyBottomBar` (`src/components/booking/StickyBottomBar.tsx`) cleanly so on Step 2 it displays the live multi-day `Estimated total` (`Rs X` for `N days`, plus `"Final price confirmed on call"`) and disables its CTA whenever the date range is missing or invalid.

### Agent's Discretion
- **Default Date Pre-Selection & Preset Anchors:** User did not select these optional areas for deep-dive; pre-select `Today (1 day)` by default on first entry to Step 2 (so `1 day` and `Estimated total` show immediately) and anchor `Today (1 day)`, `3 Days`, `7 Days` from `todayIST` (`Tomorrow` = `todayIST + 1 day` for 1 day), keeping both date inputs freely editable afterward.
- **Equipment Recap & Step 2 CTA Preview:** Show a compact selected-items summary banner/pill on Step 2 with a `"Change"` / `← Back` return to Step 1, and when `"Continue"` is tapped in Phase 2, show an accessible inline Phase 2 preview banner (`"Contact step activates in Phase 3"`) mirroring Phase 1's Step 1 preview behavior until Phase 3 adds `ContactStep`.

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Project Scope & Requirements
- `.planning/PROJECT.md` — Core value, constraints, pricing formula, and 5-phase cadence
- `.planning/REQUIREMENTS.md` — Phase 2 requirements (`DATE-01`..`DATE-05`)
- `.planning/ROADMAP.md` — Phase 2 goal, MVP mode, and 3 success criteria

### Prior Phase Context & Architecture
- `.planning/phases/01-project-setup-database-privacy-and-360px-catalog/01-CONTEXT.md` — Light theme, `Rs X / day` `en-IN` formatting, `360px` baseline
- `.planning/research/SUMMARY.md` — Cross-domain Phase 2 synthesis (`dates.ts`, `popstate` + `sessionStorage`)
- `.planning/research/ARCHITECTURE.md` — `src/lib/dates.ts` shared client/server boundary and `BookingFunnel` step state
- `.planning/research/PITFALLS.md` — UTC vs. IST `00:00–05:29` midnight off-by-one trap, `<16px` input zoom, Android back trap
- `.planning/research/FEATURES.md` — Quick date presets, inclusive day semantics, back-navigation draft sync

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `src/types/booking.ts` — Currently defines `PublicService`, `CatalogQuantities`, `CatalogEstimate`; extend cleanly for `BookingStep`, `DateRangeSelection`, and `BookingDraft`.
- `src/lib/format.ts` — Provides `formatInr()` and `formatDailyRate()` (`en-IN`).
- `src/lib/pricing.ts` — Provides `computeCatalogEstimate()` (`dailyTotal`); extend or add multi-day estimate helper (`dailyTotal * days`).
- `src/components/booking/StickyBottomBar.tsx` — Already accepts optional `ctaLabel` prop (`pb-safe`, `"Final price confirmed on call"`), ready to support multi-day display (`days` / total `Rs X`).
- `src/components/booking/BookingFunnel.tsx` — Client funnel shell currently holding `quantities` and `Step 1 of 3 · Select Equipment` header; ready to orchestrate `catalog` ↔ `dates` steps and `history`/`sessionStorage` sync.

### Established Patterns
- Clean high-contrast light theme (`bg-slate-50`, `bg-white`, `border-slate-200`, `text-slate-900`, `bg-blue-600` primary CTA).
- `>=44px` (`min-h-11` / `h-11`) tap targets and `>=16px` (`text-base`) inputs to prevent iOS Safari zoom.
- Co-located Vitest + React Testing Library specs under `__tests__/` directories.

### Integration Points
- `BookingFunnel.tsx` transitions from `Step 1` (`Select Dates` CTA) to `Step 2` (`DateStep`), updates `StickyBottomBar` with inclusive `days` and `dailyTotal * days`, and wires `← Back` + `popstate` back to `Step 1`.
- `src/lib/dates.ts` will be reused directly by Phase 4 `POST /api/leads` for identical server-side IST date validation and inclusive day calculation.

</code_context>

<specifics>
## Specific Ideas

- At `360px` width, stacked full-width `<input type="date">` controls with `text-base` (`16px`) prevent Android/iOS date text clipping and iOS zoom.
- Inclusive day label should explicitly show `(inclusive)` (e.g., `13 Dec – 15 Dec · 3 days (inclusive)`) so customers never confuse per-day rentals with hotel nights.

</specifics>

<deferred>
## Deferred Ideas

None — discussion stayed within phase scope.

</deferred>

---

*Phase: 02-ist-date-selection-and-step-navigation*
*Context gathered: 2026-12-13*
