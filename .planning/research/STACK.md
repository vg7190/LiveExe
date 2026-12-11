# Stack Research

**Domain:** Mobile-first rental booking lead-capture website (India, IST/INR, serverless)
**Researched:** 2026-12-11
**Confidence:** MEDIUM *(Architecture patterns and library choices verified via current official documentation and web search; exact npm patch versions listed as major/minor ranges because the execution sandbox has no outbound npm registry access—pin exact patch versions via `package-lock.json` during project initialization.)*

---

## Recommended Stack

### Core Technologies

| Technology | Version | Purpose | Why Recommended |
|------------|---------|---------|-----------------|
| **Next.js (App Router)** | `^16.5.x` | Full-stack React framework, SSR catalog page, and `POST /api/leads` Route Handler | Current stable Next.js release; pairs natively with React 19, uses Turbopack by default, optimizes images via `next/image`, and provides clean server boundaries (`Route Handlers` + `Server Components`) on Vercel. |
| **React & React DOM** | `^19.3.x` | UI rendering & interactive multi-step booking flow | Required runtime for Next.js 16; provides concurrent rendering and smooth state transitions across Catalog → Dates → Contact → Thank-You steps. |
| **TypeScript** | `^5.x` | End-to-end type safety across DB rows, Zod schemas, API payloads, and UI props | Prevents price/quantity/date type drift between client state, `/api/leads`, Supabase JSONB `items`, and Resend email formatting. |
| **Tailwind CSS + `@tailwindcss/postcss`** | `^4.3.x` | Mobile-first responsive styling (360px baseline, sticky bottom bar, 44px+ tap targets) | Tailwind v4 compiles to zero-runtime CSS via CSS-first `@import "tailwindcss";` and `@theme` tokens—ideal for fast mobile First Contentful Paint on 4G connections. |
| **Supabase Postgres + `@supabase/supabase-js`** | `^2.120.0` | Primary database (`services`, `leads`, `api_rate_limits`), RLS, and RPC execution | Provides managed Postgres with Row Level Security, JSONB `items` snapshots, and atomic PL/pgSQL `.rpc()` functions for rate limiting—eliminating the need for a separate Redis service. |
| **Cloudflare Turnstile + `@marsidev/react-turnstile`** | `^1.6.4` | Invisible/managed anti-bot protection on lead submission | Free tier with zero visual puzzle friction on mobile; `@marsidev/react-turnstile` supports React 19, prevents layout shift, handles single-use token `.reset()`, and exposes clean TypeScript refs. |
| **Resend (`resend`)** | `^6.41.0` | Transactional owner notification email on lead capture | Simple Node SDK with native `idempotencyKey` support (crucial so retrying a failed email send never sends duplicate owner alerts). |
| **Vercel (Hobby / Production)** | Platform | Hosting, CDN, TLS, serverless Node runtime (`Fluid Compute`), environment variables | Zero-config Next.js deployment with up to 300s `maxDuration` under Fluid Compute on Hobby, native preview deployments, and strict separation of `NEXT_PUBLIC_*` vs server secrets. |

### Supporting Libraries

| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| **`zod`** | `^4.6.x` | Runtime schema validation at the `/api/leads` trust boundary | Always use on the server to validate `items`, `start_date`/`end_date`, 10-digit Indian phone (`^[6-9]\d{9}$`), honeypot emptiness, and Turnstile token presence. Use `z.flattenError()` in Zod v4. |
| **`server-only`** | `^0.0.1` | Build-time import guard for secret server modules | Always import in `src/lib/supabase/admin.ts`, `src/lib/resend.ts`, and `src/lib/turnstile.ts` so accidentally importing them into a `"use client"` component fails at build time rather than leaking secrets. |
| **`lucide-react`** | `^1.90.0` | Crisp, accessible mobile UI icons (`+`, `-`, Calendar, Phone, Check, ArrowLeft) | Use across catalog steppers, sticky bar CTA, and thank-you summary; tree-shakeable ESM keeps client JS small. |
| **Native `Intl` (`Intl.DateTimeFormat`, `Intl.NumberFormat`)** | Built-in | IST (`Asia/Kolkata`) "today" calculation and Indian Rupee formatting (`Rs 1,500`) | **Preferred default** for zero bundle size: `new Intl.NumberFormat('en-IN')` formats `15000` as `15,000`, and `en-CA` with `timeZone: 'Asia/Kolkata'` yields `YYYY-MM-DD` cleanly on both UTC Vercel servers and user browsers. |
| **`date-fns` + `@date-fns/tz`** *(Optional)* | `^4.x` | IANA timezone-aware date math (`TZDate`) | Add only if you prefer library helpers over a small, tested `YYYY-MM-DD` calendar-day utility for inclusive day counts (`end - start + 1`) and 1-year / 30-day bounds. |

