---
phase: 01-project-setup-database-privacy-and-360px-catalog
plan: 02
subsystem: database
tags: [postgres, supabase, rls, column-grants, security-invoker, svg, assets]

# Dependency graph
requires: []
provides:
  - "Supabase schema for public.services and public.leads (SEC-01)"
  - "Column-level GRANT SELECT, active-only RLS, security_invoker public_services view, and deny_all_leads policy (SEC-02)"
  - "Idempotent 7-category service seed migration and 7 local 4:3 SVG catalog assets (LAUN-01)"
affects:
  - 01-03
  - 01-04
  - 02-dates-navigation-and-history
  - 04-backend-lead-capture-security-and-email

# Actuals (#2632)
actuals:
  tokens: 3810
  tasks: 3
  commits: 3
plan_head_before: a3a7f96749c66e7cfe089fd245bc0b76add06f71
plan_head_after: 400f064a883c8f2699a4892191ab4ec2944c4482

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Defense-in-depth Postgres column privacy: REVOKE ALL + column-level GRANT SELECT + RLS + WITH (security_invoker = on) view"
    - "Self-contained 4:3 (400x300 viewBox) local SVG catalog illustrations in public/images/services/"

key-files:
  created:
    - supabase/migrations/001_schema_and_rls.sql
    - supabase/migrations/002_seed_services.sql
    - public/images/services/cameras.svg
    - public/images/services/hd-setups.svg
    - public/images/services/jimmy-jib.svg
    - public/images/services/drones.svg
    - public/images/services/lcd-tvs.svg
    - public/images/services/photographers.svg
    - public/images/services/videographers.svg
  modified: []

key-decisions:
  - "Included `active` in column-level GRANT SELECT on public.services so public.public_services (WITH (security_invoker = on)) and RLS USING (active = true) evaluate for anon without 42501, while omitting `owned_in_house` and `internal_cost_per_day`."
  - "Used deterministic UUIDs (11111111-1111-4111-8111-111111111101..107) with ON CONFLICT (id) DO NOTHING in 002_seed_services.sql for safe repeated execution."

patterns-established:
  - "Database privacy boundary: browser/anon clients query `public.public_services` only; `public.leads` is locked behind `REVOKE ALL` and explicit `deny_all_leads` policy."
  - "Catalog asset geometry: all service illustrations use `viewBox=\"0 0 400 300\"` (4:3) and light-theme slate/blue palette (`#0F172A`, `#2563EB`, `#E2E8F0`, `#F8FAFC`)."

requirements-completed: [SEC-01, SEC-02, LAUN-01]

coverage:
  - id: D1
    description: "supabase/migrations/001_schema_and_rls.sql defines public.services (with owned_in_house and internal_cost_per_day) and public.leads (items jsonb, status check)"
    requirement: SEC-01
    verification:
      - kind: other
        ref: "node -e SQL structural check on supabase/migrations/001_schema_and_rls.sql"
        status: pass
    human_judgment: false
  - id: D2
    description: "Column-level GRANT SELECT, RLS active=true policy, security_invoker=on public_services view, and deny_all_leads policy protect internal columns and leads PII"
    requirement: SEC-02
    verification:
      - kind: other
        ref: "node -e SQL security clause check on supabase/migrations/001_schema_and_rls.sql"
        status: pass
    human_judgment: false
  - id: D3
    description: "supabase/migrations/002_seed_services.sql idempotently seeds all 7 service categories referencing /images/services/*.svg"
    requirement: LAUN-01
    verification:
      - kind: other
        ref: "node -e seed category & ON CONFLICT check on supabase/migrations/002_seed_services.sql"
        status: pass
    human_judgment: false
  - id: D4
    description: "All 7 self-contained 4:3 SVG illustrations (viewBox 0 0 400 300) exist in public/images/services/"
    requirement: LAUN-01
    verification:
      - kind: other
        ref: "node -e 4:3 viewBox & </svg> check across all 7 files in public/images/services/"
        status: pass
    human_judgment: false

# Metrics
duration: 2min
completed: 2026-12-11
status: complete
---

# Phase 01 Plan 02: Schema, RLS Privacy & 4:3 SVG Assets Summary

