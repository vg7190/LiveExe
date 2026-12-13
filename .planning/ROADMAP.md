# Roadmap: Rental Booking Lead-Capture Website

## Overview

Build a mobile-first, single-page equipment and crew rental lead-capture web application (`Catalog → Dates → Contact → Thank You`) in five sequential phases, allowing the owner to test each milestone on a real 360px phone before advancing. The journey moves from database privacy and the 360px catalog foundation, through IST date selection and modular Indian mobile contact capture, to server-authoritative lead persistence with Resend email alerts, and finally mobile keyboard/image polish and custom-domain production launch.

## Phases

**Phase Numbering:**
- Integer phases (1, 2, 3): Planned milestone work
- Decimal phases (2.1, 2.2): Urgent insertions (marked with INSERTED)

Decimal phases appear between their surrounding integers in numeric order.

- [x] **Phase 1: Project Setup, Database Privacy & 360px Catalog** - Supabase schema, RLS column privacy, 7 seeded services, 360px catalog tiles, quantity controls, and sticky total bar (completed 2026-12-12)
- [x] **Phase 2: IST Date Selection & Step Navigation** - `Asia/Kolkata` date selection, 1-tap presets, inclusive day calculation, estimate recalculation, and back navigation with state preservation (completed 2026-12-13)
- [ ] **Phase 3: Modular Contact Step & Turnstile Widget** - OTP-ready `ContactStep` with `+91` Indian mobile normalization/validation, Cloudflare Turnstile widget, and `"Call me"` gating
- [ ] **Phase 4: Lead Creation API, Rate Limiting & Resend Alerts** - Server-authoritative `POST /api/leads` with honeypot, Turnstile verify, Postgres rate limits, DB-first lead save, and `LARGE ORDER` Resend email with retry
- [ ] **Phase 5: Mobile Polish, Thank-You Screen & Production Launch** - Keyboard-aware sticky bar, `next/image` optimization, thank-you summary screen, custom domain DNS, and live 360px QA

## Phase Details

### Phase 1: Project Setup, Database Privacy & 360px Catalog
**Goal**: Visitors on a 360px mobile phone can browse the 7 active seeded rental services with configurable branding, adjust quantities cleanly, and see a live estimated total in a sticky bottom bar while internal cost/ownership columns and leads remain strictly private in Supabase.
**Mode:** mvp
**Depends on**: Nothing (first phase)
**Requirements**: CAT-01, CAT-02, CAT-03, CAT-04, CAT-05, SEC-01, SEC-02, SEC-07, LAUN-01
**Success Criteria** (what must be TRUE):
  1. Visitor on a 360px mobile screen sees the configured placeholder brand name and all 7 active seeded rental services (cameras, HD setups, jimmy camera jib, drones, LCD TVs, photographers, videographers) with images, names, and `Rs X / day` Indian comma formatting with zero horizontal overflow.
  2. Visitor can adjust item quantities with `>=44×44px` `+/-` stepper buttons or by typing directly into a numeric input (`>=16px` font, auto-selecting on focus, allowing temporary empty input), cleanly capped at `min(100, max_qty ?? 100)`, with selected cards displaying an active highlight and live per-card daily subtotal.
  3. Sticky bottom bar (with `env(safe-area-inset-bottom)` clearance) displays a compact selection summary, live `Estimated total`, and `"Final price confirmed on call"` disclaimer, keeping its primary action button disabled until at least one item has `qty > 0`.
  4. Unauthenticated (`anon`) Supabase queries can read only active services' customer-facing columns (`public_services`) and are blocked from reading `owned_in_house`, `internal_cost_per_day`, inactive services, or `leads`, with all API keys and secrets kept strictly in environment variables.
**Plans:** 4 plans

Plans:
- [x] 01-01-PLAN.md — Package legitimacy gate, Next.js 16 + Tailwind v4 + Vitest scaffold & public_services SSR tracer
- [x] 01-02-PLAN.md — Supabase schema, column-level RLS privacy, 7-service seed SQL & 4:3 placeholder SVGs
- [x] 01-03-PLAN.md — Indian currency formatting, clamping, 360px 2-column catalog UI, sticky bar & Vitest suite
- [x] 01-04-PLAN.md — Full build/secret-scan verification & live Supabase/360px phone check
**UI hint**: yes

### Phase 2: IST Date Selection & Step Navigation
**Goal**: Visitors can pick valid IST rental dates via quick presets or date inputs, see the inclusive day count and estimated total recalculate live, and navigate backward between steps without losing selections.
**Mode:** mvp
**Depends on**: Phase 1
**Requirements**: DATE-01, DATE-02, DATE-03, DATE-04, DATE-05
**Success Criteria** (what must be TRUE):
  1. Visitor cannot select dates prior to today in India Standard Time (`Asia/Kolkata`), end dates earlier than the start date (`end >= start`), dates more than 1 year ahead, or rentals exceeding 30 inclusive days.
  2. Visitor can tap quick 1-tap presets (`Today (1 day)`, `Tomorrow`, `3 Days`, `7 Days`) or edit start/end date inputs directly and immediately see the inclusive day count (`end - start + 1`, same-day = `1 day`) and `Estimated total` recalculate live.
  3. Visitor can tap `← Back` or use the phone/browser Back button across steps without losing selected items, quantities, dates, or entered phone number.
**Plans:** 4 plans

