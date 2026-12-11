-- Phase 1: Idempotent seed for the 7 initial rental service categories (LAUN-01, D-08)
-- Placeholder daily rates (INR) and max_qty caps can be edited directly in Supabase Dashboard.

INSERT INTO public.services (
  id, name, image_url, price_per_day, max_qty, sort_order, active, owned_in_house, internal_cost_per_day
) VALUES
  ('11111111-1111-4111-8111-111111111101', 'Cameras',           '/images/services/cameras.svg',       2500,  20, 1, true, true,  1200),
  ('11111111-1111-4111-8111-111111111102', 'HD Setups',         '/images/services/hd-setups.svg',     6500,  10, 2, true, true,  3500),
  ('11111111-1111-4111-8111-111111111103', 'Jimmy Camera Jib',  '/images/services/jimmy-jib.svg',     8500,   5, 3, true, false, 5500),
  ('11111111-1111-4111-8111-111111111104', 'Drones',            '/images/services/drones.svg',        5000,  10, 4, true, false, 3000),
  ('11111111-1111-4111-8111-111111111105', 'LCD TVs',           '/images/services/lcd-tvs.svg',       1500,  50, 5, true, true,   700),
  ('11111111-1111-4111-8111-111111111106', 'Photographers',     '/images/services/photographers.svg', 4000,  15, 6, true, false, 2500),
  ('11111111-1111-4111-8111-111111111107', 'Videographers',     '/images/services/videographers.svg', 4500,  15, 7, true, false, 2800)
ON CONFLICT (id) DO NOTHING;
