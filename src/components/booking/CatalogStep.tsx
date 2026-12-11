'use client';

import { ServiceCard } from '@/components/booking/ServiceCard';
import type { CatalogQuantities, PublicService } from '@/types/booking';

export interface CatalogStepProps {
  services: PublicService[];
  quantities: CatalogQuantities;
  onQuantityChange: (serviceId: string, nextQty: number) => void;
  loadError?: string | null;
}

export function CatalogStep({
  services,
  quantities,
  onQuantityChange,
  loadError = null,
}: CatalogStepProps) {
  if (loadError) {
    return (
      <div
        role="status"
        className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900"
      >
        {loadError}
      </div>
    );
  }

  if (services.length === 0) {
    return (
      <div
        role="status"
        className="rounded-xl border border-slate-200 bg-white p-4 text-sm text-slate-600"
      >
        No active rental services available right now.
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 gap-2.5">
      {services.map((service) => (
        <ServiceCard
          key={service.id}
          service={service}
          quantity={quantities[service.id] ?? 0}
          onQuantityChange={onQuantityChange}
        />
      ))}
    </div>
  );
}
