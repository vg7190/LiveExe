import { describe, expect, it } from 'vitest';
import {
  IST_TIMEZONE,
  MAX_ADVANCE_DAYS,
  MAX_RENTAL_DAYS,
  addDaysIst,
  buildPresetRange,
  formatDateRangeLabel,
  getInclusiveDays,
  getMatchingPresetId,
  getMaxAdvanceDateIst,
  getTodayIst,
  parseYmdToUtcMs,
  validateDateRange,
} from '@/lib/dates';

describe('date domain constants and getTodayIst', () => {
  it('exposes canonical IST and booking limit constants', () => {
    expect(IST_TIMEZONE).toBe('Asia/Kolkata');
    expect(MAX_ADVANCE_DAYS).toBe(365);
    expect(MAX_RENTAL_DAYS).toBe(30);
  });

  it('derives YYYY-MM-DD strictly in Asia/Kolkata across UTC midnight split', () => {
    expect(getTodayIst(new Date('2026-12-13T18:29:59Z'))).toBe('2026-12-13');
    expect(getTodayIst(new Date('2026-12-13T18:30:00Z'))).toBe('2026-12-14');
    expect(getTodayIst(new Date('2026-12-13T23:59:59Z'))).toBe('2026-12-14');
  });
});

describe('parseYmdToUtcMs', () => {
  it('parses valid dates including leap days into UTC midnight ms', () => {
    expect(parseYmdToUtcMs('2024-02-29')).toBe(Date.UTC(2024, 1, 29));
    expect(parseYmdToUtcMs('2026-12-13')).toBe(Date.UTC(2026, 11, 13));
  });

  it('rejects impossible calendar dates and malformed formats as null', () => {
    expect(parseYmdToUtcMs('2026-02-30')).toBeNull();
    expect(parseYmdToUtcMs('2025-02-29')).toBeNull();
    expect(parseYmdToUtcMs('2026-04-31')).toBeNull();
    expect(parseYmdToUtcMs('2026-13-01')).toBeNull();
    expect(parseYmdToUtcMs('2026-00-10')).toBeNull();
    expect(parseYmdToUtcMs('2026-01-00')).toBeNull();
    expect(parseYmdToUtcMs('13-12-2026')).toBeNull();
    expect(parseYmdToUtcMs('2026/12/13')).toBeNull();
    expect(parseYmdToUtcMs('')).toBeNull();
  });
});

