---
phase: 01-project-setup-database-privacy-and-360px-catalog
plan: 01
subsystem: infra
tags: [nextjs-16, react-19, typescript, tailwind-v4, vitest, supabase, server-only]

# Dependency graph
requires: []
provides:
  - Next.js 16.5.1 App Router + TypeScript + Tailwind CSS v4 + ESLint + Vitest toolchain at repository root
  - Secret hygiene configuration (.gitignore with !.env.example, non-secret .env.example, server-only public catalog loader)
  - Shared booking TypeScript contracts (PublicService, CatalogQuantities, CatalogEstimate) and env-backed brand config (getBrandName)
  - Force-dynamic SSR root tracer page (/) reading public.public_services with graceful env-missing fallback
affects: [01-03, 01-04, phase-2-dates, phase-3-contact, phase-4-leads-api, phase-5-polish]

# Actuals (#2632)
actuals:
  tokens: 2816
  tasks: 3
  commits: 2
  plan_head_before: 39f903716e20cb8a6ea91d2e78716350a5fcc00c
  plan_head_after: b2299595fa29058ec128c7059ca1b2bd86d9c34a

# Tech tracking
tech-stack:
  added:
    - "next@16.5.1"
    - "react@19.3.1"
    - "react-dom@19.3.1"
    - "@supabase/supabase-js@2.120.0"
    - "server-only@0.0.1"
    - "lucide-react@1.90.0"
    - "tailwindcss@4.3.3"
    - "@tailwindcss/turbopack@4.3.3"
    - "vitest@5.1.2"
    - "@testing-library/react@16.3.3"
    - "@testing-library/jest-dom@8.0.0"
    - "jsdom@31.2.0"
  patterns:
    - "import 'server-only' on line 1 of server DB loaders (src/lib/supabase/public.ts)"
    - "export const dynamic = 'force-dynamic' SSR Server Component catalog load querying public_services view"
    - "Tailwind v4 CSS-first @import \"tailwindcss\" and @utility pb-safe in src/app/globals.css"

key-files:
  created:
    - .env.example
    - .gitignore
    - eslint.config.mjs
    - next.config.ts
    - package.json
    - package-lock.json
    - tsconfig.json
    - vitest.config.mts
    - vitest.setup.ts
    - src/app/globals.css
    - src/app/layout.tsx
    - src/app/page.tsx
    - src/lib/config.ts
    - src/lib/supabase/public.ts
    - src/types/booking.ts
  modified: []

key-decisions:
  - "Upgraded @types/node to ^24.19.5 (matching local Node v24.21.0) to satisfy vitest@5.1.2 peerOptional constraint without --legacy-peer-deps"
  - "Disabled cacheComponents/partialPrefetching from create-next-app@16.5.1 template because Next.js 16 forbids export const dynamic = 'force-dynamic' when cacheComponents is enabled"
  - "Removed next/font/google Geist fetch in favor of system font-sans stack so builds succeed offline without Google Fonts network dependency"
  - "Configured turbopackPluginRuntimeStrategy: 'forceWorkerThreads' locally when !process.env.VERCEL so Turbopack CSS compilation runs inside sandboxed environments without loopback sockets"
  - "Added gsd-core/** and .planning/** to eslint.config.mjs globalIgnores so npm run lint validates application code cleanly"

patterns-established:
  - "Server-only Supabase catalog boundary: fetchPublicServices() returns { services, error } instead of throwing when env vars are unset"
  - "Mobile-first light theme shell with viewportFit: 'cover' and interactiveWidget: 'resizes-content'"

requirements-completed: [CAT-01, SEC-07]

coverage:
  - id: D1
    description: "Non-destructive Next.js 16, Tailwind CSS v4 (@utility pb-safe), ESLint, and Vitest scaffold at repository root with .gitignore keeping .env.local ignored and .env.example tracked"
    requirement: "SEC-07"
    verification:
      - kind: integration
        ref: "node Task 2 verify (package.json, vitest.config.mts, globals.css pb-safe, git check-ignore .env.local/.env.example)"
        status: pass
      - kind: integration
        ref: ".next/static secret scan (11 static files checked, zero service_role/turnstile/resend secret strings)"
        status: pass
    human_judgment: false
  - id: D2
    description: "End-to-end force-dynamic SSR catalog tracer (/) querying public.public_services via server-only fetchPublicServices() with configurable NEXT_PUBLIC_BRAND_NAME and graceful missing-env fallback"
    requirement: "CAT-01"
    verification:
      - kind: integration
        ref: "npx tsc --noEmit && npm run lint && npm run build (exit 0; / marked dynamic)"
        status: pass
    human_judgment: true
    rationale: "Live browser rendering against populated Supabase public_services rows and 360px mobile UI styling require Wave 2 catalog UI and Wave 3 live Supabase QA."

