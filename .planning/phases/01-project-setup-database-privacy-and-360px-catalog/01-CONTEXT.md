# Phase 1: Project Setup, Database Privacy & 360px Catalog - Context

**Gathered:** 2026-12-11
**Status:** Ready for planning

<domain>
## Phase Boundary

Deliver the Next.js App Router + TypeScript + Tailwind CSS v4 + Supabase Postgres foundation, enforce strict row-level and column-level privacy for `services` and `leads`, seed the 7 initial rental service types with placeholder images, and build the 360px mobile-first catalog grid with `+/-` + numeric quantity controls and a sticky bottom bar showing the running estimated total.

</domain>

<decisions>
## Implementation Decisions

### Catalog Card Layout & Visual Style
- **D-01:** Use a **2-column tile grid** on 360px mobile screens so the 7 seeded items fit compactly across 4 rows, with each card displaying image, service name, `Rs X / day`, and stacked `+/-` + typeable numeric input underneath.
- **D-02:** Use **4:3 landscape card images** inside fixed aspect-ratio containers to fit cameras, jibs, drones, and LCD TVs naturally with zero layout shift (CLS).
- **D-03:** Keep **all tiles uniform half-width** (`col-span-1`) in the 2-column grid — even when the last row has 1 item (7th item) or when services are added/removed in Supabase later.

### Carried-Forward Foundation & Catalog Rules (from Project Init)
- **D-04:** Database schema and column-level privacy (`public_services` view / `REVOKE` + `GRANT SELECT` on public columns only) MUST keep `services.owned_in_house`, `services.internal_cost_per_day`, inactive services, and all of `leads` strictly inaccessible to `anon` / browser callers — **Reversibility:** costly — database RLS and view/column grants form the public API boundary consumed by catalog queries and future phases.
- **D-05:** Format all daily prices and totals with `Rs X / day` in Indian comma grouping (`en-IN`, e.g., `Rs 1,500 / day`) and display the `"Final price confirmed on call"` disclaimer in the sticky bottom bar.
- **D-06:** Combine `+/-` stepper buttons (`>=44×44px` tap targets) with a typeable numeric input (`inputMode="numeric"`, `>=16px` font size, auto-selecting on focus, allowing temporary empty string while typing, coercing empty to `0` on blur), capped cleanly at `min(100, services.max_qty ?? 100)`.
- **D-07:** Show a subtle active highlight and live per-card daily subtotal (`Rs X / day`) when `qty > 0`, plus a compact selection summary in the sticky bottom bar (`env(safe-area-inset-bottom)` clearance) with its primary button disabled until at least one item has `qty > 0`.
- **D-08:** Use a configurable placeholder brand name via environment variable/config and seed the 7 initial services (cameras, HD setups, jimmy camera jib, drones, LCD TVs, photographers, videographers) with clean local placeholder images.

### Agent's Discretion
- **Visual Theme:** User selected "You decide — Choose whichever has better contrast and readability on mobile." Use a **clean, high-contrast light theme** (bright white cards on soft neutral gray surface, crisp dark slate typography, bold primary accent CTA) so event/shoot customers can read rates outdoors in daylight.
- **Top Header, Empty/Error States, Seed Order & Prices, Sticky Bar Phase 1 CTA:** User did not select these optional gray areas for deep-dive; implement clean minimal top header with brand name + step indicator, graceful empty/load-error fallback, sensible Indian daily placeholder rates across the 7 seeded categories, and `"Per-day estimate"` phrasing with `"Next"` (or `"Select Dates"`) action cleanly wired to Phase 1 completion preview.

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Project Scope & Requirements
- `.planning/PROJECT.md` — Core value, constraints, DB schema (`services`, `leads`), security & scope rules
- `.planning/REQUIREMENTS.md` — Phase 1 requirements (`CAT-01`..`CAT-05`, `SEC-01`, `SEC-02`, `SEC-07`, `LAUN-01`)
- `.planning/ROADMAP.md` — Phase 1 goal, MVP mode, and 4 success criteria

### Architecture & Research Findings
- `.planning/research/SUMMARY.md` — Cross-domain synthesis and Phase 1 risk front-loading
- `.planning/research/STACK.md` — Next.js 16, React 19, Tailwind v4, `@supabase/supabase-js`, `server-only`, `lucide-react`, native `Intl`
- `.planning/research/ARCHITECTURE.md` — `public_services` view (`security_invoker = on`), `REVOKE`/`GRANT SELECT` defense-in-depth, Server Component catalog load, `BookingFunnel`/`CatalogStep`/`StickyBottomBar` boundaries
- `.planning/research/PITFALLS.md` — PostgREST `?select=*` column leak prevention, `force-dynamic` catalog freshness, `360px` overflow/`tabular-nums`, iOS `<16px` input zoom prevention
- `.planning/research/FEATURES.md` — Combined stepper + numeric input UX, active subtotal highlight, safe-area sticky bar details

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- None yet — greenfield project (`c:\liveExe` currently contains only `.planning/`, `GEMINI.md`, and `gsd-core/`).

### Established Patterns
- None yet — Phase 1 establishes the Next.js App Router, Tailwind CSS v4, Supabase migration/client, and `BookingFunnel` component foundation.

### Integration Points
- `app/page.tsx` (`force-dynamic` Server Component) reads active customer-safe rows from Supabase `public_services` and passes `PublicService[]` to the client `BookingFunnel` shell.
- Local placeholder images in `public/images/services/` (for the 7 seeded items) keep Phase 1 fast and zero-cost while remaining easy to swap for Supabase Storage URLs in Supabase Dashboard later.

</code_context>

<specifics>
## Specific Ideas

- Mobile-first baseline tested at `360px` viewport width; every numeric input uses `>=16px` font size to avoid iOS Safari auto-zoom.
- Capacity is effectively unlimited (owner outsources excess demand); never display "out of stock" badges or stock counts.
- Explain any technical choices in plain language and provide explicit step-by-step real-phone testing instructions at the end of Phase 1.

</specifics>

<deferred>
## Deferred Ideas

None — discussion stayed within phase scope.

</deferred>

---

*Phase: 01-project-setup-database-privacy-and-360px-catalog*
*Context gathered: 2026-12-11*