describe('addDaysIst and getMaxAdvanceDateIst', () => {
  it('shifts dates cleanly across month, year, and leap-year boundaries', () => {
    expect(addDaysIst('2026-12-30', 2)).toBe('2027-01-01');
    expect(addDaysIst('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDaysIst('2024-02-28', 1)).toBe('2024-02-29');
    expect(addDaysIst('2024-02-29', 365)).toBe('2025-02-28');
    expect(addDaysIst('2026-03-01', -1)).toBe('2026-02-28');
  });

  it('computes +365 max advance date', () => {
    expect(getMaxAdvanceDateIst('2026-12-13')).toBe('2027-12-13');
    expect(getMaxAdvanceDateIst('2024-02-29')).toBe('2025-02-28');
  });

  it('throws RangeError on invalid date or non-finite offset', () => {
    expect(() => addDaysIst('2026-02-30', 1)).toThrow(RangeError);
    expect(() => addDaysIst('2026-12-13', Number.NaN)).toThrow(RangeError);
  });
});

describe('getInclusiveDays', () => {
  it('counts inclusive calendar days across same-day, month, leap, and 30-day spans', () => {
    expect(getInclusiveDays('2026-12-13', '2026-12-13')).toBe(1);
    expect(getInclusiveDays('2026-12-13', '2026-12-15')).toBe(3);
    expect(getInclusiveDays('2024-02-28', '2024-03-01')).toBe(3);
    expect(getInclusiveDays('2026-12-30', '2027-01-02')).toBe(4);
    expect(getInclusiveDays('2026-12-13', '2027-01-11')).toBe(30);
  });

  it('returns null when end < start or either date is invalid', () => {
    expect(getInclusiveDays('2026-12-15', '2026-12-14')).toBeNull();
    expect(getInclusiveDays('2026-02-30', '2026-03-02')).toBeNull();
    expect(getInclusiveDays('', '2026-12-15')).toBeNull();
  });
});

describe('validateDateRange', () => {
  const todayIst = '2026-12-13';

  it('rejects empty dates with MISSING_DATES', () => {
    expect(validateDateRange('', '', todayIst)).toEqual({
      valid: false,
      code: 'MISSING_DATES',
      message: 'Select both start and end dates to continue.',
    });
    expect(validateDateRange('2026-12-13', '', todayIst)).toEqual({
      valid: false,
      code: 'MISSING_DATES',
      message: 'Select both start and end dates to continue.',
    });
    expect(validateDateRange('', '2026-12-13', todayIst)).toEqual({
      valid: false,
      code: 'MISSING_DATES',
      message: 'Select both start and end dates to continue.',
    });
  });

  it('rejects malformed and rolled-over dates with INVALID_FORMAT', () => {
    expect(validateDateRange('2026-02-30', '2026-03-02', todayIst)).toEqual({
      valid: false,
      code: 'INVALID_FORMAT',
      message: 'Please enter valid rental dates in YYYY-MM-DD format.',
    });
    expect(validateDateRange('13-12-2026', '15-12-2026', todayIst)).toEqual({
      valid: false,
      code: 'INVALID_FORMAT',
      message: 'Please enter valid rental dates in YYYY-MM-DD format.',
    });
  });

  it('rejects past IST start dates with START_IN_PAST', () => {
    expect(validateDateRange('2026-12-12', '2026-12-13', todayIst)).toEqual({
      valid: false,
      code: 'START_IN_PAST',
      message:
        'Start date cannot be in the past (IST). Choose today or a later date.',
    });
  });

  it('enforces +365 max advance boundary cleanly', () => {
    expect(validateDateRange('2027-12-13', '2027-12-13', todayIst)).toEqual({
      valid: true,
      startDate: '2027-12-13',
      endDate: '2027-12-13',
      days: 1,
    });
    expect(validateDateRange('2027-12-14', '2027-12-14', todayIst)).toEqual({
      valid: false,
      code: 'OUTSIDE_ONE_YEAR',
      message:
        'Rental dates can be booked up to 1 year ahead. Pick an earlier date.',
    });
    expect(validateDateRange('2027-12-13', '2027-12-14', todayIst)).toEqual({
      valid: false,
      code: 'OUTSIDE_ONE_YEAR',
      message:
        'Rental dates can be booked up to 1 year ahead. Pick an earlier date.',
    });
  });

  it('rejects end date earlier than start date with END_BEFORE_START', () => {
    expect(validateDateRange('2026-12-15', '2026-12-14', todayIst)).toEqual({
      valid: false,
      code: 'END_BEFORE_START',
      message:
        'End date cannot be earlier than start date. Select an end date on or after start.',
    });
  });

  it('enforces 30 inclusive days maximum boundary cleanly', () => {
    expect(validateDateRange('2026-12-13', '2027-01-11', todayIst)).toEqual({
      valid: true,
      startDate: '2026-12-13',
      endDate: '2027-01-11',
      days: 30,
    });
    expect(validateDateRange('2026-12-13', '2027-01-12', todayIst)).toEqual({
      valid: false,
      code: 'EXCEEDS_MAX_DAYS',
      message:
        'Maximum rental duration is 30 days. Shorten the range or call us for longer shoots.',
    });
  });

  it('is idempotent across repeated invocations', () => {
    const first = validateDateRange('2026-12-13', '2026-12-15', todayIst);
    const second = validateDateRange('2026-12-13', '2026-12-15', todayIst);
    expect(first).toEqual(second);
    expect(first).toEqual({
      valid: true,
      startDate: '2026-12-13',
      endDate: '2026-12-15',
      days: 3,
    });
  });
});

describe('buildPresetRange and getMatchingPresetId', () => {
  const todayIst = '2026-12-13';

  it('builds exact inclusive ranges for Today, Tomorrow, 3 Days, and 7 Days', () => {
    const today = buildPresetRange('today', todayIst);
    expect(today).toEqual({ startDate: '2026-12-13', endDate: '2026-12-13' });
    expect(getInclusiveDays(today.startDate, today.endDate)).toBe(1);

    const tomorrow = buildPresetRange('tomorrow', todayIst);
    expect(tomorrow).toEqual({
      startDate: '2026-12-14',
      endDate: '2026-12-14',
    });
    expect(getInclusiveDays(tomorrow.startDate, tomorrow.endDate)).toBe(1);

    const threeDays = buildPresetRange('3days', todayIst);
    expect(threeDays).toEqual({
      startDate: '2026-12-13',
      endDate: '2026-12-15',
    });
    expect(getInclusiveDays(threeDays.startDate, threeDays.endDate)).toBe(3);

    const sevenDays = buildPresetRange('7days', todayIst);
    expect(sevenDays).toEqual({
      startDate: '2026-12-13',
      endDate: '2026-12-19',
    });
    expect(getInclusiveDays(sevenDays.startDate, sevenDays.endDate)).toBe(7);
  });

  it('derives matching preset id or returns null for custom/partial ranges', () => {
    expect(getMatchingPresetId('2026-12-13', '2026-12-13', todayIst)).toBe(
      'today',
    );
    expect(getMatchingPresetId('2026-12-14', '2026-12-14', todayIst)).toBe(
      'tomorrow',
    );
    expect(getMatchingPresetId('2026-12-13', '2026-12-15', todayIst)).toBe(
      '3days',
    );
    expect(getMatchingPresetId('2026-12-13', '2026-12-19', todayIst)).toBe(
      '7days',
    );
    expect(
      getMatchingPresetId('2026-12-13', '2026-12-16', todayIst),
    ).toBeNull();
    expect(getMatchingPresetId('2026-12-13', '', todayIst)).toBeNull();
    expect(
      getMatchingPresetId('2026-12-14', '2026-12-16', todayIst),
    ).toBeNull();
  });
});

describe('formatDateRangeLabel', () => {
  it('formats same-day and multi-day inclusive labels clearly', () => {
    expect(formatDateRangeLabel('2026-12-13', '2026-12-13')).toBe(
      '13 Dec · 1 day (inclusive)',
    );
    expect(formatDateRangeLabel('2026-12-13', '2026-12-15')).toBe(
      '13 Dec – 15 Dec · 3 days (inclusive)',
    );
  });

  it('includes years when range spans across calendar years', () => {
    expect(formatDateRangeLabel('2026-12-30', '2027-01-02')).toBe(
      '30 Dec 2026 – 2 Jan 2027 · 4 days (inclusive)',
    );
  });

  it('returns empty string for invalid or inverted ranges', () => {
    expect(formatDateRangeLabel('2026-12-15', '2026-12-14')).toBe('');
    expect(formatDateRangeLabel('2026-02-30', '2026-03-01')).toBe('');
  });
});
