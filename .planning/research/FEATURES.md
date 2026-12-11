# Feature Research

**Domain:** Mobile-first single-page equipment & crew rental lead-capture web application (India)
**Researched:** 2026-12-11
**Confidence:** MEDIUM (verified against Baymard/NNg mobile UX benchmarks, Indian rental platform patterns, and `PROJECT.md` scope)

## Feature Landscape

### Table Stakes (Users Expect These)

Features users assume exist on a mobile rental quote/lead-capture flow. Missing or broken behavior here causes immediate mobile abandonment or invalid leads.

| Feature | Why Expected | Complexity | Notes |
|---------|--------------|------------|-------|
| **360px mobile-first catalog cards with `Rs X / day` Indian formatting** | Event and shoot customers in India browse primarily on 360px–412px Android phones and expect familiar `Rs 1,500 / day` (`en-IN` comma grouping) rates next to clear equipment imagery. | LOW | Use `Intl.NumberFormat('en-IN')` for all currency display (`Rs 1,25,000`). Render fixed aspect-ratio image placeholders so slow 4G/3G image loads never cause layout shift (CLS). |
| **Combined `+/-` stepper + typeable numeric quantity input** | Baymard mobile UX research shows pure steppers frustrate bulk renters (tapping `+` 15 times for 15 LCD TVs or cameras) while dropdowns force awkward OS picker wheels. | MEDIUM | Render `>=44×44px` `-` / `+` touch targets flanking an `<input type="text" inputmode="numeric" pattern="[0-9]*">`. Auto-select existing value on focus so typing `5` replaces `1` instead of appending to `15`. Allow transient empty string while typing; coerce to `0` on blur; enforce cap (`min(100, max_qty ?? 100)`). |
| **Persistent sticky bottom summary bar across steps** | Mobile shoppers need constant visibility of their running estimate and next step without scrolling back up or down on long catalogs. | MEDIUM | Display item count, live `Estimated total` (`sum(price_per_day × qty) × inclusive_days`), `"Final price confirmed on call"` note, and right-aligned primary CTA. Apply `padding-bottom: max(16px, env(safe-area-inset-bottom))` and matching page `padding-bottom` so the last card is never obscured. |
| **IST (`Asia/Kolkata`) date selection with inclusive-day rules** | Rental pricing in India is per calendar day, not per hotel night. Customers browsing after midnight IST (00:00–05:29 IST) encounter off-by-one "yesterday" bugs if dates default to UTC. | MEDIUM | Compute "today" strictly in `Asia/Kolkata`. Disable past dates, enforce `end >= start`, max 1 year ahead, and max 30 inclusive days (`(end - start) + 1 <= 30`, same day = `1 day`). Show explicit inclusive day count (`3 days`) alongside total recalculation. |
| **Zero-item & invalid-range progression guards** | Advancing to dates with 0 items or to contact with invalid dates wastes user time and creates garbage backend payloads. | LOW | Keep step CTA disabled (or show concise inline prompt: `"Select at least 1 item to continue"`) until `totalQty >= 1` on Step 1 and valid `1..30` inclusive days on Step 2. |
| **Frictionless 10-digit Indian mobile number input (`^[6-9]\d{9}$`)** | Indian mobile users frequently paste `+91 98765 43210` or use browser autofill (`09876543210`, `919876543210`). Rejecting pasted prefixes causes high drop-off on the final step. | MEDIUM | Display locked `+91` visual prefix pill. Use `type="tel"`, `inputmode="numeric"`, `autocomplete="tel"`. On paste/change, strip spaces/dashes/parentheses and leading `+91`/`0091`/`91` (12 digits)/`0` (11 digits) to retain the 10-digit national number. Validate on blur/completion (`^[6-9]\d{9}$`), never mid-typing; enable `"Call me"` only when valid. |
| **Back navigation & hardware-back state preservation** | On single-page multi-step forms, Android users press the system back gesture expecting to return to the previous step—not exit the website and lose their equipment list. | MEDIUM | Sync active step to `history.pushState` / `popstate` (and provide visible top `← Back` button). Persist draft items, dates, and phone in React state + `sessionStorage` so switching apps or hitting Back never clears selections. |
| **Spam protection & server-authoritative lead persistence** | Open callback forms attract automated bots; trusting client totals allows price tampering; emailing before DB write risks lost leads on SMTP/API hiccups. | HIGH | Invisible/managed Cloudflare Turnstile + hidden honeypot + IP (3/hr) & phone (1/10 min) rate limits. Server queries active `services` from Supabase, recomputes `days` & `estimated_total`, writes `leads` row first, then sends Resend email with 1 automatic retry. |
| **Double-submit lock & resilient error recovery** | Mobile taps on flaky cellular connections often trigger duplicate clicks or transient timeouts. | LOW | Disable `"Call me"` with loading indicator on submit. Preserve all form state on network/Turnstile errors so users can retry without re-entering items. Surface clear `429` messaging (e.g., `"We already received your request for this number — we'll call you shortly"`). |
| **Clear confirmation / Thank-you screen with summary** | Without a concrete recap, mobile users doubt whether their callback request went through and re-submit multiple times. | LOW | Show `"We will call you shortly"`, echoed `+91` phone number, itemized summary (service, qty, rate, dates, inclusive days, estimated total), `"Final price confirmed on call"` reminder, and `"Start new inquiry"` reset button. |

