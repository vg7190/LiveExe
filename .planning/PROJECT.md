# Rental Booking Lead-Capture Website

## What This Is

A mobile-first, single-page lead-capture web application for renting cameras, HD setups, camera jibs (jimmy), drones, LCD TVs, photographers, and videographers. Customers browse services with daily rates, pick quantities and rental dates, enter their 10-digit Indian mobile number, and submit a callback request that emails the owner with full order details so they can call, negotiate, and close the deal.

## Core Value

A mobile visitor can select rental equipment and crew, choose dates, see a clear estimated total, and submit a verified, spam-protected callback lead that reliably lands in the owner's email inbox without ever losing a submission.

## Business Context

- **Customer**: Event, shoot, and production customers in India browsing on mobile phones who want quick rental estimates and a callback
- **Revenue model**: Direct rental fees and outsourced commission margin negotiated and closed by phone after lead capture
- **Success metric**: Valid phone leads captured in Supabase and delivered to the owner's inbox with zero lost leads or bot spam

## Requirements

### Validated

- ✓ Mobile-first catalog grid displaying active rental services (image, name, `Rs X / day` with Indian comma formatting) with `+/-` steppers and typeable quantity inputs (soft cap 100 or `max_qty`) — Phase 1
- ✓ Database schema with strict RLS (public reads only active `services` and customer-facing columns, hiding `owned_in_house` and `internal_cost_per_day`; zero public access to `leads`) — Phase 1
- ✓ Configurable brand name via environment/config and 7 seeded rental services with clean placeholder illustrations verified at 360px — Phase 1

### Active

- [ ] Sticky bottom bar across steps showing live `Estimated total` (`sum(price_per_day × quantity) × inclusive_days`) with "Final price confirmed on call" note and step action button (Step 1 complete; Steps 2–3 in Phases 2–3)
- [ ] Date selection step with IST (`Asia/Kolkata`) today handling, past dates disabled, `end >= start`, up to 1 year ahead and max 30 days per rental, inclusive day count, and live estimate recalculation
- [ ] Modular contact step (swappable for future OTP) capturing a valid 10-digit Indian mobile number (`^[6-9]\d{9}$`) with "Call me" button enabled only when valid
- [ ] Server-side lead creation that fetches authoritative prices from Supabase, recomputes totals, validates inputs/caps/dates/phone, checks hidden honeypot, verifies Cloudflare Turnstile (invisible/smart challenge), and enforces IP (3/hour) + phone (1 per 10 min) rate limits
- [ ] Reliable lead persistence and notification: save lead to `leads` table first, then send formatted Resend email (subject includes phone + estimated total, prefixed `LARGE ORDER` if any item qty >= 10), logging errors and retrying failed email once
- [ ] Thank-you screen displaying "We will call you shortly", full order summary, and a "Start new inquiry" action, with back navigation preserving selections across steps
- [ ] Database schema with strict RLS (public reads only active `services` and customer-facing columns, hiding `owned_in_house` and `internal_cost_per_day`; zero public access to `leads`)
- [ ] Responsive 360px mobile layout (Step 1 verified), optimized images, custom domain, and Vercel production deployment

### Out of Scope

- OTP or SMS verification — costs money per SMS; deferred to a post-v1 phase (contact step kept modular so an OTP provider can plug in later)
- Online payments or checkout — owner negotiates, customizes, and closes deals by phone
- User accounts or login — adds unnecessary friction to quick mobile lead capture
- Inventory tracking, stock limits, or availability/double-booking checks — capacity is effectively unlimited via outsourcing network
- Admin dashboard — services and leads are managed directly in the Supabase dashboard for v1
- Telegram or WhatsApp notifications — email via Resend is sufficient for v1
- Extra customer fields (name, city, event notes) — phone-only keeps mobile friction minimal

## Context

- **Initial catalog**: 7 service categories — cameras, HD setups, jimmy (camera jib), drones, LCD TVs, photographers, and videographers — seeded in Phase 1 with clean placeholder images so the owner can swap real photos/prices in Supabase later.
- **Database schema**:
  - `services(id uuid pk, name text, image_url text, price_per_day int, max_qty int null, sort_order int, active bool, owned_in_house bool default false, internal_cost_per_day int null)`
  - `leads(id uuid pk, phone text, start_date date, end_date date, days int, items jsonb, estimated_total int, status text default 'new', created_at timestamptz default now())`
  - `leads.items` snapshot format: `[{service_id, name, price_per_day, qty}]`; `leads.status` values: `new`, `contacted`, `won`, `lost`.
- **Execution cadence**: 5 sequential phases delivered one at a time, each tested by the owner on a real mobile phone (360px width target) before proceeding to the next, with clear plain-language technical explanations and explicit end-of-phase testing instructions.

## Constraints

- **Tech stack**: Next.js (App Router) + TypeScript + Tailwind CSS on Vercel; Supabase (Postgres) for database/RLS; Cloudflare Turnstile (free) for bot protection; Resend for email delivery.
- **Security**: All secrets stored in environment variables only; server recomputes prices/totals from DB and ignores client prices; Turnstile + honeypot + IP/phone rate limiting enforced server-side; internal cost/ownership columns never exposed to browser or public API.
- **Reliability**: Database write always precedes email send; email errors logged and retried once so leads are never lost.
- **Design**: Clean, mobile-first UI, large tap targets, sticky bottom bar on every step, fast loading with optimized images, verified at 360px viewport width.
- **Scope discipline**: Do not add unrequested features; suggest missing items and wait for owner decision.

## Key Decisions

| Decision | Rationale | Outcome |
|----------|-----------|---------|
| Phone-number-only Contact step (no Name/City) | Minimizes friction for mobile visitors; modular component allows adding OTP later | — Pending |
| IST (`Asia/Kolkata`) dates, max 1 year ahead, max 30 days | Prevents UTC midnight date bugs in India and guards against 999-day typos | — Pending |
| Seed 7 initial service types with placeholder images | Unblocks Phase 1 testing on real devices; owner updates photos/prices in Supabase later | ✓ Good |
| Configurable placeholder brand name via env/config | Allows immediate build and easy branding update before/at launch | ✓ Good |
| `Rs 1,500 / day` Indian comma format + call disclaimer | Matches user mental model while making clear final pricing is negotiated by phone | ✓ Good |
| Cloudflare Turnstile invisible/managed mode | Protects against bots without adding visual friction for real mobile users | — Pending |
| Back navigation preserves selections + "New inquiry" button | Prevents accidental data loss when adjusting items/dates and supports repeat quotes | — Pending |

## Evolution

This document evolves at phase transitions and milestone boundaries.

**After each phase transition** (via `/gsd-transition`):
1. Requirements invalidated? → Move to Out of Scope with reason
2. Requirements validated? → Move to Validated with phase reference
3. New requirements emerged? → Add to Active
4. Decisions to log? → Add to Key Decisions
5. "What This Is" still accurate? → Update if drifted

**After each milestone** (via `/gsd-complete-milestone`):
1. Full review of all sections
2. Core Value check — still the right priority?
3. Audit Out of Scope — reasons still valid?
4. Update Context with current state

---
*Last updated: 2026-12-12 after Phase 1*
