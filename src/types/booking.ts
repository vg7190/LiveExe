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

export type BookingStep = 'catalog' | 'dates' | 'contact' | 'done';

export type DatePresetId = 'today' | 'tomorrow' | '3days' | '7days';

export type DateValidationErrorCode =
  | 'MISSING_DATES'
  | 'INVALID_FORMAT'
  | 'START_IN_PAST'
  | 'OUTSIDE_ONE_YEAR'
  | 'END_BEFORE_START'
  | 'EXCEEDS_MAX_DAYS';

export type DateValidationResult =
  | {
      valid: true;
      startDate: string;
      endDate: string;
      days: number;
    }
  | {
      valid: false;
      code: DateValidationErrorCode;
      message: string;
    };

export interface DateRangeSelection {
  startDate: string;
  endDate: string;
}

export interface BookingDraft {
  version: 1;
  step: 'catalog' | 'dates';
  quantities: CatalogQuantities;
  startDate: string;
  endDate: string;
  phone: string;
}
