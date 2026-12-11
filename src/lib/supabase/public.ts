import 'server-only';
import { createClient } from '@supabase/supabase-js';
import type { PublicService } from '@/types/booking';

export interface CatalogFetchResult {
  services: PublicService[];
  error: string | null;
}

export async function fetchPublicServices(): Promise<CatalogFetchResult> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();

  if (!url || !anonKey) {
    return {
      services: [],
      error:
        'Catalog is not connected yet. Configure Supabase environment variables to load live services.',
    };
  }

  const supabase = createClient(url, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const { data, error } = await supabase
    .from('public_services')
    .select('id, name, image_url, price_per_day, max_qty, sort_order')
    .order('sort_order', { ascending: true });

  if (error) {
    console.error('[Catalog] Failed to load public_services:', error.message);
    return {
      services: [],
      error:
        'Unable to load rental catalog right now. Please refresh or try again shortly.',
    };
  }

  return { services: (data ?? []) as PublicService[], error: null };
}
