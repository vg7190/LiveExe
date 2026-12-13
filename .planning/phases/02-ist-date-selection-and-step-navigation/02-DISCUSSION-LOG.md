# Phase 2: IST Date Selection & Step Navigation - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md — this log preserves the alternatives considered.

**Date:** 2026-12-13
**Phase:** 02-IST Date Selection & Step Navigation
**Areas discussed:** Date picker layout on 360px

---

## Date picker layout on 360px

### Question 1: Mobile date input mechanism
| Option | Description | Selected |
|--------|-------------|----------|
| Native mobile date inputs + 1-tap presets (Recommended) | Uses the phone's built-in calendar picker, fastest and cleanest at 360px | ✓ |
| Custom inline calendar grid | Always-visible range calendar inside the page instead of native OS pickers | |
| You decide | Choose whichever works more reliably across Android and iOS at 360px | |

**User's choice:** Native mobile date inputs + 1-tap presets (Recommended)
**Notes:** Native iOS/Android date pickers paired with 1-tap presets keep mobile UX fast and light.

### Question 2: Start & End input arrangement at 360px
| Option | Description | Selected |
|--------|-------------|----------|
| Stacked full-width fields (Recommended) | Start Date above End Date; prevents date text clipping and gives large 44px+ tap targets at 360px | ✓ |
| Side-by-side 2-column fields | Start Date on the left and End Date on the right on one row | |
| You decide | Pick whichever avoids text clipping on 360px phones | |

**User's choice:** Stacked full-width fields (Recommended)
**Notes:** Avoids date truncation on 360px screens and keeps tap targets comfortable.

### Question 3: Quick presets arrangement
| Option | Description | Selected |
|--------|-------------|----------|
| 2×2 grid of tap buttons (Recommended) | All 4 quick presets visible at once with 44px height and zero horizontal scrolling | ✓ |
| Horizontal scrollable pill row | Single compact row of preset chips above the date fields | |
| You decide | Choose whichever fits 360px phones cleanest | |

**User's choice:** 2×2 grid of tap buttons (Recommended)
**Notes:** All 4 presets (`Today (1 day)`, `Tomorrow`, `3 Days`, `7 Days`) stay visible without scrolling.

### Question 4: Inclusive day count & breakdown card
| Option | Description | Selected |
|--------|-------------|----------|
| Clear duration & breakdown card (Recommended) | Shows e.g. '13 Dec – 15 Dec · 3 days (inclusive)' and 'Daily total × 3 days' right below the inputs | ✓ |
| Minimal single-line badge | Shows '3 days (inclusive)' only and leaves total math in the sticky bottom bar | |
| You decide | Choose whichever makes inclusive day pricing clearest on mobile | |

**User's choice:** Clear duration & breakdown card (Recommended)
**Notes:** Makes inclusive calendar-day pricing immediately transparent before reading the sticky bar.

---

## the agent's Discretion

- Pre-selecting `Today (1 day)` on first entry to Step 2 and anchoring `Today (1 day)` / `3 Days` / `7 Days` to `todayIST` (`Tomorrow` = `todayIST + 1 day` for 1 day)
- Compact selected-items recap with quick return to Step 1 and inline Phase 2 preview banner (`"Contact step activates in Phase 3"`) when tapping Continue before Phase 3 is built

## Deferred Ideas

None — discussion stayed within phase scope.
