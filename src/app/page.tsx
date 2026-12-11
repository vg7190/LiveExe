import { getBrandName } from '@/lib/config';
import { fetchPublicServices } from '@/lib/supabase/public';

export const dynamic = 'force-dynamic';

const inrFormatter = new Intl.NumberFormat('en-IN', {
  maximumFractionDigits: 0,
});

function formatDailyRateTracer(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.max(0, Math.round(amount)) : 0;
  return `Rs ${inrFormatter.format(safe)} / day`;
}

export default async function HomePage() {
  const brandName = getBrandName();
  const { services, error } = await fetchPublicServices();

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-2xl items-center justify-between px-3 py-3">
          <h1 className="text-base font-bold tracking-tight text-slate-900">
            {brandName}
          </h1>
          <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600">
            Step 1 of 3
          </span>
        </div>
      </header>

      <main className="mx-auto max-w-2xl px-3 py-4 pb-safe">
        {error ? (
          <div
            role="status"
            className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900"
          >
            {error}
          </div>
        ) : services.length === 0 ? (
          <div
            role="status"
            className="rounded-xl border border-slate-200 bg-white p-4 text-sm text-slate-600"
          >
            No active rental services available right now.
          </div>
        ) : (
          <ul className="grid grid-cols-2 gap-2.5">
            {services.map((service) => (
              <li
                key={service.id}
                className="flex flex-col rounded-xl border border-slate-200 bg-white p-2.5 shadow-xs"
              >
                <span className="text-sm font-semibold text-slate-900">
                  {service.name}
                </span>
                <span className="mt-1 text-xs font-medium text-slate-600 tabular-nums">
                  {formatDailyRateTracer(service.price_per_day)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </main>
    </div>
  );
}
