---
phase: 01-project-setup-database-privacy-and-360px-catalog
verified: 2026-12-12T16:09:00Z
status: passed
score: 12/12 must-haves verified
covered_files:
  - .env.example
  - .gitignore
  - .planning/phases/01-project-setup-database-privacy-and-360px-catalog/01-01-PLAN.md
  - .planning/phases/01-project-setup-database-privacy-and-360px-catalog/01-01-SUMMARY.md
  - .planning/phases/01-project-setup-database-privacy-and-360px-catalog/01-02-PLAN.md
  - .planning/phases/01-project-setup-database-privacy-and-360px-catalog/01-02-SUMMARY.md
  - .planning/phases/01-project-setup-database-privacy-and-360px-catalog/01-03-PLAN.md
  - .planning/phases/01-project-setup-database-privacy-and-360px-catalog/01-03-SUMMARY.md
  - .planning/phases/01-project-setup-database-privacy-and-360px-catalog/01-04-PLAN.md
  - .planning/phases/01-project-setup-database-privacy-and-360px-catalog/01-04-SUMMARY.md
  - eslint.config.mjs
  - next.config.ts
  - package-lock.json
  - package.json
  - public/images/services/cameras.svg
  - public/images/services/drones.svg
  - public/images/services/hd-setups.svg
  - public/images/services/jimmy-jib.svg
  - public/images/services/lcd-tvs.svg
  - public/images/services/photographers.svg
  - public/images/services/videographers.svg
  - src/app/globals.css
  - src/app/layout.tsx
  - src/app/page.tsx
  - src/components/booking/BookingFunnel.tsx
  - src/components/booking/CatalogStep.tsx
  - src/components/booking/ServiceCard.tsx
  - src/components/booking/StickyBottomBar.tsx
  - src/components/booking/__tests__/CatalogStep.test.tsx
  - src/components/booking/__tests__/ServiceCard.test.tsx
  - src/components/booking/__tests__/StickyBottomBar.test.tsx
  - src/lib/__tests__/format.test.ts
  - src/lib/__tests__/pricing.test.ts
  - src/lib/config.ts
  - src/lib/format.ts
  - src/lib/pricing.ts
  - src/lib/supabase/public.ts
  - src/types/booking.ts
  - supabase/migrations/001_schema_and_rls.sql
  - supabase/migrations/002_seed_services.sql
  - tsconfig.json
  - vitest.config.mts
  - vitest.setup.ts
covered_digest: "v4:sha256:1f710437ef122a4c56568667ba30af193df51309592f0def62faa1028089cc9e"
behavior_unverified: 0
---

# Phase 1: Project Setup, Database Privacy & 360px Catalog Verification Report

**Phase Goal:** Visitors on a 360px mobile phone can browse the 7 active seeded rental services with configurable branding, adjust quantities cleanly, and see a live estimated total in a sticky bottom bar while internal cost/ownership columns and leads remain strictly private in Supabase.
**Verified:** 2026-12-12T16:09:00Z
**Status:** passed
**Re-verification:** No — initial verification

## User Flow Coverage (MVP Mode)

User story (`01-01-PLAN.md`): «As a mobile visitor on a 360px phone, I want to browse the 7 active seeded rental services with configurable branding, adjust quantities cleanly, and see a live estimated total in a sticky bottom bar, so that I can prepare an accurate rental callback request while internal cost/ownership columns and leads remain strictly private in Supabase.»