Plans:
- [x] 02-01-PLAN.md — Vertical tracer: Step 1 → Step 2 IST date domain (`src/lib/dates.ts`), `DateStep`, & unit tests
- [x] 02-02-PLAN.md — Multi-day `StickyBottomBar`, `computeMultiDayTotal`, Safari date CSS, & component tests
- [x] 02-03-PLAN.md — History API (`pushState`/`popstate`), `sessionStorage` draft sync, & `BookingFunnel` integration tests
- [x] 02-04-PLAN.md — Full build/secret-scan verification & 360px real-phone IST date/Back QA
**UI hint**: yes

### Phase 3: Modular Contact Step & Turnstile Widget
**Goal**: Visitors can enter or paste an Indian mobile number inside an OTP-ready modular contact step with invisible/smart Turnstile verification and a properly gated "Call me" submit button.
**Mode:** mvp
**Depends on**: Phase 2
**Requirements**: CONT-01, CONT-02, CONT-03, CONT-04
**Success Criteria** (what must be TRUE):
  1. `ContactStep` is isolated behind a clean modular component interface so SMS OTP verification can be plugged in post-v1 without rewriting catalog, date, or submission flows.
  2. Visitor sees a locked `+91` prefix and can type or paste an Indian mobile number with `+91`, `91`, `0`, spaces, or dashes stripped automatically without premature mid-typing validation errors.
  3. `"Call me"` button remains disabled until the normalized 10-digit number matches `^[6-9]\d{9}$`, and locks against double-taps while a submission is in flight.
  4. Cloudflare Turnstile runs in invisible/smart-challenge mode on the contact step, automatically resetting expired (`300s`) or failed tokens and presenting a clear retry prompt if blocked.
**Plans**: TBD
**UI hint**: yes

### Phase 4: Lead Creation API, Rate Limiting & Resend Alerts
**Goal**: Validated submissions pass server-side Turnstile, honeypot, and atomic Postgres rate-limit checks, save leads with server-recomputed DB pricing before sending idempotent Resend owner emails, and never lose a lead on email failure.
**Mode:** mvp
**Depends on**: Phase 3
**Requirements**: SEC-03, SEC-04, SEC-05, SEC-06, LEAD-01, LEAD-02, LEAD-03, LEAD-04
**Success Criteria** (what must be TRUE):
  1. `POST /api/leads` silently drops submissions with a filled hidden honeypot (without saving or emailing), and verifies the Cloudflare Turnstile token via `/siteverify` before creating a lead or incrementing rate-limit counters.
  2. Server enforces atomic Postgres-backed rate limits (max 3 submissions/hour per IP and max 1 submission/10 minutes per normalized 10-digit phone) and validates all quantities, IST date bounds (`1..30` inclusive days, not past, `<= 1` year ahead), and phone format while recomputing `days`, item snapshots, and `estimated_total` from authoritative database prices.
  3. Server inserts the validated lead row into Supabase `leads` BEFORE attempting to send the email so email failures never lose a captured lead, and still returns confirmation to the caller.
  4. Owner receives a Resend email containing a `tel:` link to the customer phone, itemized quantities & rates, dates, inclusive days, and estimated total—with subject containing phone and formatted total, prefixed `LARGE ORDER` when any item `qty >= 10`—and failed sends are logged and retried once with `idempotencyKey` (`lead-notify/<leadId>`).
**Plans**: TBD

### Phase 5: Mobile Polish, Thank-You Screen & Production Launch
**Goal**: Visitors experience a polished 360px mobile flow with keyboard-aware sticky bars, fast optimized images, and a clear confirmation summary screen, deployed on a custom domain with verified DNS and production Turnstile keys.
**Mode:** mvp
**Depends on**: Phase 4
**Requirements**: CAT-06, CONT-05, LAUN-02, LAUN-03
**Success Criteria** (what must be TRUE):
  1. Sticky bottom bar automatically tucks away whenever a mobile virtual keyboard is open over a numeric quantity or phone input so inputs and buttons are never obscured on 360px Android or iOS screens.
  2. After successful submission, visitor sees a thank-you screen reading `"We will call you shortly"`, a full itemized order summary (items, quantities, dates, days, estimated total, phone), and a `"Start new inquiry"` button that cleanly resets the flow.
  3. Service images render through `next/image` configured for Vercel Hobby limits (`webp`, `minimumCacheTTL: 86400`, explicit `sizes`, Supabase `remotePatterns`) inside fixed aspect-ratio placeholders with zero layout shift.
  4. Production deployment passes live 360px real-phone QA (Android & iOS) on the custom Vercel domain with production Cloudflare Turnstile keys and verified Resend DNS (SPF/DKIM/DMARC) delivering alerts to the owner's primary inbox.
**Plans**: TBD
**UI hint**: yes

## Progress

**Execution Order:**
Phases execute in numeric order: 1 → 2 → 3 → 4 → 5

| Phase | Plans Complete | Status | Completed |
|-------|----------------|--------|-----------|
| 1. Project Setup, Database Privacy & 360px Catalog | 4/4 | Complete | 2026-12-12 |
| 2. IST Date Selection & Step Navigation | 4/4 | Complete | 2026-12-13 |
| 3. Modular Contact Step & Turnstile Widget | 0/TBD | Not started | - |
| 4. Lead Creation API, Rate Limiting & Resend Alerts | 0/TBD | Not started | - |
| 5. Mobile Polish, Thank-You Screen & Production Launch | 0/TBD | Not started | - |
