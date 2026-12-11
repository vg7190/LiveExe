# Architecture Research

**Domain:** Mobile-first rental booking lead-capture web application (India)
**Researched:** 2026-12-11
**Confidence:** MEDIUM (verified against Next.js, Supabase, Cloudflare Turnstile, and Resend documentation patterns via web search)

## Standard Architecture

### System Overview

```
┌─────────────────────────────────────────────────────────────────────────┐
│                       Browser (Mobile 360px+, Client)                   │
├─────────────────────────────────────────────────────────────────────────┤
│  ┌──────────────┐   ┌──────────────┐   ┌─────────────────────────────┐  │
│  │ CatalogStep  │   │   DateStep   │   │ ContactStep (Modular/OTP)   │  │
│  │ (qty/totals) │──▶│ (IST dates)  │──▶│ (Phone + Honeypot + Widget) │  │
│  └──────┬───────┘   └──────┬───────┘   └──────────────┬──────────────┘  │
│         └──────────────────┴──────────────────────────┘                 │
│                            │  In-memory Funnel State + StickyBottomBar  │
└────────────────────────────┼────────────────────────────────────────────┘
                             │ HTTPS POST /api/leads (JSON + Turnstile token)
                             ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                   Next.js App Router (Vercel Server)                    │
├─────────────────────────────────────────────────────────────────────────┤
│  SSR: app/page.tsx ──(anon key)──▶ reads public_services view (ISR 60s) │
│                                                                         │
│  API: app/api/leads/route.ts (Route Handler)                            │
│   1. Parse & Honeypot check                                             │
│   2. Zod validation (items, IST dates, phone regex)                     │
│   3. Cloudflare Turnstile siteverify ──▶ challenges.cloudflare.com      │
│   4. Atomic Rate Limit RPC (IP 3/hr, Phone 1/10m)                       │
│   5. Authoritative Price Fetch & Total Recomputation                    │
│   6. INSERT into leads (service_role) ──▶ 7. Resend Email (1 retry)     │
└────────────────────────────┬───────────────────────────┬────────────────┘
                             │                           │
                             ▼                           ▼
┌─────────────────────────────────────┐     ┌─────────────────────────────┐
│        Supabase (Postgres)          │     │      External Services      │
├─────────────────────────────────────┤     ├─────────────────────────────┤
│ • services (RLS + col revoke)       │     │ • Cloudflare Turnstile API  │
│ • public_services (view, active)    │     │ • Resend Email API          │
│ • leads (RLS: zero public access)   │     │   (idempotencyKey + retry)  │
│ • rate_limits + check_rate_limit()  │     └─────────────────────────────┘
└─────────────────────────────────────┘
```

### Component Responsibilities

| Component | Responsibility | Typical Implementation |
|-----------|----------------|------------------------|
| `app/page.tsx` (Server Component) | Fetches active public catalog (`public_services` view) at request/ISR time and renders the shell with zero internal cost leakage | Next.js Server Component (`export const revalidate = 60` or `dynamic = 'force-dynamic'`) + Supabase anon client |
| `BookingFunnel` (`'use client'`) | Holds single-page multi-step state (`items`, `startDate`, `endDate`, `phone`, `step`, `submittedLead`), preserves selections across back navigation, renders `StickyBottomBar` | React state (`useState` / `useReducer`) in a single client boundary under `app/page.tsx` |
| `CatalogStep` | Renders service cards (`Rs X / day` in `en-IN` format), `+/-` steppers, typeable numeric inputs capped at `min(max_qty ?? 100, 100)` | Presentational client component consuming `PublicService[]` |
| `DateStep` | IST (`Asia/Kolkata`) date selection, disabling past dates, enforcing `end >= start`, max 365 days ahead, max 30 inclusive days | Client component importing pure helpers from `src/lib/dates.ts` |
| `ContactStep` (Modular Boundary) | Captures & validates `^[6-9]\d{9}$`, embeds Turnstile widget & hidden honeypot, calls `onSubmitContact`; designed to swap in OTP verification in v2 without touching parent funnel | Interface-driven component (`ContactStepProps`) wrapping `PhoneOnlyInput` + Turnstile |
| `ThankYouView` | Displays "We will call you shortly", authoritative server-returned order summary, and "Start new inquiry" reset action | Client view rendered on `step === 'done'` |
| `POST /api/leads` (`route.ts`) | Executes spam defense, rate limiting, authoritative DB price lookup, DB persistence, and Resend alert with 1 retry | Next.js App Router Route Handler using `SUPABASE_SERVICE_ROLE_KEY` |
| `src/lib/dates.ts` | Single source of truth for IST today string, calendar math, and inclusive day counts across browser and server | Zero-dependency TypeScript using `Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' })` + `Date.UTC` |

