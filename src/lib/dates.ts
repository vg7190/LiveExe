import type {
  DatePresetId,
  DateRangeSelection,
  DateValidationErrorCode,
  DateValidationResult,
} from '@/types/booking';

export type {
  DatePresetId,
  DateRangeSelection,
  DateValidationErrorCode,
  DateValidationResult,
};

const MS_PER_DAY = 86_400_000;
const YMD_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

export const IST_TIMEZONE = 'Asia/Kolkata';
export const MAX_ADVANCE_DAYS = 365;
export const MAX_RENTAL_DAYS = 30;

const DATE_ERROR_MESSAGES: Record<DateValidationErrorCode, string> = {
  MISSING_DATES: 'Select both start and end dates to continue.',
  INVALID_FORMAT: 'Please enter valid rental dates in YYYY-MM-DD format.',
  START_IN_PAST:
    'Start date cannot be in the past (IST). Choose today or a later date.',
  OUTSIDE_ONE_YEAR:
    'Rental dates can be booked up to 1 year ahead. Pick an earlier date.',
  END_BEFORE_START:
    'End date cannot be earlier than start date. Select an end date on or after start.',
  EXCEEDS_MAX_DAYS:
    'Maximum rental duration is 30 days. Shorten the range or call us for longer shoots.',
};

