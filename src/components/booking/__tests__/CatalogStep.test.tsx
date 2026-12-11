import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { BookingFunnel } from '@/components/booking/BookingFunnel';
import { CatalogStep } from '@/components/booking/CatalogStep';
import type { PublicService } from '@/types/booking';

afterEach(cleanup);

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

describe('CatalogStep', () => {
  it('renders all 7 seeded services in a uniform 2-column grid with col-span-1 on every card', () => {
    const { container } = render(
      <CatalogStep
        services={seededServices}
        quantities={{}}
        onQuantityChange={() => {}}
      />,
    );

    const grid = container.firstElementChild as HTMLElement;
    expect(grid.className).toContain('grid-cols-2');
    expect(grid.className).toContain('gap-2.5');
    expect(grid.children).toHaveLength(7);

    for (const child of Array.from(grid.children)) {
      expect(child.className).toContain('col-span-1');
    }

    expect(screen.getByText('Cameras')).toBeInTheDocument();
    expect(screen.getByText('Videographers')).toBeInTheDocument();
    expect(screen.getByText('Rs 8,500 / day')).toBeInTheDocument();
  });

  it('renders graceful error banner when loadError is present', () => {
    render(
      <CatalogStep
        services={[]}
        quantities={{}}
        onQuantityChange={() => {}}
        loadError="Unable to load rental catalog right now."
      />,
    );

    const status = screen.getByRole('status');
    expect(status).toHaveTextContent('Unable to load rental catalog right now.');
  });

  it('renders empty state when no active services are available', () => {
    render(
      <CatalogStep
        services={[]}
        quantities={{}}
        onQuantityChange={() => {}}
        loadError={null}
      />,
    );

    const status = screen.getByRole('status');
    expect(status).toHaveTextContent(
      'No active rental services available right now.',
    );
  });
});

describe('BookingFunnel', () => {
  it('renders brand header, pb-32 clearance, live sticky bar updates, and Phase 1 preview notice', () => {
    render(
      <BookingFunnel
        initialServices={seededServices}
        loadError={null}
        brandName="Apex Studio Rentals"
      />,
    );

    expect(
      screen.getByRole('heading', { name: 'Apex Studio Rentals' }),
    ).toBeInTheDocument();
    expect(
      screen.getByText('Step 1 of 3 · Select Equipment'),
    ).toBeInTheDocument();

    const main = screen.getByRole('main');
    expect(main.className).toContain('pb-32');

    const cta = screen.getByRole('button', { name: /Select Dates/i });
    expect(cta).toBeDisabled();

    fireEvent.click(
      screen.getByRole('button', { name: 'Increase Cameras quantity' }),
    );
    fireEvent.click(
      screen.getByRole('button', { name: 'Increase Drones quantity' }),
    );

    expect(screen.getByText('2 items · 2 units')).toBeInTheDocument();
    expect(screen.getByText('Rs 7,500 / day')).toBeInTheDocument();
    expect(cta).toBeEnabled();

    fireEvent.click(cta);
    const notice = screen.getByRole('status');
    expect(notice).toHaveTextContent('Rs 7,500 / day');
    expect(notice).toHaveTextContent(/Phase 2/i);

    fireEvent.click(screen.getByRole('button', { name: /Dismiss/i }));
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });
});