# Metrics
duration: 12min
completed: 2026-12-12
status: complete
---

# Phase 1 Plan 1: Project Setup & SSR Catalog Tracer Summary

**Next.js 16.5.1 App Router, Tailwind CSS v4, Vitest, and secret-isolated `force-dynamic` SSR `public_services` catalog tracer wired cleanly at `c:\liveExe`**

## Performance

- **Duration:** 12 min
- **Started:** 2026-12-12T01:38:38Z
- **Completed:** 2026-12-12T01:50:49Z
- **Tasks:** 3 (Task 1 user-approved prior to continuation; Tasks 2–3 executed)
- **Files modified:** 23 created/updated across scaffold and tracer

## Accomplishments
- Inspected `@supabase/supabase-js` (`2.120.0`), `lucide-react` (`1.90.0`), and `server-only` (`0.0.1`) online (`dist-tags` + empty `scripts.postinstall`) and installed all approved dependencies cleanly after Task 1 human approval.
- Scaffolded Next.js 16.5.1, React 19.3.1, TypeScript, Tailwind CSS v4 (`@utility pb-safe`), ESLint flat config, and Vitest + React Testing Library (`jsdom`) at `c:\liveExe` without disturbing `.planning/`, `GEMINI.md`, `gsd-core/`, `supabase/`, or `public/images/services/`.
- Enforced secret hygiene in `.gitignore` (`!.env.example` below `.env*`), created non-secret `.env.example`, and guarded `src/lib/supabase/public.ts` with `import 'server-only';` on line 1 (verified zero secret strings in `.next/static`).
- Wired `src/types/booking.ts`, `src/lib/config.ts`, `src/lib/supabase/public.ts`, `src/app/layout.tsx` (`viewportFit: 'cover'`, `interactiveWidget: 'resizes-content'`, dynamic brand title), and `force-dynamic` `src/app/page.tsx` with graceful fallback when Supabase env vars are absent.

## Task Commits

Each task was committed atomically:

1. **Task 1: Verify [SUS] offline-flagged npm packages before installation** - `N/A` (human-verify checkpoint approved by user prior to continuation)
2. **Task 2: Non-destructive Next.js 16 + Tailwind v4 + Vitest scaffold and env hygiene** - `610e712` (chore)
3. **Task 3: End-to-end public_services SSR catalog tracer and brand/viewport shell** - `b229959` (feat)

## Files Created/Modified
- `package.json` / `package-lock.json` - Project `"liveexe"` with Next.js 16.5.1, `@supabase/supabase-js`, `server-only`, `lucide-react`, Vitest, and Testing Library scripts/dependencies
- `.gitignore` / `.env.example` - Keeps `.env.local` ignored while tracking non-secret `.env.example`
- `eslint.config.mjs` - Next.js flat ESLint config ignoring `gsd-core/**` and `.planning/**`
- `next.config.ts` - Turbopack Tailwind CSS loader config with local sandbox `forceWorkerThreads` fallback
- `tsconfig.json` / `vitest.config.mts` / `vitest.setup.ts` - Strict TypeScript and Vitest + jsdom + `@testing-library/jest-dom` setup
- `src/app/globals.css` - Tailwind v4 CSS-first `@import "tailwindcss";` and `@utility pb-safe`
- `src/types/booking.ts` - `PublicService`, `CatalogQuantities`, and `CatalogEstimate` types
- `src/lib/config.ts` - `DEFAULT_BRAND_NAME` and `getBrandName()` reading `NEXT_PUBLIC_BRAND_NAME`
- `src/lib/supabase/public.ts` - `server-only` stateless anon client querying `public_services` view
- `src/app/layout.tsx` - Mobile `Viewport` export, brand `generateMetadata()`, and light-theme `<body>`
- `src/app/page.tsx` - `force-dynamic` SSR catalog tracer rendering active services or graceful setup/error notice

