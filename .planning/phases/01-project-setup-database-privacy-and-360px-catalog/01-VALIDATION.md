---
phase: "01"
slug: "project-setup-database-privacy-and-360px-catalog"
status: draft
nyquist_compliant: false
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
| **Config file** | `vitest.config.mts` + `vitest.setup.ts` — **Wave 0** (created during Phase 1 setup) |
| **Quick run command** | `npm run test:ci` (`vitest run`) |
| **Full suite command** | `npx tsc --noEmit && npm run lint && npm run test:ci && npm run build` |
| **Estimated runtime** | ~10 seconds |

---

## Sampling Rate

- **After every task commit:** Run `npx vitest run && npx tsc --noEmit`
- **After every plan wave:** Run `npx tsc --noEmit && npm run lint && npm run test:ci && npm run build`
- **Before `/gsd-verify-work`:** Full suite must be green + live Supabase PostgREST `curl.exe` privacy checks + 360px real-phone QA
- **Max feedback latency:** 10 seconds

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Threat Ref | Secure Behavior | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|------------|-----------------|-----------|-------------------|-------------|--------|
| 01-01-01 | 01 | 1 | SEC-07 | T-01-01 | No `SUPABASE_SERVICE_ROLE_KEY` in client bundle; `.env.local` gitignored | build + static | `npm run build` + `git check-ignore .env.local` | ❌ W0 | ⬜ pending |
| 01-01-02 | 01 | 1 | SEC-01, SEC-02, LAUN-01 | T-01-02 | `anon` blocked from `owned_in_house`, `internal_cost_per_day`, inactive rows, and `leads`; `public_services` exposes only 6 public columns | SQL + live API | `curl.exe` PostgREST probes | ❌ W0 (checkpoint) | ⬜ pending |
| 01-02-01 | 02 | 1 | CAT-01, CAT-03 | — | `en-IN` `Rs X / day` formatting; qty clamped `min(100, max_qty ?? 100)` | unit | `npx vitest run src/lib/__tests__/format.test.ts src/lib/__tests__/pricing.test.ts` | ❌ W0 | ⬜ pending |
| 01-02-02 | 02 | 2 | CAT-02, CAT-04 | — | `44×44px` `+/-`, `16px` `inputMode="numeric"`, select-on-focus, transient `""`, active subtotal | component | `npx vitest run src/components/booking/__tests__/ServiceCard.test.tsx` | ❌ W0 | ⬜ pending |
| 01-02-03 | 02 | 2 | CAT-01, CAT-05, LAUN-01 | — | 7-tile 360px grid, sticky bottom bar (`pb-safe`), disabled CTA at 0 qty | component | `npx vitest run src/components/booking/__tests__/StickyBottomBar.test.tsx src/components/booking/__tests__/CatalogStep.test.tsx` | ❌ W0 | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [ ] `vitest.config.mts` & `vitest.setup.ts` — Vitest + React Testing Library setup
- [ ] `src/lib/__tests__/format.test.ts` — unit tests for CAT-01 (`en-IN` formatting)
- [ ] `src/lib/__tests__/pricing.test.ts` — unit tests for CAT-03 (`min(100, max_qty ?? 100)` clamping & catalog estimate)
- [ ] `src/components/booking/__tests__/ServiceCard.test.tsx` — component tests for CAT-02, CAT-03, CAT-04
- [ ] `src/components/booking/__tests__/StickyBottomBar.test.tsx` — component tests for CAT-05
- [ ] `src/components/booking/__tests__/CatalogStep.test.tsx` — component tests for CAT-01, LAUN-01

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Live Supabase SQL migration (`001_schema_and_rls.sql`, `002_seed_services.sql`) & `curl.exe` PostgREST privacy verification | SEC-01, SEC-02, LAUN-01 | Requires owner's live Supabase project SQL Editor + `.env.local` credentials | Apply both SQL migrations in Supabase SQL Editor, verify 7 rows in `public_services`, and run the 3 `curl.exe` PostgREST probes (`services` internal cols -> 42501 fail, `leads` -> 42501 fail, `public_services` -> 200 with 6 cols). |
| 360px real-phone mobile layout, no horizontal scroll, 44px tap targets, safe-area inset | CAT-01, CAT-02, CAT-05 | Real iOS/Android Safari/Chrome touch/viewport rendering | Open deployed/local URL on a 360px phone (or Chrome DevTools 360×800): verify 2-col uniform tiles, 4:3 images, zero horizontal overflow, tapping inputs does not auto-zoom on iOS, and sticky bar stays clear of bottom home indicator. |

---

## Validation Sign-Off

- [ ] All tasks have `<automated>` verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < 10s
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
