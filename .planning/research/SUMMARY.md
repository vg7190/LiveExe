# Project Research Summary

**Project:** Rental Booking Lead-Capture Website
**Domain:** Mobile-first single-page equipment & crew rental lead-capture web app (India, IST/INR, serverless)
**Researched:** 2026-12-11
**Confidence:** MEDIUM

## Executive Summary

This product is a high-conversion, zero-login mobile lead-capture funnel for an Indian equipment and crew rental business (cameras, HD setups, jimmy jibs, drones, LCD TVs, photographers, and videographers). Rather than functioning as an e-commerce checkout or inventory-locking portal—which introduces heavy friction and breaks down when orders are fulfilled via outsourcing and phone negotiation—experts build this category as a fast, single-page multi-step estimator (`Catalog → Dates → Contact → Thank You`) anchored by a persistent sticky bottom bar showing a live `Estimated total` and a clear `"Final price confirmed on call"` disclaimer. The primary technical goal is eliminating 360px mobile friction while ensuring that every submitted lead is server-validated, spam-hardened, and durably stored in Postgres before an owner email alert is dispatched.

The recommended approach uses **Next.js (App Router) + React + TypeScript + Tailwind CSS v4** deployed on **Vercel**, backed by **Supabase Postgres** (RLS + column-level grants + atomic RPC rate limiting), **Cloudflare Turnstile** (invisible/managed bot protection), and **Resend** (idempotent owner notifications). Keeping the multi-step flow inside a single client boundary (`BookingFunnel`) with `sessionStorage` + `history.pushState`/`popstate` synchronization preserves selections across Android/browser back navigation, while isolating `ContactStep` behind a clean prop interface (`ContactVerificationPayload`) allows plugging in SMS OTP verification post-v1 without touching catalog, pricing, or email logic. Public catalog reads use an explicit `public_services` view (`security_invoker = on`) with `force-dynamic` (or short ISR) so pricing updates in Supabase appear immediately, and `POST /api/leads` serves as the sole authoritative boundary for price lookup, IST date calculation, rate limiting, and persistence.

The key risks are security leakage, timezone drift, serverless ephemerality, and mobile viewport/input bugs: (1) PostgreSQL RLS filters rows, not columns—without explicit `REVOKE`/`GRANT SELECT (...)` column restrictions, `anon` queries can dump `owned_in_house` and `internal_cost_per_day`; (2) Vercel runs in UTC, causing midnight off-by-one date bugs between `00:00` and `05:29 IST` unless all calendar math uses `Asia/Kolkata` `YYYY-MM-DD` strings; (3) in-memory `Map` rate limits fail across serverless instances, and un-awaited or un-keyed Resend calls lose leads or send duplicate alerts; and (4) 360px phones suffer from iOS Safari `<16px` input zoom, `+91` autofill truncation, sticky-bar keyboard overlap, and single-use Turnstile `timeout-or-duplicate` failures. Mitigating these upfront in schema migrations, shared `src/lib/dates.ts` utilities, Postgres RPC rate limiting, DB-first email delivery, and real-device 360px QA prevents rework across all five phases.

## Key Findings

### Recommended Stack