## Decisions Made
- Upgraded `@types/node` to `^24` to match Node `v24.21.0` and resolve `vitest@5.1.2` `peerOptional` conflict without `--legacy-peer-deps`.
- Removed `cacheComponents` / `partialPrefetching` generated by `create-next-app@16.5.1` so `export const dynamic = 'force-dynamic'` compiles as designed in Next.js 16.
- Replaced `next/font/google` Geist network dependency with Tailwind system `font-sans` so offline/CI builds succeed reliably.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] Ignored `gsd-core/**` and `.planning/**` in `eslint.config.mjs`**
- **Found during:** Task 2 (`npm run lint` verification)
- **Issue:** Default `eslint.config.mjs` scanned untracked `gsd-core/**/*.cjs`, failing `npm run lint` with 1,176 `@typescript-eslint/no-require-imports` errors
- **Fix:** Added `"gsd-core/**"` and `".planning/**"` to `globalIgnores` in `eslint.config.mjs`
- **Files modified:** `eslint.config.mjs`
- **Verification:** `npm run lint` exited 0 with zero errors or warnings
- **Committed in:** `610e712` (Task 2 commit)

**2. [Rule 3 - Blocking] Aligned `@types/node@^24` for `vitest@5.1.2` peer dependency**
- **Found during:** Task 2 (`npm install -D vitest ...`)
- **Issue:** `create-next-app` pinned `@types/node@^20`, which conflicted with `vitest@5.1.2` (`peerOptional @types/node@"^22.0.0 || >=24.0.0"`)
- **Fix:** Installed `@types/node@^24` alongside Vitest devDependencies on Node `v24.21.0`
- **Files modified:** `package.json`, `package-lock.json`
- **Verification:** Clean `npm install` exit 0 with 0 vulnerabilities
- **Committed in:** `610e712` (Task 2 commit)

**3. [Rule 3 - Blocking] Updated `next.config.ts` and `src/app/layout.tsx` for Next.js 16.5.1 `force-dynamic` and offline/sandboxed Turbopack builds**
- **Found during:** Task 3 (`npm run build`)
- **Issue:** `create-next-app@16.5.1` enabled `cacheComponents: true` (which rejects `export const dynamic = 'force-dynamic'`), added `next/font/google` Geist fetch (failing in offline sandbox), and Turbopack child-process sockets hit `EACCES 127.0.0.1` inside the sandbox
- **Fix:** Removed `cacheComponents`/`partialPrefetching`, added conditional `experimental.turbopackPluginRuntimeStrategy: "forceWorkerThreads"` when `!process.env.VERCEL`, and switched `layout.tsx`/`globals.css` to system `font-sans`
- **Files modified:** `next.config.ts`, `src/app/layout.tsx`, `src/app/globals.css`
- **Verification:** `npx tsc --noEmit`, `npm run lint`, and `npm run build` all exited 0 (`Route (app)` reports `ƒ /` dynamic)
- **Committed in:** `b229959` (Task 3 commit)

---

**Total deviations:** 3 auto-fixed (3 blocking toolchain/Next.js 16.5.1 compatibility issues)
**Impact on plan:** All auto-fixes necessary to satisfy `force-dynamic`, `npm run lint`, `npm run build`, and clean dependency resolution without scope creep.

## Issues Encountered
- Initial sandboxed `npm view` hit `ENOTFOUND registry.npmjs.org` as expected; re-ran `npm view` and `npm install` with sandbox network bypass enabled per execution instructions, then ran all verification (`tsc`, `lint`, `build`, `git`) sandboxed.

## User Setup Required

None - no external service configuration required for Plan 01-01 build verification (`.env.local` setup happens prior to Wave 3 live QA).

## Next Phase Readiness
- Wave 1 plans `01-01` and `01-02` are complete; Wave 2 (`01-03-PLAN.md`) can now build `src/lib/format.ts`, `src/lib/pricing.ts`, `ServiceCard`, `StickyBottomBar`, `CatalogStep`, `BookingFunnel`, and their Vitest unit/component test suites on top of `src/types/booking.ts` and `src/lib/supabase/public.ts`.

## Self-Check: PASSED

- Verified all 15 created/updated artifact files exist on disk.
- Verified Task 2 (`610e712`) and Task 3 (`b229959`) commits are ancestors of `HEAD`.
- Verified `npx tsc --noEmit`, `npm run lint`, `npm run build`, and `.next/static` secret scan all passed after final edits.

---
*Phase: 01-project-setup-database-privacy-and-360px-catalog*
*Completed: 2026-12-12*
