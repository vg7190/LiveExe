# Walking Skeleton — Rental Booking Lead-Capture Website

**Phase:** 1
**Generated:** 2026-12-11

## Capability Proven End-to-End

> A visitor on a 360px mobile browser can open the app, view active rental services loaded from Supabase `public_services` on the server with configurable branding, adjust quantities cleanly with `44x44px` steppers or `16px` numeric inputs, and see a live `en-IN` estimated total in a safe-area sticky bottom bar while internal cost/ownership columns and leads stay strictly blocked to `anon` callers.

## Architectural Decisions

| Decision | Choice | Rationale |
|---|---|---|
| Framework | Next.js 16 (App Router) + React 19 + TypeScript | SSR catalog loading via `force-dynamic` Server Components keeps Supabase client code out of the browser bundle and keeps live price edits fresh on reload. |
| Styling | Tailwind CSS v4 (`@import "tailwindcss";` + `@utility pb-safe`) | Zero-runtime CSS with `tabular-nums`, `aspect-[4/3]`, and `env(safe-area-inset-bottom)` support for fast 360px mobile rendering. |
| Data layer & Privacy | Supabase Postgres + `@supabase/supabase-js` (`server-only` anon client reading `public_services` view `WITH (security_invoker = on)` + column-level `REVOKE`/`GRANT SELECT`; `leads` denied via `USING (false)`) | RLS filters rows only, not columns; combining column-level `GRANT SELECT` with `security_invoker = on` prevents `?select=*` PostgREST margin leaks (`owned_in_house`, `internal_cost_per_day`) and keeps `leads` strictly server-only. |
| Auth | None in v1 (unauthenticated public catalog; phone-only contact capture behind modular `ContactStep` in Phase 3) | Eliminates login friction for fast mobile quote requests while preserving a clean interface for future SMS OTP. |
| Deployment target | Vercel (Fluid Compute Node runtime, strict separation of `NEXT_PUBLIC_*` vs server secrets) | Zero-config Next.js hosting with environment variable isolation and preview/production parity. |
| Directory layout | `src/app/` (App Router SSR), `src/components/booking/` (funnel UI), `src/lib/` (`format`, `pricing`, `config`, `supabase`), `src/types/` (shared TS contracts), `supabase/migrations/` (versioned SQL), `public/images/services/` (local 4:3 SVGs) | Clear separation between server-only DB access, pure domain math/formatting, and client funnel components. |

## Stack Touched in Phase 1

- [ ] Project scaffold (Next.js 16, TypeScript, Tailwind CSS v4, ESLint, Vitest + React Testing Library)
- [ ] Routing — `/` (`src/app/page.tsx` `force-dynamic` Server Component)
- [ ] Database — `services` + `leads` schema, column-level privacy + `public_services` view, 7 seeded services, and live server read from `public_services`
- [ ] UI — `BookingFunnel`, `CatalogStep`, `ServiceCard` (`44x44px` `+/-` + `16px` `inputMode="numeric"`), and `StickyBottomBar` (`pb-safe`)
- [ ] Local full-stack run — `npm run dev` on `http://localhost:3000` verified against live Supabase `public_services` and `curl.exe` PostgREST privacy probes

## Out of Scope (Deferred to Later Slices)

- IST (`Asia/Kolkata`) date selection, 1-tap presets, inclusive day calculation, and History/`sessionStorage` back navigation (Phase 2)
- Modular `+91` `ContactStep` and Cloudflare Turnstile widget integration (Phase 3)
- `POST /api/leads` honeypot, server Turnstile `/siteverify`, Postgres rate-limiting RPC, DB-first lead persistence, and idempotent `LARGE ORDER` Resend alerts (Phase 4)
- Keyboard-aware sticky bar hide (`CAT-06`), Thank-You order summary screen (`CONT-05`), `next/image` Supabase `remotePatterns` (`LAUN-02`), and custom domain DNS + production launch QA (`LAUN-03`)
- Permanently out of v1 scope: online payments, SMS OTP, user accounts, inventory/stock tracking, admin dashboard, WhatsApp/Telegram alerts, Name/City/Notes fields

## Subsequent Slice Plan

Each later phase adds one vertical slice on top of this skeleton without altering its architectural decisions:

- Phase 2: IST Date Selection & Step Navigation (`Catalog -> Dates` with live day-multiplied `Estimated total` and History/`sessionStorage` back state)
- Phase 3: Modular Contact Step & Turnstile Widget (`Dates -> Contact` with OTP-ready `ContactStep`, `+91` normalization, and invisible/managed Turnstile token gating)
- Phase 4: Lead Creation API, Rate Limiting & Resend Alerts (`POST /api/leads` with honeypot, `/siteverify`, Postgres rate limits, DB-first lead save, and `LARGE ORDER` Resend email)
- Phase 5: Mobile Polish, Thank-You Screen & Production Launch (keyboard-aware sticky bar, Thank-You summary, `next/image` remote optimization, custom domain DNS, and live 360px QA)
