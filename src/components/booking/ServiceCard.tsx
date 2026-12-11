'use client';

import { useState } from 'react';
import Image from 'next/image';
import { Minus, Plus } from 'lucide-react';
import { formatDailyRate } from '@/lib/format';
import { clampQuantity, getServiceCap } from '@/lib/pricing';
import type { PublicService } from '@/types/booking';

export interface ServiceCardProps {
  service: PublicService;
  quantity: number;
  onQuantityChange: (serviceId: string, nextQty: number) => void;
}

export function ServiceCard({
  service,
  quantity,
  onQuantityChange,
}: ServiceCardProps) {
  const cap = getServiceCap(service.max_qty);
  const qty = clampQuantity(quantity, service.max_qty);
  const isSelected = qty > 0;

  const [isFocused, setIsFocused] = useState(false);
  const [draftText, setDraftText] = useState('');

  const handleStep = (targetQty: number) => {
    const nextQty = clampQuantity(targetQty, service.max_qty);
    if (isFocused) {
      setDraftText(String(nextQty));
    }
    onQuantityChange(service.id, nextQty);
  };

  const handleFocus = (e: React.FocusEvent<HTMLInputElement>) => {
    setIsFocused(true);
    setDraftText(String(qty));
    e.currentTarget.select();
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const digits = e.target.value.replace(/\D/g, '');
    if (digits === '') {
      setDraftText('');
      onQuantityChange(service.id, 0);
      return;
    }

    const parsed = Number.parseInt(digits, 10);
    const nextQty = clampQuantity(parsed, service.max_qty);
    setDraftText(String(nextQty));
    onQuantityChange(service.id, nextQty);
  };

  const handleBlur = () => {
    setIsFocused(false);
    setDraftText(String(qty));
  };

  return (
    <article
      className={`col-span-1 flex flex-col rounded-xl border p-2.5 shadow-xs transition-colors ${
        isSelected
          ? 'border-blue-600 bg-blue-50/40 ring-1 ring-blue-600/20'
          : 'border-slate-200 bg-white'
      }`}
    >
      <div className="relative aspect-[4/3] w-full overflow-hidden rounded-lg bg-slate-100">
        <Image
          src={service.image_url}
          alt={service.name}
          fill
          sizes="(max-width: 640px) 50vw, 240px"
          unoptimized={service.image_url.endsWith('.svg')}
          className="object-cover"
        />
      </div>

      <h2 className="mt-2 line-clamp-2 min-h-[2.5rem] text-sm font-semibold leading-5 text-slate-900">
        {service.name}
      </h2>

      <p className="mt-1 text-xs font-medium text-slate-600 tabular-nums">
        {formatDailyRate(service.price_per_day)}
      </p>

      <div className="mt-1.5 min-h-[1.25rem] text-xs font-semibold tabular-nums">
        {isSelected ? (
          <span className="text-blue-700">
            Subtotal: {formatDailyRate(service.price_per_day * qty)}
          </span>
        ) : null}
      </div>

      <div className="mt-auto flex items-center gap-1 pt-2">
        <button
          type="button"
          aria-label={`Decrease ${service.name} quantity`}
          disabled={qty <= 0}
          onClick={() => handleStep(qty - 1)}
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-slate-300 bg-white text-slate-800 transition-colors hover:bg-slate-100 active:bg-slate-200 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <Minus className="h-4 w-4" aria-hidden="true" />
        </button>

        <input
          type="text"
          inputMode="numeric"
          pattern="[0-9]*"
          aria-label={`${service.name} quantity`}
          value={isFocused ? draftText : String(qty)}
          onFocus={handleFocus}
          onChange={handleChange}
          onBlur={handleBlur}
          className="h-11 min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-1 text-center text-base font-semibold text-slate-900 tabular-nums focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
        />

        <button
          type="button"
          aria-label={`Increase ${service.name} quantity`}
          disabled={qty >= cap}
          onClick={() => handleStep(qty + 1)}
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-slate-300 bg-white text-slate-800 transition-colors hover:bg-slate-100 active:bg-slate-200 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </article>
  );
}