| Step | Expected | Evidence | Status |
| --- | --- | --- | --- |
| Open catalog (`/`) | Displays configured brand name and 7 active services in a uniform 2-column 4:3 grid with `Rs X / day` rates | `src/app/page.tsx:5-18`, `src/lib/config.ts:1-5`, `src/components/booking/CatalogStep.tsx:41-52`, `src/components/booking/ServiceCard.tsx:61-94`, `public/images/services/*.svg`, owner Part C approval (`01-04-SUMMARY.md`) | ✓ |
| Adjust quantities | `44x44px` `+/-` steppers and `16px` `inputMode="numeric"` input auto-select, allow transient `""`, coerce on blur, and cap at `min(100, max_qty ?? 100)` without stock badges | `src/components/booking/ServiceCard.tsx:21-60,96-128`, `src/lib/pricing.ts:7-26`, `ServiceCard.test.tsx` (5/5 pass), `pricing.test.ts` (10/10 pass) | ✓ |
| See live estimate & sticky bar | Selected cards highlight and show `Subtotal: Rs X / day`; sticky bottom bar (`pb-safe`) shows summary, `Estimated total`, `"Final price confirmed on call"`, and gates `Select Dates` until `totalUnits > 0` | `src/components/booking/ServiceCard.tsx:64-66,89-93`, `src/components/booking/StickyBottomBar.tsx:13-56`, `src/app/globals.css:3-5`, `StickyBottomBar.test.tsx` (3/3 pass), `CatalogStep.test.tsx` (4/4 pass) | ✓ |
| Privacy outcome | Unauthenticated `anon` queries read only `public_services` (6 columns, active rows); `owned_in_house`, `internal_cost_per_day`, and `leads` remain inaccessible; secrets stay out of git and `.next/static` | `supabase/migrations/001_schema_and_rls.sql:40-80`, `src/lib/supabase/public.ts:1-41`, `.gitignore:34-35`, `.next/static` scan (`SECRET_SCAN_OK files=10`), live PostgREST `401/42501` probes (`01-04-SUMMARY.md`) | ✓ |

## Goal Achievement

### Observable Truths

