---
phase: "02"
slug: "ist-date-selection-and-step-navigation"
status: draft
nyquist_compliant: false
wave_0_complete: false
created: "2026-12-13"
---

# Phase 02 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | Vitest `5.1.2` + `@testing-library/react` `16.3.3` + `@testing-library/jest-dom` `8.0.0` |
| **Config file** | `vitest.config.mts` + `vitest.setup.ts` (existing from Phase 1) |
| **Quick run command** | `npx vitest run src/lib/__tests__/dates.test.ts` |
| **Full suite command** | `npx tsc --noEmit && npm run lint && npm run test:ci && npm run build` |
| **Estimated runtime** | ~8 seconds |

---

## Sampling Rate

- **After every task commit:** `npx vitest run <affected-test-files> && npx tsc --noEmit`
- **After every plan wave:** `npm run test:ci && npm run lint`
- **Before `/gsd-verify-work`:** `npx tsc --noEmit && npm run lint && npm run test:ci && npm run build` green + 360px real-phone QA
- **Max feedback latency:** 10 seconds

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Threat Ref | Secure Behavior | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|------------|-----------------|-----------|-------------------|-------------|--------|
| 02-01-01 | TBD | 1 | DATE-01, DATE-02, DATE-03, DATE-04 | T-02-01 | `Asia/Kolkata` `YYYY-MM-DD` validation, strict round-trip calendar check, `1..30` day & `+365` advance bounds | unit | `npx vitest run src/lib/__tests__/dates.test.ts src/lib/__tests__/pricing.test.ts` | ❌ W0 | ⬜ pending |
| 02-02-01 | TBD | 1 | DATE-01, DATE-02, DATE-03, DATE-04 | — | `DateStep` `min`/`max`, `2×2` presets, `text-base` `min-h-11` inputs, breakdown card, `StickyBottomBar` multi-day `Rs X` | component | `npx vitest run src/components/booking/__tests__/DateStep.test.tsx src/components/booking/__tests__/StickyBottomBar.test.tsx` | ❌ W0 | ⬜ pending |
| 02-03-01 | TBD | 2 | DATE-05 | T-02-02 | `BookingFunnel` Step 1 ↔ Step 2 `pushState`/`popstate`, `← Back`, `sessionStorage` draft sanitize/restore | integration | `npx vitest run src/components/booking/__tests__/BookingFunnel.test.tsx src/components/booking/__tests__/CatalogStep.test.tsx` | ❌ W0 | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [ ] `src/lib/__tests__/dates.test.ts` — unit tests for `DATE-01`..`DATE-04` (`getTodayIst`, `parseYmdToUtcMs`, `getInclusiveDays`, `validateDateRange`, preset builders)
- [ ] `src/lib/__tests__/pricing.test.ts` — extend with `computeMultiDayTotal` tests
- [ ] `src/components/booking/__tests__/DateStep.test.tsx` — component tests for `D-01`..`D-04`, inline `role="alert"` errors, equipment recap `"Change"` button
- [ ] `src/components/booking/__tests__/StickyBottomBar.test.tsx` — extend with Step 2 multi-day `Rs X` and invalid-date CTA disable tests
- [ ] `src/components/booking/__tests__/BookingFunnel.test.tsx` — integration tests for Step 1 ↔ Step 2, `← Back`, `popstate`, `sessionStorage` draft restore/sanitization, and Phase 2 preview banner
- [ ] `src/components/booking/__tests__/CatalogStep.test.tsx` — update Phase 1 preview-notice test for Step 2 transition

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Physical 360px iOS Safari & Android Chrome `<input type="date">` rendering, keyboard/picker behavior, and hardware Back button | DATE-01, DATE-02, DATE-04, DATE-05 | Native OS calendar pickers & browser `popstate` hardware Back cannot be exercised accurately in `jsdom` | Open on a 360px phone: select items -> tap `Select Dates` -> verify `Today (1 day)` pre-selected -> tap `3 Days`, `7 Days`, and edit native date inputs without zoom or text clipping -> tap phone hardware Back -> verify Step 1 keeps selected quantities. |

---

## Validation Sign-Off

- [ ] All tasks have `<automated>` verify or Wave 0 dependencies (updated once `02-NN-PLAN.md` files are generated)
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < 10s
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