const istYmdFormatter = new Intl.DateTimeFormat('en-CA', {
  timeZone: IST_TIMEZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

const utcShortLabelFormatter = new Intl.DateTimeFormat('en-IN', {
  timeZone: 'UTC',
  day: 'numeric',
  month: 'short',
});

const utcYearLabelFormatter = new Intl.DateTimeFormat('en-IN', {
  timeZone: 'UTC',
  day: 'numeric',
  month: 'short',
  year: 'numeric',
});

function invalidDateResult(code: DateValidationErrorCode): DateValidationResult {
  return {
    valid: false,
    code,
    message: DATE_ERROR_MESSAGES[code],
  };
}

/** Derive the current calendar date (`YYYY-MM-DD`) strictly in `Asia/Kolkata` (IST). */
export function getTodayIst(now: Date = new Date()): string {
  return istYmdFormatter.format(now);
}

/**
 * Strictly parse a `YYYY-MM-DD` calendar string into UTC midnight milliseconds,
 * returning `null` for malformed strings or calendar rollovers (e.g. `2026-02-30`).
 */
export function parseYmdToUtcMs(ymd: string): number | null {
  if (typeof ymd !== 'string') {
    return null;
  }

  const match = YMD_PATTERN.exec(ymd);
  if (!match) {
    return null;
  }

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const utcMs = Date.UTC(year, month - 1, day);
  const check = new Date(utcMs);

  if (
    check.getUTCFullYear() !== year ||
    check.getUTCMonth() !== month - 1 ||
    check.getUTCDate() !== day
  ) {
    return null;
  }

  return utcMs;
}

/** Shift a valid `YYYY-MM-DD` calendar date by an integer day offset without DST drift. */
export function addDaysIst(ymd: string, days: number): string {
  const baseMs = parseYmdToUtcMs(ymd);
  if (baseMs === null || !Number.isFinite(days)) {
    throw new RangeError(`Invalid YYYY-MM-DD or days offset: ${ymd}, ${days}`);
  }

  const shifted = new Date(baseMs + Math.trunc(days) * MS_PER_DAY);
  const year = shifted.getUTCFullYear();
  const month = String(shifted.getUTCMonth() + 1).padStart(2, '0');
  const day = String(shifted.getUTCDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/** Compute the maximum advance booking date (`todayIst + 365 days`). */
export function getMaxAdvanceDateIst(todayIst: string = getTodayIst()): string {
  return addDaysIst(todayIst, MAX_ADVANCE_DAYS);
}

/**
 * Compute inclusive calendar days between `startYmd` and `endYmd` (`same-day = 1`),
 * returning `null` if either date is invalid or `endYmd < startYmd`.
 */
export function getInclusiveDays(startYmd: string, endYmd: string): number | null {
  const startMs = parseYmdToUtcMs(startYmd);
  const endMs = parseYmdToUtcMs(endYmd);
  if (startMs === null || endMs === null || endMs < startMs) {
    return null;
  }
  return Math.round((endMs - startMs) / MS_PER_DAY) + 1;
}

/** Validate a rental date range against IST calendar bounds and 1..30 inclusive days. */
export function validateDateRange(
  startYmd: string,
  endYmd: string,
  todayIst: string = getTodayIst(),
): DateValidationResult {
  if (!startYmd || !endYmd) {
    return invalidDateResult('MISSING_DATES');
  }

  const startMs = parseYmdToUtcMs(startYmd);
  const endMs = parseYmdToUtcMs(endYmd);
  if (startMs === null || endMs === null) {
    return invalidDateResult('INVALID_FORMAT');
  }

  if (startYmd < todayIst) {
    return invalidDateResult('START_IN_PAST');
  }

  const maxDateIst = getMaxAdvanceDateIst(todayIst);
  if (startYmd > maxDateIst || endYmd > maxDateIst) {
    return invalidDateResult('OUTSIDE_ONE_YEAR');
  }

  if (endYmd < startYmd) {
    return invalidDateResult('END_BEFORE_START');
  }

  const days = Math.round((endMs - startMs) / MS_PER_DAY) + 1;
  if (days > MAX_RENTAL_DAYS) {
    return invalidDateResult('EXCEEDS_MAX_DAYS');
  }

  return { valid: true, startDate: startYmd, endDate: endYmd, days };
}

/** Build an inclusive `YYYY-MM-DD` start/end selection for a quick 1-tap preset. */
export function buildPresetRange(
  preset: DatePresetId,
  todayIst: string = getTodayIst(),
): DateRangeSelection {
  switch (preset) {
    case 'today':
      return { startDate: todayIst, endDate: todayIst };
    case 'tomorrow': {
      const tomorrow = addDaysIst(todayIst, 1);
      return { startDate: tomorrow, endDate: tomorrow };
    }
    case '3days':
      return { startDate: todayIst, endDate: addDaysIst(todayIst, 2) };
    case '7days':
      return { startDate: todayIst, endDate: addDaysIst(todayIst, 6) };
  }
}

/** Derive which quick preset matches `(startYmd, endYmd)` relative to `todayIst`, or `null`. */
export function getMatchingPresetId(
  startYmd: string,
  endYmd: string,
  todayIst: string = getTodayIst(),
): DatePresetId | null {
  const candidates: DatePresetId[] = ['today', 'tomorrow', '3days', '7days'];
  for (const id of candidates) {
    const range = buildPresetRange(id, todayIst);
    if (range.startDate === startYmd && range.endDate === endYmd) {
      return id;
    }
  }
  return null;
}

/** Format a valid inclusive date range label (`13 Dec – 15 Dec · 3 days (inclusive)`). */
export function formatDateRangeLabel(startYmd: string, endYmd: string): string {
  const startMs = parseYmdToUtcMs(startYmd);
  const endMs = parseYmdToUtcMs(endYmd);
  if (startMs === null || endMs === null || endMs < startMs) {
    return '';
  }

  const days = Math.round((endMs - startMs) / MS_PER_DAY) + 1;
  const dayUnit = days === 1 ? 'day' : 'days';
  const sameYear = startYmd.slice(0, 4) === endYmd.slice(0, 4);
  const formatter = sameYear ? utcShortLabelFormatter : utcYearLabelFormatter;

  if (startYmd === endYmd) {
    return `${formatter.format(new Date(startMs))} · 1 day (inclusive)`;
  }

  return `${formatter.format(new Date(startMs))} – ${formatter.format(new Date(endMs))} · ${days} ${dayUnit} (inclusive)`;
}