### Differentiators (Competitive Advantage)

High-value UX polish strictly within v1 scope that boosts completion speed, trust, and owner conversion compared to generic contact forms or clunky marketplace checkouts.

| Feature | Value Proposition | Complexity | Notes |
|---------|-------------------|------------|-------|
| **Quick date presets ("Today (1 day)", "Tomorrow", "3 Days", "7 Days")** | Shoot planners often know duration first; 1-tap presets bypass 2-tap calendar friction on 360px screens while keeping custom date pickers editable. | LOW | Selecting a preset sets `start_date` and `end_date` in IST and immediately updates the sticky bar total. |
| **Per-card live daily subtotal indicator** | When users increment `2 × Camera` or `4 × LCD TV`, seeing `Rs 3,000 / day` right on the card confirms math before reaching the sticky bar. | LOW | Show subtle highlight border/badge on cards with `qty > 0` and inline `qty × rate / day` subtotal. |
| **Sticky bar item summary drawer/peek or breakdown line** | Prevents users on Step 2 or Step 3 from having to navigate back just to remember whether they picked 2 or 3 cameras. | LOW | Compact `"3 items • 2 days"` summary line above `Estimated total` in the sticky bar, plus concise order preview on the Contact step. |
| **Virtual-keyboard-aware sticky bar behavior** | On 360px screens, a fixed bottom bar can float over or collide with numeric inputs when the mobile software keyboard opens. | LOW | Detect keyboard open / focus on numeric or phone inputs (via focus state or `visualViewport` height drop) to gracefully tuck away the fixed bar when typing, keeping the active input clear. |
| **Smart `LARGE ORDER` & owner-scannable email formatting** | Helps the owner prioritize high-margin bulk shoots (`qty >= 10`) in their inbox within seconds without building an admin dashboard. | LOW | Prefix Resend email subject with `LARGE ORDER` when any line item has `qty >= 10`; include `tel:` clickable phone link, dates, inclusive days, itemized table, and estimated total in body. |
| **Modular Contact step architecture** | Allows swapping phone-only capture for SMS OTP verification in v1.x without touching catalog, date logic, or lead persistence. | LOW | Isolate Step 3 behind a clean component boundary (`ContactStep`) accepting `{ onSubmit, isSubmitting, error }` so an OTP verification sub-flow slots in cleanly later. |
| **Turnstile retry & ad-blocker fallback UX** | Invisible challenges occasionally stall on restricted mobile networks or privacy browsers; graceful feedback avoids silent broken buttons. | LOW | Show non-blocking retry action if Turnstile widget errors/expires; auto-reset token after failed submission so subsequent attempts succeed. |

### Anti-Features (Commonly Requested, Often Problematic)