## Recommended Project Structure

```
src/
├── app/
│   ├── layout.tsx                 # Metadata, viewport, brand config, font setup
│   ├── page.tsx                   # Server Component: fetches public_services, renders BookingFunnel
│   └── api/
│       └── leads/
│           └── route.ts           # POST /api/leads: validate -> Turnstile -> rate limit -> DB -> Resend
├── components/
│   ├── booking/
│   │   ├── BookingFunnel.tsx      # Step orchestrator + preserved state + StickyBottomBar
│   │   ├── CatalogStep.tsx        # Service cards, +/- steppers, quantity inputs
│   │   ├── DateStep.tsx           # IST date inputs, quick constraints, day count badge
│   │   ├── ContactStep.tsx        # Modular contact boundary (swappable for OTP in v2)
│   │   ├── StickyBottomBar.tsx    # Persistent total + "Final price confirmed on call" + primary CTA
│   │   └── ThankYouView.tsx       # Confirmation summary + "Start new inquiry"
│   └── security/
│       └── TurnstileWidget.tsx    # Wrapper around @marsidev/react-turnstile (invisible/managed)
├── lib/
│   ├── config.ts                  # Brand name, owner email, rate-limit constants (env-backed)
│   ├── dates.ts                   # Pure IST (Asia/Kolkata) date math shared by client & server
│   ├── format.ts                  # Indian comma currency formatting (Intl.NumberFormat('en-IN'))
│   ├── pricing.ts                 # Authoritative line-item & estimated_total calculation
│   ├── validation.ts              # Zod schemas for lead payload, quantities, dates, Indian phone
│   ├── supabase/
│   │   ├── public.ts              # Anon client (safe for SSR public_services reads only)
│   │   └── admin.ts               # Service-role client (server-only, never imported in client files)
│   ├── turnstile.ts               # Cloudflare siteverify client
│   └── email/
│       ├── resend.ts              # Resend client + sendLeadAlertWithRetry (1 retry + idempotencyKey)
│       └── lead-template.tsx      # Formatted owner alert email (HTML + plain-text fallback)
└── types/
    └── booking.ts                 # PublicService, LeadItemSnapshot, LeadSubmissionResponse, ContactAdapter
supabase/
└── migrations/
    ├── 001_schema_and_rls.sql     # services, leads, public_services view, RLS & column privileges
    ├── 002_rate_limits.sql        # api_rate_limits table + atomic check_rate_limit RPC
    └── 003_seed_services.sql      # 7 initial rental categories
```

### Structure Rationale

- **`app/api/leads/route.ts` instead of a Server Action:** A Route Handler provides direct access to `Request` headers (`x-forwarded-for` / `x-real-ip` on Vercel), standard HTTP status codes (`400`, `403`, `429`, `201`, `500`), and `Retry-After` headers without coupling to React's internal Server Action serialization.
- **`src/lib/supabase/admin.ts` isolated from `public.ts`:** Keeps `SUPABASE_SERVICE_ROLE_KEY` strictly on the server (optionally guarded with `import 'server-only'`) while `public.ts` uses `NEXT_PUBLIC_SUPABASE_ANON_KEY` exclusively against `public_services`.
- **`src/lib/dates.ts` and `src/lib/pricing.ts` shared:** Prevents client-preview vs server-saved discrepancies in inclusive day counts (`end - start + 1`) and total math.

## Architectural Patterns

### Pattern 1: Defense-in-Depth Column & Row Security in Supabase

