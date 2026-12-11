# Phase 1: Project Setup, Database Privacy & 360px Catalog - Research

**Researched:** 2026-12-11
**Domain:** Next.js 16 App Router + TypeScript + Tailwind CSS v4 + Supabase Postgres RLS/Column Security + 360px Mobile Catalog UI
**Confidence:** MEDIUM

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions
- **D-01:** Use a **2-column tile grid** on 360px mobile screens so the 7 seeded items fit compactly across 4 rows, with each card displaying image, service name, `Rs X / day`, and stacked `+/-` + typeable numeric input underneath.
- **D-02:** Use **4:3 landscape card images** inside fixed aspect-ratio containers to fit cameras, jibs, drones, and LCD TVs naturally with zero layout shift (CLS).
- **D-03:** Keep **all tiles uniform half-width** (`col-span-1`) in the 2-column grid — even when the last row has 1 item (7th item) or when services are added/removed in Supabase later.
- **D-04:** Database schema and column-level privacy (`public_services` view / `REVOKE` + `GRANT SELECT` on public columns only) MUST keep `services.owned_in_house`, `services.internal_cost_per_day`, inactive services, and all of `leads` strictly inaccessible to `anon` / browser callers — **Reversibility:** costly — database RLS and view/column grants form the public API boundary consumed by catalog queries and future phases.
- **D-05:** Format all daily prices and totals with `Rs X / day` in Indian comma grouping (`en-IN`, e.g., `Rs 1,500 / day`) and display the `"Final price confirmed on call"` disclaimer in the sticky bottom bar.
- **D-06:** Combine `+/-` stepper buttons (`>=44×44px` tap targets) with a typeable numeric input (`inputMode="numeric"`, `>=16px` font size, auto-selecting on focus, allowing temporary empty string while typing, coercing empty to `0` on blur), capped cleanly at `min(100, services.max_qty ?? 100)`.
- **D-07:** Show a subtle active highlight and live per-card daily subtotal (`Rs X / day`) when `qty > 0`, plus a compact selection summary in the sticky bottom bar (`env(safe-area-inset-bottom)` clearance) with its primary button disabled until at least one item has `qty > 0`.
- **D-08:** Use a configurable placeholder brand name via environment variable/config and seed the 7 initial services (cameras, HD setups, jimmy camera jib, drones, LCD TVs, photographers, videographers) with clean local placeholder images.

### the agent's Discretion
- **Visual Theme:** User selected "You decide — Choose whichever has better contrast and readability on mobile." Use a **clean, high-contrast light theme** (bright white cards on soft neutral gray surface, crisp dark slate typography, bold primary accent CTA) so event/shoot customers can read rates outdoors in daylight.
- **Top Header, Empty/Error States, Seed Order & Prices, Sticky Bar Phase 1 CTA:** User did not select these optional gray areas for deep-dive; implement clean minimal top header with brand name + step indicator, graceful empty/load-error fallback, sensible Indian daily placeholder rates across the 7 seeded categories, and `"Per-day estimate"` phrasing with `"Next"` (or `"Select Dates"`) action cleanly wired to Phase 1 completion preview.

### Deferred Ideas (OUT OF SCOPE)
None — discussion stayed within phase scope.
</user_constraints>

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|------------------|
| **CAT-01** | User sees all active rental services in a mobile-first grid (tested at 360px width) displaying image, service name, and daily rate formatted in Indian grouping (`Rs 1,500 / day`), using a configurable placeholder brand name | `grid-cols-2` 360px layout math (`163px` cards), `Intl.NumberFormat('en-IN')` currency formatter, `NEXT_PUBLIC_BRAND_NAME` env-backed config, local 4:3 placeholder SVGs |
| **CAT-02** | User can adjust item quantity with `+/-` stepper buttons (`>=44×44px` tap targets) AND a typeable numeric field (`inputMode="numeric"`, `>=16px` font size, auto-selecting on focus, allowing temporary empty input while typing) | `h-11 w-11` (`44×44px`) steppers, `<input type="text" inputMode="numeric" pattern="[0-9]*" />` with `text-base` (`16px`), `onFocus` `.select()`, transient `draftValue` allowing `""` and clamping on `onBlur` |
| **CAT-03** | Item quantity is capped cleanly at `min(100, services.max_qty ?? 100)` with no stock-tracking or "out of stock" badges | Shared `getServiceMaxQty(maxQty)` + `clampQuantity(qty, maxQty)` helper used in both steppers and input handler; `+` button disabled at cap; zero stock badges |
| **CAT-04** | Selected cards (`qty > 0`) show a subtle active highlight and live per-card daily subtotal (`Rs X / day`) | Conditional card border/ring (`border-blue-600 bg-blue-50/40`) and reserved `min-h-[1.25rem]` subtotal slot with `tabular-nums` so grid row heights stay aligned |
| **CAT-05** | User sees a sticky bottom bar (with `env(safe-area-inset-bottom)` clearance) displaying compact item/day summary, live `Estimated total`, `"Final price confirmed on call"` disclaimer, and primary action button disabled until at least one item has `qty > 0` | `fixed inset-x-0 bottom-0 pb-[max(0.75rem,env(safe-area-inset-bottom))]`, `Viewport` (`viewportFit: 'cover'`, `interactiveWidget: 'resizes-content'`), `pb-32` scroll clearance, disabled CTA guard |
| **SEC-01** | Supabase schema defines `services` and `leads` tables (`services` includes internal-only `owned_in_house` and `internal_cost_per_day` columns; `leads` stores `items` JSONB snapshot and `status` in `new \| contacted \| won \| lost`) | `supabase/migrations/001_schema_and_rls.sql` defining `public.services` and `public.leads` with exact types, `CHECK` constraints, and lookup indexes |
| **SEC-02** | Supabase enforces strict RLS + column-level permissions (`public_services` view / `GRANT SELECT` on public columns only) so `anon` callers can read only active services' public columns and have zero access to `owned_in_house`, `internal_cost_per_day`, or `leads` | RLS enabled on both tables; `REVOKE ALL` from `PUBLIC, anon, authenticated`; column-level `GRANT SELECT (id, name, image_url, price_per_day, max_qty, sort_order, active)` on `services`; `public.public_services` view `WITH (security_invoker = on)` |
| **SEC-07** | All API keys and secrets (`SUPABASE_SERVICE_ROLE_KEY`, `TURNSTILE_SECRET_KEY`, `RESEND_API_KEY`, owner email) reside strictly in environment variables and are never exposed to browser bundles or the git repository | `.gitignore` (`!.env.example` exception), `.env.example`, `import 'server-only'` in server Supabase modules, zero `NEXT_PUBLIC_` prefix on secrets |
| **LAUN-01** | Phase 1 seeds the 7 service types (cameras, HD setups, jimmy camera jib, drones, LCD TVs, photographers, videographers) with clean placeholder images for immediate real-phone testing | Idempotent `supabase/migrations/002_seed_services.sql` with deterministic UUIDs and 7 local 4:3 SVG assets in `public/images/services/` |
</phase_requirements>

## Project Constraints (from GEMINI.md)