Features to explicitly NOT build in v1—either out of scope in `PROJECT.md` or proven UX anti-patterns for mobile lead-capture.

| Feature | Why Requested | Why Problematic | Alternative |
|---------|---------------|-----------------|-------------|
| **Online payments / checkout / deposit collection** | Feels like "complete e-commerce" (like SharePal/RentKar). | Equipment & crew rentals (especially jibs, drones, photographers) require custom negotiation on venue, crew hours, travel, and bundle discounts. Payment gates slash lead volume. | Show clear `Estimated total` + `"Final price confirmed on call"` disclaimer and capture the phone lead for owner callback. |
| **OTP / SMS verification in v1** | Prevents fake phone numbers. | Adds per-SMS cost, third-party DLT registration delays in India, and 20–30% mobile drop-off before product validation. | Use Cloudflare Turnstile + honeypot + IP/phone rate limits for v1; keep Contact step modular for optional post-v1 OTP. |
| **User accounts / login / KYC upload** | Enables order history and security-deposit waivers. | Massive mobile friction for first-time event/shoot inquiries; kills impulse quote requests. | Stateless single-page inquiry flow with `sessionStorage` draft recovery and Thank-you summary. |
| **Real-time stock / availability calendar locks** | Prevents double-booking. | Owner fulfills excess demand via an outsourcing network (`owned_in_house` + partners); artificial "Out of stock" badges lose real revenue. | Enforce only soft per-item caps (`100` or `max_qty`) to stop fat-finger typos (`9999`), and let the owner confirm fulfillment on the call. |
| **Extra lead form fields (Name, City, Event Type, Notes)** | Gives owner more context before calling. | Every additional field on a 360px mobile keyboard reduces conversion; owner gathers event nuance faster in a 30-second phone call. | Phone-number-only Contact step (`^[6-9]\d{9}$`). |
| **Admin dashboard & WhatsApp/Telegram alerts** | Convenient UI for managing services and leads. | Duplicates Supabase Studio (already free/available for CRUD & status updates) and adds auth/webhook maintenance overhead to v1. | Manage `services` and `leads` (`new`, `contacted`, `won`, `lost`) in Supabase dashboard; notify owner via formatted Resend email. |
| **Dropdown `<select>` for item quantities** | Easy native HTML control. | Penalized by Baymard mobile UX benchmarks: triggers awkward OS picker wheels, hides bulk quantities, or forces arbitrary small limits. | Combined `+/-` steppers + auto-selecting `inputmode="numeric"` field. |
| **Aggressive mid-typing error flashes** | "Instant validation" sounds helpful. | Flashing `"Invalid mobile number"` while a user has only typed 4 digits feels broken and causes anxiety. | Validate gently on blur or once 10 digits are present; disable `"Call me"` until valid. |
| **Exposing `owned_in_house` or `internal_cost_per_day` in client API** | Convenient to fetch `SELECT * FROM services`. | Leaks supplier margins and sourcing strategy to competitors via browser DevTools. | Strict Supabase RLS + explicit customer-facing column projection (`id, name, image_url, price_per_day, max_qty, sort_order`). |

## Feature Dependencies

```
[Active Services Catalog (Supabase RLS)]
    └──requires──> [360px Catalog Grid + Steppers/Numeric Inputs]
                       └──requires──> [Sticky Bottom Bar (Live Per-Day / Total Estimate)]
                                          └──requires──> [IST Date Range Selection (1-30 inclusive days)]
                                                             └──requires──> [Modular Indian Phone Step (^[6-9]\d{9}$)]
                                                                                └──requires──> [Turnstile + Honeypot + Rate-Limited Server API]
                                                                                                   └──requires──> [DB Lead Write -> Resend Email (with Retry)]
                                                                                                                      └──requires──> [Thank-You Summary + New Inquiry Reset]

[History API + sessionStorage Draft Sync] ──enhances──> [All 3 Input Steps (Catalog -> Dates -> Contact)]
[Quick Date Presets] ──enhances──> [IST Date Range Selection]
[Virtual-Keyboard Sticky Bar Hide] ──enhances──> [Sticky Bottom Bar + Numeric/Phone Inputs]
[OTP Verification (v1.x)] ──conflicts-with-v1-scope──> [Zero-Friction Phone-Only Contact Step]
```