**What:** Combine RLS (`active = true`), column-level `REVOKE`/`GRANT` on `public.services`, and a `security_invoker = on` view (`public.public_services`) so `owned_in_house` and `internal_cost_per_day` can never leave Postgres to an anonymous caller, while still satisfying Supabase's Security Advisor linter.
**When to use:** Always when a public catalog table contains internal business/margin columns (`owned_in_house`, `internal_cost_per_day`).
**Trade-offs:** Standard Postgres `SELECT *` by `anon` against `public.services` will fail with a column permission error if column privileges are revoked; therefore, public reads must target `public.public_services` (which selects only the 7 safe columns).

**Example:**
```sql
-- 1. Enable RLS on base tables
ALTER TABLE public.services ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.leads ENABLE ROW LEVEL SECURITY;

-- 2. Public can see only active rows in services, and ONLY customer-facing columns
CREATE POLICY "anon_read_active_services"
  ON public.services FOR SELECT
  TO anon, authenticated
  USING (active = true);

REVOKE ALL ON public.services FROM anon, authenticated;
GRANT SELECT (id, name, image_url, price_per_day, max_qty, sort_order, active)
  ON public.services TO anon, authenticated;

-- 3. Public view with security_invoker = on (respects RLS + column grants)
CREATE VIEW public.public_services
WITH (security_invoker = on) AS
  SELECT id, name, image_url, price_per_day, max_qty, sort_order
  FROM public.services
  WHERE active = true
  ORDER BY sort_order ASC;

GRANT SELECT ON public.public_services TO anon, authenticated;

-- 4. Zero public access to leads (only service_role writes/reads)
REVOKE ALL ON public.leads FROM anon, authenticated;
```

### Pattern 2: Modular Contact/OTP Adapter Boundary

**What:** Isolate `ContactStep` behind a narrow prop contract so the booking funnel does not know whether the phone number was verified via regex-only (v1) or SMS OTP (v2).
**When to use:** Whenever phone verification is deferred to a post-v1 phase to avoid SMS costs during launch.
**Trade-offs:** Minimal upfront abstraction (one interface and a prop callback); prevents rewriting `BookingFunnel`, `DateStep`, or `ThankYouView` when OTP is added later.

**Example:**
```typescript
// src/types/booking.ts
export interface ContactVerificationPayload {
  phone: string;            // 10-digit Indian mobile: ^[6-9]\d{9}$
  turnstileToken: string;   // Cloudflare Turnstile response token
  honeypot?: string;        // Hidden trap field (must be empty)
  otpProofToken?: string;   // Reserved for v2 OTP provider (e.g., signed verification JWT)
}

export interface ContactStepProps {
  initialPhone: string;
  onBack: () => void;
  onPhoneChange: (phone: string) => void;
  onSubmit: (payload: ContactVerificationPayload) => Promise<void>;
  isSubmitting: boolean;
  serverError: string | null;
}
```
In v1, `ContactStep` renders the 10-digit Indian mobile input, hidden honeypot input, and invisible/managed `TurnstileWidget`, enabling **"Call me"** only when `/^[6-9]\d{9}$/.test(phone)` and Turnstile has yielded a token (or triggers `turnstile.execute()` on submit if using explicit execution). In v2, an OTP sub-step runs inside `ContactStep` and attaches `otpProofToken` before calling the exact same `onSubmit`.

### Pattern 3: Atomic Postgres Rate Limiting + DB-First Email with Idempotent Retry

**What:** Enforce both IP (`3/hour`) and Phone (`1 per 10 min`) limits atomically in Postgres via an RPC (`SECURITY DEFINER`, callable only by `service_role`), persist the lead to `leads` *before* sending email, and call Resend with a deterministic `idempotencyKey` plus 1 retry on transient error.
**When to use:** Serverless deployments (Vercel) where in-memory JS `Map` counters fail across cold starts/instances, and where zero lost leads is a hard business requirement.
**Trade-offs:** Adds one lightweight Postgres RPC roundtrip per verified submission instead of introducing an extra Redis vendor (Upstash) to the stack. If traffic ever outgrows Postgres rate-limit rows, the interface swaps cleanly to Upstash Redis without changing caller logic.

