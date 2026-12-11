---
phase: "01"
slug: "project-setup-database-privacy-and-360px-catalog"
status: validated
nyquist_compliant: true
wave_0_complete: false
created: "2026-12-11"
---

# Phase 01 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | Vitest + React Testing Library (`@testing-library/react`, `@testing-library/jest-dom`, `jsdom`) |
| **Config file** | `vitest.config.mts` + `vitest.setup.ts` — **Wave 1 (`01-01-PLAN.md`)** |
| **Quick run command** | `npm run test:ci` (`vitest run`) |
| **Full suite command** | `npx tsc --noEmit && npm run lint && npm run test:ci && npm run build` |
| **Estimated runtime** | ~10 seconds |

---

## Sampling Rate

- **After every task commit:** Run `npx vitest run && npx tsc --noEmit` (once Wave 1 `01-01` scaffolds Vitest)
- **After every plan wave:** Run `npx tsc --noEmit && npm run lint && npm run test:ci && npm run build`
- **Before `/gsd-verify-work`:** Full suite must be green + `.next/static` secret scan + live Supabase PostgREST `curl.exe` privacy checks + 360px real-phone QA
- **Max feedback latency:** 10 seconds

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Threat Ref | Secure Behavior | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|------------|-----------------|-----------|-------------------|-------------|--------|
| 01-01-01 | 01-01 | 1 | SEC-07 | T-01-01 | Package legitimacy check prior to `npm install` | checkpoint | `checkpoint:human-verify` | N/A | ⬜ pending |
| 01-01-02 | 01-01 | 1 | SEC-07 | T-01-01 | `.env.local` gitignored; `.env.example` tracked; `vitest` + Tailwind `pb-safe` configured | static + fs | `node -e ...` (see `01-01-PLAN.md` Task 2) | ❌ W0 | ⬜ pending |
| 01-01-03 | 01-01 | 1 | CAT-01, SEC-07 | T-01-02 | `force-dynamic` SSR `public_services` catalog tracer compiles & builds cleanly | build + lint | `npx tsc --noEmit && npm run lint && npm run build` | ❌ W0 | ⬜ pending |
| 01-02-01 | 01-02 | 1 | SEC-01, SEC-02, LAUN-01 | T-01-03 | SQL defines `services`, `leads`, column `REVOKE`/`GRANT SELECT`, `security_invoker`, `deny_all_leads`, 7 seeds | static SQL | `node -e ...` (see `01-02-PLAN.md` Task 1) | ❌ W0 | ⬜ pending |
| 01-02-02 | 01-02 | 1 | LAUN-01 | — | 4:3 SVG placeholders (`cameras`, `hd-setups`, `jimmy-jib`, `drones`) | fs check | `node -e ...` (see `01-02-PLAN.md` Task 2) | ❌ W0 | ⬜ pending |
| 01-02-03 | 01-02 | 1 | LAUN-01 | — | 4:3 SVG placeholders (`lcd-tvs`, `photographers`, `videographers`) | fs check | `node -e ...` (see `01-02-PLAN.md` Task 3) | ❌ W0 | ⬜ pending |
| 01-03-01 | 01-03 | 2 | CAT-01, CAT-03 | T-01-04 | `en-IN` formatting & `[0, min(100, max_qty ?? 100)]` clamping | unit | `npx vitest run src/lib/__tests__/format.test.ts src/lib/__tests__/pricing.test.ts` | ❌ W0 | ⬜ pending |
| 01-03-02 | 01-03 | 2 | CAT-02, CAT-04, CAT-05 | — | `44x44px` steppers, `16px` input, active subtotal, sticky `"Estimated total"` & disabled CTA at 0 | component | `npx vitest run src/components/booking/__tests__/ServiceCard.test.tsx src/components/booking/__tests__/StickyBottomBar.test.tsx` | ❌ W0 | ⬜ pending |
| 01-03-03 | 01-03 | 2 | CAT-01..CAT-05, LAUN-01 | — | 2-col uniform `CatalogStep`, `BookingFunnel`, SSR wiring | unit + component | `npx vitest run` | ❌ W0 | ⬜ pending |
| 01-04-01 | 01-04 | 3 | CAT-01..05, SEC-07 | T-01-05 | Full `tsc`, `lint`, `vitest`, `build`, and `.next/static` secret scan | build + static | `node -e ...` (see `01-04-PLAN.md` Task 1) | ❌ W0 | ⬜ pending |
| 01-04-02 | 01-04 | 3 | SEC-01, SEC-02, CAT-01..05, LAUN-01 | T-01-03 | Live SQL migrations, 3 `curl.exe` PostgREST privacy probes, 360px phone QA | checkpoint | `checkpoint:human-verify` | N/A | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [ ] `vitest.config.mts` & `vitest.setup.ts` — created in `01-01-PLAN.md` Task 2
- [ ] `src/lib/__tests__/format.test.ts` — created in `01-03-PLAN.md` Task 1
- [ ] `src/lib/__tests__/pricing.test.ts` — created in `01-03-PLAN.md` Task 1
- [ ] `src/components/booking/__tests__/ServiceCard.test.tsx` — created in `01-03-PLAN.md` Task 2
- [ ] `src/components/booking/__tests__/StickyBottomBar.test.tsx` — created in `01-03-PLAN.md` Task 2
- [ ] `src/components/booking/__tests__/CatalogStep.test.tsx` — created in `01-03-PLAN.md` Task 3

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Live Supabase SQL migration (`001_schema_and_rls.sql`, `002_seed_services.sql`) & `curl.exe` PostgREST privacy verification | SEC-01, SEC-02, LAUN-01 | Requires owner's live Supabase project SQL Editor + `.env.local` credentials | Apply both SQL migrations in Supabase SQL Editor, verify 7 rows in `public_services`, and run the 3 `curl.exe` PostgREST probes (`services` internal cols -> 42501 fail, `leads` -> 42501 fail, `public_services` -> 200 with 6 cols). |
| 360px real-phone mobile layout, no horizontal scroll, 44px tap targets, safe-area inset | CAT-01, CAT-02, CAT-05 | Real iOS/Android Safari/Chrome touch/viewport rendering | Open deployed/local URL on a 360px phone (or Chrome DevTools 360×800): verify 2-col uniform tiles, 4:3 images, zero horizontal overflow, tapping inputs does not auto-zoom on iOS, and sticky bar stays clear of bottom home indicator. |

---

## Validation Sign-Off

- [x] All tasks have `<automated>` verify or checkpoint/Wave 0 dependencies
- [x] Sampling continuity: no 3 consecutive tasks without automated verify
- [x] Wave 0 covers all MISSING references
- [x] No watch-mode flags
- [x] Feedback latency < 10s
- [x] `nyquist_compliant: true` set in frontmatter

**Approval:** approved 2026-12-11