### Dependency Notes

- **Catalog requires strict public column projection before UI:** The frontend grid must never query `owned_in_house` or `internal_cost_per_day`; RLS and query projection must be in place first.
- **Sticky Bottom Bar depends on Catalog & Date state:** On Step 1 (before dates are chosen), the sticky bar shows the per-day rate (`Rs X / day`) or defaults to 1-day phrasing cleanly; once Step 2 sets `inclusive_days`, it switches seamlessly to `Estimated total` for `N days`.
- **Server-side Lead API depends on authoritative `services` lookup:** Client sends only `[{ service_id, qty }]`, `start_date`, `end_date`, `phone`, `turnstileToken`, and `honeypot`; server recomputes `days`, per-item prices, and `estimated_total` from Postgres before inserting `leads`.
- **Email notification depends on successful DB write:** `leads` insert must commit before calling Resend so a transient email failure never drops a customer lead.
- **Thank-You screen depends on server-confirmed snapshot:** Display the server-returned (or verified) lead summary so the user sees the exact persisted total and clears `sessionStorage` draft state only after `200/201` confirmation.

## MVP Definition

### Launch With (v1)

Minimum viable product — strictly aligned with `PROJECT.md` to validate mobile lead capture in production:

- [ ] **Catalog grid (Step 1)** — 7 seeded services, `Rs X / day` (`en-IN`), `+/-` steppers + auto-selecting numeric input (cap `100` / `max_qty`), `next/image` optimization, 360px responsive layout.
- [ ] **Sticky bottom bar** — Live `Estimated total`, item count, `"Final price confirmed on call"`, `safe-area-inset-bottom`, step CTA disabled until valid.
- [ ] **IST date range step (Step 2)** — `Asia/Kolkata` today anchor, past dates disabled, `end >= start`, max 1 year ahead, max 30 inclusive days, explicit inclusive day count, instant total update, optional quick presets (`Today`, `3 Days`, `7 Days`).
- [ ] **Modular phone-only Contact step (Step 3)** — Locked `+91` prefix, smart paste/autofill sanitization, `^[6-9]\d{9}$` validation, `"Call me"` CTA gated on validity.
- [ ] **Multi-step navigation & state preservation** — `← Back` control + `history.pushState`/`popstate` support + `sessionStorage` draft persistence across steps.
- [ ] **Bot defense & reliable persistence** — Hidden honeypot, Cloudflare Turnstile (invisible/managed), IP (3/hr) + phone (1/10 min) rate limits, server price/total recomputation, Supabase `leads` write before Resend email (with `LARGE ORDER` subject tag and 1 retry).
- [ ] **Thank-you screen (Step 4)** — `"We will call you shortly"`, full itemized summary, and `"Start new inquiry"` clean reset.

### Add After Validation (v1.x)

Features to consider only after real customer leads and owner feedback validate demand:

- [ ] **Optional SMS OTP plugin in ContactStep** — Trigger: if bot or prank/wrong-number leads exceed ~10% despite Turnstile + rate limiting.
- [ ] **WhatsApp / Telegram instant lead alerts** — Trigger: if owner misses email notifications during busy shoot days.
- [ ] **Service category filter tabs or search** — Trigger: if catalog grows beyond ~15–20 items and scrolling becomes tedious on 360px screens.
- [ ] **Optional city/location or shoot-note pill** — Trigger: if owner repeatedly asks the same first question on every callback and wants pre-triage.

### Future Consideration (v2+)

Features to defer until product-market fit and operational scale justify complexity:

- [ ] **Lightweight Owner Admin UI** — Why defer: Supabase dashboard handles CRUD and lead `status` (`new`/`contacted`/`won`/`lost`) at zero engineering cost for v1.
- [ ] **Customer quote PDF / WhatsApp share link** — Why defer: adds server/client template maintenance before phone conversion rate is proven.
- [ ] **Multi-city pricing or delivery-fee tiers** — Why defer: owner negotiates transport and outstation charges directly on call.