### Development Tools

| Tool | Purpose | Notes |
|------|---------|-------|
| **`eslint` + `eslint-config-next`** | Linting Next.js rules, React hooks, and `next/image` warnings | Bundled automatically by `create-next-app`; catches `<img>` usage and client/server mistakes early. |
| **`@types/node`, `@types/react`, `@types/react-dom`** | TypeScript definitions | Installed as devDependencies alongside `typescript`. |
| **Supabase CLI** *(Optional)* | Versioned SQL migrations & RLS policies | Recommended so schema (`services`, `leads`, `api_rate_limits`), column-level `GRANT`s, and the rate-limit RPC live in git under `supabase/migrations/`. |

---

## Installation

Initialize the Next.js 16 + TypeScript + Tailwind v4 + ESLint project first, then add the application packages:

```bash
# 1. Scaffold Next.js App Router (TypeScript, Tailwind CSS v4, ESLint, App Router)
npx create-next-app@latest . --ts --tailwind --eslint --app --src-dir

# 2. Core & Supporting runtime packages
npm install @supabase/supabase-js resend @marsidev/react-turnstile zod lucide-react server-only

# 3. Optional (only if preferred over native Intl + pure YYYY-MM-DD math)
npm install date-fns @date-fns/tz
```

---

## Alternatives Considered

| Recommended | Alternative | When to Use Alternative |
|-------------|-------------|-------------------------|
| **`@supabase/supabase-js` alone** (anon client for catalog + `service_role` admin client for `leads`/RPC) | **`@supabase/ssr`** (cookie-based session client) | Use `@supabase/ssr` if you add user accounts, an authenticated admin dashboard, or OTP-backed Supabase Auth sessions later. For unauthenticated v1, `@supabase/supabase-js` avoids calling `cookies()` on the catalog page (allowing static/ISR caching instead of forcing per-request dynamic rendering). |
| **Supabase Postgres Rate-Limit Table + PL/pgSQL RPC** (`check_rate_limit`) | **Upstash Redis (`@upstash/ratelimit`)** | Use Upstash Redis if traffic grows to hundreds of concurrent submissions per second where Postgres `FOR UPDATE` row locks would create contention. For a rental lead-capture site (dozens to hundreds of leads/day, strict 3/hr IP & 1/10min phone limits), Postgres RPC costs $0 and requires zero extra vendor accounts. |
| **`@marsidev/react-turnstile`** | **Manual Turnstile `<script>` + `window.turnstile`** | Use manual integration only if you have a strict zero-third-party-UI-wrapper policy. In React 19 Strict Mode, manual `useEffect` mounting easily leaks duplicate widgets unless carefully cleaned up with `window.turnstile.remove()`. |
| **Typed HTML + Plain-Text Email Builder** (pure TS helper) | **`react-email` (v6+)** | Use `react-email` if you plan to send multiple customer-facing marketing/transactional emails with complex branding and want a local preview server (`npx email dev`). For a single internal owner-alert email, a clean inline-styled HTML `<table>` + plain-text fallback adds zero extra dependencies. |
| **Next.js `<Image />` tuned for Hobby** (`formats: ['image/webp']`, explicit `sizes`, `minimumCacheTTL: 86400`) | **`images: { unoptimized: true }`** | Switch to `unoptimized: true` (or pre-compressed WebP assets in `public/` / Supabase Storage) if monthly traffic threatens Vercel Hobby's **5,000 Image Transformations/month** cap (which triggers HTTP `402` broken images when exceeded). |

---

## What NOT to Use