Extracted verbatim/directly from [GEMINI.md](file:///c:/liveExe/GEMINI.md):
- **Tech stack** (`GEMINI.md:14`): Next.js (App Router) + TypeScript + Tailwind CSS on Vercel; Supabase (Postgres) for database/RLS; Cloudflare Turnstile (free) for bot protection; Resend for email delivery (`[VERIFIED: GEMINI.md:14]`).
- **Security** (`GEMINI.md:15`): "All secrets stored in environment variables only; server recomputes prices/totals from DB and ignores client prices; Turnstile + honeypot + IP/phone rate limiting enforced server-side; internal cost/ownership columns never exposed to browser or public API." (`[VERIFIED: GEMINI.md:15]`)
- **Reliability** (`GEMINI.md:16`): "Database write always precedes email send; email errors logged and retried once so leads are never lost." (`[VERIFIED: GEMINI.md:16]`)
- **Design** (`GEMINI.md:17`): "Clean, mobile-first UI, large tap targets, sticky bottom bar on every step, fast loading with optimized images, verified at 360px viewport width." (`[VERIFIED: GEMINI.md:17]`)
- **Scope discipline** (`GEMINI.md:18`): "Do not add unrequested features; suggest missing items and wait for owner decision." (`[VERIFIED: GEMINI.md:18]`)
- **Stack specifics** (`GEMINI.md:27-39`, `68-78`):
  - Tailwind v4 CSS-first `@import "tailwindcss";` and `@theme` in `app/globals.css` — do NOT use Tailwind v3 JS config (`tailwind.config.js`).
  - Import `'server-only'` in secret server modules (`src/lib/supabase/admin.ts`, etc.).
  - Never rely on RLS alone on `services` without column restrictions (`REVOKE SELECT` + column `GRANT SELECT` + `public_services` view).

## Architectural Responsibility Map

| Capability | Primary Tier | Secondary Tier | Rationale |
|------------|-------------|----------------|-----------|
| Public catalog read (`public_services`) | Frontend Server (SSR) | Database / Storage | `app/page.tsx` (`force-dynamic`) queries `public_services` via `anon` key on the server, keeping `@supabase/supabase-js` out of the browser JS bundle and preventing stale cached prices. |
| Column & row privacy (`services`, `leads`) | Database / Storage | — | Enforced at Postgres (`REVOKE ALL`, column-level `GRANT SELECT`, RLS `active = true`, `security_invoker = on` view) so direct PostgREST `anon` API calls cannot bypass Next.js. |
| Placeholder image delivery (`4:3` SVGs) | CDN / Static | Browser / Client | Static files in `public/images/services/*.svg` served locally with zero external dependencies and zero Vercel Image Optimization quota burn. |
| Quantity state, clamping & live subtotal preview | Browser / Client | — | `BookingFunnel` + `CatalogStep` + `StickyBottomBar` provide instant zero-latency tap feedback and Indian currency formatting (`en-IN`). |
| Secret isolation (`server-only`, `.env*`) | Frontend Server (SSR) / API | Build Toolchain | `server-only` causes a build-time error if server modules are imported into `'use client'` files; `.gitignore` blocks `.env.local` from git. |

## Summary

Phase 1 establishes the greenfield Next.js 16 App Router + TypeScript + Tailwind CSS v4 codebase inside `c:\liveExe` without disturbing `.planning/`, `GEMINI.md`, or `gsd-core/`, provisions the Supabase schema (`services`, `leads`, `public_services`) with defense-in-depth column and row privacy, seeds the 7 equipment/crew categories with crisp local 4:3 placeholder SVG illustrations, and delivers the 360px mobile-first catalog grid and sticky bottom bar. Because `create-next-app` aborts if the target directory contains non-whitelisted files like `.planning/` or `gsd-core/`, the safe non-interactive pattern is to scaffold into a temporary folder (`npx create-next-app@latest ... --ts --tailwind --eslint --app --src-dir --import-alias "@/*" --use-npm --yes`) and copy only the scaffolded app files into `c:\liveExe`.

At the database layer, PostgreSQL Row-Level Security filters *rows* only—not *columns*. To eliminate both `anon` PostgREST `?select=*` margin leaks (`owned_in_house`, `internal_cost_per_day`) and Supabase Security Advisor lints (`0010_security_definer_view` and `0008_rls_enabled_no_policy`), `001_schema_and_rls.sql` enables RLS on both `services` and `leads`, revokes table-level `SELECT` from `PUBLIC, anon, authenticated`, grants column-level `SELECT` exclusively on the 6 display columns plus `active` on `services`, creates `public.public_services WITH (security_invoker = on)`, and adds an explicit `USING (false)` deny policy on `leads`. At the UI layer, a 2-column `163px`-per-tile grid at `360px` viewport cleanly accommodates `44×44px` `+/-` steppers beside a `>=16px` (`text-base`) `inputMode="numeric"` field with transient empty-string editing, `tabular-nums` alignment, and a `safe-area-inset-bottom` sticky bottom bar.

**Primary recommendation:** Scaffold Next.js 16 in a clean temp folder and copy into `c:\liveExe`, lock down `services` and `leads` with column-level `REVOKE`/`GRANT` + `security_invoker = on` `public_services` view + `force-dynamic` SSR reads, and pair Vitest component/unit tests with live PostgREST `curl` privacy checks.

## Standard Stack

### Core
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| `next` | `^16.5.x` (`[CITED: npmjs.com]`) | App Router SSR (`force-dynamic` catalog), `next/image`, `Viewport` config | Current stable Next.js line supporting React 19 and Turbopack (`[CITED: nextjs.org]`) |
| `react` & `react-dom` | `^19.3.x` (`[ASSUMED]`) | Interactive client funnel (`BookingFunnel`, `CatalogStep`, `StickyBottomBar`) | Paired runtime installed by `create-next-app@latest` (`[CITED: nextjs.org]`) |
| `typescript` | `^5.x` (`[ASSUMED]`) | End-to-end types for `PublicService`, quantities, and formatters | Installed by `create-next-app --ts` (`[CITED: nextjs.org]`) |
| `tailwindcss` & `@tailwindcss/postcss` | `4.3.5` (`[CITED: npmjs.com]`) | CSS-first `@import "tailwindcss";`, `tabular-nums`, `@utility pb-safe` | Zero-runtime mobile CSS installed by `create-next-app --tailwind` (`[CITED: tailwindcss.com]`) |
| `@supabase/supabase-js` | `2.120.0` (`[CITED: npmjs.com]`) | Server Component queries against `public.public_services` | Official Supabase JS client (`[CITED: supabase.com]`) |

### Supporting
| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| `server-only` | `0.0.1` (`[CITED: npmjs.com]`) | Build-time import guard for server modules | Import in `src/lib/supabase/public.ts` and `src/lib/supabase/admin.ts` (`[CITED: nextjs.org]`) |
| `lucide-react` | `1.90.0` (`[CITED: npmjs.com]`) | Crisp `Minus`, `Plus`, `ChevronRight`, `Phone` icons | Used in `CatalogStep` steppers and `StickyBottomBar` (`[CITED: npmjs.com]`) |
| `eslint` & `eslint-config-next` | `16.5.1` (`[CITED: npmjs.com]`) | Flat config linting (`eslint.config.mjs`) | Installed by `create-next-app --eslint` (`[CITED: nextjs.org]`) |
| `vitest` + `@vitejs/plugin-react` + `jsdom` + `@testing-library/react` + `@testing-library/dom` + `@testing-library/jest-dom` + `vite-tsconfig-paths` | `vitest 5.1.2` (`[CITED: npmjs.com]`) | Fast unit & client-component testing (Nyquist validation) | Official Next.js Vitest setup (`[CITED: nextjs.org]`) |

### Alternatives Considered
| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| Temp-folder `create-next-app` + copy | Hand-authoring `package.json` and all configs manually | Temp `create-next-app` guarantees exact Next.js 16 `eslint.config.mjs`, `tsconfig.json`, and `postcss.config.mjs` templates without drift |
| Local 4:3 SVG placeholders in `public/images/services/` | Local `.webp`/`.png` raster placeholders | SVGs are ~1–3 KB each, infinitely sharp on 3x mobile DPR, require zero binary generation tools, and automatically bypass `/_next/image` quota (`[CITED: nextjs.org]`) |
| Vitest + Testing Library | Node built-in `node:test` alone | `node:test` lacks `jsdom` + React Testing Library DOM interaction tests for `CatalogStep` focus/backspace/blur and `StickyBottomBar` disabled state |

**Installation:**
```bash
# Step 1: Scaffold in clean temp directory (PowerShell) and copy into c:\liveExe
# (See Architecture Patterns -> Pattern 1 for exact non-destructive copy script)

# Step 2: Runtime dependencies
npm install @supabase/supabase-js server-only lucide-react

# Step 3: Dev/test dependencies (Vitest + React Testing Library)
npm install -D vitest @vitejs/plugin-react jsdom @testing-library/react @testing-library/dom @testing-library/jest-dom vite-tsconfig-paths
```

> **Note on version pinning:** Outbound `npm view` timed out in the research sandbox (`task-19`), so `package-lock.json` created during Phase 1 `npm install` will lock the exact resolved patch versions.

## Package Legitimacy Audit

> `gsd_run query package-legitimacy check` returned `exists: null` (`verdict: "SUS"`, reasons: `unknown-age`, `unknown-downloads`, `no-repository`) across all 11 packages because this sandbox blocks outbound npm registry queries (confirmed by `npm view` timing out after 60s). All 11 packages below are well-known first-party/official ecosystem packages verified via `search_web` against `nextjs.org`, `tailwindcss.com`, `supabase.com`, and `npmjs.com`.

| Package | Registry | Age | Downloads | Source Repo | Verdict | Disposition |
|---------|----------|-----|-----------|-------------|---------|-------------|
| `next` | npm | Unknown in offline sandbox | Unknown in offline sandbox | vercel/next.js (`[CITED: npmjs.com]`) | `[SUS]` (offline check) | Approved — official Next.js framework (`[CITED: nextjs.org]`); verify lockfile + `postinstall` on install |
| `react` | npm | Unknown in offline sandbox | Unknown in offline sandbox | facebook/react (`[CITED: npmjs.com]`) | `[SUS]` (offline check) | Approved — official React runtime (`[CITED: nextjs.org]`) |
| `react-dom` | npm | Unknown in offline sandbox | Unknown in offline sandbox | facebook/react (`[CITED: npmjs.com]`) | `[SUS]` (offline check) | Approved — official React DOM runtime (`[CITED: nextjs.org]`) |
| `@supabase/supabase-js` | npm | Unknown in offline sandbox | Unknown in offline sandbox | supabase/supabase-js (`[CITED: npmjs.com]`) | `[SUS]` (offline check) | Approved — official Supabase SDK (`[CITED: supabase.com]`) |
| `server-only` | npm | Unknown in offline sandbox | Unknown in offline sandbox | vercel/next.js (`[CITED: nextjs.com]`) | `[SUS]` (offline check) | Approved — official React/Next.js server marker (`[CITED: nextjs.org]`) |
| `lucide-react` | npm | Unknown in offline sandbox | Unknown in offline sandbox | lucide-icons/lucide (`[CITED: npmjs.com]`) | `[SUS]` (offline check) | Approved — standard icon library (`[CITED: npmjs.com]`) |
| `tailwindcss` | npm | Unknown in offline sandbox | Unknown in offline sandbox | tailwindlabs/tailwindcss (`[CITED: tailwindcss.com]`) | `[SUS]` (offline check) | Approved — official Tailwind CSS v4 (`[CITED: tailwindcss.com]`) |
| `@tailwindcss/postcss` | npm | Unknown in offline sandbox | Unknown in offline sandbox | tailwindlabs/tailwindcss (`[CITED: tailwindcss.com]`) | `[SUS]` (offline check) | Approved — official Tailwind v4 PostCSS plugin (`[CITED: tailwindcss.com]`) |
| `eslint` | npm | Unknown in offline sandbox | Unknown in offline sandbox | eslint/eslint (`[CITED: nextjs.org]`) | `[SUS]` (offline check) | Approved — bundled by `create-next-app --eslint` |
| `eslint-config-next` | npm | Unknown in offline sandbox | Unknown in offline sandbox | vercel/next.js (`[CITED: nextjs.org]`) | `[SUS]` (offline check) | Approved — bundled by `create-next-app --eslint` |
| `vitest` (+ `@vitejs/plugin-react`, `jsdom`, `@testing-library/react`, `@testing-library/dom`, `@testing-library/jest-dom`, `vite-tsconfig-paths`) | npm | Unknown in offline sandbox | Unknown in offline sandbox | vitest-dev/vitest (`[CITED: nextjs.org]`) | `[SUS]` (offline check) | Approved — official Next.js Vitest testing guide (`[CITED: nextjs.org]`) |

**Packages removed due to `[SLOP]` verdict:** none.
**Packages flagged `[SUS]` due to offline sandbox:** Planner should include a `checkpoint:human-verify` or execution-time check confirming `npm install` completes cleanly from `registry.npmjs.org` and `npm view <pkg> scripts.postinstall` shows no unexpected scripts once online.

## Architecture Patterns

### System Architecture Diagram

```
Mobile Browser (360px+)
  │  GET /
  ▼
app/page.tsx (Next.js Server Component, dynamic = 'force-dynamic')
  │  imports src/lib/supabase/public.ts ('server-only', NEXT_PUBLIC_SUPABASE_ANON_KEY)
  ▼
Supabase PostgREST ──▶ public.public_services (VIEW, security_invoker = on)
  │                         │
  │                         ▼ (executes as role `anon`)
  │                    public.services
  │                     • RLS: active = true
  │                     • GRANT SELECT ONLY on (id, name, image_url, price_per_day, max_qty, sort_order, active)
  │                     • owned_in_house & internal_cost_per_day DENIED (42501)
  │                    public.leads
  │                     • REVOKE ALL + RLS USING (false) ──▶ DENIED (42501)
  ▼
Returns PublicService[] (6 safe fields) ──▶ <BookingFunnel initialServices={...} /> ('use client')
                                               ├── Top Header (NEXT_PUBLIC_BRAND_NAME + Step 1 of 3)
                                               ├── <CatalogStep /> (2-col 360px grid, 4:3 SVGs, +/- & numeric input)
                                               └── <StickyBottomBar /> (selection summary, Rs X / day, disclaimer, CTA)
```

### Recommended Project Structure

```
c:\liveExe\
├── .env.example                       # Non-secret template (brand, Supabase URL/anon, Phase 4 secret placeholders)
├── .gitignore                         # Next.js defaults + !.env.example (keeps .planning/ & GEMINI.md tracked)
├── eslint.config.mjs                  # ESLint flat config from create-next-app
├── next.config.ts                     # Next.js config (Phase 1 baseline; remotePatterns added in Phase 5)
├── package.json                       # Scripts: dev, build, start, lint, test, test:ci
├── postcss.config.mjs                 # @tailwindcss/postcss plugin
├── tsconfig.json                      # Strict TS + @/* -> ./src/* path alias
├── vitest.config.mts                  # Vitest + @vitejs/plugin-react + jsdom + tsconfigPaths
├── vitest.setup.ts                    # @testing-library/jest-dom/vitest
├── public/
│   └── images/
│       └── services/
│           ├── cameras.svg            # 4:3 placeholder (400x300 viewBox)
│           ├── hd-setups.svg
│           ├── jimmy-jib.svg
│           ├── drones.svg
│           ├── lcd-tvs.svg
│           ├── photographers.svg
│           └── videographers.svg
├── supabase/
│   └── migrations/
│       ├── 001_schema_and_rls.sql     # services, leads, RLS, REVOKE/GRANT, public_services view
│       └── 002_seed_services.sql      # Idempotent 7-service seed with deterministic UUIDs
└── src/
    ├── app/
    │   ├── globals.css                # @import "tailwindcss"; + @utility pb-safe
    │   ├── layout.tsx                 # Metadata (brand title) + Viewport (viewportFit: 'cover', interactiveWidget: 'resizes-content')
    │   └── page.tsx                   # force-dynamic Server Component loading public_services with graceful error fallback
    ├── components/
    │   └── booking/
    │       ├── BookingFunnel.tsx      # Client shell holding quantities state + Phase 1 Dates preview toggle
    │       ├── CatalogStep.tsx        # 360px 2-col uniform grid + empty/error states
    │       ├── ServiceCard.tsx        # 4:3 image, name, Rs X/day, active subtotal, 44x44 +/- + 16px numeric input
    │       └── StickyBottomBar.tsx    # safe-area-inset-bottom bar, summary, Rs X/day, disclaimer, CTA
    ├── lib/
    │   ├── config.ts                  # getBrandName() reading NEXT_PUBLIC_BRAND_NAME with safe default
    │   ├── format.ts                  # formatInr(amount), formatDailyRate(amount) using Intl.NumberFormat('en-IN')
    │   ├── pricing.ts                 # getServiceCap(maxQty), clampQuantity(qty, maxQty), computeCatalogEstimate()
    │   └── supabase/
    │       └── public.ts              # 'server-only' anon client + fetchPublicServices()
    └── types/
        └── booking.ts                 # PublicService, CatalogQuantities, CatalogEstimate
```

### Pattern 1: Non-Interactive Safe Scaffold into Existing Repo
**What:** Scaffold Next.js 16 into a temporary directory and copy into `c:\liveExe` so `create-next-app` never aborts on `.planning/`, `GEMINI.md`, or `gsd-core/` (`[CITED: nextjs.org]`).
**When to use:** Greenfield app initialization in an already-initialized GSD workspace.
**Steps (Windows PowerShell):**
```powershell
$tmp = Join-Path $env:TEMP "liveexe-scaffold"
if (Test-Path $tmp) { Remove-Item -Recurse -Force $tmp }
npx create-next-app@latest $tmp --ts --tailwind --eslint --app --src-dir --import-alias "@/*" --use-npm --yes
if (Test-Path (Join-Path $tmp ".git")) { Remove-Item -Recurse -Force (Join-Path $tmp ".git") }
Copy-Item -Path (Join-Path $tmp "*") -Destination "c:\liveExe" -Recurse -Force
# Copy dotfiles (.gitignore, etc.) explicitly without touching .planning or .git
Get-ChildItem -Path $tmp -Force | Where-Object { $_.Name -like ".*" -and $_.Name -ne ".git" } | ForEach-Object {
  Copy-Item -Path $_.FullName -Destination "c:\liveExe" -Force
}
Remove-Item -Recurse -Force $tmp
```
Verify `package.json` `"name"` is `"liveexe"` (instead of `"liveexe-scaffold"`), and update `.gitignore` to ensure `!.env.example` is present right below `.env*`.

### Pattern 2: Defense-in-Depth Supabase RLS + Column Grants + `security_invoker = on` View
**What:** Combine RLS (`active = true`), table-level `REVOKE ALL`, column-level `GRANT SELECT (...)`, and a `security_invoker = on` view (`public.public_services`) (`[CITED: supabase.com]`).
**Why both column grants AND view:**
- Without column-level `REVOKE`/`GRANT` on `public.services`, `anon` could call `/rest/v1/services?select=owned_in_house,internal_cost_per_day` directly via PostgREST and dump internal costs (`[CITED: supabase.com]`).
- Without `WITH (security_invoker = on)` on `public.public_services`, Postgres runs the view as the superuser creator (`SECURITY DEFINER`), bypassing RLS and triggering Supabase Security Advisor lint `0010_security_definer_view` (`[CITED: supabase.com]`).
- **Critical Postgres detail:** Because `public.public_services` executes as `anon` (`security_invoker = on`) and filters `WHERE active = true` (plus RLS `USING (active = true)`), `anon` MUST have `GRANT SELECT` on `active` in addition to the 6 output columns (`id, name, image_url, price_per_day, max_qty, sort_order`), even though `active` is omitted from the view's `SELECT` list!
- Adding `CREATE POLICY "deny_all_leads" ON public.leads FOR ALL TO anon, authenticated USING (false) WITH CHECK (false);` on `leads` pairs with `REVOKE ALL ON public.leads FROM PUBLIC, anon, authenticated;` and silences Supabase Security Advisor `0008_rls_enabled_no_policy` (`[CITED: supabase.com]`).

### Pattern 3: `force-dynamic` Server Component Catalog + `server-only` Guard
**What:** `src/app/page.tsx` sets `export const dynamic = 'force-dynamic';` (`[CITED: nextjs.org]`) and calls `fetchPublicServices()` from `src/lib/supabase/public.ts` (which has `import 'server-only'` at line 1).
**Why:**
- Guarantees live Supabase price/active edits show immediately on reload without waiting for Vercel rebuilds.
- Keeps `@supabase/supabase-js` (~40KB+ gzipped) completely out of the client JS bundle (`[CITED: nextjs.org]`).
- Returns `{ services, error }` gracefully so if `.env.local` is not yet configured or Supabase returns an error, `page.tsx` renders an informative fallback instead of crashing with an unhandled Next.js error page.

### Pattern 4: 360px 2-Column Grid + Stacked `+/-` (`>=44x44px`) & Auto-Selecting Numeric Input
**What:** Uniform 2-column grid (`grid-cols-2 gap-2.5` inside `px-3` = `163px` per tile at `360px` width) with a `143px` inner card width (`p-2.5`).
**Pixel budget at 360px:**
- Viewport: `360px` -> `px-3` (`24px`) -> `336px` grid -> `gap-2.5` (`10px`) -> **`163px` card width**.
- Card inner width (`p-2.5` = `20px`): **`143px`**.
- Stepper row (`flex items-center gap-1`): `44px` (`-` button) + `4px` gap + **`47px` flexible input (`min-w-0 flex-1`)** + `4px` gap + `44px` (`+` button) = `143px`. Easily fits `"100"` in `16px` (`text-base`) `tabular-nums` with zero horizontal overflow!
**Quantity input state pattern (prevents backspace trap & iOS zoom):**
- Use `<input type="text" inputMode="numeric" pattern="[0-9]*" className="h-11 min-w-0 flex-1 ... text-base tabular-nums" />` (`text-base` = `16px` prevents iOS Safari zoom).
- Maintain local `draftValue: string` synchronized with `qty` when external stepper clicks occur, or simply track `isFocused` + `draftText`:
  - `onFocus`: set `isFocused = true`, `draftText = qty === 0 ? '' : String(qty)` (or `String(qty)` + `e.currentTarget.select()` — per D-06, auto-selecting `"0"` or `"2"` on focus lets the user immediately type `"5"` or hit Backspace to clear to `""`).
  - `onChange`: strip non-digits (`raw.replace(/\D/g, '')`). If `""`, set `draftText = ""` and call `onQuantityChange(service.id, 0)` (so live totals stay accurate while the field temporarily shows empty!). Otherwise parse `Math.min(cap, Number.parseInt(digits, 10))`, set `draftText = String(clamped)`, and call `onQuantityChange(service.id, clamped)`.
  - `onBlur`: set `isFocused = false` and `draftText = String(qty)` (coercing empty `""` cleanly to `"0"`).

### Anti-Patterns to Avoid
- **Never run `create-next-app .` directly in `c:\liveExe`:** Fails on `.planning/`, `GEMINI.md`, and `gsd-core/` (`[CITED: nextjs.org]`).
- **Never query `public.services` with `select('*')` using `anon`:** Must query `public.public_services`; `services` revokes table-level `SELECT` from `anon`.
- **Never use `<input type="number">` for quantity:** Renders browser spinner arrows beside custom `+/-`, shows `.`/`e`/`-` keys on some mobile keyboards, and fights empty-string backspacing.
- **Never use `text-sm` (`14px`) on `<input>`:** Triggers iOS Safari auto-zoom at `360px` width. Always use `text-base` (`16px`).
- **Never omit `!.env.example` in `.gitignore`:** Default `.gitignore` `.env*` glob ignores `.env.example`.

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Indian comma formatting (`1,00,000`) | Regex string insertion | `new Intl.NumberFormat('en-IN')` | Built into V8/Node/all modern browsers; handles lakhs/crores (`1,500`, `1,25,000`) consistently across server and browser |
| Build-time client/server secret boundary | Manual lint grep only | `server-only` package (`import 'server-only'`) | Next.js fails the build immediately if any `'use client'` module imports a server-only file (`[CITED: nextjs.org]`) |
| Column filtering in JS | Fetching `*` and destructuring in TS | Postgres `REVOKE` + `GRANT SELECT (cols)` + `security_invoker` view | JS filtering leaves the PostgREST REST API wide open to anyone holding `NEXT_PUBLIC_SUPABASE_ANON_KEY` (`[CITED: supabase.com]`) |
| Custom SVG icon paths | Hand-coded `<svg>` buttons for `+/-` | `lucide-react` (`Minus`, `Plus`, `ChevronRight`) | Accessible, uniform stroke sizing, tree-shaken |

**Key insight:** In Phase 1, the two hardest things to retrofit later are database column/row permissions and mobile input ergonomics (`16px` font, `44×44px` hit targets, `360px` pixel budget). Getting them exact on day one eliminates rework in Phases 2–5.

## Common Pitfalls

### Pitfall 1: `security_invoker = on` View Failing with `permission denied` on `active`
**What goes wrong:** You create `public_services WITH (security_invoker = on)` selecting `(id, name, image_url, price_per_day, max_qty, sort_order) WHERE active = true`, grant `SELECT` on only those 6 columns on `services`, and PostgREST returns `42501 permission denied for table services`.
**Why it happens:** Postgres evaluates the view's `WHERE active = true` and RLS policy `USING (active = true)` under the `anon` role, which requires `SELECT` privilege on the `active` column too.
**How to avoid:** Include `active` in `GRANT SELECT (id, name, image_url, price_per_day, max_qty, sort_order, active) ON public.services TO anon, authenticated;` while keeping `active` excluded (or included if helpful) in `public_services` — and keep `owned_in_house` and `internal_cost_per_day` strictly omitted from both!
**Warning signs:** `curl "$SUPABASE_URL/rest/v1/public_services?select=*"` with `anon` key returns HTTP `401`/`403`.

### Pitfall 2: Next.js `<Image>` with Remote vs Local `.svg` Assets
**What goes wrong:** Using `.svg` files with `next/image` triggers warnings or errors if remote, or fails when swapped to Supabase Storage URLs in Phase 5 if `unoptimized` isn't conditional.
**Why it happens:** Local `.svg` files in `public/` are automatically treated as unoptimized by Next.js (`[CITED: nextjs.org]`), whereas remote raster images (`*.supabase.co` in Phase 5) will use optimization.
**How to avoid:** Pass `unoptimized={service.image_url.endsWith('.svg')}` on `<Image fill sizes="(max-width: 640px) 50vw, 240px" ... />` inside `<div className="relative aspect-[4/3] w-full overflow-hidden bg-slate-100">`. Local `.svg` placeholders render cleanly in Phase 1 with zero CLS, and Phase 5 raster uploads automatically optimize when `remotePatterns` is added.

### Pitfall 3: `.gitignore` Silently Swallowing `.env.example`
**What goes wrong:** `create-next-app` generates `.gitignore` with `.env*`, causing `git status` to hide `.env.example` so teammates/deployments lose the env template.
**How to avoid:** Explicitly append `!.env.example` immediately after `.env*` in `.gitignore`.

### Pitfall 4: Sticky Bar Covering the 7th Catalog Card (`Videographers`)
**What goes wrong:** At `360×640`, the 4th grid row (containing the 7th uniform half-width tile) sits beneath `position: fixed; bottom: 0`.
**How to avoid:** Give the scrollable catalog container `pb-32` (at least `128px`, or `pb-[calc(7.5rem+env(safe-area-inset-bottom))]`) so the bottom of the 4th row scrolls cleanly above the sticky bar.

### Pitfall 5: React 19 `ServiceCard` Draft State Desync on External Reset
**What goes wrong:** A `ServiceCard` stores `useState(String(qty))` for the numeric input, and when a parent resets quantities to `0` (or `+`/`-` changes `qty`), the input displays stale text.
**How to avoid:** Only hold `draftText` while `isFocused === true`! When `isFocused === false`, render `value={String(qty)}` directly from props (`qty`). When `isFocused === true`, render `value={draftText}` and update `draftText` on stepper clicks if needed (steppers blur/sync `draftText = String(nextQty)`). Zero `useEffect` state syncing needed!

## Code Examples

### 1. Supabase Schema & Privacy Migration (`supabase/migrations/001_schema_and_rls.sql`)
```sql
-- Pattern derived from [CITED: supabase.com/docs/guides/database/postgres/row-level-security]
-- and [VERIFIED: .planning/PROJECT.md:49-51]

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 1. Services catalog (contains internal cost/ownership columns never exposed to anon)
CREATE TABLE IF NOT EXISTS public.services (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  image_url text NOT NULL,
  price_per_day integer NOT NULL CHECK (price_per_day >= 0),
  max_qty integer NULL CHECK (max_qty IS NULL OR (max_qty >= 1 AND max_qty <= 100)),
  sort_order integer NOT NULL DEFAULT 0,
  active boolean NOT NULL DEFAULT true,
  owned_in_house boolean NOT NULL DEFAULT false,
  internal_cost_per_day integer NULL CHECK (internal_cost_per_day IS NULL OR internal_cost_per_day >= 0),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_services_active_sort
  ON public.services (sort_order ASC, name ASC)
  WHERE active = true;

-- 2. Leads table (strictly server-only; zero anon/authenticated access)
CREATE TABLE IF NOT EXISTS public.leads (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  phone text NOT NULL CHECK (phone ~ '^[6-9][0-9]{9}$'),
  start_date date NOT NULL,
  end_date date NOT NULL CHECK (end_date >= start_date),
  days integer NOT NULL CHECK (days BETWEEN 1 AND 30),
  items jsonb NOT NULL,
  estimated_total integer NOT NULL CHECK (estimated_total >= 0),
  status text NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'contacted', 'won', 'lost')),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_leads_phone_created_at
  ON public.leads (phone, created_at DESC);

-- 3. Enable RLS on all tables
ALTER TABLE public.services ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.leads ENABLE ROW LEVEL SECURITY;

-- 4. Lock down services: column-level SELECT for anon/authenticated (excludes owned_in_house & internal_cost_per_day)
REVOKE ALL ON public.services FROM PUBLIC, anon, authenticated;
GRANT SELECT (id, name, image_url, price_per_day, max_qty, sort_order, active)
  ON public.services TO anon, authenticated;
GRANT ALL ON public.services TO service_role;

DROP POLICY IF EXISTS "public_read_active_services" ON public.services;
CREATE POLICY "public_read_active_services"
  ON public.services
  FOR SELECT
  TO anon, authenticated
  USING (active = true);

-- 5. Public catalog view with security_invoker = on (respects RLS & column grants)
CREATE OR REPLACE VIEW public.public_services
WITH (security_invoker = on) AS
  SELECT id, name, image_url, price_per_day, max_qty, sort_order
  FROM public.services
  WHERE active = true
  ORDER BY sort_order ASC, name ASC;

REVOKE ALL ON public.public_services FROM PUBLIC;
GRANT SELECT ON public.public_services TO anon, authenticated, service_role;

-- 6. Lock down leads: zero public privileges + explicit deny policy (silences Security Advisor 0008)
REVOKE ALL ON public.leads FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.leads TO service_role;

DROP POLICY IF EXISTS "deny_all_leads" ON public.leads;
CREATE POLICY "deny_all_leads"
  ON public.leads
  FOR ALL
  TO anon, authenticated
  USING (false)
  WITH CHECK (false);
```

### 2. Idempotent 7-Service Seed (`supabase/migrations/002_seed_services.sql`)
```sql
-- Seeds the 7 initial rental service types [VERIFIED: .planning/REQUIREMENTS.md:54]
-- Prices and max_qty are sensible Indian placeholder defaults [ASSUMED — owner edits in Supabase Dashboard]

INSERT INTO public.services (
  id, name, image_url, price_per_day, max_qty, sort_order, active, owned_in_house, internal_cost_per_day
) VALUES
  ('11111111-1111-4111-8111-111111111101', 'Cameras',           '/images/services/cameras.svg',       2500,  20, 1, true, true,  1200),
  ('11111111-1111-4111-8111-111111111102', 'HD Setups',         '/images/services/hd-setups.svg',     6500,  10, 2, true, true,  3500),
  ('11111111-1111-4111-8111-111111111103', 'Jimmy Camera Jib',  '/images/services/jimmy-jib.svg',     8500,   5, 3, true, false, 5500),
  ('11111111-1111-4111-8111-111111111104', 'Drones',            '/images/services/drones.svg',        5000,  10, 4, true, false, 3000),
  ('11111111-1111-4111-8111-111111111105', 'LCD TVs',           '/images/services/lcd-tvs.svg',       1500,  50, 5, true, true,   700),
  ('11111111-1111-4111-8111-111111111106', 'Photographers',     '/images/services/photographers.svg', 4000,  15, 6, true, false, 2500),
  ('11111111-1111-4111-8111-111111111107', 'Videographers',     '/images/services/videographers.svg', 4500,  15, 7, true, false, 2800)
ON CONFLICT (id) DO NOTHING;
```

### 3. Server-Only Public Catalog Loader (`src/lib/supabase/public.ts`)
```typescript
// Source: [CITED: nextjs.org/docs/app/getting-started/server-and-client-components]
import 'server-only';
import { createClient } from '@supabase/supabase-js';
import type { PublicService } from '@/types/booking';

export interface CatalogFetchResult {
  services: PublicService[];
  error: string | null;
}

export async function fetchPublicServices(): Promise<CatalogFetchResult> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !anonKey) {
    return {
      services: [],
      error: 'Catalog is not connected yet. Configure Supabase environment variables to load live services.',
    };
  }

  const supabase = createClient(url, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const { data, error } = await supabase
    .from('public_services')
    .select('id, name, image_url, price_per_day, max_qty, sort_order')
    .order('sort_order', { ascending: true });

  if (error) {
    console.error('[Catalog] Failed to load public_services:', error.message);
    return {
      services: [],
      error: 'Unable to load rental catalog right now. Please refresh or try again shortly.',
    };
  }

  return { services: (data ?? []) as PublicService[], error: null };
}
```

### 4. Viewport & CSS Safe-Area Setup (`src/app/layout.tsx` & `src/app/globals.css`)
```tsx
// src/app/layout.tsx — Source: [CITED: nextjs.org/docs/app/api-reference/functions/generate-viewport]
import type { Metadata, Viewport } from 'next';
import { getBrandName } from '@/lib/config';
import './globals.css';

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  interactiveWidget: 'resizes-content',
};

export function generateMetadata(): Metadata {
  const brand = getBrandName();
  return {
    title: `${brand} — Equipment & Crew Rentals`,
    description: 'Browse daily equipment and crew rental rates and request a quick callback.',
  };
}
```

```css
/* src/app/globals.css — Source: [CITED: tailwindcss.com/docs/guides/nextjs] */
@import "tailwindcss";

@utility pb-safe {
  padding-bottom: max(0.75rem, env(safe-area-inset-bottom));
}
```

### 5. Indian Formatting & Quantity Clamping (`src/lib/format.ts` & `src/lib/pricing.ts`)
```typescript
// src/lib/format.ts
const inrFormatter = new Intl.NumberFormat('en-IN', {
  maximumFractionDigits: 0,
});

export function formatInr(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.max(0, Math.round(amount)) : 0;
  return `Rs ${inrFormatter.format(safe)}`;
}

export function formatDailyRate(amount: number): string {
  return `${formatInr(amount)} / day`;
}
```

```typescript
// src/lib/pricing.ts
import type { CatalogEstimate, CatalogQuantities, PublicService } from '@/types/booking';

export const GLOBAL_MAX_QTY = 100;

export function getServiceCap(maxQty: number | null | undefined): number {
  if (typeof maxQty !== 'number' || !Number.isFinite(maxQty) || maxQty < 1) {
    return GLOBAL_MAX_QTY;
  }
  return Math.min(GLOBAL_MAX_QTY, Math.floor(maxQty));
}

export function clampQuantity(rawQty: number, maxQty: number | null | undefined): number {
  if (!Number.isFinite(rawQty)) return 0;
  return Math.min(getServiceCap(maxQty), Math.max(0, Math.floor(rawQty)));
}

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

### 6. Vitest Config (`vitest.config.mts`)
```typescript
// Source: [CITED: nextjs.org/docs/app/guides/testing/vitest]
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import tsconfigPaths from 'vite-tsconfig-paths';

export default defineConfig({
  plugins: [tsconfigPaths(), react()],
  test: {
    environment: 'jsdom',
    setupFiles: ['./vitest.setup.ts'],
  },
});
```

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| `tailwind.config.js` + `@tailwind base;` | Tailwind v4 `@import "tailwindcss";` + `@utility` in `globals.css` | Tailwind v4 (2025) | Zero JS config file; `tabular-nums` built-in (`[CITED: tailwindcss.com]`) |
| `.eslintrc.json` | ESLint 9 flat config `eslint.config.mjs` | Next.js 15/16 | Default scaffold output from `create-next-app --eslint` (`[CITED: nextjs.org]`) |
| Plain `CREATE VIEW` (defaults to `SECURITY DEFINER`) | `CREATE VIEW ... WITH (security_invoker = on)` | Postgres 15+ / Supabase Advisor `0010` | View respects caller's RLS and column `GRANT`s (`[CITED: supabase.com]`) |
| `h-screen` (`100vh`) | `min-h-dvh` + `Viewport` `viewportFit: 'cover'` + `interactiveWidget: 'resizes-content'` | Modern mobile CSS / Next.js metadata API | Prevents sticky bar from vanishing under mobile URL bars (`[CITED: nextjs.org]`) |

## Assumptions Log

| # | Claim | Section | Risk if Wrong |
|---|-------|---------|---------------|
| A1 | Placeholder daily rates (`Rs 2,500` Cameras .. `Rs 8,500` Jimmy Jib) and `max_qty` caps (`5`..`50`) in `002_seed_services.sql` | Code Examples (`002_seed_services.sql`) | Low — owner edits real prices and `max_qty` directly in Supabase Dashboard |
| A2 | Default fallback brand name `"StudioGear Rentals"` when `NEXT_PUBLIC_BRAND_NAME` is unset | Project Structure / `.env.example` | Low — overridden immediately via `NEXT_PUBLIC_BRAND_NAME` in `.env.local` and Vercel env vars |
| A3 | Exact patch versions of `next`, `react`, `react-dom`, `typescript`, `@types/*` installed by `create-next-app@latest` and `npm install` | Standard Stack / Package Legitimacy Audit | Low — `package-lock.json` pins exact compatible versions at install time (live `npm view` timed out in sandbox) |

## Open Questions

1. **Live Supabase project credentials & `npm install` network access during execution**
   - What we know: The research sandbox blocks outbound CLI registry calls (`npm view` timed out; `supabase` CLI is not installed locally).
   - What's unclear: Whether the owner has already provisioned a Supabase project URL + `anon` key for `.env.local` and whether execution will run with network access (`BypassSandbox: true`).
   - Recommendation: Design Phase 1 plans so scaffolding/build/Vitest tests are verified locally (`npx tsc --noEmit`, `npm run lint`, `npm run build`, `npm run test:ci`), provide explicit plain-language Supabase SQL Editor instructions for `001_schema_and_rls.sql` + `002_seed_services.sql`, and include a dedicated human-verify checkpoint with exact `curl.exe` privacy checks and 360px real-phone verification steps.

## Environment Availability

| Dependency | Required By | Available | Version | Fallback |
|------------|------------|-----------|---------|----------|
| Node.js | Next.js 16, Vitest | ✓ | `v24.21.0` | — |
| npm / npx | `create-next-app`, package install, scripts | ✓ | `11.19.0` | — |
| Git | Version control | ✓ | `2.56.1.windows.1` | — |
| `curl.exe` | PostgREST RLS/column privacy verification | ✓ | `8.22.0.0` | PowerShell `Invoke-WebRequest` |
| Supabase CLI (`supabase`) | Optional CLI migration push | ✗ | — | Paste `001_schema_and_rls.sql` & `002_seed_services.sql` into Supabase Dashboard SQL Editor |
| Outbound npm network (in sandbox) | `create-next-app` & `npm install` | ✗ (timed out in sandbox) | — | Run `create-next-app` / `npm install` with `BypassSandbox: true` / network-enabled shell |

**Missing dependencies with fallback:**
- `supabase` CLI is absent; Supabase Dashboard SQL Editor is the standard zero-install fallback for running the two SQL files.
- Outbound npm registry access timed out in the sandboxed shell; execution requires network permission when running `npx create-next-app` and `npm install`.

## Validation Architecture

### Test Framework
| Property | Value |
|----------|-------|
| Framework | Vitest (`5.1.2` `[CITED: npmjs.com]`) + React Testing Library (`@testing-library/react`, `@testing-library/jest-dom`, `jsdom`) |
| Config file | `vitest.config.mts` + `vitest.setup.ts` — **Wave 0** (created during Phase 1 setup) |
| Quick run command | `npm run test:ci` (`vitest run`) |
| Full suite command | `npx tsc --noEmit && npm run lint && npm run test:ci && npm run build` |

### Phase Requirements → Test Map
| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| CAT-01 | `en-IN` `Rs X / day` formatting (`1,500`, `1,25,000`), brand config, 7-tile render | unit + component | `npx vitest run src/lib/__tests__/format.test.ts src/components/booking/__tests__/CatalogStep.test.tsx` | ❌ Wave 0 |
| CAT-02 | `+/-` steppers (`44×44px`), `inputMode="numeric"`, `>=16px` (`text-base`), select-on-focus, transient `""`, blur->`0` | component | `npx vitest run src/components/booking/__tests__/ServiceCard.test.tsx` | ❌ Wave 0 |
| CAT-03 | Quantity clamped to `min(100, max_qty ?? 100)`, no stock/out-of-stock badges | unit + component | `npx vitest run src/lib/__tests__/pricing.test.ts src/components/booking/__tests__/ServiceCard.test.tsx` | ❌ Wave 0 |
| CAT-04 | Active card highlight + live per-card `Rs X / day` subtotal when `qty > 0` | component | `npx vitest run src/components/booking/__tests__/ServiceCard.test.tsx` | ❌ Wave 0 |
| CAT-05 | Sticky bar renders selection summary, `Estimated total`, `"Final price confirmed on call"`, disabled CTA at `0` qty, `pb-safe` | component | `npx vitest run src/components/booking/__tests__/StickyBottomBar.test.tsx` | ❌ Wave 0 |
| SEC-01 | `services` + `leads` schema, constraints, indexes | SQL review + live migration | Run `001_schema_and_rls.sql` in Supabase SQL Editor (`psql`/Dashboard) | ❌ Wave 0 |
| SEC-02 | `anon` blocked from `owned_in_house`, `internal_cost_per_day`, inactive rows, and `leads`; `public_services` returns 6 safe columns | live API integration | `curl.exe` PostgREST probes (see commands below) | ❌ Wave 0 (checkpoint) |
| SEC-07 | No `SUPABASE_SERVICE_ROLE_KEY` in browser bundles; `server-only` import guard; `.env.local` gitignored, `.env.example` tracked | build + static check | `npm run build` + `Select-String` across `.next/static` + `git check-ignore` | ❌ Wave 0 |
| LAUN-01 | 7 seeded services + 7 local 4:3 SVG files exist and resolve | migration + FS/component check | `Test-Path public/images/services/*.svg` + `CatalogStep.test.tsx` | ❌ Wave 0 |

### PostgREST Privacy Verification Commands (`SEC-02`)
```powershell
# 1. Must FAIL (HTTP 401/403, Postgres 42501 permission denied):
curl.exe -i "$env:NEXT_PUBLIC_SUPABASE_URL/rest/v1/services?select=owned_in_house,internal_cost_per_day" -H "apikey: $env:NEXT_PUBLIC_SUPABASE_ANON_KEY" -H "Authorization: Bearer $env:NEXT_PUBLIC_SUPABASE_ANON_KEY"

# 2. Must FAIL (HTTP 401/403, Postgres 42501 permission denied):
curl.exe -i "$env:NEXT_PUBLIC_SUPABASE_URL/rest/v1/leads?select=*" -H "apikey: $env:NEXT_PUBLIC_SUPABASE_ANON_KEY" -H "Authorization: Bearer $env:NEXT_PUBLIC_SUPABASE_ANON_KEY"

# 3. Must SUCCEED (HTTP 200) with ONLY the 6 safe columns for the 7 active services:
curl.exe -s "$env:NEXT_PUBLIC_SUPABASE_URL/rest/v1/public_services?select=*" -H "apikey: $env:NEXT_PUBLIC_SUPABASE_ANON_KEY" -H "Authorization: Bearer $env:NEXT_PUBLIC_SUPABASE_ANON_KEY"
```

### Sampling Rate
- **Per task commit:** `npx vitest run` (< 5s) + `npx tsc --noEmit`
- **Per wave merge:** `npx tsc --noEmit && npm run lint && npm run test:ci && npm run build`
- **Phase gate:** Full suite green + live Supabase PostgREST `curl.exe` privacy checks + 360px real-phone QA before `/gsd-verify-work`.

### Wave 0 Gaps
- [ ] `vitest.config.mts` & `vitest.setup.ts` — Vitest + React Testing Library setup
- [ ] `src/lib/__tests__/format.test.ts` — covers CAT-01 (`en-IN` formatting)
- [ ] `src/lib/__tests__/pricing.test.ts` — covers CAT-03 (`min(100, max_qty ?? 100)` clamping & catalog estimate)
- [ ] `src/components/booking/__tests__/ServiceCard.test.tsx` — covers CAT-02, CAT-03, CAT-04
- [ ] `src/components/booking/__tests__/StickyBottomBar.test.tsx` — covers CAT-05
- [ ] `src/components/booking/__tests__/CatalogStep.test.tsx` — covers CAT-01, LAUN-01

## Security Domain

### Applicable ASVS Categories

| ASVS Category | Applies | Standard Control |
|---------------|---------|-----------------|
| V1 Architecture & Secret Hygiene | yes | `server-only` package on server DB modules; `.env.local` excluded via `.gitignore`; zero `NEXT_PUBLIC_` secrets |
| V2 Authentication | no | Out of scope for v1 (unauthenticated public catalog) |
| V3 Session Management | no | No auth cookies (`auth: { persistSession: false }` on server anon client) |
| V4 Access Control | yes | Postgres RLS + `REVOKE ALL` + column-level `GRANT SELECT` + `WITH (security_invoker = on)` view `public_services`; zero `anon` access to `leads` |
| V5 Input Validation | yes | Digit-only stripping + integer clamping `[0, min(100, max_qty ?? 100)]` in UI; `CHECK` constraints on `services` & `leads` in Postgres |
| V6 Cryptography | no | Handled by Supabase/Vercel TLS; `gen_random_uuid()` via Postgres `pgcrypto` |

### Known Threat Patterns for Next.js + Supabase Phase 1

| Pattern | STRIDE | Standard Mitigation |
|---------|--------|---------------------|
| PostgREST `?select=*` column dump using public `anon` key | Information Disclosure | `REVOKE ALL` on `services` + column-level `GRANT SELECT` excluding `owned_in_house` & `internal_cost_per_day` + `public_services` view (`security_invoker = on`) |
| `SECURITY DEFINER` view bypassing RLS | Elevation of Privilege | Explicitly declare `WITH (security_invoker = on)` on `public.public_services` |
| Secret key (`SUPABASE_SERVICE_ROLE_KEY`) leaked into client JS bundle | Information Disclosure | Never prefix with `NEXT_PUBLIC_`; guard server modules with `import 'server-only'` |
| `leads` PII exposure via public REST endpoint | Information Disclosure | Enable RLS + `REVOKE ALL` from `PUBLIC, anon, authenticated` + explicit `USING (false)` policy |

## Sources

### Primary (MEDIUM confidence — verified via `search_web` against official docs)
- **Next.js `create-next-app` CLI & non-empty directory handling** — [nextjs.org/docs](https://nextjs.org/docs/app/api-reference/cli/create-next-app) (`[CITED: nextjs.org]`)
- **Next.js `server-only`, `force-dynamic`, `Viewport`, `next/image` SVG behavior, & Vitest guide** — [nextjs.org/docs](https://nextjs.org/docs) (`[CITED: nextjs.org]`)
- **Supabase RLS, Column-Level Security (`REVOKE`/`GRANT`), `security_invoker = true` views, & Security Advisor (`0008`, `0010`)** — [supabase.com/docs/guides/database/postgres/row-level-security](https://supabase.com/docs/guides/database/postgres/row-level-security) (`[CITED: supabase.com]`)
- **Tailwind CSS v4 Next.js guide (`@import "tailwindcss";`, `@utility`, `tabular-nums`)** — [tailwindcss.com/docs/guides/nextjs](https://tailwindcss.com/docs/guides/nextjs) (`[CITED: tailwindcss.com]`)
- **npm package existence & latest version checks** (`@supabase/supabase-js` `2.120.0`, `lucide-react` `1.90.0`, `server-only` `0.0.1`, `tailwindcss` `4.3.5`, `@tailwindcss/postcss` `4.3.5`, `eslint-config-next` `16.5.1`, `vitest` `5.1.2`) — [npmjs.com](https://www.npmjs.com) (`[CITED: npmjs.com]`)

### In-Repo Verified References (read via `read_file` this session)
- [01-CONTEXT.md](file:///c:/liveExe/.planning/phases/01-project-setup-database-privacy-and-360px-catalog/01-CONTEXT.md) (`01-CONTEXT.md:1-87`)
- [REQUIREMENTS.md](file:///c:/liveExe/.planning/REQUIREMENTS.md) (`REQUIREMENTS.md:12-17,37-43,54`)
- [PROJECT.md](file:///c:/liveExe/.planning/PROJECT.md) (`PROJECT.md:49-51`)
- [GEMINI.md](file:///c:/liveExe/GEMINI.md) (`GEMINI.md:14-18,27-78`)
- [config.json](file:///c:/liveExe/.planning/config.json) (`config.json:24,50-52`)

## Metadata

**Research scope:**
- Core technology: Next.js 16 App Router, React 19, TypeScript, Tailwind CSS v4
- Database & security: Supabase Postgres RLS, column-level `GRANT`/`REVOKE`, `security_invoker = on`, `server-only`
- Mobile UI & testing: 360px 2-column grid, 4:3 local SVGs, `44×44px` + `16px` numeric input UX, `safe-area-inset-bottom`, Vitest + RTL

**Confidence breakdown:**
- Standard stack: MEDIUM — Official docs and npm versions verified via `search_web`; live `npm view` timed out in offline sandbox
- Architecture: MEDIUM — Verified against Next.js, Tailwind v4, and Supabase official docs
- Pitfalls: MEDIUM — Verified against Postgres privilege rules, PostgREST behavior, and iOS/Android 360px layout math
- Code examples: MEDIUM — Derived directly from verified Next.js, Tailwind v4, and Supabase SQL documentation

**Research date:** 2026-12-11
**Valid until:** 2027-01-10 (30 days — stable core Next.js/Tailwind v4/Postgres patterns)

---

*Phase: 01-project-setup-database-privacy-and-360px-catalog*
*Research completed: 2026-12-11*
*Ready for planning: yes*
