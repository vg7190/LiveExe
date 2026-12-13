import { StrictMode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react';
import {
  BookingFunnel,
  DRAFT_STORAGE_KEY,
} from '@/components/booking/BookingFunnel';
import { addDaysIst, getTodayIst } from '@/lib/dates';
import type { PublicService } from '@/types/booking';

const seededServices: PublicService[] = [
  {
    id: '11111111-1111-4111-8111-111111111101',
    name: 'Cameras',
    image_url: '/images/services/cameras.svg',
    price_per_day: 2500,
    max_qty: 20,
    sort_order: 1,
  },
  {
    id: '11111111-1111-4111-8111-111111111102',
    name: 'HD Setups',
    image_url: '/images/services/hd-setups.svg',
    price_per_day: 6500,
    max_qty: 10,
    sort_order: 2,
  },
  {
    id: '11111111-1111-4111-8111-111111111103',
    name: 'Jimmy Camera Jib',
    image_url: '/images/services/jimmy-jib.svg',
    price_per_day: 8500,
    max_qty: 5,
    sort_order: 3,
  },
  {
    id: '11111111-1111-4111-8111-111111111104',
    name: 'Drones',
    image_url: '/images/services/drones.svg',
    price_per_day: 5000,
    max_qty: 10,
    sort_order: 4,
  },
  {
    id: '11111111-1111-4111-8111-111111111105',
    name: 'LCD TVs',
    image_url: '/images/services/lcd-tvs.svg',
    price_per_day: 1500,
    max_qty: 50,
    sort_order: 5,
  },
  {
    id: '11111111-1111-4111-8111-111111111106',
    name: 'Photographers',
    image_url: '/images/services/photographers.svg',
    price_per_day: 4000,
    max_qty: 15,
    sort_order: 6,
  },
  {
    id: '11111111-1111-4111-8111-111111111107',
    name: 'Videographers',
    image_url: '/images/services/videographers.svg',
    price_per_day: 4500,
    max_qty: 15,
    sort_order: 7,
  },
];

beforeEach(() => {
  window.sessionStorage.clear();
  window.history.replaceState(null, '');
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  window.sessionStorage.clear();
  window.history.replaceState(null, '');
});

describe('BookingFunnel Phase 2 integration', () => {
  it('transitions Step 1 -> Step 2 with Today (1 day) pre-selected, pushes history once, and preserves quantities/dates on Back and Change', async () => {
    const pushStateSpy = vi.spyOn(window.history, 'pushState');

    render(
      <BookingFunnel
        initialServices={seededServices}
        loadError={null}
        brandName="Apex Studio Rentals"
      />,
    );

    fireEvent.click(
      screen.getByRole('button', { name: 'Increase Cameras quantity' }),
    );
    fireEvent.click(
      screen.getByRole('button', { name: 'Increase Drones quantity' }),
    );
    fireEvent.click(screen.getByRole('button', { name: /Select Dates/i }));

    expect(pushStateSpy).toHaveBeenCalledTimes(1);
    expect(pushStateSpy).toHaveBeenCalledWith({ bookingStep: 'dates' }, '');
    expect(window.history.state).toEqual({ bookingStep: 'dates' });

    expect(
      screen.getByText('Step 2 of 3 · Select Dates'),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Today (1 day)' }),
    ).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByText(/1 day \(inclusive\)/)).toBeInTheDocument();
    expect(screen.getByText('2 items · 1 day')).toBeInTheDocument();
    expect(screen.getByText('Rs 7,500')).toBeInTheDocument();

    // Pick 3 Days preset -> Rs 22,500
    fireEvent.click(screen.getByRole('button', { name: '3 Days' }));
    expect(screen.getByText(/3 days \(inclusive\)/)).toBeInTheDocument();
    expect(screen.getByText('2 items · 3 days')).toBeInTheDocument();
    expect(screen.getByText('Rs 22,500')).toBeInTheDocument();

    // Tap header <- Back
    fireEvent.click(
      screen.getByRole('button', { name: 'Back to equipment selection' }),
    );
    await waitFor(() => {
      expect(
        screen.getByText('Step 1 of 3 · Select Equipment'),
      ).toBeInTheDocument();
    });
    expect(screen.getByText('2 items · 2 units')).toBeInTheDocument();

    // Return to Step 2 and verify 3 Days selection stayed intact
    fireEvent.click(screen.getByRole('button', { name: /Select Dates/i }));
    expect(screen.getByRole('button', { name: '3 Days' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(screen.getByText('Rs 22,500')).toBeInTheDocument();

    // Tap equipment recap "Change" button
    fireEvent.click(screen.getByRole('button', { name: 'Change' }));
    await waitFor(() => {
      expect(
        screen.getByText('Step 1 of 3 · Select Equipment'),
      ).toBeInTheDocument();
    });
    expect(screen.getByText('2 items · 2 units')).toBeInTheDocument();
  });

  it('guards against duplicate pushState entries when history state is already dates and falls back to replaceState on Back when no dates history entry exists', () => {
    const pushStateSpy = vi.spyOn(window.history, 'pushState');
    const replaceStateSpy = vi.spyOn(window.history, 'replaceState');

    const todayIst = getTodayIst();
    window.sessionStorage.setItem(
      DRAFT_STORAGE_KEY,
      JSON.stringify({
        version: 1,
        step: 'dates',
        quantities: { '11111111-1111-4111-8111-111111111101': 1 },
        startDate: todayIst,
        endDate: todayIst,
        phone: '',
      }),
    );

    // Reloaded on Step 2 without { bookingStep: 'dates' } in history.state
    render(
      <BookingFunnel
        initialServices={seededServices}
        loadError={null}
        brandName="Apex Studio Rentals"
      />,
    );

    expect(
      screen.getByText('Step 2 of 3 · Select Dates'),
    ).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole('button', { name: 'Back to equipment selection' }),
    );
    expect(replaceStateSpy).toHaveBeenCalledWith(
      { bookingStep: 'catalog' },
      '',
    );
    expect(
      screen.getByText('Step 1 of 3 · Select Equipment'),
    ).toBeInTheDocument();

    // If history.state already has bookingStep: 'dates', Select Dates must not push a duplicate
    window.history.replaceState({ bookingStep: 'dates' }, '');
    pushStateSpy.mockClear();
    fireEvent.click(screen.getByRole('button', { name: /Select Dates/i }));
    expect(pushStateSpy).not.toHaveBeenCalled();
  });

  it('handles window popstate navigation and blocks popstate entry to dates when totalUnits is 0', () => {
    render(
      <BookingFunnel
        initialServices={seededServices}
        loadError={null}
        brandName="Apex Studio Rentals"
      />,
    );

    // Zero items selected -> popstate to dates stays on catalog
    fireEvent(
      window,
      new PopStateEvent('popstate', { state: { bookingStep: 'dates' } }),
    );
    expect(
      screen.getByText('Step 1 of 3 · Select Equipment'),
    ).toBeInTheDocument();

    // Select an item, go to Step 2, then popstate back and forward
    fireEvent.click(
      screen.getByRole('button', { name: 'Increase Cameras quantity' }),
    );
    fireEvent.click(screen.getByRole('button', { name: /Select Dates/i }));
    fireEvent.click(screen.getByRole('button', { name: 'Tomorrow' }));

    fireEvent(
      window,
      new PopStateEvent('popstate', { state: { bookingStep: 'catalog' } }),
    );
    expect(
      screen.getByText('Step 1 of 3 · Select Equipment'),
    ).toBeInTheDocument();
    expect(screen.getByText('1 item · 1 unit')).toBeInTheDocument();

    fireEvent(
      window,
      new PopStateEvent('popstate', { state: { bookingStep: 'dates' } }),
    );
    expect(
      screen.getByText('Step 2 of 3 · Select Dates'),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Tomorrow' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
  });

  it('auto-syncs End Date when Start Date advances past End Date, disables CTA on cleared/invalid dates, and shows Phase 2 preview banner', () => {
    const todayIst = getTodayIst();
    const startPlus2 = addDaysIst(todayIst, 2);
    const startPlus40 = addDaysIst(todayIst, 40);

    render(
      <BookingFunnel
        initialServices={seededServices}
        loadError={null}
        brandName="Apex Studio Rentals"
      />,
    );

    fireEvent.click(
      screen.getByRole('button', { name: 'Increase Cameras quantity' }),
    );
    fireEvent.click(
      screen.getByRole('button', { name: 'Increase Drones quantity' }),
    );
    fireEvent.click(screen.getByRole('button', { name: /Select Dates/i }));

    const startInput = screen.getByLabelText('Start Date') as HTMLInputElement;
    const endInput = screen.getByLabelText('End Date') as HTMLInputElement;

    // Advance Start Date past Today -> End Date auto-syncs to Start Date (1 day)
    fireEvent.change(startInput, { target: { value: startPlus2 } });
    expect(endInput.value).toBe(startPlus2);
    expect(screen.getByText(/1 day \(inclusive\)/)).toBeInTheDocument();

    // Clear End Date -> StickyBottomBar disables CTA and shows Select valid dates + —
    fireEvent.change(endInput, { target: { value: '' } });
    expect(screen.getByRole('status')).toHaveTextContent(
      'Select both start and end dates to continue.',
    );
    expect(screen.getByText('Select valid dates')).toBeInTheDocument();
    expect(screen.getByText('—')).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /Continue to Contact/i }),
    ).toBeDisabled();

    // Range > 30 days -> role="alert" and CTA stays disabled
    fireEvent.change(endInput, { target: { value: startPlus40 } });
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Maximum rental duration is 30 days. Shorten the range or call us for longer shoots.',
    );
    expect(
      screen.getByRole('button', { name: /Continue to Contact/i }),
    ).toBeDisabled();

    // Select valid 7 Days preset and tap Continue to Contact
    fireEvent.click(screen.getByRole('button', { name: '7 Days' }));
    const continueBtn = screen.getByRole('button', {
      name: /Continue to Contact/i,
    });
    expect(continueBtn).toBeEnabled();
    fireEvent.click(continueBtn);

    const notice = screen.getByRole('status');
    expect(notice).toHaveTextContent(
      'Contact step activates in Phase 3. Your selected dates and equipment are saved.',
    );
    const dismissBtn = screen.getByRole('button', { name: /Dismiss/i });
    expect(dismissBtn.className).toContain('min-h-11');
    fireEvent.click(dismissBtn);
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });

  it('saves and restores sessionStorage drafts, preserves drafts under React 19 StrictMode, clamps tampered data, and discards stale overnight dates', () => {
    const todayIst = getTodayIst();
    const tomorrowIst = addDaysIst(todayIst, 1);

    // 1. Saves updated state to sessionStorage
    const { unmount } = render(
      <BookingFunnel
        initialServices={seededServices}
        loadError={null}
        brandName="Apex Studio Rentals"
      />,
    );

    fireEvent.click(
      screen.getByRole('button', { name: 'Increase Cameras quantity' }),
    );
    fireEvent.click(screen.getByRole('button', { name: /Select Dates/i }));
    fireEvent.click(screen.getByRole('button', { name: 'Tomorrow' }));

    const saved = JSON.parse(
      window.sessionStorage.getItem(DRAFT_STORAGE_KEY) ?? '{}',
    );
    expect(saved).toEqual({
      version: 1,
      step: 'dates',
      quantities: { '11111111-1111-4111-8111-111111111101': 1 },
      startDate: tomorrowIst,
      endDate: tomorrowIst,
      phone: '',
    });
    unmount();

    // 2. React 19 <StrictMode> mount preserves pre-populated draft including reserved phone
    window.sessionStorage.setItem(
      DRAFT_STORAGE_KEY,
      JSON.stringify({
        version: 1,
        step: 'dates',
        quantities: {
          '11111111-1111-4111-8111-111111111101': 999,
          'unknown-service-id': 4,
        },
        startDate: tomorrowIst,
        endDate: tomorrowIst,
        phone: '9876543210',
      }),
    );

    render(
      <StrictMode>
        <BookingFunnel
          initialServices={seededServices}
          loadError={null}
          brandName="Apex Studio Rentals"
        />
      </StrictMode>,
    );

    expect(
      screen.getByText('Step 2 of 3 · Select Dates'),
    ).toBeInTheDocument();
    expect(screen.getByText('1 item · 20 units')).toBeInTheDocument();
    // Cameras max_qty is 20 -> 999 clamped to 20 -> Rs 50,000 / day
    expect(screen.getByText('Rs 50,000 / day')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Tomorrow' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );

    const afterStrictMount = JSON.parse(
      window.sessionStorage.getItem(DRAFT_STORAGE_KEY) ?? '{}',
    );
    expect(afterStrictMount).toEqual({
      version: 1,
      step: 'dates',
      quantities: { '11111111-1111-4111-8111-111111111101': 20 },
      startDate: tomorrowIst,
      endDate: tomorrowIst,
      phone: '9876543210',
    });
    cleanup();

    // 3. Stale overnight dates on Step 2 reset cleanly to Today (1 day)
    const yesterdayIst = addDaysIst(todayIst, -1);
    window.sessionStorage.setItem(
      DRAFT_STORAGE_KEY,
      JSON.stringify({
        version: 1,
        step: 'dates',
        quantities: { '11111111-1111-4111-8111-111111111104': 2 },
        startDate: yesterdayIst,
        endDate: todayIst,
        phone: '',
      }),
    );

    render(
      <BookingFunnel
        initialServices={seededServices}
        loadError={null}
        brandName="Apex Studio Rentals"
      />,
    );

    expect(
      screen.getByText('Step 2 of 3 · Select Dates'),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Today (1 day)' }),
    ).toHaveAttribute('aria-pressed', 'true');
    cleanup();

    // 4. Corrupt JSON in sessionStorage falls back gracefully to Step 1
    window.sessionStorage.setItem(DRAFT_STORAGE_KEY, '{not-valid-json');
    render(
      <BookingFunnel
        initialServices={seededServices}
        loadError={null}
        brandName="Apex Studio Rentals"
      />,
    );
    expect(
      screen.getByText('Step 1 of 3 · Select Equipment'),
    ).toBeInTheDocument();
    expect(screen.getByText('Select items to begin')).toBeInTheDocument();
  });
});
