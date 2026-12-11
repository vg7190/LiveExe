# Phase 1: Project Setup, Database Privacy & 360px Catalog - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md — this log preserves the alternatives considered.

**Date:** 2026-12-11
**Phase:** 01-Project Setup, Database Privacy & 360px Catalog
**Areas discussed:** Catalog card layout & visual style

---

## Catalog card layout & visual style

### Question 1: 360px grid arrangement
| Option | Description | Selected |
|--------|-------------|----------|
| 2-column tile grid (Recommended for fast browsing) | 7 items fit in 4 rows with compact stacked +/- and number input below each price | ✓ |
| 1-column full-width cards | Larger product photo + side-by-side +/- stepper on one wide row | |
| You decide | Pick the cleanest layout for 360px phones | |

**User's choice:** 2-column tile grid (Recommended for fast browsing)
**Notes:** Fits all 7 items quickly on a 360px phone screen with stacked controls under price.

### Question 2: Visual theme
| Option | Description | Selected |
|--------|-------------|----------|
| Clean light theme (Recommended) | Bright white cards on soft gray background, easy to read outdoors in sunlight on shoots | |
| Dark studio theme | Charcoal/black background with bold accent buttons, cinema-gear aesthetic | |
| You decide | Choose whichever has better contrast and readability on mobile | ✓ |

**User's choice:** You decide — Choose whichever has better contrast and readability on mobile
**Notes:** Delegated to Agent's Discretion (clean high-contrast light theme selected for outdoor shoot readability).

### Question 3: Image aspect ratio
| Option | Description | Selected |
|--------|-------------|----------|
| 4:3 landscape card image (Recommended) | Fits cameras, jibs, drones, and TVs naturally while keeping cards compact on mobile | ✓ |
| 1:1 square image | Taller cards, uniform square thumbnails | |
| You decide | Match the best mobile card proportion | |

**User's choice:** 4:3 landscape card image (Recommended)
**Notes:** Keeps 2-column cards compact and natural for equipment and crew photos.

### Question 4: Handling the 7th item in a 2-column grid
| Option | Description | Selected |
|--------|-------------|----------|
| Keep all tiles uniform half-width (Recommended) | Every card has the exact same size even if the last row has 1 item or you add/remove items later in Supabase | ✓ |
| Span the last odd item full-width | Fills the bottom row cleanly when there are 7 items | |
| You decide | Choose whichever looks cleanest on mobile | |

**User's choice:** Keep all tiles uniform half-width (Recommended)
**Notes:** Ensures predictable card sizing when services are toggled active/inactive in Supabase.

---

## the agent's Discretion

- Visual theme (high-contrast clean light theme for mobile outdoor legibility)
- Top header layout, empty/error fallback state, initial seeded order & ballpark Indian daily rates, and Phase 1 sticky-bar `"Next"` preview wording (areas not selected for discussion)

## Deferred Ideas

None — discussion stayed within phase scope.