**Example:**
```typescript
// Inside POST /api/leads after DB insert succeeds:
const idempotencyKey = `lead-alert/${savedLead.id}`;

for (let attempt = 1; attempt <= 2; attempt++) {
  const { error } = await resend.emails.send(emailPayload, { idempotencyKey });
  if (!error) return { delivered: true };

  const nonRetryable =
    error.name === 'validation_error' || error.name === 'invalid_api_key';
  console.error(`[Resend] attempt ${attempt} failed for lead ${savedLead.id}:`, error);

  if (nonRetryable || attempt === 2) break;
  await new Promise((r) => setTimeout(r, 800));
}
// Still return 201 to user — lead is safely stored in Supabase!
```

### Pattern 4: Zero-Dependency IST (`Asia/Kolkata`) Calendar Math

**What:** Extract today's calendar date in `Asia/Kolkata` as `YYYY-MM-DD` via `Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' })`, and perform all additions and inclusive day differences using `Date.UTC(year, month - 1, day)`.
**When to use:** Mobile visitors in India (and Vercel servers running in UTC) where midnight UTC (`05:30 IST`) otherwise causes off-by-one date bugs.
**Trade-offs:** Simple, 100% deterministic across browser and server, zero bundle bloat (`moment`/`dayjs` unnecessary). Assumes date inputs represent IST calendar dates (`YYYY-MM-DD`).

**Example:**
```typescript
// src/lib/dates.ts
const MS_PER_DAY = 86_400_000;

export function getIstTodayString(now = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now); // e.g. "2026-12-11"
}

export function parseYmdToUtcMs(ymd: string): number {
  const [y, m, d] = ymd.split('-').map(Number);
  return Date.UTC(y, m - 1, d);
}

export function diffDaysInclusive(startYmd: string, endYmd: string): number {
  return Math.floor((parseYmdToUtcMs(endYmd) - parseYmdToUtcMs(startYmd)) / MS_PER_DAY) + 1;
}
```

## Data Flow

### Request Flow (Lead Submission Pipeline)

```
User taps "Call me" (ContactStep)
  │
  ▼
POST /api/leads { items: [{service_id, qty}], startDate, endDate, phone, turnstileToken, website }
  │
  ├─[1] Honeypot non-empty? ──▶ Return 400 (or silent reject) immediately (no DB/API calls)
  ├─[2] Zod invalid? (bad phone, qty <1 or >100, start < todayIST, start > +365d, days > 30) ──▶ 400
  ├─[3] Turnstile siteverify fails? ──▶ 403 (prevents bots burning rate-limit / DB / Resend)
  ├─[4] Atomic Rate Limit RPC:
  │      • key = "ip:<first_x_forwarded_for>" (max 3 / 3600s)
  │      • key = "phone:<10digit>"          (max 1 / 600s)
  │      └─ Exceeded? ──▶ 429 + Retry-After header
  ├─[5] Fetch active services from DB (service_role, WHERE id IN (...) AND active = true)
  │      • Missing/inactive service or qty > COALESCE(max_qty, 100)? ──▶ 400
  │      • Recompute line prices & estimated_total server-side (ignore any client prices)
  ├─[6] INSERT into public.leads (status = 'new', items JSONB snapshot, estimated_total)
  │      └─ DB failure? ──▶ 500 (never send email for an unsaved lead)
  └─[7] Send formatted Resend email (subject includes phone + total + "LARGE ORDER" if any qty >= 10)
         • Uses idempotencyKey = "lead-alert/<lead_id>"
         • On transient error: log error + retry once after ~800ms
         • Even if retry fails: log structured error & return 201 with saved lead summary
```

*Ordering rationale for Step 3 (Turnstile) before Step 4 (Rate Limit):* Verifying Turnstile before incrementing the submission counter prevents expired/bot tokens from exhausting legitimate users' 3/hour quota behind shared Indian mobile carrier IPs (CGNAT).

### State Management (Client Funnel)

```
SSR (app/page.tsx) passes PublicService[]
  │
  ▼
BookingFunnel (single client state object)
  ├── step: 'catalog' | 'dates' | 'contact' | 'done'
  ├── quantities: Record<serviceId, number>   ──▶ preserved on Back from dates/contact
  ├── startDate / endDate (YYYY-MM-DD in IST) ──▶ preserved on Back from contact
  ├── phone: string
  └── submittedSummary: LeadSummary | null    ──▶ cleared only on "Start new inquiry"
