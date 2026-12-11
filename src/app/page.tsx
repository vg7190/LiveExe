import { BookingFunnel } from '@/components/booking/BookingFunnel';
import { getBrandName } from '@/lib/config';
import { fetchPublicServices } from '@/lib/supabase/public';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const brandName = getBrandName();
  const { services, error } = await fetchPublicServices();

  return (
    <BookingFunnel
      initialServices={services}
      loadError={error}
      brandName={brandName}
    />
  );
}