**Supabase schema (`services`, `leads`), defense-in-depth column-level RLS + `security_invoker` `public_services` view, idempotent 7-category seed migration, and 7 self-contained 4:3 SVG catalog assets**

## Performance

- **Duration:** 2 min
- **Started:** 2026-12-11T17:56:02Z
- **Completed:** 2026-12-11T17:57:30Z
- **Tasks:** 3
- **Files modified:** 9

## Accomplishments
- Authored `supabase/migrations/001_schema_and_rls.sql` defining `public.services` (including `owned_in_house` and `internal_cost_per_day`), `public.leads` (`items` JSONB, phone regex check, `1..30` day check, status check), RLS enabled on both tables, column-level `GRANT SELECT` excluding internal margin columns, `public.public_services` view `WITH (security_invoker = on)`, and explicit `deny_all_leads` policy.
- Authored `supabase/migrations/002_seed_services.sql` seeding all 7 categories (`Cameras`, `HD Setups`, `Jimmy Camera Jib`, `Drones`, `LCD TVs`, `Photographers`, `Videographers`) idempotently with deterministic UUIDs and `ON CONFLICT (id) DO NOTHING`.
- Created all 7 self-contained 4:3 (`viewBox="0 0 400 300"`) light-theme vector SVG catalog illustrations under `public/images/services/`.

## Task Commits

Each task was committed atomically:

1. **Task 1: Author Supabase schema, column-level RLS privacy, public_services view, and 7-service seed SQL** - `461a052` (feat)
2. **Task 2: Create 4:3 local SVG catalog illustrations (Cameras, HD Setups, Jimmy Camera Jib, Drones)** - `fb0bdf7` (feat)
3. **Task 3: Create 4:3 local SVG catalog illustrations (LCD TVs, Photographers, Videographers)** - `400f064` (feat)

## Files Created/Modified
- `supabase/migrations/001_schema_and_rls.sql` - Schema for `services` and `leads`, indexes, RLS policies, column-level `GRANT SELECT`, `public_services` view (`security_invoker = on`), and `deny_all_leads`.
- `supabase/migrations/002_seed_services.sql` - Idempotent 7-category service seed data referencing `/images/services/*.svg`.
- `public/images/services/cameras.svg` - 4:3 vector illustration for Cameras.
- `public/images/services/hd-setups.svg` - 4:3 vector illustration for HD Setups.
- `public/images/services/jimmy-jib.svg` - 4:3 vector illustration for Jimmy Camera Jib.
- `public/images/services/drones.svg` - 4:3 vector illustration for Drones.
- `public/images/services/lcd-tvs.svg` - 4:3 vector illustration for LCD TVs.
- `public/images/services/photographers.svg` - 4:3 vector illustration for Photographers.
- `public/images/services/videographers.svg` - 4:3 vector illustration for Videographers.

## Decisions Made
- Granted `SELECT` on `active` alongside the 6 public display columns on `public.services` so `public.public_services` (`WITH (security_invoker = on)`) and the `USING (active = true)` RLS policy evaluate cleanly under `anon` without `42501`, while `owned_in_house` and `internal_cost_per_day` remain denied.
- Used deterministic UUIDs (`11111111-1111-4111-8111-111111111101`..`107`) with `ON CONFLICT (id) DO NOTHING` so `002_seed_services.sql` is safe to re-run without overwriting owner-edited prices or names.

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered

None.

## User Setup Required

None in this plan — executing the SQL migrations in Supabase SQL Editor and running live PostgREST `curl.exe` privacy probes are handled in Plan `01-04`.

## Next Phase Readiness
- `supabase/migrations/001_schema_and_rls.sql` and `002_seed_services.sql` are ready for Supabase execution and live PostgREST verification in Plan `01-04`.
- All 7 `/images/services/*.svg` assets are ready for `ServiceCard` / `CatalogStep` rendering in Plan `01-03`.

## Self-Check: PASSED

- Verified all 9 created files exist on disk (`supabase/migrations/001_schema_and_rls.sql`, `supabase/migrations/002_seed_services.sql`, and all 7 `public/images/services/*.svg`).
- Verified all 3 task commits (`461a052`, `fb0bdf7`, `400f064`) exist in git history on `master`.

---
*Phase: 01-project-setup-database-privacy-and-360px-catalog*
*Completed: 2026-12-11*