| # | Truth | Status | Evidence |
| --- | --- | --- | --- |
| 1 | Next.js 16 App Router, TypeScript, Tailwind CSS v4, ESLint, and Vitest build, lint, typecheck, and test cleanly at repo root without disturbing `.planning/`, `GEMINI.md`, or `gsd-core/`. | ✓ VERIFIED | `npx tsc --noEmit`, `npm run lint`, `npm run test:ci` (5 files / 29 tests), and `npm run build` (`ƒ /` dynamic) all exited 0; `.next/BUILD_ID` present. |
| 2 | `src/app/page.tsx` executes `force-dynamic` SSR via `fetchPublicServices()` from `server-only` `src/lib/supabase/public.ts` and renders `NEXT_PUBLIC_BRAND_NAME` with graceful missing-env fallback. | ✓ VERIFIED | `src/app/page.tsx:5-18`, `src/lib/supabase/public.ts:1-41` (`import 'server-only'` line 1, graceful return on missing env/error), `src/lib/config.ts:1-5`. |
| 3 | `.env.local` is ignored by git while `.env.example` is tracked, and `SUPABASE_SERVICE_ROLE_KEY`, `TURNSTILE_SECRET_KEY`, `RESEND_API_KEY`, and `OWNER_NOTIFICATION_EMAIL` have zero `NEXT_PUBLIC_` prefixes and zero occurrences in `.next/static`. | ✓ VERIFIED | `git check-ignore -v .env.local` matched `.gitignore:34:.env*`; `git ls-files .env.example` tracked; `.env.local` only defines `NEXT_PUBLIC_BRAND_NAME`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`; `.next/static` scan (`10` JS files) passed (`SECRET_SCAN_OK`). |
| 4 | `001_schema_and_rls.sql` defines `public.services` (with `owned_in_house`, `internal_cost_per_day`), `public.leads` (`items` jsonb, `status` check), RLS enabled on both, column-level `GRANT SELECT`, `public.public_services WITH (security_invoker = on)`, and `deny_all_leads`. | ✓ VERIFIED | Verified in `supabase/migrations/001_schema_and_rls.sql:7-80`; live `LiveExe` (`lbrvnnezkkdeystuipyg`) schema, `column_privileges`, and 0 Security Advisor lints confirmed in `01-04-SUMMARY.md`. |
| 5 | `002_seed_services.sql` idempotently seeds all 7 service categories referencing `/images/services/*.svg`, and all 7 4:3 SVG files exist with `viewBox="0 0 400 300"`. | ✓ VERIFIED | Verified `supabase/migrations/002_seed_services.sql:4-14` (`ON CONFLICT (id) DO NOTHING`); Node check confirmed all 7 SVGs exist (`1207`–`2071` bytes) with `viewBox="0 0 400 300"` and `</svg>`. |
| 6 | `formatInr` and `formatDailyRate` format currency in `en-IN` grouping (`Rs 0 / day`, `Rs 1,500 / day`, `Rs 1,25,000`) and guard invalid inputs. | ✓ VERIFIED | `src/lib/format.ts:1-14`; `src/lib/__tests__/format.test.ts` (7/7 tests passed). |
| 7 | `clampQuantity` and `computeCatalogEstimate` enforce `min(100, max_qty ?? 100)` across boundary, null/undefined, negative, fractional, and non-finite inputs. | ✓ VERIFIED | `src/lib/pricing.ts:7-47`; `src/lib/__tests__/pricing.test.ts` (10/10 tests passed). |
| 8 | `ServiceCard` renders a 4:3 image, `h-11 w-11` (`44x44px`) `+/-` steppers, `text-base` (`16px`) `inputMode="numeric"` input with focus auto-select, transient `""`, blur-to-`0`, cap disable, active highlight + subtotal when `qty > 0`, and zero stock badges. | ✓ VERIFIED | `src/components/booking/ServiceCard.tsx:16-131`; `src/components/booking/__tests__/ServiceCard.test.tsx` (5/5 tests passed). |
| 9 | `CatalogStep` renders all 7 services in a uniform 2-column grid (`grid-cols-2`, `col-span-1` on every tile including the 7th) with graceful empty and error fallbacks. | ✓ VERIFIED | `src/components/booking/CatalogStep.tsx:13-53`, `src/components/booking/BookingFunnel.tsx:41-95` (`pb-32`); `src/components/booking/__tests__/CatalogStep.test.tsx` (4/4 tests passed). |
| 10 | `StickyBottomBar` renders with `pb-safe`, selection summary, live `Estimated total`, `"Final price confirmed on call"` disclaimer, and CTA disabled at `0` units / enabled when `qty > 0`. | ✓ VERIFIED | `src/components/booking/StickyBottomBar.tsx:13-56`, `src/app/globals.css:3-5`; `src/components/booking/__tests__/StickyBottomBar.test.tsx` (3/3 tests passed). |
| 11 | Live PostgREST `anon` probes block `/rest/v1/services?select=owned_in_house,internal_cost_per_day` and `/rest/v1/leads?select=*` (`401/42501`) while `/rest/v1/public_services?select=*` returns HTTP `200` with 6 public columns for 7 seeded services. | ✓ VERIFIED | Live Supabase `LiveExe` (`lbrvnnezkkdeystuipyg`) PostgREST probes and SSR `http://localhost:3000` `200` check verified in `01-04-SUMMARY.md` (`probe_phase1.cjs`). |
| 12 | 360px mobile browser/real-phone check confirms updated brand name, 2-column uniform 4:3 cards, zero horizontal overflow, `>=44x44px` steppers, `>=16px` numeric inputs, live subtotals, and safe-area sticky bar clearance above the 7th card. | ✓ VERIFIED | Owner manually tested and approved Part C on live dev server in `01-04-SUMMARY.md`. |

**Score:** 12/12 truths verified (0 present, behavior-unverified)

### Required Artifacts

| Artifact | Expected | Status | Details |
| --- | --- | --- | --- |
| `package.json`, `vitest.config.mts`, `vitest.setup.ts`, `next.config.ts`, `eslint.config.mjs`, `tsconfig.json` | Next.js 16 + Tailwind v4 + Vitest toolchain | ✓ VERIFIED | All present, `"name": "liveexe"`, `"test:ci": "vitest run"`, lint/typecheck/tests/build exit 0. |
| `.gitignore`, `.env.example` | Secret hygiene & env template | ✓ VERIFIED | `.env.local` gitignored; `.env.example` tracked; zero `NEXT_PUBLIC_` secrets. |
| `src/app/globals.css`, `src/app/layout.tsx`, `src/app/page.tsx` | Tailwind v4 `pb-safe`, mobile `Viewport`, `force-dynamic` SSR entry | ✓ VERIFIED | Wired end-to-end (`fetchPublicServices()` + `getBrandName()` -> `BookingFunnel`). |
| `src/types/booking.ts` | `PublicService`, `CatalogQuantities`, `CatalogEstimate` | ✓ VERIFIED | Exports all 3 TypeScript contracts; imported across `public.ts`, `pricing.ts`, and all booking components. |
| `src/lib/config.ts` | `DEFAULT_BRAND_NAME`, `getBrandName` | ✓ VERIFIED | Reads `NEXT_PUBLIC_BRAND_NAME?.trim() || DEFAULT_BRAND_NAME`; imported in `layout.tsx` and `page.tsx`. |
| `src/lib/supabase/public.ts` | `server-only` `fetchPublicServices`, `CatalogFetchResult` | ✓ VERIFIED | Line 1 `import 'server-only'`; queries `public_services` with 6 safe columns; imported in `page.tsx`. |
| `src/lib/format.ts`, `src/lib/pricing.ts` | `formatInr`, `formatDailyRate`, `GLOBAL_MAX_QTY`, `getServiceCap`, `clampQuantity`, `computeCatalogEstimate` | ✓ VERIFIED | Pure helpers imported by `ServiceCard`, `StickyBottomBar`, `BookingFunnel`; 17 unit tests pass. |
| `src/components/booking/{ServiceCard,StickyBottomBar,CatalogStep,BookingFunnel}.tsx` | 360px 2-col catalog UI & sticky bar | ✓ VERIFIED | All 4 `'use client'` components wired and tested (12 component tests pass). |
| `supabase/migrations/001_schema_and_rls.sql`, `002_seed_services.sql` | Schema, RLS/column grants, `public_services` view, 7-row seed | ✓ VERIFIED | Executed and live-verified against Supabase `LiveExe` (`01-04-SUMMARY.md`). |
| `public/images/services/*.svg` (7 files) | 4:3 SVG catalog illustrations (`viewBox="0 0 400 300"`) | ✓ VERIFIED | All 7 SVG files exist on disk, valid `400 300` viewBox, referenced by `002_seed_services.sql`. |
| `.next/BUILD_ID` | Verified Next.js 16 production build | ✓ VERIFIED | Regenerated cleanly via `npm run build` during verification. |

**Artifacts:** 11/11 artifact groups verified

### Key Link Verification

| From | To | Via | Status | Details |
| --- | --- | --- | --- | --- |
| `src/app/page.tsx` | `src/lib/supabase/public.ts` | `fetchPublicServices()` | ✓ WIRED | `page.tsx:9` awaits `fetchPublicServices()` in `force-dynamic` Server Component. |
| `src/app/layout.tsx` | `src/lib/config.ts` | `getBrandName()` | ✓ WIRED | `layout.tsx:13` calls `getBrandName()` inside `generateMetadata()`. |
| `src/app/page.tsx` | `src/components/booking/BookingFunnel.tsx` | SSR props | ✓ WIRED | `page.tsx:12-16` passes `initialServices`, `loadError`, `brandName`. |
| `src/components/booking/BookingFunnel.tsx` | `src/lib/pricing.ts` | `computeCatalogEstimate()` & `clampQuantity()` | ✓ WIRED | `BookingFunnel.tsx:26,33` clamps updates and computes live `estimate` for `StickyBottomBar`. |
| `src/components/booking/ServiceCard.tsx` | `src/lib/format.ts` | `formatDailyRate()` | ✓ WIRED | `ServiceCard.tsx:85,91` formats daily rate and active per-card subtotal. |
| `supabase/migrations/002_seed_services.sql` | `public/images/services/*.svg` | `image_url` paths | ✓ WIRED | Lines 7-13 reference exact `/images/services/*.svg` filenames present on disk. |
| `supabase/migrations/001_schema_and_rls.sql` | `public.public_services` | `WITH (security_invoker = on)` | ✓ WIRED | Lines 60-68 project 6 public columns for `active = true` under caller RLS + column grants. |

**Wiring:** 7/7 connections verified

### Data-Flow Trace (Level 4)

| Artifact | Data Variable | Source | Produces Real Data | Status |
| --- | --- | --- | --- | --- |
| `src/app/page.tsx` -> `BookingFunnel` -> `CatalogStep` | `services` (`PublicService[]`) | `fetchPublicServices()` querying `public.public_services` | Yes (live 7 rows verified in `01-04-SUMMARY.md`; graceful fallback when unset) | ✓ FLOWING |
| `BookingFunnel` -> `StickyBottomBar` | `estimate` (`CatalogEstimate`) | `computeCatalogEstimate(initialServices, quantities)` | Yes (live sum of clamped quantities × `price_per_day`) | ✓ FLOWING |

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
| --- | --- | --- | --- |
| TypeScript check | `npx tsc --noEmit` | Exit 0, zero errors | ✓ PASS |
| ESLint check | `npm run lint` | Exit 0, zero errors/warnings | ✓ PASS |
| Unit & component suite | `npm run test:ci` | 5 files, 29 tests passed | ✓ PASS |
| Production build | `npm run build` | Exit 0 (`ƒ /` dynamic, `○ /_not-found` static) | ✓ PASS |
| Client bundle secret scan | Recursive JS scan of `.next/static` | `SECRET_SCAN_OK files=10` | ✓ PASS |
| Env gitignore & tracking | `git check-ignore -v .env.local` & `git ls-files .env.example` | `.env.local` ignored; `.env.example` tracked | ✓ PASS |

### Requirements Coverage

Cross-referenced against `.planning/REQUIREMENTS.md` (all 9 Phase 1 IDs accounted for; zero orphaned requirements):

| Requirement | Source Plan(s) | Description | Status | Evidence |
| --- | --- | --- | --- | --- |
| `CAT-01` | 01-01, 01-03, 01-04 | 360px grid, image, name, `Rs X / day` Indian grouping, configurable brand name | ✓ SATISFIED | `CatalogStep`, `ServiceCard`, `format.ts`, `config.ts`, `format.test.ts`, `CatalogStep.test.tsx`, owner Part C QA |
| `CAT-02` | 01-03, 01-04 | `>=44×44px` `+/-` steppers + `>=16px` `inputMode="numeric"` input with focus select & transient empty | ✓ SATISFIED | `ServiceCard.tsx`, `ServiceCard.test.tsx`, owner Part C QA |
| `CAT-03` | 01-03, 01-04 | Capped at `min(100, max_qty ?? 100)` with zero stock/out-of-stock badges | ✓ SATISFIED | `pricing.ts`, `ServiceCard.tsx`, `pricing.test.ts`, `ServiceCard.test.tsx` |
| `CAT-04` | 01-03, 01-04 | Active highlight and live per-card daily subtotal when `qty > 0` | ✓ SATISFIED | `ServiceCard.tsx:64-66,89-93`, `ServiceCard.test.tsx` |
| `CAT-05` | 01-03, 01-04 | Safe-area sticky bottom bar with summary, `Estimated total`, disclaimer, disabled CTA at `0` | ✓ SATISFIED | `StickyBottomBar.tsx`, `globals.css` `pb-safe`, `BookingFunnel.tsx` `pb-32`, `StickyBottomBar.test.tsx` |
| `SEC-01` | 01-02, 01-04 | Schema defines `services` (`owned_in_house`, `internal_cost_per_day`) and `leads` (`items` jsonb, `status` check) | ✓ SATISFIED | `001_schema_and_rls.sql`, live `LiveExe` schema check (`01-04-SUMMARY.md`) |
| `SEC-02` | 01-02, 01-04 | RLS + column-level `GRANT SELECT` + `security_invoker` `public_services` + `deny_all_leads` | ✓ SATISFIED | `001_schema_and_rls.sql`, live PostgREST `401/42501` probes & 0 advisor lints (`01-04-SUMMARY.md`) |
| `SEC-07` | 01-01, 01-04 | Secrets strictly in env vars, never in browser bundles or git | ✓ SATISFIED | `.gitignore`, `.env.example`, `import 'server-only'`, `.next/static` scan (`SECRET_SCAN_OK`) |
| `LAUN-01` | 01-02, 01-03, 01-04 | 7 service types seeded with clean 4:3 placeholder images | ✓ SATISFIED | `002_seed_services.sql`, 7 `public/images/services/*.svg` files, live `public_services` 7 rows |

**Coverage:** 9/9 requirements satisfied

### Prohibitions Verification

| Prohibition | Source Plan | Status | Evidence |
| --- | --- | --- | --- |
| MUST NOT expose secret keys in `NEXT_PUBLIC_*`, browser JS bundles, or git | 01-01, 01-04 | ✓ VERIFIED | `.env.example`, `.env.local` key check, `.gitignore`, `.next/static` scan (`SECRET_SCAN_OK files=10`) |
| MUST NOT grant table-level `SELECT` on `public.services` or any access on `public.leads` to `anon`/`authenticated` | 01-02 | ✓ VERIFIED | `001_schema_and_rls.sql:47-50,71-80` + live PostgREST `401/42501` probes (`01-04-SUMMARY.md`) |
| MUST NOT omit `WITH (security_invoker = on)` on `public.public_services` | 01-02 | ✓ VERIFIED | `001_schema_and_rls.sql:61` + 0 Security Advisor lints (`01-04-SUMMARY.md`) |
| MUST NOT display stock limits, remaining counts, or "out of stock" badges in catalog UI | 01-03 | ✓ VERIFIED | Node scan across `src/` + `ServiceCard.test.tsx` assertions |
| MUST NOT return `owned_in_house`, `internal_cost_per_day`, inactive services, or `leads` to `anon` PostgREST | 01-04 | ✓ VERIFIED | `001_schema_and_rls.sql` + live PostgREST `401/42501` & `200` checks (`01-04-SUMMARY.md`) |

### Anti-Patterns Found

Node scan across all 20 files in `src/`, `supabase/`, and `.env.example` found zero `TBD`/`FIXME`/`XXX`/`TODO`/`HACK` debt markers, zero stub components/routes, and zero leaked secrets.

**Anti-patterns:** 0 found (0 blockers, 0 warnings)

### Human Verification Required

None — all automated checks passed in this verification run, and live Supabase `LiveExe` schema/privacy probes and 360px real-phone UI QA (Part A, B, C) were executed and owner-approved in `01-04-SUMMARY.md`.

### Gaps Summary

**No gaps found.** Phase goal achieved. Ready to proceed to Phase 2.

## Verification Metadata

**Verification approach:** Goal-backward + MVP Mode User Flow Coverage
**Must-haves source:** `ROADMAP.md` Phase 1 Success Criteria & `01-01`..`01-04-PLAN.md` frontmatter
**Automated checks:** 6 passed, 0 failed (`tsc`, `eslint`, `vitest` 5/5 files & 29/29 tests, `next build`, `.next/static` secret scan, env gitignore check)
**Human checks:** Live Supabase & 360px UI checks already completed and approved in `01-04-SUMMARY.md`

---
*Verified: 2026-12-12T16:09:00Z*
*Verifier: the agent (gsd-verifier)*
