# Pitfalls Research

**Domain:** Mobile-first rental booking & lead-capture web app (Next.js App Router + Supabase Postgres + Cloudflare Turnstile + Resend on Vercel)
**Researched:** 2026-12-11
**Confidence:** MEDIUM (verified across official vendor docs and multiple engineering references via web search)

---

## Critical Pitfalls

### Pitfall 1: Supabase RLS Column Leaks (`owned_in_house` & `internal_cost_per_day`)

**What goes wrong:**
You enable Row-Level Security (RLS) on `services` with a public `SELECT` policy (`active = true`), and in your Next.js app you carefully write `.select('id, name, image_url, price_per_day, max_qty, sort_order')`. You assume `owned_in_house` and `internal_cost_per_day` are hidden. In reality, anyone can copy your public `NEXT_PUBLIC_SUPABASE_ANON_KEY` from the browser bundle and query `GET https://<ref>.supabase.co/rest/v1/services?select=*` directly via PostgREST to dump your internal outsourcing costs and margins.

**Why it happens:**
PostgreSQL RLS is strictly **row-level** (`WHERE` filtering), not column-level. By default in Supabase, new tables in `public` inherit broad `SELECT` privileges for the `anon` and `authenticated` roles across all columns. Filtering columns in application code only hides them in the UI, not at the database API boundary.

**How to avoid:**
Choose one of two database-enforced patterns:
1. **Column-level privileges (simplest for a single table):**
   ```sql
   REVOKE SELECT ON public.services FROM anon, authenticated;
   GRANT SELECT (id, name, image_url, price_per_day, max_qty, sort_order, active)
     ON public.services TO anon, authenticated;
   ```
   *(Note: once `SELECT` is revoked at the table level, any frontend or anon query using `.select('*')` will fail with Postgres error `42501`; all queries must list allowed columns explicitly.)*
2. **Public `security_invoker` View (cleanest separation):**
   Revoke `anon` access to `public.services` entirely (or expose only via a view) and create `public.public_services` with `WITH (security_invoker = true)` selecting only customer-facing columns, granting `SELECT` on the view to `anon` (note: `security_invoker = true` still requires underlying table column/table privileges for the querying role, or else use server-only Next.js queries with `service_role` and disable `anon` access to `services` completely).
   - **Recommended for this project:** Since Next.js App Router Server Components/Route Handlers can fetch active `services` on the server using a server-only Supabase client (or column-restricted `anon` view), keep `anon` locked down: `leads` has **zero** policies for `anon`/`authenticated` (RLS enabled + no policies = default deny all), and `services` either restricts `SELECT` columns at the Postgres `GRANT` level or is queried strictly server-side with `service_role` while `anon` has zero `SELECT` grants.

**Warning signs:**
- Running `curl "$SUPABASE_URL/rest/v1/services?select=*" -H "apikey: $ANON_KEY"` returns `owned_in_house` or `internal_cost_per_day`.
- Any `.select('*')` call against `services` succeeds when authenticated as `anon`.
- `NEXT_PUBLIC_SUPABASE_SERVICE_ROLE_KEY` exists anywhere in `.env*` or client imports.

**Phase to address:**
Phase 1 (Database schema, RLS, and seed setup) — verify via direct PostgREST `curl` before building Phase 2.

---

### Pitfall 2: UTC vs. IST (`Asia/Kolkata`) Midnight Off-by-One Date Bugs

**What goes wrong:**
Vercel serverless functions run in `UTC`, while customers and the rental business operate in `IST` (`Asia/Kolkata`, `UTC+5:30`). Between **12:00 AM and 5:29 AM IST** (which is `18:30`–`23:59` UTC the *previous* calendar day), a naive `new Date().toISOString().slice(0, 10)` on the server computes "today" as *yesterday*. A customer booking at 12:15 AM IST for today gets rejected by server validation (`start_date cannot be in the past`) or passes yesterday's date. Conversely, parsing `"2026-06-06"` with `new Date("2026-06-06")` interprets it as `00:00:00Z`, which if formatted in a negative-offset dev machine or shifted via `.getDate()`/`.toISOString()` mismatches by 1 day.

**Why it happens:**
ECMAScript parses date-only strings (`YYYY-MM-DD`) as **UTC midnight**, whereas `new Date(year, monthIndex, day)` and `YYYY-MM-DDTHH:mm:ss` (without `Z`) parse as **runtime local time**. Mixing the two across browser (IST) and Vercel Node runtime (UTC), or storing rental dates in `TIMESTAMPTZ` instead of pure calendar `DATE`, creates subtle off-by-one shifts.

