import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { StickyBottomBar } from '@/components/booking/StickyBottomBar';

afterEach(cleanup);

describe('StickyBottomBar', () => {
  it('renders safe-area bottom padding, empty summary, Rs 0 / day, disclaimer, and disabled CTA at 0 units', () => {
    const onContinue = vi.fn();
    const { container } = render(
      <StickyBottomBar
        estimate={{ selectedItemCount: 0, totalUnits: 0, dailyTotal: 0 }}
        onContinue={onContinue}
      />,
    );

    const bar = container.firstElementChild as HTMLElement;
    expect(bar.className).toContain('pb-safe');

    expect(screen.getByText('Select items to begin')).toBeInTheDocument();
    expect(screen.getByText('Estimated total')).toBeInTheDocument();
    expect(screen.getByText('Rs 0 / day')).toBeInTheDocument();
    expect(
      screen.getByText('Final price confirmed on call'),
    ).toBeInTheDocument();

    const cta = screen.getByRole('button', { name: /Select Dates/i });
    expect(cta).toBeDisabled();
    expect(cta.className).toContain('min-h-11');
  });

  it('renders compact item/unit summary, formatted daily total, and fires onContinue when enabled', () => {
    const onContinue = vi.fn();
    render(
      <StickyBottomBar
        estimate={{ selectedItemCount: 2, totalUnits: 5, dailyTotal: 125000 }}
        onContinue={onContinue}
      />,
    );

    expect(screen.getByText('2 items · 5 units')).toBeInTheDocument();
    expect(screen.getByText('Rs 1,25,000 / day')).toBeInTheDocument();

    const cta = screen.getByRole('button', { name: /Select Dates/i });
    expect(cta).toBeEnabled();
    fireEvent.click(cta);
    expect(onContinue).toHaveBeenCalledTimes(1);
  });

  it('uses singular item/unit labels for single item and unit', () => {
    render(
      <StickyBottomBar
        estimate={{ selectedItemCount: 1, totalUnits: 1, dailyTotal: 2500 }}
        onContinue={vi.fn()}
      />,
    );

    expect(screen.getByText('1 item · 1 unit')).toBeInTheDocument();
  });

  it('uses pt-3 padding and singular day label in Step 2 mode when days=1', () => {
    const onContinue = vi.fn();
    const { container } = render(
      <StickyBottomBar
        estimate={{ selectedItemCount: 1, totalUnits: 2, dailyTotal: 2500 }}
        onContinue={onContinue}
        ctaLabel="Continue to Contact"
        days={1}
        isCtaDisabled={false}
      />,
    );

    const bar = container.firstElementChild as HTMLElement;
    expect(bar.className).toContain('pt-3');
    expect(bar.className).toContain('pb-safe');

    expect(screen.getByText('1 item · 1 day')).toBeInTheDocument();
    expect(screen.getByText('Rs 2,500')).toBeInTheDocument();
    expect(
      screen.getByText('Final price confirmed on call'),
    ).toBeInTheDocument();

    const cta = screen.getByRole('button', { name: /Continue to Contact/i });
    expect(cta).toBeEnabled();
    fireEvent.click(cta);
    expect(onContinue).toHaveBeenCalledTimes(1);
  });

  it('renders multi-day total and plural day label in Step 2 mode when days=3', () => {
    const onContinue = vi.fn();
    render(
      <StickyBottomBar
        estimate={{ selectedItemCount: 2, totalUnits: 3, dailyTotal: 7500 }}
        onContinue={onContinue}
        ctaLabel="Continue to Contact"
        days={3}
        isCtaDisabled={false}
      />,
    );

    expect(screen.getByText('2 items · 3 days')).toBeInTheDocument();
    expect(screen.getByText('Rs 22,500')).toBeInTheDocument();

    const cta = screen.getByRole('button', { name: /Continue to Contact/i });
    expect(cta).toBeEnabled();
  });

  it('renders Select valid dates, em-dash total, and disabled CTA when days is null or isCtaDisabled is true', () => {
    render(
      <StickyBottomBar
        estimate={{ selectedItemCount: 2, totalUnits: 3, dailyTotal: 7500 }}
        onContinue={vi.fn()}
        ctaLabel="Continue to Contact"
        days={null}
        isCtaDisabled={true}
      />,
    );

    expect(screen.getByText('Select valid dates')).toBeInTheDocument();
    expect(screen.getByText('—')).toBeInTheDocument();
    expect(
      screen.getByText('Final price confirmed on call'),
    ).toBeInTheDocument();

    const cta = screen.getByRole('button', { name: /Continue to Contact/i });
    expect(cta).toBeDisabled();
  });
});
