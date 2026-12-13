# Requirements: Rental Booking Lead-Capture Website

**Defined:** 2026-12-11
**Core Value:** A mobile visitor can select rental equipment and crew, choose dates, see a clear estimated total, and submit a verified, spam-protected callback lead that reliably lands in the owner's email inbox without ever losing a submission.

## v1 Requirements

Requirements for initial release. Each maps to roadmap phases.

### Catalog & Sticky Bar

- [x] **CAT-01**: User sees all active rental services in a mobile-first grid (tested at 360px width) displaying image, service name, and daily rate formatted in Indian grouping (`Rs 1,500 / day`), using a configurable placeholder brand name
- [x] **CAT-02**: User can adjust item quantity with `+/-` stepper buttons (`>=44×44px` tap targets) AND a typeable numeric field (`inputMode="numeric"`, `>=16px` font size, auto-selecting on focus, allowing temporary empty input while typing)
- [x] **CAT-03**: Item quantity is capped cleanly at `min(100, services.max_qty ?? 100)` with no stock-tracking or "out of stock" badges
- [x] **CAT-04**: Selected cards (`qty > 0`) show a subtle active highlight and live per-card daily subtotal (`Rs X / day`)
- [x] **CAT-05**: User sees a sticky bottom bar (with `env(safe-area-inset-bottom)` clearance) displaying compact item/day summary, live `Estimated total`, `"Final price confirmed on call"` disclaimer, and primary action button disabled until at least one item has `qty > 0`
- [ ] **CAT-06**: Sticky bottom bar automatically tucks away when a mobile virtual keyboard is open over a numeric or phone input so inputs are never obscured

### Dates & Navigation

- [x] **DATE-01**: User can pick start and end dates anchored to India Standard Time (`Asia/Kolkata`) so past dates before today IST are always disabled
- [x] **DATE-02**: User cannot pick an end date earlier than the start date (`end >= start`), dates more than 1 year ahead, or rentals exceeding 30 inclusive days
- [x] **DATE-03**: User sees the inclusive rental day count (`end - start + 1`, where same-day = `1 day`) and the `Estimated total` (`sum(price_per_day × qty) × days`) update live
- [x] **DATE-04**: User can tap quick 1-tap date presets (`Today (1 day)`, `Tomorrow`, `3 Days`, `7 Days`) to fill start/end dates instantly while keeping date inputs editable
- [x] **DATE-05**: User can move back between steps via a visible `← Back` control or phone/browser Back button without losing selected items, quantities, dates, or phone number (preserved via History API + `sessionStorage`)

### Contact & Confirmation

- [ ] **CONT-01**: Contact step is isolated in its own modular component/interface (`ContactStep`) so SMS OTP verification can be plugged in post-v1 without rewriting the booking flow
- [ ] **CONT-02**: User sees a locked `+91` prefix and can type or paste an Indian mobile number (`+91`, `91`, `0`, spaces, or dashes stripped automatically) without premature mid-typing errors
- [ ] **CONT-03**: `"Call me"` button stays disabled until the normalized 10-digit number matches `^[6-9]\d{9}$`, and locks against double-taps while submitting
- [ ] **CONT-04**: Contact step integrates Cloudflare Turnstile in invisible/smart-challenge mode with automatic token reset on expiry (`300s`) or submission error, plus a clear retry prompt if blocked
- [ ] **CONT-05**: After successful submission, user sees a thank-you screen reading `"We will call you shortly"`, a full itemized order summary (items, quantities, dates, days, estimated total, phone), and a `"Start new inquiry"` reset button

### Security, Database & Server Validation

- [x] **SEC-01**: Supabase schema defines `services` and `leads` tables (`services` includes internal-only `owned_in_house` and `internal_cost_per_day` columns; `leads` stores `items` JSONB snapshot and `status` in `new | contacted | won | lost`)
- [x] **SEC-02**: Supabase enforces strict RLS + column-level permissions (`public_services` view / `GRANT SELECT` on public columns only) so `anon` callers can read only active services' public columns and have zero access to `owned_in_house`, `internal_cost_per_day`, or `leads`
- [ ] **SEC-03**: Server endpoint (`POST /api/leads`) checks a hidden honeypot field and silently drops filled submissions without calling email or saving a lead
- [ ] **SEC-04**: Server endpoint verifies the Cloudflare Turnstile token via `/siteverify` before creating a lead or incrementing rate-limit counters
- [ ] **SEC-05**: Server endpoint enforces atomic Postgres-backed rate limits: max 3 submissions per hour per IP and max 1 submission per 10 minutes per normalized 10-digit phone number
- [ ] **SEC-06**: Server endpoint validates all quantities (integers `>= 1` within `min(100, max_qty ?? 100)`), IST date bounds (`1..30` inclusive days, not in the past, `<= 1` year ahead), and phone format (`^[6-9]\d{9}$`), recomputing `days`, item snapshots, and `estimated_total` from authoritative database prices while ignoring any client-sent prices/totals
- [x] **SEC-07**: All API keys and secrets (`SUPABASE_SERVICE_ROLE_KEY`, `TURNSTILE_SECRET_KEY`, `RESEND_API_KEY`, owner email) reside strictly in environment variables and are never exposed to browser bundles or the git repository