The stack pairs Next.js 16 App Router and Tailwind CSS v4 for zero-runtime mobile styling with Supabase Postgres serving double duty as both the relational datastore and serverless rate-limit store, avoiding extra Redis infrastructure for v1 lead volumes. See [STACK.md](file:///c:/liveExe/.planning/research/STACK.md) for full version ranges, alternatives, and anti-patterns.

**Core technologies:**
- **Next.js (App Router `^16.5.x`) + React (`^19.3.x`) + TypeScript (`^5.x`):** Server Components for live catalog loading, Route Handler (`POST /api/leads`) with direct header/status control, and end-to-end type safety across DB rows, Zod schemas, and UI state.
- **Tailwind CSS v4 (`^4.3.x` + `@tailwindcss/postcss`):** CSS-first `@import "tailwindcss";` and `@theme` tokens yielding fast mobile FCP, `tabular-nums` alignment, and `safe-area-inset-bottom` sticky spacing.
- **Supabase Postgres (`@supabase/supabase-js ^2.120.0`):** Managed Postgres with RLS, column-level `GRANT`s, JSONB `leads.items` snapshots, and an atomic `check_rate_limit` PL/pgSQL RPC.
- **Cloudflare Turnstile (`@marsidev/react-turnstile ^1.6.4`):** Free invisible/managed challenge with React 19 support and explicit `.reset()` lifecycle handling.
- **Resend (`resend ^6.41.0`):** Transactional owner alerts supporting native `idempotencyKey` deduplication to prevent duplicate `LARGE ORDER` emails on retry.
- **Supporting essentials (`zod ^4.6.x`, `server-only`, `lucide-react`, native `Intl`):** Runtime validation at the API boundary (`z.flattenError`), compile-time secret import guards, lightweight icons, and zero-bundle `en-IN` currency / `Asia/Kolkata` date formatting.

### Expected Features

The MVP focuses strictly on reducing mobile tap friction while keeping the backend authoritative and spam-proof, deferring payments, accounts, inventory locks, and admin UIs out of v1. See [FEATURES.md](file:///c:/liveExe/.planning/research/FEATURES.md) for full prioritization and competitor comparisons.

**Must have (table stakes):**
- **360px catalog cards + Indian formatting (`en-IN`):** Clear imagery, `Rs X / day` grouping, fixed aspect ratios (zero CLS), and combined `+/-` steppers (`>=44×44px`) with auto-selecting `inputMode="numeric"` fields capped at `min(100, max_qty ?? 100)`.
- **Persistent sticky bottom bar:** Live item count, `Estimated total`, `"Final price confirmed on call"` disclaimer, `safe-area-inset-bottom` padding, and zero-item / invalid-date progression guards.
- **IST (`Asia/Kolkata`) date selection:** Past dates disabled, `end >= start`, max 1 year ahead, max 30 inclusive calendar days (`end - start + 1`), and live total recalculation.
- **Modular 10-digit Indian mobile step (`^[6-9]\d{9}$`):** Locked `+91` visual prefix, smart paste/autofill normalization (`+91`/`91`/`0` stripping), blur/completion validation, and `"Call me"` CTA gated on validity.
- **Back navigation & draft preservation:** `← Back` button + `history.pushState`/`popstate` sync + `sessionStorage` draft persistence across steps.
- **Server-authoritative lead pipeline & confirmation:** Hidden honeypot, Turnstile verification, IP (3/hr) + phone (1/10 min) rate limits, server price/total recomputation, DB-first `leads` insert, Resend alert (`LARGE ORDER` when any `qty >= 10`) with 1 retry, and Thank-you summary with `"Start new inquiry"`.

**Should have (within-v1 differentiators):**
- **Quick date presets (`Today`, `Tomorrow`, `3 Days`, `7 Days`)** and **per-card daily subtotals** to speed up 360px browsing and confirm math early.
- **Virtual-keyboard-aware sticky bar** (`visualViewport` / focus handling) and **Turnstile retry/ad-blocker fallback UX** so mobile users never get stuck on a disabled CTA.

**Defer (v1.x / v2+):**
- **SMS OTP verification in `ContactStep`** (v1.x if invalid/prank leads exceed ~10% — keep `ContactStep` modular for drop-in integration).
- **WhatsApp/Telegram owner alerts & category filters** (v1.x based on owner feedback or >15–20 services).
- **Online payments, user accounts, stock/availability locks, extra form fields, and custom Admin UI** (explicitly out of scope — use Supabase Studio for v1 CRUD/status updates).

### Architecture Approach

The application follows a strict two-boundary model: a single client-side funnel (`BookingFunnel`) orchestrating the 4 steps cleanly in browser state, and a hardened server-side Route Handler (`POST /api/leads`) acting as the sole authority for security, rate limiting, pricing, and persistence. See [ARCHITECTURE.md](file:///c:/liveExe/.planning/research/ARCHITECTURE.md) for diagrams, directory layout, and SQL patterns.

**Major components:**
1. **`app/page.tsx` + Supabase `public_services` view:** Fetches only active, customer-safe columns (`id, name, image_url, price_per_day, max_qty, sort_order`) dynamically on the server, never exposing `owned_in_house` or `internal_cost_per_day`.
2. **`BookingFunnel` (`CatalogStep`, `DateStep`, `ContactStep`, `StickyBottomBar`, `ThankYouView`):** Manages multi-step state, `popstate`/`sessionStorage` preservation, and isolates `ContactStep` behind `ContactStepProps` for future OTP swapping.
3. **`src/lib/dates.ts` & `src/lib/pricing.ts`:** Shared zero-dependency IST (`Asia/Kolkata`) calendar math and `en-IN` pricing utilities used identically by browser preview and server verification.
4. **`POST /api/leads` (`src/app/api/leads/route.ts`):** Executes a fixed 7-stage pipeline: Honeypot check → Zod validation → Turnstile `siteverify` → Atomic Postgres rate-limit RPC (IP 3/hr, Phone 1/10m) → Authoritative DB price/cap lookup → `leads` insert (`service_role`) → Idempotent Resend email with 1 retry.

### Critical Pitfalls

Address these top 5 failure modes during their target phases rather than retrofitting before launch. See [PITFALLS.md](file:///c:/liveExe/.planning/research/PITFALLS.md) for the full 8-pitfall breakdown and verification checklist.

1. **Supabase RLS Column Leaks:** RLS policies only filter rows; `anon` keys can still run `?select=*` via PostgREST and read `owned_in_house` / `internal_cost_per_day`. **Avoid:** `REVOKE SELECT` on `public.services` from `anon`/`authenticated`, `GRANT SELECT` only on customer-facing columns, and expose `public.public_services` (`security_invoker = on`)—verified with `curl` in Phase 1.
2. **UTC vs. IST Midnight Off-by-One Dates:** Vercel Node runs in UTC, so `new Date()` between `00:00` and `05:29 IST` computes "yesterday". **Avoid:** Treat rental dates strictly as `YYYY-MM-DD` strings, derive IST today via `Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' })`, and compute inclusive days via `Date.UTC(y, m - 1, d)`.
3. **Turnstile 300s Expiry & Single-Use `timeout-or-duplicate`:** Idle browsing >5 minutes, double-taps, or resubmitting after a validation error reuses an expired/spent token. **Avoid:** Mount Turnstile only on `ContactStep`, wire `expired-callback` and `error-callback`, lock submit while in-flight, and always call `turnstile.reset()` on non-2xx responses.
4. **Serverless Rate-Limit Evasion & Phone Bypass:** In-memory `Map` counters reset across Vercel cold starts/containers, and un-normalized `+91`/`0` prefixes bypass phone limits. **Avoid:** Normalize phones to 10 digits *before* checking limits, extract IP via Vercel headers/`@vercel/functions`, and enforce counters atomically in Supabase Postgres (`api_rate_limits` RPC).
5. **Resend Un-Awaited Kills, Unverified Domains & Lost Leads:** Fire-and-forget emails get killed when Vercel freezes the response, `onboarding@resend.dev` fails in production, and un-keyed retries send duplicates. **Avoid:** Insert `leads` in Postgres *first*, `await` Resend (or `after()`) with a deterministic `idempotencyKey` and 1 retry on transient errors, HTML-escape body strings, and verify SPF/DKIM/DMARC DNS before launch.

*(Also critical for mobile QA: prevent iOS `<16px` input zoom, avoid `maxLength={10}` truncating `+91` autofill, handle `""` in quantity inputs cleanly, use `force-dynamic` on catalog reads, and test `360px` horizontal overflow + keyboard overlap on real phones.)*

## Implications for Roadmap

Based on dependencies across database security, shared IST/pricing domain logic, progressive UI steps, backend pipeline hardening, and owner device-testing cadence, a **5-phase roadmap** is strongly recommended:

### Phase 1: Database Schema, RLS Privacy & 360px Catalog Shell
**Rationale:** Database security (`services` column lockdown, `leads` zero-public-access) and the core 360px mobile catalog layout are the foundation everything else depends on. Verifying column privacy and dynamic catalog fetching immediately prevents margin leaks and stale-price caching early.
**Delivers:** Supabase migrations (`001_schema_and_rls.sql`, `003_seed_services.sql` with 7 placeholder services), `app/page.tsx` (`force-dynamic` Server Component), `BookingFunnel` shell, `CatalogStep` (`+/-` steppers + auto-selecting `inputMode="numeric"` inputs, `en-IN` `Rs X / day`), and `StickyBottomBar` with `safe-area-inset-bottom`.
**Addresses:** 360px catalog grid, combined stepper/numeric UX, zero-item progression guard, sticky bar baseline, optional per-card daily subtotal.
**Avoids:** RLS column leaks (`owned_in_house`, `internal_cost_per_day`), stale Next.js Data Cache prices, `360px` horizontal overflow (`tabular-nums`), and `<16px` iOS quantity input zoom / backspace traps.

### Phase 2: IST (`Asia/Kolkata`) Date Selection & Multi-Step Navigation
**Rationale:** Step 2 builds directly on `BookingFunnel` item state and establishes the shared `src/lib/dates.ts` + `src/lib/pricing.ts` pure domain modules that Phase 4's server endpoint will reuse verbatim.
**Delivers:** `src/lib/dates.ts` (`Asia/Kolkata` today, `Date.UTC` inclusive day math), `DateStep` (past disabled, `end >= start`, +1 year ceiling, 30-day inclusive cap, live total update, optional quick presets), and `← Back` + `popstate` + `sessionStorage` state preservation across steps.
**Uses:** Native `Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' })` + `Intl.NumberFormat('en-IN')`.
**Implements:** `DateStep` and shared client/server `dates.ts` & `pricing.ts` contracts.
**Avoids:** UTC vs. IST midnight off-by-one bugs, `0`-day same-day calculations, and losing selected equipment on Android hardware back or step-back navigation.

### Phase 3: Modular Contact Step, Turnstile Widget & Thank-You Screen
**Rationale:** Isolating `ContactStep` behind `ContactStepProps` (`ContactVerificationPayload`) decouples UX and Turnstile client lifecycle from backend rate-limiting/email implementation while unlocking full end-to-end UI flow testing (with mocked or test-key Turnstile) on real 360px phones before wiring production server logic.
**Delivers:** `ContactStep` (locked `+91` prefix, smart autofill/paste normalization, `^[6-9]\d{9}$` blur/completion validation, hidden honeypot, `"Call me"` double-submit lock), `TurnstileWidget` (`@marsidev/react-turnstile` with `expired`/`error`/reset lifecycle & ad-blocker fallback), virtual-keyboard-aware CTA positioning, and `ThankYouView` (`"We will call you shortly"`, summary, `"Start new inquiry"`).
**Addresses:** Frictionless Indian phone capture, modular OTP readiness, Turnstile retry UX, confirmation summary.
**Avoids:** `maxLength={10}` truncating `+91` OS autofill, iOS keyboard hiding `"Call me"`, mid-typing validation flashes, and React Strict Mode duplicate Turnstile mounts.

### Phase 4: Authoritative Lead API, Postgres Rate Limiting & Resend Alerts
**Rationale:** Completing the server pipeline after the client contract is stable ensures `POST /api/leads` enforces every validation rule, Turnstile check, rate limit, authoritative DB lookup, DB-first persistence, and email retry cleanly without mocked workarounds.
**Delivers:** `002_rate_limits.sql` (`api_rate_limits` + atomic `check_rate_limit` PL/pgSQL RPC + indexes on `leads(phone, created_at DESC)`), `src/lib/validation.ts` (Zod v4), `src/lib/turnstile.ts`, `src/lib/supabase/admin.ts` (`server-only`), `src/lib/email/` (HTML-escaped + plain-text template with `LARGE ORDER` prefix when `qty >= 10`, `idempotencyKey`, 1 retry on transient errors), and `POST /api/leads` wired to `BookingFunnel` + `ThankYouView`.
**Addresses:** Spam defense, server-authoritative pricing/caps, zero-lost-leads DB-first persistence, `429` UX messaging.
**Avoids:** Serverless `Map` rate-limit bypasses, IP spoofing / un-normalized phone bypasses, client price tampering, Turnstile quota burn (verify Turnstile *before* incrementing rate-limit counters), un-awaited Vercel lambda kills, and retry duplicate emails.

### Phase 5: Image Optimization, Custom Domain DNS & Production Hardening
**Rationale:** Real production readiness—Verifying Resend custom domain DNS (SPF/DKIM/DMARC), configuring production Turnstile hostnames, tuning `next/image` for Vercel Hobby's 5,000 transformations/month cap, and running the full "Looks Done But Isn't" checklist on actual Android/iOS 360px hardware—belongs in a dedicated hardening/launch phase.
**Delivers:** `next.config.ts` (`images.formats: ['image/webp']`, `minimumCacheTTL: 86400`, Supabase Storage `remotePatterns`), configurable brand metadata/env setup, Resend verified domain DNS + Primary inbox check, production Turnstile keys, Vercel deployment + custom domain, and live security/360px QA verification.
**Avoids:** Vercel Hobby `402` image transformation exhaustion, `403 domain_not_verified` / Gmail spam placement in production, and preview-domain Turnstile mismatches.

### Phase Ordering Rationale

- **Dependency chain:** Postgres RLS/column grants (Phase 1) must exist before any public UI reads `services`; shared `dates.ts`/`pricing.ts` (Phase 2) must exist before `POST /api/leads` (Phase 4) validates dates and totals; `ContactStep` + `TurnstileWidget` (Phase 3) supply the payload and token consumed by `/api/leads` (Phase 4); and DNS/domain/production keys (Phase 5) require a deployed staging/production URL.
- **Owner-verifiable milestones:** Each phase ends with a concrete testable artifact on a 360px phone (Phase 1: browse & tap quantities; Phase 2: pick IST dates & navigate back; Phase 3: enter `+91` phone & preview thank-you UX; Phase 4: submit real lead into Supabase + receive owner email; Phase 5: custom domain live launch QA).
- **Risk front-loading:** Critical data-privacy and timezone pitfalls are neutralized in Phases 1–2, preventing late security or schema rewrites.

### Research Flags

Phases likely needing deeper research/verification during planning:
- **Phase 4 (Lead API, Rate Limiting & Resend):** Needs targeted verification of exact `check_rate_limit` PL/pgSQL RPC locking/cleanup semantics, `@vercel/functions` `ipAddress` vs `x-forwarded-for` header extraction on the target Vercel runtime, and Zod v4 exact error-flattening APIs against installed package versions.
- **Phase 5 (Production Hardening & Launch):** Needs verification of Resend custom domain DNS setup (SPF/DKIM/DMARC records for the chosen domain), Cloudflare Turnstile hostname allowlisting (apex + `www` + preview domains), and real-device iOS Safari `visualViewport` keyboard behavior.

Phases with standard, well-documented patterns (can skip deep research-phase):
- **Phase 1 (Schema, RLS & 360px Catalog):** Standard Postgres `REVOKE`/`GRANT` + `security_invoker` view, Next.js `force-dynamic` Server Component, and Tailwind v4 responsive grid.
- **Phase 2 (IST Dates & Step Navigation):** Well-defined pure `Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' })` + `Date.UTC` math and standard React/History state sync.
- **Phase 3 (Modular Contact & Thank-You):** Standard `@marsidev/react-turnstile` callback wiring and regex/paste input sanitization.

## Confidence Assessment

| Area | Confidence | Notes |
|------|------------|-------|
| Stack | MEDIUM | Core architecture and compatibility verified via official Next.js, Supabase, Cloudflare, Resend, Zod, and Vercel documentation; exact npm patch versions could not be queried from the sandbox and must be pinned via `package-lock.json` on `npm install`. |
| Features | MEDIUM | Grounded in `PROJECT.md` requirements, Baymard/NNg mobile UX benchmarks, and Indian rental market patterns; mobile keyboard/sticky-bar ergonomics should be validated on physical 360px Android and iOS devices. |
| Architecture | MEDIUM | Verified against Next.js Route Handler, Supabase `security_invoker`, Turnstile `siteverify`, and Resend `idempotencyKey` docs; exact Postgres RPC concurrency behavior under CGNAT bursts should be tested in Phase 4. |
| Pitfalls | MEDIUM | Backed by official PostgreSQL/Supabase, Cloudflare, Resend, WebKit/MDN, and Vercel runtime documentation; exact browser quirk behaviors (in-app WebViews like Instagram/WhatsApp) require live device testing. |

**Overall confidence:** MEDIUM

### Gaps to Address

- **Exact npm package patch versions & Zod v4 runtime checks:** Execution sandbox lacks outbound npm registry access; pin exact versions in `package-lock.json` during Phase 1 initialization and verify `zod` v4 (`z.flattenError`) signatures during TypeScript compilation.
- **Real-device iOS Safari & Android Chrome 360px keyboard behavior:** `visualViewport` vs `interactiveWidget: 'resizes-content'` and `<input type="date">` rendering vary across OS versions and in-app WebViews; test on physical devices at Phases 2, 3, and 5.
- **Turnstile + Indian telecom CGNAT rate-limit tuning:** Monitor false-positive rates on shared Jio/Airtel IPv4 addresses once live; the `3/hour` IP cap and Turnstile security level may need light tuning after initial launch traffic.
- **Owner brand, domain & email inbox deliverability:** Placeholder brand name (`env`-backed) works through Phase 4, while custom domain DNS (Resend SPF/DKIM/DMARC) and Turnstile production keys must be provisioned by the owner before Phase 5 sign-off.

## Sources

### Primary / Official Documentation (verified via web search)
- Next.js App Router, Route Handlers, Caching (`force-dynamic`), and `after()` — [nextjs.org/docs](https://nextjs.org/docs)
- Tailwind CSS v4 + Next.js App Router guide — [tailwindcss.com/docs/guides/nextjs](https://tailwindcss.com/docs/guides/nextjs)
- Supabase API Keys, RLS, Column-Level Security & `security_invoker` Views — [supabase.com/docs](https://supabase.com/docs/guides/database/postgres/row-level-security) & [postgresql.org/docs/current/sql-grant.html](https://www.postgresql.org/docs/current/sql-grant.html)
- Cloudflare Turnstile Server-Side Validation & Test Keys — [developers.cloudflare.com/turnstile](https://developers.cloudflare.com/turnstile/)
- Resend Node.js SDK, `idempotencyKey` & Domain Verification — [resend.com/docs](https://resend.com/docs/api-reference/emails/send-email)
- Vercel Hobby Limits & Function Runtimes (`ipAddress`, Fluid Compute) — [vercel.com/docs/limits](https://vercel.com/docs/limits) & [vercel.com/docs/functions/runtimes](https://vercel.com/docs/functions/runtimes)
- Zod v4 Migration Guide — [zod.dev/v4](https://zod.dev/v4)
- MDN `Date` / `Intl.DateTimeFormat` & Visual Viewport API — [developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/API/Visual_Viewport_API)

### Secondary (UX Benchmarks & Market Context)
- Baymard Institute — Mobile quantity input UX (`+/-` steppers + auto-selecting numeric input) — [baymard.com/blog/mobile-quantity-inputs](https://baymard.com/blog/mobile-quantity-inputs)
- Nielsen Norman Group — Mobile date-range input patterns — [nngroup.com/articles/date-input](https://www.nngroup.com/articles/date-input/)
- Safe-area inset guidance — [polypane.app/blog/using-env-safe-area-inset-in-css](https://polypane.app/blog/using-env-safe-area-inset-in-css/)
- Project scope & constraints — [PROJECT.md](file:///c:/liveExe/.planning/PROJECT.md)

---
*Research completed: 2026-12-11*
*Ready for roadmap: yes*
