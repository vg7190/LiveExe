-- Phase 1: Schema, Row-Level Security, Column-Level Grants, and Public Catalog View
-- Enforces SEC-01, SEC-02, and D-04 privacy boundaries at the Postgres permission layer.

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 1. Services catalog (contains internal cost/ownership columns never exposed to anon/authenticated)
CREATE TABLE IF NOT EXISTS public.services (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  image_url text NOT NULL,
  price_per_day integer NOT NULL CHECK (price_per_day >= 0),
  max_qty integer NULL CHECK (max_qty IS NULL OR (max_qty >= 1 AND max_qty <= 100)),
  sort_order integer NOT NULL DEFAULT 0,
  active boolean NOT NULL DEFAULT true,
  owned_in_house boolean NOT NULL DEFAULT false,
  internal_cost_per_day integer NULL CHECK (internal_cost_per_day IS NULL OR internal_cost_per_day >= 0),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_services_active_sort
  ON public.services (sort_order ASC, name ASC)
  WHERE active = true;

-- 2. Leads table (strictly server-only; zero anon/authenticated access)
CREATE TABLE IF NOT EXISTS public.leads (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  phone text NOT NULL CHECK (phone ~ '^[6-9][0-9]{9}$'),
  start_date date NOT NULL,
  end_date date NOT NULL CHECK (end_date >= start_date),
  days integer NOT NULL CHECK (days BETWEEN 1 AND 30),
  items jsonb NOT NULL,
  estimated_total integer NOT NULL CHECK (estimated_total >= 0),
  status text NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'contacted', 'won', 'lost')),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_leads_phone_created_at
  ON public.leads (phone, created_at DESC);

-- 3. Enable RLS on both tables
ALTER TABLE public.services ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.leads ENABLE ROW LEVEL SECURITY;

-- 4. Lock down services: column-level SELECT for anon/authenticated
-- Includes `active` so the security_invoker view and RLS predicate evaluate without 42501,
-- while keeping `owned_in_house` and `internal_cost_per_day` strictly inaccessible.
REVOKE ALL ON public.services FROM PUBLIC, anon, authenticated;
GRANT SELECT (id, name, image_url, price_per_day, max_qty, sort_order, active)
  ON public.services TO anon, authenticated;
GRANT ALL ON public.services TO service_role;

DROP POLICY IF EXISTS "public_read_active_services" ON public.services;
CREATE POLICY "public_read_active_services"
  ON public.services
  FOR SELECT
  TO anon, authenticated
  USING (active = true);

-- 5. Public catalog view with security_invoker = on (respects caller RLS & column grants)
CREATE OR REPLACE VIEW public.public_services
WITH (security_invoker = on) AS
  SELECT id, name, image_url, price_per_day, max_qty, sort_order
  FROM public.services
  WHERE active = true
  ORDER BY sort_order ASC, name ASC;

REVOKE ALL ON public.public_services FROM PUBLIC;
GRANT SELECT ON public.public_services TO anon, authenticated, service_role;

-- 6. Lock down leads: zero public privileges + explicit deny policy
REVOKE ALL ON public.leads FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.leads TO service_role;

DROP POLICY IF EXISTS "deny_all_leads" ON public.leads;
CREATE POLICY "deny_all_leads"
  ON public.leads
  FOR ALL
  TO anon, authenticated
  USING (false)
  WITH CHECK (false);
