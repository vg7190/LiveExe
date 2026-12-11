import { useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { ServiceCard } from '@/components/booking/ServiceCard';
import type { PublicService } from '@/types/booking';

afterEach(cleanup);

const cameraService: PublicService = {
  id: 'svc-cam',
  name: 'Cameras',
  image_url: '/images/services/cameras.svg',
  price_per_day: 2500,
  max_qty: 5,
  sort_order: 1,
};

describe('ServiceCard', () => {
  it('renders 4:3 image container, service name, Indian-formatted daily rate, and 44x44 steppers with 16px numeric input', () => {
    const onQuantityChange = vi.fn();
    const { container } = render(
      <ServiceCard
        service={cameraService}
        quantity={0}
        onQuantityChange={onQuantityChange}
      />,
    );

    const card = container.firstElementChild as HTMLElement;
    expect(card.className).toContain('col-span-1');
    expect(card.className).not.toContain('border-blue-600');

    const img = screen.getByAltText('Cameras');
    expect(img).toBeInTheDocument();
    expect(img.parentElement?.className).toContain('aspect-[4/3]');

    expect(screen.getByText('Cameras')).toBeInTheDocument();
    expect(screen.getByText('Rs 2,500 / day')).toBeInTheDocument();
    expect(screen.queryByText(/Subtotal:/)).not.toBeInTheDocument();
    expect(screen.queryByText(/out of stock/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/remaining/i)).not.toBeInTheDocument();

    const decrementBtn = screen.getByRole('button', {
      name: 'Decrease Cameras quantity',
    });
    const incrementBtn = screen.getByRole('button', {
      name: 'Increase Cameras quantity',
    });
    const input = screen.getByRole('textbox', {
      name: 'Cameras quantity',
    }) as HTMLInputElement;

    expect(decrementBtn).toBeDisabled();
    expect(decrementBtn.className).toContain('h-11');
    expect(decrementBtn.className).toContain('w-11');
    expect(incrementBtn).toBeEnabled();
    expect(incrementBtn.className).toContain('h-11');
    expect(incrementBtn.className).toContain('w-11');

    expect(input).toHaveAttribute('inputmode', 'numeric');
    expect(input.className).toContain('text-base');
    expect(input.value).toBe('0');
  });

  it('shows active card highlight and per-card daily subtotal when qty > 0', () => {
    const { container } = render(
      <ServiceCard
        service={cameraService}
        quantity={3}
        onQuantityChange={vi.fn()}
      />,
    );

    const card = container.firstElementChild as HTMLElement;
    expect(card.className).toContain('border-blue-600');
    expect(screen.getByText('Subtotal: Rs 7,500 / day')).toBeInTheDocument();
  });

  it('increments and decrements via stepper buttons and disables + at service cap', () => {
    const onQuantityChange = vi.fn();
    const { rerender } = render(
      <ServiceCard
        service={cameraService}
        quantity={4}
        onQuantityChange={onQuantityChange}
      />,
    );

    const incrementBtn = screen.getByRole('button', {
      name: 'Increase Cameras quantity',
    });
    const decrementBtn = screen.getByRole('button', {
      name: 'Decrease Cameras quantity',
    });

    fireEvent.click(incrementBtn);
    expect(onQuantityChange).toHaveBeenCalledWith('svc-cam', 5);

    fireEvent.click(decrementBtn);
    expect(onQuantityChange).toHaveBeenCalledWith('svc-cam', 3);

    rerender(
      <ServiceCard
        service={cameraService}
        quantity={5}
        onQuantityChange={onQuantityChange}
      />,
    );
    expect(incrementBtn).toBeDisabled();
  });

  it('auto-selects on focus, allows transient empty string while typing, and coerces empty to 0 on blur', () => {
    const onQuantityChange = vi.fn();

    function ControlledCard() {
      const [qty, setQty] = useState(2);
      return (
        <ServiceCard
          service={cameraService}
          quantity={qty}
          onQuantityChange={(id, nextQty) => {
            onQuantityChange(id, nextQty);
            setQty(nextQty);
          }}
        />
      );
    }

    render(<ControlledCard />);

    const input = screen.getByRole('textbox', {
      name: 'Cameras quantity',
    }) as HTMLInputElement;
    const selectSpy = vi.spyOn(input, 'select');

    fireEvent.focus(input);
    expect(selectSpy).toHaveBeenCalledTimes(1);

    fireEvent.change(input, { target: { value: '' } });
    expect(input.value).toBe('');
    expect(onQuantityChange).toHaveBeenLastCalledWith('svc-cam', 0);

    fireEvent.blur(input);
    expect(input.value).toBe('0');
  });

  it('strips non-numeric characters and clamps typed quantities to service cap', () => {
    const onQuantityChange = vi.fn();
    render(
      <ServiceCard
        service={cameraService}
        quantity={1}
        onQuantityChange={onQuantityChange}
      />,
    );

    const input = screen.getByRole('textbox', {
      name: 'Cameras quantity',
    }) as HTMLInputElement;

    fireEvent.focus(input);
    fireEvent.change(input, { target: { value: '99abc' } });

    expect(onQuantityChange).toHaveBeenLastCalledWith('svc-cam', 5);
    expect(input.value).toBe('5');
  });
});