### Lead Persistence & Email Notification

- [ ] **LEAD-01**: Server saves the validated lead row to Supabase `leads` BEFORE attempting to send the notification email so email failures never lose a customer lead
- [ ] **LEAD-02**: Server sends an owner notification email via Resend containing customer phone number (with `tel:` link), itemized quantities & rates, start/end dates, inclusive days, and estimated total
- [ ] **LEAD-03**: Email subject line includes the phone number and formatted estimated total, and starts with `LARGE ORDER` whenever any item quantity is `>= 10`
- [ ] **LEAD-04**: Failed Resend sends are logged cleanly and automatically retried once using an `idempotencyKey` (`lead-notify/<leadId>`) to prevent duplicate alerts, without failing the user's saved confirmation

### Mobile Polish & Production Launch

- [x] **LAUN-01**: Phase 1 seeds the 7 service types (cameras, HD setups, jimmy camera jib, drones, LCD TVs, photographers, videographers) with clean placeholder images for immediate real-phone testing
- [ ] **LAUN-02**: Service images use `next/image` optimization configured for Vercel Hobby limits (`webp`, `minimumCacheTTL: 86400`, explicit `sizes`, Supabase `remotePatterns`) with fixed aspect-ratio placeholders to prevent layout shift
- [ ] **LAUN-03**: Resend custom domain DNS (SPF/DKIM/DMARC), production Cloudflare Turnstile keys, custom domain on Vercel, and live 360px real-phone QA (Android & iOS) pass before launch

## v2 Requirements

Deferred to future release. Tracked but not in current roadmap.

### Verification & Alerts

- **OTP-01**: Plug-in SMS OTP verification inside `ContactStep` if invalid/prank leads require paid verification
- **NOTF-01**: Optional WhatsApp or Telegram instant lead alerts alongside email

### Catalog Growth

- **CATV2-01**: Service category tabs or search if catalog expands past 15–20 items

## Out of Scope

Explicitly excluded. Documented to prevent scope creep.

| Feature | Reason |
|---------|--------|
| Online payments / checkout / deposits | Owner negotiates, customizes, and closes deals by phone |
| OTP or SMS verification in v1 | Costs money per SMS; deferred behind modular `ContactStep` |
| User accounts or login | Adds friction to quick mobile quote requests |
| Inventory / stock tracking or availability checks | Capacity is unlimited via outsourcing network |
| Admin dashboard | Owner edits `services` and updates `leads.status` directly in Supabase dashboard |
| Telegram or WhatsApp notifications in v1 | Resend email is sufficient for v1 launch |
| Extra customer fields (Name, City, Notes) | Phone-only minimizes mobile friction |

## Traceability

Which phases cover which requirements. Updated during roadmap creation.

| Requirement | Phase | Status |
|-------------|-------|--------|
| CAT-01 | Phase 1 | Complete |
| CAT-02 | Phase 1 | Complete |
| CAT-03 | Phase 1 | Complete |
| CAT-04 | Phase 1 | Complete |
| CAT-05 | Phase 1 | Complete |
| CAT-06 | Phase 5 | Pending |
| DATE-01 | Phase 2 | Complete |
| DATE-02 | Phase 2 | Complete |
| DATE-03 | Phase 2 | Complete |
| DATE-04 | Phase 2 | Complete |
| DATE-05 | Phase 2 | Complete |
| CONT-01 | Phase 3 | Pending |
| CONT-02 | Phase 3 | Pending |
| CONT-03 | Phase 3 | Pending |
| CONT-04 | Phase 3 | Pending |
| CONT-05 | Phase 5 | Pending |
| SEC-01 | Phase 1 | Complete |
| SEC-02 | Phase 1 | Complete |
| SEC-03 | Phase 4 | Pending |
| SEC-04 | Phase 4 | Pending |
| SEC-05 | Phase 4 | Pending |
| SEC-06 | Phase 4 | Pending |
| SEC-07 | Phase 1 | Complete |
| LEAD-01 | Phase 4 | Pending |
| LEAD-02 | Phase 4 | Pending |
| LEAD-03 | Phase 4 | Pending |
| LEAD-04 | Phase 4 | Pending |
| LAUN-01 | Phase 1 | Complete |
| LAUN-02 | Phase 5 | Pending |
| LAUN-03 | Phase 5 | Pending |

**Coverage:**
- v1 requirements: 30 total
- Mapped to phases: 30
- Unmapped: 0

---
*Requirements defined: 2026-12-11*
*Last updated: 2026-12-11 after roadmap creation*