```

### Key Data Flows

1. **Catalog Display Flow:** `Supabase public_services view` → `app/page.tsx` (Server Component, 60s ISR or dynamic) → `BookingFunnel` → `CatalogStep`. Only `id, name, image_url, price_per_day, max_qty, sort_order` cross the server-to-browser boundary; `owned_in_house` and `internal_cost_per_day` never enter `public_services` or React props.
2. **Authoritative Quote Flow:** Client `StickyBottomBar` calculates a preview estimate locally for instant feedback. On submit, `POST /api/leads` discards client totals, queries `public.services` for authoritative `price_per_day`, `name`, `max_qty`, and `active`, recomputes `days` in IST, snapshots `[{service_id, name, price_per_day, qty}]` into `leads.items`, persists the row, and renders the server-confirmed summary on `ThankYouView`.

## Scaling Considerations

| Scale | Architecture Adjustments |
|-------|--------------------------|
| 0–1k leads/mo (Launch) | Single Next.js app on Vercel + Supabase Free/Pro + Postgres `api_rate_limits` table + Resend. Zero extra infra needed. |
| 1k–50k leads/mo | Add pg_cron / scheduled cleanup for expired `api_rate_limits` windows (`DELETE WHERE window_start < now() - interval '2 hours'`); add composite index `leads(phone, created_at DESC)`. |
| 50k+ requests/min (DDoS) | Enable Vercel Firewall / WAF rules at edge + swap Postgres rate-limit adapter to Upstash Redis (`@upstash/ratelimit`) to shield Postgres connections. |

### Scaling Priorities

1. **First bottleneck:** Unpruned `api_rate_limits` rows or burst bot traffic hitting Turnstile `siteverify`. Fix via periodic cleanup SQL and Vercel Edge WAF if spam spikes.
2. **Second bottleneck:** Catalog ISR staleness (`revalidate = 60`) if owner updates prices in Supabase Dashboard and expects instant visibility. Fix by lowering `revalidate` (e.g., `30s`) or using `dynamic = 'force-dynamic'` for <100 rows (negligible query cost).

## Anti-Patterns

### Anti-Pattern 1: Trusting Client Prices or Client Dates

**What people do:** Submit `estimated_total`, `price_per_day`, or `days` from the browser directly into `leads.insert()`.
**Why it's wrong:** Any visitor with DevTools can submit `price_per_day: 1` or `days: 1` for a 10-day shoot, or rely on browser UTC offsets that drift by 1 day between 00:00 and 05:30 IST.
**Do this instead:** Accept only `{ service_id, qty }`, `startDate`, `endDate`, and `phone` from the client; fetch authoritative `price_per_day` from `public.services` and recompute `days` in `Asia/Kolkata` on the server.

### Anti-Pattern 2: Using `security_definer` Views or `SELECT *` for Public Catalog

**What people do:** Query `supabase.from('services').select('*')` in client code, or create an unguarded view that bypasses RLS.
**Why it's wrong:** Leaks `owned_in_house` and `internal_cost_per_day` directly in network responses, or triggers Supabase Security Advisor warnings.
**Do this instead:** Revoke column grants on sensitive columns from `anon`/`authenticated`, apply `active = true` RLS, expose `public.public_services` with `security_invoker = on`, and fetch from the Server Component.

### Anti-Pattern 3: In-Memory Rate Limiting on Vercel Serverless

**What people do:** Store IP counts in a module-level `Map<string, number>()` inside `route.ts`.
**Why it's wrong:** Vercel spins up ephemeral, isolated serverless instances; counters reset on cold starts and are not shared across concurrent requests.
**Do this instead:** Use an atomic Postgres upsert RPC (`ON CONFLICT DO UPDATE`) inside Supabase so all Vercel instances share one consistent rate-limit state.

### Anti-Pattern 4: Sending Email Before Saving the Lead

**What people do:** Call `resend.emails.send()` first and `supabase.from('leads').insert()` second (or abort the request if email fails).
**Why it's wrong:** If Resend experiences a transient outage or timeout, the customer gets an error and the lead is permanently lost.
**Do this instead:** `INSERT` into `leads` first; only after DB persistence succeeds, send the Resend email with an `idempotencyKey` and 1 retry, logging failures without failing the user's confirmation.

## Integration Points

### External Services

| Service | Integration Pattern | Notes |
|---------|---------------------|-------|
| Supabase Postgres | `@supabase/supabase-js` (anon for `public_services` SSR; `service_role` inside `/api/leads` only) | Enable RLS on all tables; keep `SUPABASE_SERVICE_ROLE_KEY` server-only |
| Cloudflare Turnstile | `@marsidev/react-turnstile` (`invisible`/`managed`) + `POST .../turnstile/v0/siteverify` | Tokens expire in 300s and are single-use; pass `remoteip` from `x-forwarded-for`; keep `TURNSTILE_SECRET_KEY` server-only |
| Resend | `resend` Node SDK (`resend.emails.send(payload, { idempotencyKey })`) | Requires verified sending domain (SPF/DKIM DNS) for production reliability; `RESEND_API_KEY` server-only |

### Internal Boundaries & 5-Phase Build Alignment

| Phase | Architectural Scope Built & Verified | Boundary Contract |
|-------|--------------------------------------|-------------------|
| **Phase 1: Schema, Catalog & Sticky Bar** | Supabase migrations (`services`, `leads`, `public_services` view, RLS + column grants, 7 seeded services), `app/page.tsx` SSR fetch, `BookingFunnel` + `CatalogStep` + `StickyBottomBar` (`Rs X / day` `en-IN` format, 360px layout) | `PublicService[]` DTO excludes `owned_in_house` & `internal_cost_per_day` |
| **Phase 2: IST Dates & Step Navigation** | `src/lib/dates.ts` (`Asia/Kolkata` calendar math), `DateStep` (past disabled, `end >= start`, +1y max, 30d max, inclusive count), Back navigation preserving `quantities` | Pure date functions shared identically with Phase 4 server validation |
| **Phase 3: Modular Contact, Turnstile & Thank-You** | `ContactStep` (`ContactVerificationPayload` boundary, `^[6-9]\d{9}$`), hidden honeypot, `TurnstileWidget` (invisible/managed), `ThankYouView` ("We will call you shortly" + "Start new inquiry") | `ContactStep` isolated behind `ContactStepProps` so v2 OTP drops in cleanly |
| **Phase 4: Server Pipeline, Rate Limits & Resend** | `POST /api/leads`: Zod validation, Turnstile `siteverify`, `002_rate_limits.sql` atomic RPC (IP 3/hr + Phone 1/10m), authoritative DB price fetch & recomputation, `leads` insert, Resend formatted alert (`LARGE ORDER` prefix when any qty >= 10, `idempotencyKey`, 1 retry) | Client sends `{items, startDate, endDate, phone, turnstileToken}`; server is sole pricing/persistence authority |
| **Phase 5: Production Hardening & Launch** | `next/image` optimization + Supabase image `remotePatterns`, `360px` device QA, RLS/column leak curl verification, Resend domain DNS, Vercel env vars & custom domain | Full end-to-end production checklist on real mobile hardware |

## Sources

- [Supabase Column-Level Security & `security_invoker` Views](https://supabase.com/docs/guides/database/postgres/row-level-security) — Verified RLS horizontal vs column vertical filtering and `security_invoker = on` behavior
- [Cloudflare Turnstile Server-Side Validation](https://developers.cloudflare.com/turnstile/get-started/server-side-validation/) — Verified `siteverify` endpoint, 300s single-use token expiry, and `remoteip` parameter
- [Resend Node.js SDK Idempotency & Error Handling](https://resend.com/docs/api-reference/emails/send-email) — Verified `idempotencyKey` second argument, 24-hour deduplication window, and error classification
- [Next.js App Router Route Handlers & Caching](https://nextjs.org/docs/app/building-your-application/routing/route-handlers) — Verified Route Handler vs Server Action boundaries, `x-forwarded-for` header extraction on Vercel, and segment `revalidate` config

---
*Architecture research for: Mobile-first rental booking lead-capture website*
*Researched: 2026-12-11*
