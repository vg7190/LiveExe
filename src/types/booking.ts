export interface PublicService {
  id: string;
  name: string;
  image_url: string;
  price_per_day: number;
  max_qty: number | null;
  sort_order: number;
}

export type CatalogQuantities = Record<string, number>;

export interface CatalogEstimate {
  selectedItemCount: number;
  totalUnits: number;
  dailyTotal: number;
}
