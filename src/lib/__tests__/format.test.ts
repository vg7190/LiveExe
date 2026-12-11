import { describe, expect, it } from 'vitest';
import { formatDailyRate, formatInr } from '@/lib/format';

describe('formatInr', () => {
  it('formats zero as Rs 0', () => {
    expect(formatInr(0)).toBe('Rs 0');
  });

  it('formats thousands with Indian grouping', () => {
    expect(formatInr(1500)).toBe('Rs 1,500');
  });

  it('formats lakhs with Indian 2-2-3 grouping', () => {
    expect(formatInr(125000)).toBe('Rs 1,25,000');
  });

  it('guards negative and non-finite inputs to Rs 0', () => {
    expect(formatInr(-500)).toBe('Rs 0');
    expect(formatInr(Number.NaN)).toBe('Rs 0');
    expect(formatInr(Number.POSITIVE_INFINITY)).toBe('Rs 0');
  });

  it('rounds fractional rupee values cleanly', () => {
    expect(formatInr(1499.6)).toBe('Rs 1,500');
  });
});

describe('formatDailyRate', () => {
  it('formats zero daily rate', () => {
    expect(formatDailyRate(0)).toBe('Rs 0 / day');
  });

  it('formats daily rate with Indian comma grouping', () => {
    expect(formatDailyRate(1500)).toBe('Rs 1,500 / day');
    expect(formatDailyRate(125000)).toBe('Rs 1,25,000 / day');
  });
});