## Feature Prioritization Matrix

| Feature | User Value | Implementation Cost | Priority |
|---------|------------|---------------------|----------|
| 360px catalog cards + `en-IN` pricing | HIGH | LOW | P1 |
| Combined `+/-` stepper + auto-select numeric input | HIGH | MEDIUM | P1 |
| Sticky bottom bar with safe-area inset | HIGH | MEDIUM | P1 |
| IST date picker (1–30 inclusive days, 1 yr max) | HIGH | MEDIUM | P1 |
| Phone input with `+91` smart paste & `^[6-9]\d{9}$` | HIGH | MEDIUM | P1 |
| Back button + `popstate` + `sessionStorage` preservation | HIGH | MEDIUM | P1 |
| Turnstile + honeypot + rate limits + server recompute | HIGH | HIGH | P1 |
| DB-first `leads` write + Resend email (`LARGE ORDER` + retry) | HIGH | MEDIUM | P1 |
| Thank-you summary + `"Start new inquiry"` | HIGH | LOW | P1 |
| Quick date presets (`Today`, `3 Days`, `7 Days`) | MEDIUM | LOW | P2 |
| Per-card live daily subtotal + selected highlight | MEDIUM | LOW | P2 |
| Virtual-keyboard-aware sticky bar hide | MEDIUM | LOW | P2 |
| SMS OTP plug-in / WhatsApp notifications | LOW (for v1) | HIGH | P3 |

**Priority key:**
- P1: Must have for launch
- P2: Should have, low-cost polish within v1
- P3: Defer to v1.x / v2+

## Competitor Feature Analysis

| Feature | SharePal / RentKar (Indian D2C Gear Portals) | Local Production Houses (e.g., Future Forward / Studio Helplines) | Our Approach |
|---------|---------------------------------------------|------------------------------------------------------------------|--------------|
| **Pricing transparency** | Instant multi-day rental calculator with clear daily slabs | Often "Call for price" or static PDF rate cards | Instant `Rs X / day` catalog + live inclusive-day `Estimated total` with `"Final price confirmed on call"` |
| **Checkout friction** | Full e-commerce cart + address/pin-code check + PAN/Aadhaar KYC + payment | Unstructured phone call or generic "Name + Email + Message" contact form | 3-step zero-login mobile flow ending in a single `10-digit` phone field (`^[6-9]\d{9}$`) |
| **Inventory & bulk orders** | Hard stock limits per city warehouse; blocks orders if out of stock | Negotiated manually by phone using partner networks | Soft typo caps (`100` or `max_qty`), unlimited outsourcing model, automatic `LARGE ORDER` email flag for `qty >= 10` |
| **Crew + gear bundling** | Primarily gear-only (cameras, lenses, consoles) | Separate WhatsApp chats for photographers/videographers vs jibs/drones | Unified 7-category catalog (cameras, HD setups, jimmy jib, drones, LCD TVs, photographers, videographers) |
| **Lead reliability** | Automated order DB | Manual missed calls or unlogged WhatsApp messages | Spam-hardened server submission saving to Postgres `leads` first, then formatted email alert |

## Sources

- Project requirements and scope constraints: `c:\liveExe\.planning\PROJECT.md`
- Baymard Institute — Mobile quantity input UX (steppers + open numeric field, auto-highlight on focus, avoiding dropdowns): https://baymard.com/blog/mobile-quantity-inputs
- Nielsen Norman Group (NNg) — Date-range picker & mobile booking flow patterns: https://www.nngroup.com/articles/date-input/
- Mobile sticky bar & `env(safe-area-inset-bottom)` / thumb-zone guidance: https://polypane.app/blog/using-env-safe-area-inset-in-css/
- Indian rental marketplace landscape reference: SharePal (`sharepal.in`), RentKar (`rentkar.com`), Future Forward (`futureforward.in`)

---
*Feature research for: Mobile-first rental booking lead-capture website (India)*
*Researched: 2026-12-11*
