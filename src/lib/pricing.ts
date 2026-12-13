import type {
  CatalogEstimate,
  CatalogQuantities,
  PublicService,
} from '@/types/booking';

export const GLOBAL_MAX_QTY = 100;

/** Resolve the effective maximum quantity for a service: min(100, max_qty ?? 100). */
export function getServiceCap(maxQty: number | null | undefined): number {
  if (typeof maxQty !== 'number' || !Number.isFinite(maxQty) || maxQty < 1) {
    return GLOBAL_MAX_QTY;
  }
  return Math.min(GLOBAL_MAX_QTY, Math.floor(maxQty));
}

/** Clamp a raw quantity integer into [0, getServiceCap(maxQty)]. */
export function clampQuantity(
  rawQty: number,
  maxQty: number | null | undefined,
): number {
  if (!Number.isFinite(rawQty)) {
    return 0;
  }
  return Math.min(getServiceCap(maxQty), Math.max(0, Math.floor(rawQty)));
}

/** Sum selected item count, total units, and daily total from clamped quantities. */
export function computeCatalogEstimate(
  services: PublicService[],
  quantities: CatalogQuantities,
): CatalogEstimate {
  let selectedItemCount = 0;
  let totalUnits = 0;
  let dailyTotal = 0;

  for (const service of services) {
    const qty = clampQuantity(quantities[service.id] ?? 0, service.max_qty);
    if (qty > 0) {
      selectedItemCount += 1;
      totalUnits += qty;
      dailyTotal += service.price_per_day * qty;
    }
  }

  return { selectedItemCount, totalUnits, dailyTotal };
}

/** Compute estimated multi-day rental total (`dailyTotal * days`), clamping invalid inputs to 0. */
export function computeMultiDayTotal(dailyTotal: number, days: number): number {
  if (
    !Number.isFinite(dailyTotal) ||
    !Number.isFinite(days) ||
    dailyTotal <= 0 ||
    days <= 0
  ) {
    return 0;
  }

  return Math.round(dailyTotal) * Math.floor(days);
}