| Avoid | Why | Use Instead |
|-------|-----|-------------|
| **In-memory `Map` / `lru-cache` rate limiting** | Vercel serverless functions are stateless and horizontally scaled; cold starts and concurrent instances reset memory, allowing bots to bypass IP (3/hr) and phone (1/10min) limits effortlessly. | **Supabase Postgres `api_rate_limits` table + `FOR UPDATE` PL/pgSQL `.rpc()`** |
| **Row-level RLS alone on `services` without column restriction** | Postgres RLS filters *rows* (`active = true`), not *columns*. Anyone with your public `NEXT_PUBLIC_SUPABASE_ANON_KEY` can query the Supabase REST API directly with `?select=owned_in_house,internal_cost_per_day` and read internal business margins. | **Either a `public_services` SQL `VIEW` exposing only safe columns, OR `REVOKE SELECT ON public.services FROM anon; GRANT SELECT (id, name, image_url, price_per_day, max_qty, sort_order, active) ON public.services TO anon;`** |
| **Prefixing secret keys with `NEXT_PUBLIC_`** | Exposes `SUPABASE_SERVICE_ROLE_KEY` (full DB bypass), `TURNSTILE_SECRET_KEY`, or `RESEND_API_KEY` inside browser JS bundles. | **Keep secrets strictly unprefixed in server env vars + guard files with `import "server-only"`** |
| **Tailwind v3 JS config (`tailwind.config.js` / `@tailwind base`)** | Deprecated/incompatible with Tailwind v4 defaults scaffolded by `create-next-app` on Next.js 16. | **Tailwind v4 CSS-first `@import "tailwindcss";` and `@theme` in `app/globals.css`** |
| **Legacy `@react-email/components` split packages** | Superseded by unified `react-email` (v6+) and prone to React 19 peer dependency conflicts if used. | **Pure TS HTML+text template string (for v1 owner alert) or unified `react-email` package** |
| **Unconfigured `<Image fill />` without `sizes` (or AVIF + WebP both enabled)** | Doubles transformation count and requests oversized images on mobile, rapidly exhausting Vercel Hobby's 5,000/month Image Optimization limit and causing `402` image failures. | **Explicit `sizes="(max-width: 640px) 100vw, 360px"`, `formats: ['image/webp']`, `minimumCacheTTL: 86400`** |
| **Bare `new Date()` for "today" or date diffs** | Vercel Node.js functions run in **UTC**; between `00:00` and `05:30 IST`, `new Date()` is still "yesterday" in UTC, rejecting valid today-in-India bookings. | **Explicit `Asia/Kolkata` date derivation via `Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' })`** |
| **Sending Resend email *before* saving to `leads`, or retrying without `idempotencyKey`** | If Resend fails before DB write, the lead is lost forever; if a retry succeeds after a transient timeout without an idempotency key, the owner gets duplicate emails. | **Insert `leads` row first → call `resend.emails.send(..., { idempotencyKey: \`lead-notify/${leadId}\` })` with 1 retry** |

---

## Stack Patterns by Variant

### 1. Environment & Turnstile Keys (Localhost / Preview vs Production)
- **Localhost & Vercel Preview branches:** Real Cloudflare Turnstile keys fail on unknown `*.vercel.app` preview subdomains unless explicitly allowlisted. Use Cloudflare's official test keys in `.env.local` and Vercel Preview env vars:
  - Always-pass visible/invisible test sitekeys: `1x00000000000000000000AA` (visible) / `1x00000000000000000000BB` (invisible)
  - Always-pass test secret key: `1x0000000000000000000000000000000AA`
- **Production:** Use real Turnstile widget keys locked to the owner's custom domain in Vercel Production env vars, with widget mode set to **Invisible** or **Managed** (zero friction on mobile).

### 2. Supabase Key Pattern (Legacy `anon`/`service_role` vs New `sb_publishable_`/`sb_secret_`)
- Supabase supports both legacy JWT keys (`anon` / `service_role`) and newer prefixed keys (`sb_publishable_...` / `sb_secret_...`).
- **Public catalog read:** Uses the publishable/`anon` key (either in Server Component or ISR) against the restricted column grant / `public_services` view where `active = true`.
- **Lead capture (`POST /api/leads`):** Uses the `service_role`/`sb_secret_...` key inside a `server-only` module to:
  1. Verify Turnstile token via `https://challenges.cloudflare.com/turnstile/v0/siteverify`
  2. Enforce IP (3/hour) + phone (1/10min) limits via Postgres RPC (`check_rate_limit`)
  3. Query authoritative `price_per_day`, `max_qty`, `active` from `services`
  4. Recompute `days` and `estimated_total` server-side and insert into `leads` (which has RLS enabled with **zero** `anon` policies)
  5. Send Resend email with `idempotencyKey` and 1 retry on failure, returning HTTP `201` even if email delivery fails after retry (logging the failure so the DB lead is never lost)

