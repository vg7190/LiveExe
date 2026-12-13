import { describe, expect, it } from 'vitest';
import {
  GLOBAL_MAX_QTY,
  clampQuantity,
  computeCatalogEstimate,
  computeMultiDayTotal,
  getServiceCap,
} from '@/lib/pricing';
import type { PublicService } from '@/types/booking';

const sampleServices: PublicService[] = [
  {
    id: 'svc-cam',
    name: 'Cameras',
    image_url: '/images/services/cameras.svg',
    price_per_day: 2500,
    max_qty: 20,
    sort_order: 1,
  },
  {
    id: 'svc-jib',
    name: 'Jimmy Camera Jib',
    image_url: '/images/services/jimmy-jib.svg',
    price_per_day: 8500,
    max_qty: 5,
    sort_order: 2,
  },
  {
    id: 'svc-lcd',
    name: 'LCD TVs',
    image_url: '/images/services/lcd-tvs.svg',
    price_per_day: 1500,
    max_qty: null,
    sort_order: 3,
  },
];

describe('getServiceCap', () => {
  it('defaults to GLOBAL_MAX_QTY (100) for null, undefined, zero, or invalid max_qty', () => {
    expect(GLOBAL_MAX_QTY).toBe(100);
    expect(getServiceCap(null)).toBe(100);
    expect(getServiceCap(undefined)).toBe(100);
    expect(getServiceCap(0)).toBe(100);
    expect(getServiceCap(-5)).toBe(100);
    expect(getServiceCap(Number.NaN)).toBe(100);
  });

  it('caps max_qty values above 100 at 100', () => {
    expect(getServiceCap(250)).toBe(100);
  });

  it('uses positive max_qty below 100 as floored integer', () => {
    expect(getServiceCap(5)).toBe(5);
    expect(getServiceCap(5.8)).toBe(5);
  });
});

describe('clampQuantity', () => {
  it('coerces negative and non-finite inputs to 0', () => {
    expect(clampQuantity(-3, 10)).toBe(0);
    expect(clampQuantity(Number.NaN, 10)).toBe(0);
    expect(clampQuantity(Number.POSITIVE_INFINITY, 10)).toBe(0);
  });

  it('accepts boundary values 0, 1, and cap', () => {
    expect(clampQuantity(0, 10)).toBe(0);
    expect(clampQuantity(1, 10)).toBe(1);
    expect(clampQuantity(100, null)).toBe(100);
  });

  it('clamps above service max_qty and global cap 100', () => {
    expect(clampQuantity(12, 10)).toBe(10);
    expect(clampQuantity(150, null)).toBe(100);
  });

  it('floors fractional positive quantities', () => {
    expect(clampQuantity(3.9, 10)).toBe(3);
  });
});

describe('computeCatalogEstimate', () => {
  it('returns zeroes when no items are selected', () => {
    expect(computeCatalogEstimate(sampleServices, {})).toEqual({
      selectedItemCount: 0,
      totalUnits: 0,
      dailyTotal: 0,
    });
  });

  it('computes selectedItemCount, totalUnits, and dailyTotal with clamped quantities', () => {
    const estimate = computeCatalogEstimate(sampleServices, {
      'svc-cam': 2,
      'svc-jib': 99, // clamped to 5
      'svc-lcd': 150, // clamped to 100
      'unknown-id': 10, // ignored
    });

    expect(estimate).toEqual({
      selectedItemCount: 3,
      totalUnits: 2 + 5 + 100,
      dailyTotal: 2 * 2500 + 5 * 8500 + 100 * 1500,
    });
  });

  it('ignores zero and negative quantities in selectedItemCount', () => {
    const estimate = computeCatalogEstimate(sampleServices, {
      'svc-cam': 0,
      'svc-jib': -2,
      'svc-lcd': 3,
    });

    expect(estimate).toEqual({
      selectedItemCount: 1,
      totalUnits: 3,
      dailyTotal: 4500,
    });
  });
});

describe('computeMultiDayTotal', () => {
  it('computes exact integer rupee totals for 1, 3, and 30 inclusive days', () => {
    expect(computeMultiDayTotal(2500, 1)).toBe(2500);
    expect(computeMultiDayTotal(7500, 3)).toBe(22500);
    expect(computeMultiDayTotal(10000, 30)).toBe(300000);
  });

  it('clamps zero, negative, and non-finite inputs cleanly to 0', () => {
    expect(computeMultiDayTotal(2500, 0)).toBe(0);
    expect(computeMultiDayTotal(0, 3)).toBe(0);
    expect(computeMultiDayTotal(-2500, 3)).toBe(0);
    expect(computeMultiDayTotal(2500, -2)).toBe(0);
    expect(computeMultiDayTotal(Number.NaN, 3)).toBe(0);
    expect(computeMultiDayTotal(2500, Number.NaN)).toBe(0);
    expect(computeMultiDayTotal(Number.POSITIVE_INFINITY, 3)).toBe(0);
    expect(computeMultiDayTotal(2500, Number.POSITIVE_INFINITY)).toBe(0);
  });

  it('floors fractional days and rounds daily total consistently', () => {
    expect(computeMultiDayTotal(2500, 3.8)).toBe(7500);
    expect(computeMultiDayTotal(2500.6, 2)).toBe(5002);
    expect(computeMultiDayTotal(2500, 0.9)).toBe(0);
  });
});
