import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { DateStep } from '@/components/booking/DateStep';
import { validateDateRange } from '@/lib/dates';
import type { DateValidationErrorCode } from '@/types/booking';

afterEach(cleanup);

const TODAY_IST = '2026-12-13';
const MAX_DATE_IST = '2027-12-13';

describe('DateStep', () => {
  it('renders equipment recap with singular/plural counts, min-w-0, and min-h-11 Change button', () => {
    const onBack = vi.fn();
    const { rerender } = render(
      <DateStep
        estimate={{ selectedItemCount: 1, totalUnits: 1, dailyTotal: 2500 }}
        startDate={TODAY_IST}
        endDate={TODAY_IST}
        todayIst={TODAY_IST}
        maxDateIst={MAX_DATE_IST}
        validation={validateDateRange(TODAY_IST, TODAY_IST, TODAY_IST)}
        onPresetSelect={vi.fn()}
        onStartDateChange={vi.fn()}
        onEndDateChange={vi.fn()}
        onBack={onBack}
      />,
    );

    const summary = screen.getByText('1 item · 1 unit');
    expect(summary).toBeInTheDocument();
    expect(summary.parentElement?.className).toContain('min-w-0');
    expect(screen.getByText('Rs 2,500 / day')).toBeInTheDocument();

    const changeBtn = screen.getByRole('button', { name: 'Change' });
    expect(changeBtn.className).toContain('min-h-11');
    expect(changeBtn.className).toContain('shrink-0');
    fireEvent.click(changeBtn);
    expect(onBack).toHaveBeenCalledTimes(1);

    rerender(
      <DateStep
        estimate={{ selectedItemCount: 2, totalUnits: 5, dailyTotal: 15000 }}
        startDate={TODAY_IST}
        endDate={TODAY_IST}
        todayIst={TODAY_IST}
        maxDateIst={MAX_DATE_IST}
        validation={validateDateRange(TODAY_IST, TODAY_IST, TODAY_IST)}
        onPresetSelect={vi.fn()}
        onStartDateChange={vi.fn()}
        onEndDateChange={vi.fn()}
        onBack={onBack}
      />,
    );

    expect(screen.getByText('2 items · 5 units')).toBeInTheDocument();
    expect(screen.getByText('Rs 15,000 / day')).toBeInTheDocument();
  });

  it('renders 2x2 quick preset grid with min-h-11 targets, aria-pressed state, and onPresetSelect callbacks', () => {
    const onPresetSelect = vi.fn();
    const { rerender } = render(
      <DateStep
        estimate={{ selectedItemCount: 2, totalUnits: 2, dailyTotal: 7500 }}
        startDate={TODAY_IST}
        endDate="2026-12-15"
        todayIst={TODAY_IST}
        maxDateIst={MAX_DATE_IST}
        validation={validateDateRange(TODAY_IST, '2026-12-15', TODAY_IST)}
        onPresetSelect={onPresetSelect}
        onStartDateChange={vi.fn()}
        onEndDateChange={vi.fn()}
        onBack={vi.fn()}
      />,
    );

    const grid = screen.getByRole('group', {
      name: 'Quick rental date presets',
    });
    expect(grid.className).toContain('grid-cols-2');
    expect(grid.className).toContain('gap-2');

    const todayBtn = screen.getByRole('button', { name: 'Today (1 day)' });
    const tomorrowBtn = screen.getByRole('button', { name: 'Tomorrow' });
    const threeDaysBtn = screen.getByRole('button', { name: '3 Days' });
    const sevenDaysBtn = screen.getByRole('button', { name: '7 Days' });

    for (const btn of [todayBtn, tomorrowBtn, threeDaysBtn, sevenDaysBtn]) {
      expect(btn.className).toContain('min-h-11');
    }

    expect(todayBtn).toHaveAttribute('aria-pressed', 'false');
    expect(tomorrowBtn).toHaveAttribute('aria-pressed', 'false');
    expect(threeDaysBtn).toHaveAttribute('aria-pressed', 'true');
    expect(sevenDaysBtn).toHaveAttribute('aria-pressed', 'false');

    fireEvent.click(todayBtn);
    fireEvent.click(tomorrowBtn);
    fireEvent.click(sevenDaysBtn);
    expect(onPresetSelect).toHaveBeenNthCalledWith(1, 'today');
    expect(onPresetSelect).toHaveBeenNthCalledWith(2, 'tomorrow');
    expect(onPresetSelect).toHaveBeenNthCalledWith(3, '7days');

    // Custom range clears all preset highlights
    rerender(
      <DateStep
        estimate={{ selectedItemCount: 2, totalUnits: 2, dailyTotal: 7500 }}
        startDate={TODAY_IST}
        endDate="2026-12-16"
        todayIst={TODAY_IST}
        maxDateIst={MAX_DATE_IST}
        validation={validateDateRange(TODAY_IST, '2026-12-16', TODAY_IST)}
        onPresetSelect={onPresetSelect}
        onStartDateChange={vi.fn()}
        onEndDateChange={vi.fn()}
        onBack={vi.fn()}
      />,
    );

    for (const btn of [todayBtn, tomorrowBtn, threeDaysBtn, sevenDaysBtn]) {
      expect(btn).toHaveAttribute('aria-pressed', 'false');
    }
  });

  it('renders stacked native date inputs with 360px overflow/anti-zoom classes and min/max bounds', () => {
    const onStartDateChange = vi.fn();
    const onEndDateChange = vi.fn();

    render(
      <DateStep
        estimate={{ selectedItemCount: 1, totalUnits: 1, dailyTotal: 2500 }}
        startDate="2026-12-15"
        endDate="2026-12-17"
        todayIst={TODAY_IST}
        maxDateIst={MAX_DATE_IST}
        validation={validateDateRange('2026-12-15', '2026-12-17', TODAY_IST)}
        onPresetSelect={vi.fn()}
        onStartDateChange={onStartDateChange}
        onEndDateChange={onEndDateChange}
        onBack={vi.fn()}
      />,
    );

    const startInput = screen.getByLabelText('Start Date') as HTMLInputElement;
    const endInput = screen.getByLabelText('End Date') as HTMLInputElement;

    for (const input of [startInput, endInput]) {
      expect(input).toHaveAttribute('type', 'date');
      expect(input.className).toContain('min-h-11');
      expect(input.className).toContain('text-base');
      expect(input.className).toContain('min-w-0');
      expect(input.className).toContain('w-full');
      expect(input.className).toContain('max-w-full');
      expect(input.className).toContain('box-border');
      expect(input.className).toContain('appearance-none');
    }

    expect(startInput).toHaveAttribute('min', TODAY_IST);
    expect(startInput).toHaveAttribute('max', MAX_DATE_IST);
    expect(endInput).toHaveAttribute('min', '2026-12-15');
    expect(endInput).toHaveAttribute('max', MAX_DATE_IST);

    fireEvent.change(startInput, { target: { value: '2026-12-16' } });
    fireEvent.change(endInput, { target: { value: '2026-12-18' } });
    expect(onStartDateChange).toHaveBeenCalledWith('2026-12-16');
    expect(onEndDateChange).toHaveBeenCalledWith('2026-12-18');
  });

  it('renders formatted breakdown card with tabular-nums and flex-wrap for 1-day and multi-day ranges', () => {
    const { rerender } = render(
      <DateStep
        estimate={{ selectedItemCount: 2, totalUnits: 2, dailyTotal: 7500 }}
        startDate={TODAY_IST}
        endDate="2026-12-15"
        todayIst={TODAY_IST}
        maxDateIst={MAX_DATE_IST}
        validation={validateDateRange(TODAY_IST, '2026-12-15', TODAY_IST)}
        onPresetSelect={vi.fn()}
        onStartDateChange={vi.fn()}
        onEndDateChange={vi.fn()}
        onBack={vi.fn()}
      />,
    );

    expect(
      screen.getByText('13 Dec – 15 Dec · 3 days (inclusive)'),
    ).toBeInTheDocument();
    const formula = screen.getByText('Rs 7,500 / day × 3 days');
    expect(formula.className).toContain('tabular-nums');
    expect(formula.parentElement?.className).toContain('flex-wrap');
    const total = screen.getByText('= Rs 22,500');
    expect(total.className).toContain('tabular-nums');

    rerender(
      <DateStep
        estimate={{ selectedItemCount: 1, totalUnits: 1, dailyTotal: 2500 }}
        startDate={TODAY_IST}
        endDate={TODAY_IST}
        todayIst={TODAY_IST}
        maxDateIst={MAX_DATE_IST}
        validation={validateDateRange(TODAY_IST, TODAY_IST, TODAY_IST)}
        onPresetSelect={vi.fn()}
        onStartDateChange={vi.fn()}
        onEndDateChange={vi.fn()}
        onBack={vi.fn()}
      />,
    );

    expect(screen.getByText('13 Dec · 1 day (inclusive)')).toBeInTheDocument();
    expect(screen.getByText('Rs 2,500 / day × 1 day')).toBeInTheDocument();
    expect(screen.getByText('= Rs 2,500')).toBeInTheDocument();
  });

  it('renders neutral role="status" card when dates are cleared without aria-invalid', () => {
    render(
      <DateStep
        estimate={{ selectedItemCount: 1, totalUnits: 1, dailyTotal: 2500 }}
        startDate={TODAY_IST}
        endDate=""
        todayIst={TODAY_IST}
        maxDateIst={MAX_DATE_IST}
        validation={validateDateRange(TODAY_IST, '', TODAY_IST)}
        onPresetSelect={vi.fn()}
        onStartDateChange={vi.fn()}
        onEndDateChange={vi.fn()}
        onBack={vi.fn()}
      />,
    );

    const status = screen.getByRole('status');
    expect(status).toHaveTextContent(
      'Select both start and end dates to continue.',
    );
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(screen.getByLabelText('Start Date')).not.toHaveAttribute(
      'aria-invalid',
    );
    expect(screen.getByLabelText('End Date')).not.toHaveAttribute(
      'aria-invalid',
    );
  });

  it.each<{
    name: string;
    startDate: string;
    endDate: string;
    expectedCode: DateValidationErrorCode;
    expectedMessage: string;
    expectStartInvalid: boolean;
    expectEndInvalid: boolean;
  }>([
    {
      name: 'START_IN_PAST',
      startDate: '2026-12-12',
      endDate: '2026-12-13',
      expectedCode: 'START_IN_PAST',
      expectedMessage:
        'Start date cannot be in the past (IST). Choose today or a later date.',
      expectStartInvalid: true,
      expectEndInvalid: false,
    },
    {
      name: 'OUTSIDE_ONE_YEAR',
      startDate: '2026-12-13',
      endDate: '2027-12-14',
      expectedCode: 'OUTSIDE_ONE_YEAR',
      expectedMessage:
        'Rental dates can be booked up to 1 year ahead. Pick an earlier date.',
      expectStartInvalid: false,
      expectEndInvalid: true,
    },
    {
      name: 'END_BEFORE_START',
      startDate: '2026-12-20',
      endDate: '2026-12-18',
      expectedCode: 'END_BEFORE_START',
      expectedMessage:
        'End date cannot be earlier than start date. Select an end date on or after start.',
      expectStartInvalid: false,
      expectEndInvalid: true,
    },
    {
      name: 'EXCEEDS_MAX_DAYS',
      startDate: '2026-12-13',
      endDate: '2027-01-12',
      expectedCode: 'EXCEEDS_MAX_DAYS',
      expectedMessage:
        'Maximum rental duration is 30 days. Shorten the range or call us for longer shoots.',
      expectStartInvalid: false,
      expectEndInvalid: true,
    },
    {
      name: 'INVALID_FORMAT',
      startDate: '2026-02-30',
      endDate: '2026-12-15',
      expectedCode: 'INVALID_FORMAT',
      expectedMessage: 'Please enter valid rental dates in YYYY-MM-DD format.',
      expectStartInvalid: true,
      expectEndInvalid: false,
    },
  ])(
    'renders role="alert" and aria-invalid for $name',
    ({
      startDate,
      endDate,
      expectedCode,
      expectedMessage,
      expectStartInvalid,
      expectEndInvalid,
    }) => {
      const validation = validateDateRange(startDate, endDate, TODAY_IST);
      expect(validation.valid).toBe(false);
      if (!validation.valid) {
        expect(validation.code).toBe(expectedCode);
      }

      render(
        <DateStep
          estimate={{ selectedItemCount: 1, totalUnits: 1, dailyTotal: 2500 }}
          startDate={startDate}
          endDate={endDate}
          todayIst={TODAY_IST}
          maxDateIst={MAX_DATE_IST}
          validation={validation}
          onPresetSelect={vi.fn()}
          onStartDateChange={vi.fn()}
          onEndDateChange={vi.fn()}
          onBack={vi.fn()}
        />,
      );

      const alert = screen.getByRole('alert');
      expect(alert).toHaveTextContent(expectedMessage);

      const startInput = screen.getByLabelText('Start Date');
      const endInput = screen.getByLabelText('End Date');
      if (expectStartInvalid) {
        expect(startInput).toHaveAttribute('aria-invalid', 'true');
      } else {
        expect(startInput).not.toHaveAttribute('aria-invalid');
      }
      if (expectEndInvalid) {
        expect(endInput).toHaveAttribute('aria-invalid', 'true');
      } else {
        expect(endInput).not.toHaveAttribute('aria-invalid');
      }
    },
  );
});
