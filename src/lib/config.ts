export const DEFAULT_BRAND_NAME = 'StudioGear Rentals';

export function getBrandName(): string {
  return process.env.NEXT_PUBLIC_BRAND_NAME?.trim() || DEFAULT_BRAND_NAME;
}