**How to avoid:**
- **Never use `Date` timestamps to represent calendar days.** Treat `start_date` and `end_date` strictly as `YYYY-MM-DD` calendar strings end-to-end (aligned with Postgres `DATE` columns in `leads`).
- **Compute "today in IST" deterministically on both client and server** using `Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' })` (which outputs `YYYY-MM-DD` regardless of server or device timezone — even if the user's phone is misconfigured or traveling).
- **Compute inclusive days purely with UTC-normalized integer math on `YYYY-MM-DD` parts:**
  ```ts
  function parseUtcDayMs(ymd: string): number {
    const [y, m, d] = ymd.split('-').map(Number);
    return Date.UTC(y, m - 1, d);
  }
  const inclusiveDays = Math.round((parseUtcDayMs(endDate) - parseUtcDayMs(startDate)) / 86_400_000) + 1;
  ```
  Because both sides use `Date.UTC(y, m - 1, d)`, there are zero DST transitions and zero local-timezone offsets.

**Warning signs:**
- Server and client disagree on "today" when testing with `TZ=UTC` vs `TZ=Asia/Kolkata` at `00:30` IST.
- A 1-day rental (`start_date === end_date`) computes `0` days instead of `1`, or `days` shifts by 1 when `Math.floor` instead of `Math.round` meets a local DST boundary.
- `<input type="date" min={today}>` rejects today's date in late-night testing.

**Phase to address:**
Phase 2 (Date selection & IST logic) and Phase 4 (Server-side date & inclusive-day validation).

---

### Pitfall 3: Cloudflare Turnstile Token Expiry (300s) & Single-Use `timeout-or-duplicate` Errors

**What goes wrong:**
In invisible/managed mode, Turnstile executes automatically when the widget mounts. Two failures hit real mobile users constantly:
1. **300-second expiry:** A customer opens the page, browses equipment for >5 minutes (or gets distracted on WhatsApp/a phone call), then fills in their number and taps "Call me". The cached `cf-turnstile-response` token is >300 seconds old and `/siteverify` rejects it with `timeout-or-duplicate`.
2. **Single-use duplicate redemption:** A customer taps "Call me" twice on a slow 4G connection, hits a validation/rate-limit error and edits their phone number, or navigates Back and resubmits. Because Turnstile tokens are **strictly single-use**, reusing the same token returns `timeout-or-duplicate` and blocks a legitimate lead.

**Why it happens:**
Invisible widgets provide no visual cue to the user when a background token expires or has already been consumed by a failed API call. Additionally, React 18/19 Strict Mode double-mounting or step-navigation unmounting/remounting can leave stale widget IDs or multiple overlapping Turnstile iframes.

**How to avoid:**
- **Mount Turnstile only on the Contact step** (or keep it fresh right before submission) and clean up with `turnstile.remove(widgetId)` on unmount.
- **Wire all three lifecycle callbacks:** `callback` (store fresh token), `expired-callback` (clear token and call `turnstile.reset(widgetId)`), and `error-callback` (clear token, reset, and show a subtle retry prompt rather than silently hanging).
- **Disable the "Call me" button immediately while submitting** (`isSubmitting` state) to prevent double-taps on slow mobile networks.
- **Always call `turnstile.reset(widgetId)` in the `catch` / non-2xx response branch** (including server validation errors or transient network timeouts) so the next attempt has a brand-new token.
- **Handle ad-blockers / in-app WebViews (Instagram/WhatsApp):** If `challenges.cloudflare.com/turnstile/v0/api.js` fails to load (`onError` or timeout), surface an actionable fallback message ("Security check failed to load — please disable ad-blocker or open in Chrome/Safari") instead of an eternally spinning/disabled button.
- **Pass `remoteip` to `/siteverify` on the server** using the trusted client IP header, and **never fail open** if Turnstile returns `success: false`.

**Warning signs:**
- Users report "verification failed" after leaving the tab open for 5+ minutes or after fixing a typo on the Contact step.
- Server logs show `error-codes: ["timeout-or-duplicate"]` on legitimate manual tests.
- Console warnings about Turnstile widget already rendered on the same container in Next.js dev mode (`StrictMode`).

**Phase to address:**
Phase 3 (Contact step Turnstile widget lifecycle) and Phase 4 (Server-side `/siteverify` integration).

---

### Pitfall 4: Vercel Serverless Rate Limiting Failures (In-Memory `Map`, IP Spoofing, & Phone Bypass)

**What goes wrong:**
You implement IP (`3/hour`) and phone (`1 per 10 min`) rate limiting using a `new Map()` in your Next.js Route Handler. In local `next dev`, it works perfectly. In Vercel production, cold starts wipe the `Map`, and concurrent invocations hit different isolated function containers — meaning bots easily bypass the 3/hour limit across instances, or a legitimate restart wipes active blocks. Worse, reading `request.headers.get('x-forwarded-for')` naively without splitting or trusting Vercel's proxy can let attackers spoof IPs or cause all users behind a proxy chain to share one key.

**Why it happens:**
Serverless functions on Vercel do not share memory across instances or across deployments/idle evictions. Meanwhile, attackers sending `phone: "+919876543210"` vs `"9876543210"` vs `"09876543210"` can bypass a naive `phone` rate-limit key if normalization happens *after* the rate-limit check instead of *before*.

**How to avoid:**
- **Never use an in-memory `Map` in production on Vercel.** Since this stack already includes Supabase Postgres and expected traffic is lead-capture scale (not 10,000 req/sec), either:
  - **Option A (Zero extra infra — recommended for v1):** Enforce rate limits in **Supabase Postgres** via an indexed `leads` query (`WHERE phone = $1 AND created_at > now() - interval '10 minutes'`) plus a lightweight `rate_limits` table (or Postgres RPC with `ip_hash` + `created_at` window) using `service_role`. Remember to log blocked/attempted IP hits in a dedicated `rate_limit_hits` table (with periodic cleanup or TTL filter), because rejected attempts don't insert into `leads`!
  - **Option B (Dedicated low-latency):** Use Upstash Redis (`@upstash/ratelimit`) if you want sub-10ms edge rate limiting without touching Postgres.
- **Extract IP safely on Vercel:** Use `ipAddress(request)` from `@vercel/functions` (or `request.headers.get('x-real-ip')` / first entry of `x-forwarded-for` only on Vercel where the edge proxy overwrites/prepends safely), and normalize/fall back gracefully in local dev.
- **Normalize phone numbers BEFORE checking the phone rate limit** (strip spaces/dashes/`+91`/`0` to canonical 10 digits `^[6-9]\d{9}$`).
- **Remember mobile CGNAT in India:** Telecom networks (Jio/Airtel) place many mobile users behind shared Carrier-Grade NAT IPv4 addresses. `3/hour` per IP is strict enough for anti-spam on a lead form, so return a clear, polite HTTP 429 message ("You've submitted a few requests recently — please wait a bit or call us directly") rather than a generic 500 error.

**Warning signs:**
- Submitting 5 requests in a row from curl succeeds intermittently on Vercel when containers scale/recycle.
- Rate limit stops working after 5–15 minutes of inactivity (container cold start).
- Duplicate leads for the same phone number slip through within 10 minutes using `+91` prefix variations.

**Phase to address:**
Phase 4 (Server-side lead creation, rate limiting, and Supabase schema support for IP rate-limit tracking).

---

### Pitfall 5: Resend Domain Deliverability, Serverless Premature Termination, & Retry Duplicates

**What goes wrong:**
Three distinct Resend failures cause silent lost or duplicated owner notifications:
1. **Unverified sender trap:** Using `onboarding@resend.dev` in production only allows sending to the email address of your Resend account owner, and fails with `403 domain_not_verified` if the owner changes the notification recipient email or goes live before DNS verification. Missing SPF/DKIM/DMARC records send lead alerts straight to Gmail's Spam folder.
2. **Un-awaited serverless freeze:** Calling `resend.emails.send(...)` without `await` (thinking "let's make the Thank-you screen faster!") causes Vercel to freeze/kill the Node container the instant `NextResponse.json(...)` returns, silently dropping the HTTP call to Resend mid-flight.
3. **Retry loops without `idempotencyKey` (or retrying 4xx):** Retrying a slow/timed-out request without Resend's `idempotencyKey` can deliver two identical `LARGE ORDER` emails for one lead; conversely, retrying a `400` validation error or `403` domain error wastes serverless execution budget until Vercel's 10s Hobby timeout kills the request.

**Why it happens:**
AWS Lambda / Vercel Functions suspend the event loop immediately upon HTTP response unless explicitly held open by `await` or Next.js `after()`. Developers also underestimate how fast Gmail/Outlook quarantine emails from newly configured domains without proper DKIM/SPF/DMARC.

**How to avoid:**
- **Always write to Supabase `leads` FIRST, then send via Resend.** Never gate the DB insert on Resend succeeding; if Resend fails after retry, return success (or graceful confirmation since the lead is safely stored in Supabase) and log a structured error (`lead_id`, `error.name`, `statusCode`) to Vercel logs.
- **Either `await` the Resend call (with a bounded 1-retry backoff) OR wrap it in Next.js `after()`** (`import { after } from 'next/server'`). Note: since the project requirement explicitly specifies "logging errors and retrying failed email once", awaiting a fast single send + 1 retry (~500ms–1s backoff) before returning—or executing it inside `after()`—prevents container freeze. `await`ing with a tight timeout (<4s total) ensures synchronous error visibility in the same request trace while keeping total latency within Vercel's 10s Hobby limit.
- **Pass a deterministic `idempotencyKey`** (e.g., `lead-notification/${lead.id}`) to `resend.emails.send(payload, { idempotencyKey })` so a retry after a network timeout never sends duplicate emails within Resend's 24-hour idempotency window.
- **Only retry transient failures** (`429`, `500+`, or network timeout); never retry `400` or `403`.
- **Verify the custom sending domain in Resend early** (SPF + DKIM DNS records, plus DMARC `v=DMARC1; p=none;`), and test delivery to the owner's actual inbox (Gmail/Zoho) checking headers (`SPF: PASS`, `DKIM: PASS`).
- **HTML-escape all dynamic strings** (`service.name`, `phone`, `brandName`) before interpolating into the email HTML body, even if coming from DB, to prevent broken HTML or injection.

**Warning signs:**
- Emails arrive in local dev (`onboarding@resend.dev`) but fail with `403 domain_not_verified` when `OWNER_EMAIL` is changed.
- Leads exist in Supabase `leads` table with no corresponding email and no error log (sign of un-awaited promise killed by Vercel).
- Owner receives duplicate emails for the same `lead_id`, or emails land in Promotions/Spam.

**Phase to address:**
Phase 4 (Resend integration, DB-first persistence, `idempotencyKey` + single retry + structured logging) and Phase 5 (Custom domain DNS verification & production inbox testing).

---

### Pitfall 6: Mobile 360px Sticky Bottom Bar, Virtual Keyboard, & Safe-Area Viewport Bugs

**What goes wrong:**
At `360px` width on real Android Chrome and iOS Safari phones:
1. The sticky bottom bar (`Estimated total` + CTA button) either covers the bottom of the 7th catalog card so users cannot tap `+` on Videographers, OR stays stuck behind the virtual keyboard when the user taps the phone number input on the Contact step.
2. Using `h-screen` (`100vh`) causes the sticky bar to disappear below the mobile browser's address bar on initial load.
3. On iPhones with a home indicator, `position: fixed; bottom: 0` collides with the iOS swipe bar unless `env(safe-area-inset-bottom)` is applied; yet when the keyboard opens on iOS Safari, `safe-area-inset-bottom` does not automatically zero out and `100dvh` does not shrink.
4. Long Indian currency totals (`Estimated: Rs 1,42,500`) + button labels (`Continue →`) overflow `360px` horizontally, introducing horizontal page wobble (`overflow-x`).

**Why it happens:**
`100vh` equals the *largest* viewport height (browser chrome hidden). iOS Safari shrinks only `window.visualViewport`—not the layout viewport or `100dvh`—when the software keyboard opens, whereas Android Chrome only resizes `100dvh` if `interactive-widget=resizes-content` is declared in the viewport metadata.

**How to avoid:**
- **Configure Next.js `viewport` export properly** in `app/layout.tsx`:
  ```ts
  export const viewport: Viewport = {
    width: 'device-width',
    initialScale: 1,
    viewportFit: 'cover',
    interactiveWidget: 'resizes-content', // Android Chrome resizes layout above keyboard
  };
  ```
- **Prefer `min-h-dvh` over `h-screen`**, and add generous bottom padding (`pb-28` / `calc(7rem + env(safe-area-inset-bottom))`) to the scrollable step content so the last item/input is never occluded by the sticky bottom bar.
- **Keep the sticky bar compact & safe-area aware:** Use `pb-[max(0.75rem,env(safe-area-inset-bottom))]` and `overflow-x-hidden` on the main wrapper. Test at exact `360px` width with realistic multi-lakh totals (`Rs 1,25,000`) and `tabular-nums` so numbers don't jitter as quantities change.
- **Avoid trapping the "Call me" CTA behind the iOS keyboard:** On the Contact step (where the keyboard opens), either place the primary "Call me" button directly below the phone input inside the flow *or* listen to `window.visualViewport` (`resize`/`scroll`) to adjust/unpin the sticky bar when the keyboard is open. Even simpler: keep the sticky bottom bar pinned when keyboard is closed, or hide/inline-show the CTA gracefully when `visualViewport` shrinks so iOS users never lose access to the submit button.

**Warning signs:**
- Horizontal scrollbar appears at `360px` width when a quantity reaches `100` and total hits `Rs 2,50,000`.
- Bottom `+` stepper on the 7th service card (`Videographers`) is unclickable behind the sticky footer.
- On an iPhone, tapping the mobile number input hides the "Call me" button under the numeric keypad.

**Phase to address:**
Phase 1 (Sticky bottom bar shell & 360px catalog grid) and Phase 3 (Contact step keyboard interaction on real mobile devices).

---

### Pitfall 7: Mobile Quantity & Indian Phone Number Input UX Bugs

**What goes wrong:**
1. **Quantity input traps:** Using `<input type="number">` displays inconsistent mobile keypads (including `.`, `e`, `+`, `-`), renders desktop spinner arrows next to your custom `+/-` stepper buttons, and breaks when clamping on `onChange`. If a user has `"1"` in the input and hits Backspace to type `"12"`, naive React controlled logic immediately coerces `""` back to `"0"` or `"1"`—making it impossible to clear the field and type a multi-digit number!
2. **iOS Safari auto-zoom:** Any `<input>` with computed `font-size < 16px` (e.g., Tailwind `text-sm` = `14px`) triggers an automatic Safari page zoom on focus, leaving the 360px layout zoomed-in and cut off even after blur.
3. **Phone autofill truncation:** Putting `maxLength={10}` on `<input type="tel" autoComplete="tel">` causes iOS/Android OS autofill (`+91 98765 43210`) to get sliced mid-string to `"+91 98765 "` (10 characters!), failing validation and infuriating mobile users.

**Why it happens:**
HTML `<input type="number">` treats the value as a floating-point number rather than a digit string, and browsers enforce `maxLength` *before* JS `onChange` runs when inserting OS autofill suggestions.

**How to avoid:**
- **For quantity inputs:** Use `<input type="text" inputMode="numeric" pattern="[0-9]*" />` with `text-base` (`16px` minimum!) and `tabular-nums`. Maintain a local draft string or allow `""` while focused, stripping non-digits (`val.replace(/\D/g, '')`), and clamp to `[0, cap]` + normalize `"0"` on `onBlur` (while updating the parent cart total safely by treating `""` as `0` during live calculation, or clamping upper cap immediately).
- **For the Indian mobile input:** Use:
  ```tsx
  <input
    type="tel"
    inputMode="numeric"
    autoComplete="tel"
    maxLength={16} // Allows "+91 98765 43210" autofill before normalization!
    className="text-base ..." // >= 16px prevents iOS Safari zoom!
  />
  ```
  In `onChange`, strip non-digits (`\D`), and if length is `12` starting with `91` (or `11` starting with `0`), strip the prefix down to the trailing 10 digits before validating `^[6-9]\d{9}$`.
- **Never disable pinch-to-zoom (`user-scalable=no`)** as a workaround for iOS input zoom; fix `font-size >= 16px` instead.

**Warning signs:**
- Backspacing `"1"` in the quantity field jumps back to `"1"` or `"05"` stays `"05"` when typing `"5"`.
- Tapping the phone or quantity input on an iPhone zooms the screen to ~115% and cuts off the right side of cards.
- Tapping OS keyboard phone autofill inserts `"+91 98765 "` instead of the 10-digit number.

**Phase to address:**
Phase 1 (Quantity stepper + typeable input) and Phase 3 (Modular Contact step phone input).

---

### Pitfall 8: Next.js App Router Data Cache Serving Stale Prices & Client Price Trust

**What goes wrong:**
The owner updates a camera's `price_per_day` in the Supabase dashboard from `Rs 1,500` to `Rs 2,000` (or marks a service `active = false`). Visitors on the site keep seeing `Rs 1,500` for hours or days until the next Vercel redeploy because Next.js App Router statically cached the Server Component / fetch response. Worse, if the submit endpoint trusts `items[].price_per_day` or `estimated_total` from the browser payload, a stale tab (or malicious client) submits `Rs 1` per day into `leads`.

**Why it happens:**
Next.js App Router aggressively caches Server Components and `fetch` calls unless opted out (`force-dynamic` or `revalidate`). Meanwhile, client state holds prices loaded when the user first opened the page.

**How to avoid:**
- **Opt out of stale catalog caching:** Set `export const dynamic = 'force-dynamic';` (or short `revalidate = 60` if high traffic, though `force-dynamic` is ideal for low-latency single-query accuracy on Supabase) on the catalog page so every page visit reflects live Supabase `services` prices and `active` flags.
- **Recompute everything server-side from Supabase on lead submission:** Accept only `[{ service_id, qty }]`, `start_date`, `end_date`, `phone`, `turnstileToken`, and honeypot from the client. On the server:
  1. Query `services` where `id IN (...)` and `active = true`.
  2. Reject inactive/unknown `service_id`s and enforce `1 <= qty <= coalesce(max_qty, 100)`.
  3. Snapshot `name` and `price_per_day` from the database into `leads.items` and recompute `estimated_total = sum(db_price_per_day * qty) * server_inclusive_days`.

**Warning signs:**
- Updating a service price or toggling `active = false` in Supabase does not reflect after refreshing the live Vercel URL.
- `curl -X POST /api/leads` with `"price_per_day": 1` saves `estimated_total: 1` to Supabase.

**Phase to address:**
Phase 1 (Dynamic catalog fetching) and Phase 4 (Authoritative server-side price & total recomputation).

---

## Technical Debt Patterns

Shortcuts that seem reasonable during fast MVP phases but create real problems later:

| Shortcut | Immediate Benefit | Long-term Cost | When Acceptable |
|----------|-------------------|----------------|-----------------|
| Using `anon` key with `.select('*')` and hiding `internal_cost_per_day` only in TS types | Faster initial query setup | Exposes owner cost/margin data publicly via PostgREST API | **Never** — enforce at Postgres `GRANT`/View or server-only boundary in Phase 1 |
| In-memory `Map` for IP/phone rate limiting | Zero DB queries or setup | Completely ineffective across Vercel cold starts and multi-instance scaling | Only in local unit tests (`NODE_ENV=test`); replace before Phase 4 verification |
| Hardcoding Indian formatting with `.toLocaleString()` (no locale arg) | Quick one-liner | Renders US `1,000,000` on Vercel UTC/en-US servers (email!) vs `10,00,000` in India | **Never** — always pass `'en-IN'` (`new Intl.NumberFormat('en-IN')`) |
| Fire-and-forget Resend email (`void resend.emails.send(...)`) | Slightly faster API response | Vercel freezes/kills lambda before send finishes; silent lost notifications | **Never** — `await` (or `after()`) with retry & error logging |
| Inline monolithic state inside `page.tsx` without modular Contact component | Faster Phase 1–3 build | Painful rewrite when swapping phone-only Contact step for SMS/OTP later | Acceptable only if Contact step props/interface (`onSubmit(phone, token)`) stay decoupled |
| Skipping `leads` DB index on `(phone, created_at)` and `rate_limit_hits(ip_hash, created_at)` | Saves 2 lines of SQL | Full table scans on every submission once leads grow into thousands | Add indexes in Phase 1/4 migration upfront (zero cost) |

---

## Integration Gotchas

Common mistakes when connecting the four core services in this stack:

| Integration | Common Mistake | Correct Approach |
|-------------|----------------|------------------|
| **Supabase Postgres** | Treating RLS policies as column filters; exposing `service_role` key in `NEXT_PUBLIC_*`; forgetting that `leads` with RLS enabled and no policies blocks `anon` (good) while `services` needs explicit column grants or server-only reads | Enable RLS on all tables; zero public policies on `leads`; `REVOKE SELECT` + column-level `GRANT SELECT (...)` on `services` (or server-only `service_role` reads); store `SUPABASE_SERVICE_ROLE_KEY` strictly server-side |
| **Cloudflare Turnstile** | Failing to call `turnstile.reset()` after a failed submit or >300s idle; failing open when Cloudflare API is unreachable; forgetting `widgetId` cleanup in React Strict Mode | Handle `expired-callback` and `error-callback`; reset widget on any submit error; disable button in-flight; validate `data.success === true` on server and fail closed with user-friendly retry message |
| **Resend** | Sending from `onboarding@resend.dev` in production; retrying without `idempotencyKey`; retrying 400/403 responses; hitting 10 req/sec team limit during burst tests | Verify custom domain DNS (SPF, DKIM, DMARC) in Phase 5; pass `idempotencyKey: \`lead-${leadId}\``; retry once only on `429`/`5xx`/network errors; `await` before returning response |
| **Vercel Serverless** | Using `new Map()` for rate limits; relying on raw `new Date()` timezone (Vercel is UTC); exceeding 10s Hobby timeout with slow sequential DB + Turnstile + Resend retries | Use Supabase Postgres (or Upstash) for rate-limit state; explicitly use `Asia/Kolkata` formatting for dates; keep Turnstile + Resend timeouts tight (<3–4s each) so total route latency stays well under 10s |

---

## Performance Traps

Patterns that pass local testing on Wi-Fi / MacBook but degrade or fail on Indian 4G mobile devices:

| Trap | Symptoms | Prevention | When It Breaks |
|------|----------|------------|----------------|
| Unoptimized PNG/full-res camera photos in Supabase Storage / `/public` | 5–12 MB page load on mobile 4G; slow LCP (>4s); owner abandons or bounces | Use `next/image` with `sizes="(max-width: 640px) 50vw, 25vw"`, WebP/AVIF, explicit `width`/`height` (prevents CLS), and `priority` only on above-the-fold cards | Immediately on 3G/4G mobile networks (even with 7 cards) |
| Heavy client-side date picker libraries (e.g., Moment.js + full calendar bundles) | Large JS payload (>100KB gzipped) slowing 360px budget Android phones | Use native `<input type="date">` styled cleanly with `min`/`max` or a tiny lightweight calendar component + `Intl.DateTimeFormat` / `date-fns` tree-shaken helpers | Noticeable immediately on low-end Android devices |
| Sequential un-indexed `leads` + `rate_limit_hits` scans | Increasing `/api/leads` latency as table grows | Create btree indexes on `leads(phone, created_at DESC)` and `rate_limit_hits(ip_hash, created_at DESC)` | Around ~10,000+ rows or during a bot flood |
| Missing `tabular-nums` on live `Estimated total` | Sticky bar text shifts horizontally every time user taps `+`/`-` | Apply Tailwind `tabular-nums` on prices, quantity counters, and sticky total | Immediately noticeable at `360px` width |

---

## Security Mistakes

Domain-specific security issues beyond generic OWASP basics:

| Mistake | Risk | Prevention |
|---------|------|------------|
| **Client-side price or total authority** | Attacker sends `estimated_total: 10` or `price_per_day: 0` in `POST /api/leads` to spoof a fake quote or `LARGE ORDER` flag | Server ignores all client prices/totals; fetches authoritative `price_per_day`, `name`, `active`, `max_qty` from Supabase and recomputes `days`, `estimated_total`, and `LARGE ORDER` (`qty >= 10`) server-side |
| **Bypassing Turnstile via missing server check or fail-open catch block** | Bot floods DB with fake Indian phone numbers and burns Resend monthly email quota | Require non-empty `turnstileToken`; verify via `POST https://challenges.cloudflare.com/turnstile/v0/siteverify`; reject on any non-`true` `success` or verify failure |
| **Honeypot visible to screen readers / autofill or ignored server-side** | Either bots ignore it or browser autofill / accessibility tools fill it and block real users | Name honeypot ambiguously away from autofill heuristics (e.g., `website_url` or `company_fax` with `autoComplete="off"`, `tabIndex={-1}`, `aria-hidden="true"`, CSS off-screen `sr-only`), and silently reject or return `400` server-side if non-empty |
| **HTML injection in Resend email template** | Even with constrained inputs, unescaped `service.name` (if compromised/edited) or future fields could break email HTML layout | Escape HTML entities (`&`, `<`, `>`, `"`, `'`) on all interpolated values in the Resend HTML builder, and provide a clean plain-text `text` fallback alongside `html` |
| **Unbounded `items` array / `qty` integer overflow** | Malicious JSON with 5,000 duplicate `service_id` entries or `qty: 2147483647` overflows Postgres `int4` (`estimated_total`) | Validate payload with Zod: dedupe/reject duplicate `service_id`s, max array length <= active catalog size, integer `1 <= qty <= coalesce(max_qty, 100)`, `1 <= days <= 30`, and server-computed total well within `int4` |

---

## UX Pitfalls

Common user experience mistakes in mobile-first Indian rental lead capture:

| Pitfall | User Impact | Better Approach |
|---------|-------------|-----------------|
| **Indian comma formatting omitted (`Rs 100,000` vs `Rs 1,00,000`)** | Looks foreign or hard to read quickly for Indian event/production customers | Use `new Intl.NumberFormat('en-IN').format(amount)` everywhere—both in browser UI and in the Resend owner email (Node server!) |
| **Native `<input type="date">` browser discrepancies** | On some Android WebViews/iOS versions, users can clear the date or manually type an invalid date outside `min`/`max`, or see confusing `MM/DD/YYYY` placeholder order | Enforce `min`/`max` on the input AND validate `YYYY-MM-DD` bounds in JS on change/submit with clear inline errors ("Rental cannot exceed 30 days", "Please pick today or a future date") |
| **Losing cart/dates on browser Back or step Back** | User gets to Contact step, wants to add 1 more camera, taps Back, and finds quantities reset to 0—abandoning the inquiry | Lift state into a single client container (or URL/sessionStorage sync) across Steps 1–3 so step Back (and optionally accidental refresh via `sessionStorage`) preserves items, quantities, and dates; clear only on "Start new inquiry" |
| **Silent disabled "Call me" button with no feedback** | User types a 9-digit number or landline starting with `2` and wonders why the button doesn't work | Keep hint text clear ("Enter 10-digit Indian mobile starting with 6–9") and show an inline validation error once 10 digits are entered (or on blur) if invalid |
| **Sticky bottom bar doesn't explain "Estimated"** | Customers assume `Estimated total` is a binding final quote before the owner negotiates transport/operator overtime | Keep `"Final price confirmed on call"` permanently visible right inside the sticky bottom bar as planned |

---

## "Looks Done But Isn't" Checklist

Verify every item below on a real mobile phone (`360px` width) and against the live deployed endpoints:

- [ ] **Supabase column privacy:** `curl "$SUPABASE_URL/rest/v1/services?select=owned_in_house,internal_cost_per_day"` with the `anon` key returns HTTP `401`/`403` (Postgres `42501`), NOT columns or `null`s.
- [ ] **Supabase `leads` lockdown:** `curl "$SUPABASE_URL/rest/v1/leads?select=*"` with the `anon` key returns empty/denied (`401`/`403`), and `POST` to `/rest/v1/leads` with `anon` key is rejected.
- [ ] **IST midnight boundary:** Simulate server `TZ=UTC` at `19:00 UTC` (`00:30 IST` next day) — both client and server agree "today" is the IST date, not yesterday's UTC date.
- [ ] **Inclusive day math:** Selecting `start_date === end_date` displays `1 day` and multiplies daily rate by `1`; `10` to `12` displays `3 days`.
- [ ] **Turnstile >300s & retry flow:** Leave Contact step idle >5 minutes (or simulate `expired-callback`), then submit — widget auto-resets and submission succeeds; force a validation error and resubmit — widget resets and second submit does NOT fail with `timeout-or-duplicate`.
- [ ] **Rate limit persistence:** Trigger 3 submissions from same IP, wait or redeploy/hit cold container, 4th submission still returns `429`; submit `9876543210` then `+91 98765 43210` within 10 minutes — second attempt returns `429`.
- [ ] **Resend failure resilience:** Temporarily pass an invalid Resend key or simulate network failure in staging — lead is STILL saved in Supabase `leads`, error is logged once, retry executes once with `idempotencyKey`, and user isn't left with a lost inquiry.
- [ ] **360px viewport + iOS keyboard:** At `360×640` / `360×800`, zero horizontal scroll (`document.documentElement.scrollWidth <= 360`), 7th card is reachable above the sticky bar, input focus does NOT zoom on iOS Safari (`>= 16px`), and OS `+91` phone autofill normalizes cleanly into 10 digits.

---

## Recovery Strategies

When pitfalls happen in production despite prevention, how to recover quickly:

| Pitfall | Recovery Cost | Recovery Steps |
|---------|---------------|----------------|
| **Email delivery failed (Resend outage or unverified domain)** | LOW | Because `leads` is persisted in Supabase *before* sending email, no leads are lost: inspect Vercel logs for `lead_id` email failures, fix DNS/Resend key, and query `SELECT * FROM leads WHERE status = 'new'` in Supabase dashboard to call customers immediately |
| **Column leak discovered on `services`** | LOW | Run `REVOKE SELECT ON public.services FROM anon, authenticated; GRANT SELECT (...)` SQL migration in Supabase SQL Editor immediately (takes effect instantly with zero app redeploy if app already selects explicit columns) |
| **Turnstile blocking real mobile users (script blocked / false positives)** | LOW | Switch widget mode in Cloudflare Turnstile dashboard from Managed/Invisible if needed, verify allowed hostnames include both `www` and apex custom domain + `*.vercel.app` preview domain if testing previews, and check `NEXT_PUBLIC_TURNSTILE_SITE_KEY` vs `TURNSTILE_SECRET_KEY` match |
| **Bots bypassing rate limit via CGNAT or proxy** | MEDIUM | Tighten Cloudflare Turnstile security level in Cloudflare dashboard, check `rate_limit_hits` IP extraction (`@vercel/functions` `ipAddress`), and verify honeypot + phone normalization on server |

---

## Pitfall-to-Phase Mapping

| Pitfall | Prevention Phase | Verification |
|---------|------------------|--------------|
| RLS column leaks (`owned_in_house`, `internal_cost_per_day`) & `leads` public access | **Phase 1** (Schema, RLS, Catalog) | `curl` PostgREST `/rest/v1/services?select=owned_in_house` and `/rest/v1/leads` with `anon` key both fail |
| Next.js Data Cache serving stale `services` prices | **Phase 1** (Catalog rendering) | Edit a seeded service price in Supabase and reload live Vercel page — new price renders immediately |
| Mobile `360px` horizontal overflow, sticky bar overlap, & quantity input (`0`/backspace/16px zoom) bugs | **Phase 1** (Catalog UI & Sticky bar) | Test at `360px` on real phone: type `"12"` after backspacing `"1"`, reach 7th card, check `scrollWidth <= 360`, zero iOS zoom |
| UTC vs. IST (`Asia/Kolkata`) off-by-one dates & inclusive day calculation | **Phase 2** (Date selection step) | Test `TZ=UTC` at `19:00 UTC` (`00:30 IST`), `end === start` (1 day), 30-day cap, and 1-year ceiling |
| Back-navigation losing selected items/dates | **Phase 2** (Step state management) | Select items + dates -> go to Contact -> tap Back -> verify items & dates remain intact |
| Indian phone autofill `+91` truncation, `16px` zoom, & `^[6-9]\d{9}$` UX | **Phase 3** (Modular Contact step) | Tap OS autofill (`+91 98765 43210`) on real mobile phone — normalizes to 10 digits without zooming |
| Turnstile 300s expiry, single-use `timeout-or-duplicate`, & React Strict Mode remounts | **Phase 3** (Turnstile widget) & **Phase 4** (`/siteverify`) | Test idle >5 min, double-tap submit, and resubmit after a 400/429 error |
| Serverless `Map` rate-limit failure, IP spoofing, & phone normalization bypass | **Phase 4** (Lead API & Rate limiting) | Verify 4th request from same IP within 1 hr returns `429`, and `+91` variation within 10 min returns `429` via Postgres state |
| Client price tampering, `LARGE ORDER` spoof, & HTML injection in email | **Phase 4** (Server validation & Resend) | `curl` tampered `price_per_day: 1` — DB stores authoritative Supabase price & recomputed total |
| Resend un-awaited kill, retry duplicate emails, & lost leads on email outage | **Phase 4** (DB-first + `idempotencyKey` + 1 retry) | Simulate Resend error: lead still exists in `leads`, 1 retry logged with `idempotencyKey` |
| Resend domain unverified (`onboarding@resend.dev`) / spam folder delivery & live mobile keyboard overlap | **Phase 5** (Custom domain DNS & Vercel prod QA) | Custom domain SPF/DKIM/DMARC pass; live submission on real phone delivers formatted email to owner Primary inbox |

---

## Sources

- [Supabase Row Level Security & Column-Level Privileges / Views (`security_invoker`)](https://supabase.com/docs/guides/database/postgres/row-level-security) — official Supabase/PostgreSQL RLS behavior (row-only filtering vs `REVOKE`/`GRANT SELECT (cols)` and Postgres 15 `security_invoker` views).
- [PostgreSQL Column Privileges & PostgREST behavior](https://www.postgresql.org/docs/current/sql-grant.html) — `SELECT *` `42501` permission behavior when table-level `SELECT` is revoked.
- [Next.js App Router Caching & `force-dynamic`](https://nextjs.org/docs/app/building-your-application/caching) and [Next.js `after()` / Vercel Function Lifecycle](https://nextjs.org/docs/app/api-reference/functions/after) — Data Cache staleness and serverless execution termination after returning a response.
- [Cloudflare Turnstile Server-Side Validation (`/siteverify`) & Client Widget API](https://developers.cloudflare.com/turnstile/get-started/server-side-validation/) — 300-second token TTL, single-use redemption, `timeout-or-duplicate`, `expired-callback`, and `turnstile.reset()`.
- [Resend Idempotency Keys, Rate Limits (10 req/sec), & Domain Verification](https://resend.com/docs/api-reference/emails/send-email) — `403 domain_not_verified`, 24-hour `idempotencyKey` deduplication, and `429`/`5xx` retry rules.
- [Vercel Functions IP Extraction (`@vercel/functions` `ipAddress`)](https://vercel.com/docs/functions/runtimes) — why module-scope `Map` fails across isolated serverless instances.
- [MDN `Date` parsing (`YYYY-MM-DD` UTC midnight) & `Intl.DateTimeFormat`](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Date) — ECMAScript UTC parsing trap vs explicit `Asia/Kolkata` calendar formatting.
- [WebKit / MDN Visual Viewport API & `interactive-widget=resizes-content`](https://developer.mozilla.org/en-US/docs/Web/API/Visual_Viewport_API) — iOS Safari `100dvh`/`safe-area-inset-bottom` keyboard behavior vs Android Chrome viewport resizing.

---
*Pitfalls research for: Mobile-first rental booking lead-capture website (Next.js App Router + Supabase + Turnstile + Resend)*
*Researched: 2026-12-11*