### 3. Next.js Image Config for Supabase + Placeholder Assets
- During Phase 1 (seeded placeholder images stored locally in `public/images/...`), local static imports avoid remote transformations altogether or cache cleanly.
- When the owner uploads real photos to Supabase Storage (`*.supabase.co/storage/v1/object/public/**`), configure `next.config.ts` with:
  - `images.formats: ['image/webp']`
  - `images.minimumCacheTTL: 86400`
  - `images.remotePatterns: [{ protocol: 'https', hostname: '*.supabase.co', pathname: '/storage/v1/object/public/**' }]`

### 4. Future OTP Contact Step Upgrade
- Keep the Contact step (`ContactStep`) behind a clean prop contract (`onValidSubmit({ phone })`) and avoid coupling UI components directly to `leads` DB insertion.
- When OTP is added post-v1, you can plug in an SMS/OTP provider (or Supabase Phone Auth with `@supabase/ssr`) inside the Contact step and verify a signed OTP token inside `POST /api/leads` without rewriting Catalog, Date, or Email layers.

---

## Version Compatibility

| Package A | Compatible With | Notes |
|-----------|-----------------|-------|
| `next@^16.5.x` | `react@^19.3.x`, `react-dom@^19.3.x` | Next.js 16 targets React 19; `create-next-app@latest` aligns both automatically. |
| `tailwindcss@^4.3.x` | `next@^16.5.x`, `@tailwindcss/postcss` | Uses `postcss.config.mjs` with `@tailwindcss/postcss` and `@import "tailwindcss";` in `app/globals.css`. |
| `@marsidev/react-turnstile@^1.6.4` | `react@^19.3.x` | Supports React 17/18/19 and ESM; handles concurrent Strict Mode script loading via singleton state. |
| `zod@^4.6.x` | `typescript@^5.x` | Major v4 API changes: use unified `{ error: "..." }` option instead of `required_error`/`invalid_type_error`, `.min(1)` instead of `.nonempty()`, and `z.flattenError(err)` instead of `err.flatten()`. |
| `resend@^6.41.0` | Node.js 18+/20+/22+ (Vercel Fluid Compute) | Supports `options.idempotencyKey` natively on `resend.emails.send(payload, { idempotencyKey })`. |
| `@supabase/supabase-js@^2.120.0` | Postgres 15+ (Supabase Cloud) | Supports `.rpc()` calls returning JSONB and both legacy JWT and `sb_publishable_`/`sb_secret_` keys. |

---

## Sources

- **Next.js 16 & App Router / `after()` / `create-next-app`** — [nextjs.org](https://nextjs.org/docs) *(Confidence: MEDIUM — verified via web search)*
- **Tailwind CSS v4 + Next.js App Router** — [tailwindcss.com](https://tailwindcss.com/docs/guides/nextjs) *(Confidence: MEDIUM — verified via web search)*
- **Supabase Keys & RLS (`anon`/publishable vs `service_role`/secret)** — [supabase.com](https://supabase.com/docs/guides/api/api-keys) *(Confidence: MEDIUM — verified via web search)*
- **Cloudflare Turnstile Test Keys & `siteverify`** — [developers.cloudflare.com/turnstile](https://developers.cloudflare.com/turnstile/) *(Confidence: MEDIUM — verified via web search)*
- **Resend Node.js SDK & Idempotency Keys** — [resend.com/docs](https://resend.com/docs) *(Confidence: MEDIUM — verified via web search)*
- **Vercel Hobby Limits (Image Transformations 5,000/mo & Fluid Compute 300s `maxDuration`)** — [vercel.com/docs/limits](https://vercel.com/docs/limits) *(Confidence: MEDIUM — verified via web search)*
- **Zod v4 Migration & `zod` / `@marsidev/react-turnstile` / `lucide-react` / `@supabase/supabase-js` / `resend` npm versions** — [zod.dev](https://zod.dev/v4), npm package summaries *(Confidence: MEDIUM — verified via web search; verify exact patch versions on `npm install`)*

---
*Stack research for: Mobile-first rental booking lead-capture website (Next.js App Router + Supabase + Cloudflare Turnstile + Resend)*
*Researched: 2026-12-11*
