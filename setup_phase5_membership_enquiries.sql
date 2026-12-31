-- ============================================================================
-- PHASE 5 REVISION: MEMBERSHIP PLANS, PRICING & ENQUIRY MANAGEMENT SYSTEM
-- Safe, idempotent migration. Postpones active payment gateway checkout.
-- Run this in your Supabase SQL Editor (after setup_phase5_memberships_payments.sql
-- or standalone — it creates membership_plans if not already present).
-- ============================================================================

-- 1. Ensure membership_plans exists and add monthly/yearly & visibility fields
CREATE TABLE IF NOT EXISTS public.membership_plans (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  slug TEXT UNIQUE NOT NULL,
  short_description TEXT DEFAULT '',
  description TEXT DEFAULT '',
  price NUMERIC(10, 2) NOT NULL DEFAULT 0 CHECK (price >= 0),
  currency TEXT NOT NULL DEFAULT 'INR',
  billing_interval TEXT NOT NULL DEFAULT 'monthly' CHECK (
    billing_interval IN ('monthly', 'yearly', 'one_time')
  ),
  billing_interval_count INTEGER NOT NULL DEFAULT 1 CHECK (billing_interval_count >= 1),
  original_price NUMERIC(10, 2),
  discount_percentage INTEGER,
  features JSONB NOT NULL DEFAULT '[]'::jsonb,
  benefits JSONB NOT NULL DEFAULT '[]'::jsonb,
  course_access_type TEXT NOT NULL DEFAULT 'selected_courses' CHECK (
    course_access_type IN ('selected_courses', 'all_eligible_courses')
  ),
  razorpay_plan_id TEXT,
  is_active BOOLEAN NOT NULL DEFAULT true,
  is_featured BOOLEAN NOT NULL DEFAULT false,
  display_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.membership_plans ADD COLUMN IF NOT EXISTS monthly_price NUMERIC(10, 2);
ALTER TABLE public.membership_plans ADD COLUMN IF NOT EXISTS yearly_price NUMERIC(10, 2);
ALTER TABLE public.membership_plans ADD COLUMN IF NOT EXISTS show_on_pricing_page BOOLEAN NOT NULL DEFAULT true;

CREATE TABLE IF NOT EXISTS public.membership_plan_courses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  plan_id UUID NOT NULL REFERENCES public.membership_plans(id) ON DELETE CASCADE,
  course_id UUID NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (plan_id, course_id)
);

ALTER TABLE public.membership_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.membership_plan_courses ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Anyone reads active membership plans" ON public.membership_plans;
CREATE POLICY "Anyone reads active membership plans"
  ON public.membership_plans FOR SELECT TO anon, authenticated
  USING ((is_active = true AND show_on_pricing_page = true) OR public.is_admin_user());

DROP POLICY IF EXISTS "Admins manage membership plans" ON public.membership_plans;
CREATE POLICY "Admins manage membership plans"
  ON public.membership_plans FOR ALL TO authenticated
  USING (public.is_admin_user()) WITH CHECK (public.is_admin_user());

DROP POLICY IF EXISTS "Anyone reads membership plan courses" ON public.membership_plan_courses;
CREATE POLICY "Anyone reads membership plan courses"
  ON public.membership_plan_courses FOR SELECT TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "Admins manage membership plan courses" ON public.membership_plan_courses;
CREATE POLICY "Admins manage membership plan courses"
  ON public.membership_plan_courses FOR ALL TO authenticated
  USING (public.is_admin_user()) WITH CHECK (public.is_admin_user());

-- 2. Membership Enquiries Table
CREATE SEQUENCE IF NOT EXISTS public.membership_enquiry_seq START 1001;

CREATE TABLE IF NOT EXISTS public.membership_enquiries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  enquiry_ref TEXT UNIQUE NOT NULL DEFAULT (
    'LDA-MEM-' || to_char(now(), 'YYYY') || '-' || LPAD(nextval('public.membership_enquiry_seq')::text, 5, '0')
  ),
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  full_name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT NOT NULL,
  plan_id UUID REFERENCES public.membership_plans(id) ON DELETE SET NULL,
  plan_name_snapshot TEXT NOT NULL,
  plan_price_snapshot NUMERIC(10, 2),
  plan_currency_snapshot TEXT DEFAULT 'INR',
  billing_preference TEXT NOT NULL DEFAULT 'monthly' CHECK (
    billing_preference IN ('monthly', 'yearly')
  ),
  college_or_company TEXT,
  message TEXT,
  status TEXT NOT NULL DEFAULT 'new' CHECK (
    status IN ('new', 'reviewing', 'contacted', 'interested', 'not_interested', 'converted', 'closed')
  ),
  admin_notes TEXT,
  assigned_to UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  assigned_to_name TEXT,
  contacted_at TIMESTAMPTZ,
  resolved_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_membership_enquiries_user ON public.membership_enquiries (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_membership_enquiries_status ON public.membership_enquiries (status);
CREATE INDEX IF NOT EXISTS idx_membership_enquiries_plan ON public.membership_enquiries (plan_id);
CREATE INDEX IF NOT EXISTS idx_membership_enquiries_created ON public.membership_enquiries (created_at DESC);

-- 3. Membership Enquiry History Table
CREATE TABLE IF NOT EXISTS public.membership_enquiry_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  enquiry_id UUID NOT NULL REFERENCES public.membership_enquiries(id) ON DELETE CASCADE,
  previous_status TEXT,
  new_status TEXT NOT NULL,
  changed_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  changed_by_name TEXT,
  note TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_membership_enquiry_history_enq ON public.membership_enquiry_history (enquiry_id, created_at DESC);

-- Strict RLS: Only Admins read/update raw membership_enquiries (protects admin_notes & assigned_to).
-- Public & Students submit via submit_membership_enquiry() RPC and read their own safe fields via get_my_membership_enquiries() RPC.
ALTER TABLE public.membership_enquiries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.membership_enquiry_history ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Admins manage membership enquiries" ON public.membership_enquiries;
CREATE POLICY "Admins manage membership enquiries"
  ON public.membership_enquiries FOR ALL TO authenticated
  USING (public.is_admin_user()) WITH CHECK (public.is_admin_user());

DROP POLICY IF EXISTS "Admins manage membership enquiry history" ON public.membership_enquiry_history;
CREATE POLICY "Admins manage membership enquiry history"
  ON public.membership_enquiry_history FOR ALL TO authenticated
  USING (public.is_admin_user()) WITH CHECK (public.is_admin_user());

-- 4. Server-Side RPC: Submit Membership Enquiry (Anon + Authenticated)
-- Validates inputs, snapshots plan details from DB (never trusts client prices),
-- prevents duplicate spam within 10 minutes, and sets user_id := auth.uid().
CREATE OR REPLACE FUNCTION public.submit_membership_enquiry(
  p_full_name TEXT,
  p_email TEXT,
  p_phone TEXT,
  p_plan_id UUID,
  p_billing_preference TEXT DEFAULT 'monthly',
  p_college_or_company TEXT DEFAULT NULL,
  p_message TEXT DEFAULT NULL
)
RETURNS JSONB AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_plan public.membership_plans%ROWTYPE;
  v_pref TEXT;
  v_price NUMERIC(10, 2);
  v_existing public.membership_enquiries%ROWTYPE;
  v_inserted public.membership_enquiries%ROWTYPE;
BEGIN
  IF p_full_name IS NULL OR LENGTH(TRIM(p_full_name)) < 2 THEN
    RAISE EXCEPTION 'Please enter your full name.';
  END IF;
  IF p_email IS NULL OR TRIM(p_email) !~* '^[^@\s]+@[^@\s]+\.[^@\s]+$' THEN
    RAISE EXCEPTION 'Please enter a valid email address.';
  END IF;
  IF p_phone IS NULL OR LENGTH(REGEXP_REPLACE(p_phone, '[^0-9]', '', 'g')) < 8 THEN
    RAISE EXCEPTION 'Please enter a valid phone number.';
  END IF;

  v_pref := CASE WHEN p_billing_preference = 'yearly' THEN 'yearly' ELSE 'monthly' END;

  SELECT * INTO v_plan FROM public.membership_plans WHERE id = p_plan_id AND is_active = true;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Selected membership plan is not available.';
  END IF;

  IF v_pref = 'yearly' THEN
    v_price := COALESCE(v_plan.yearly_price, v_plan.price);
  ELSE
    v_price := COALESCE(v_plan.monthly_price, v_plan.price);
  END IF;

  -- Duplicate submission guard (same email + plan within 10 minutes)
  SELECT * INTO v_existing
  FROM public.membership_enquiries
  WHERE LOWER(email) = LOWER(TRIM(p_email))
    AND plan_id = v_plan.id
    AND created_at > now() - interval '10 minutes'
  ORDER BY created_at DESC
  LIMIT 1;

  IF FOUND THEN
    RETURN jsonb_build_object(
      'duplicate', true,
      'enquiry_ref', v_existing.enquiry_ref,
      'plan_name_snapshot', v_existing.plan_name_snapshot,
      'billing_preference', v_existing.billing_preference,
      'status', v_existing.status,
      'created_at', v_existing.created_at
    );
  END IF;

  INSERT INTO public.membership_enquiries (
    user_id,
    full_name,
    email,
    phone,
    plan_id,
    plan_name_snapshot,
    plan_price_snapshot,
    plan_currency_snapshot,
    billing_preference,
    college_or_company,
    message,
    status
  )
  VALUES (
    v_uid,
    TRIM(p_full_name),
    LOWER(TRIM(p_email)),
    TRIM(p_phone),
    v_plan.id,
    v_plan.name,
    v_price,
    COALESCE(v_plan.currency, 'INR'),
    v_pref,
    NULLIF(TRIM(COALESCE(p_college_or_company, '')), ''),
    NULLIF(TRIM(COALESCE(p_message, '')), ''),
    'new'
  )
  RETURNING * INTO v_inserted;

  INSERT INTO public.membership_enquiry_history (
    enquiry_id, previous_status, new_status, changed_by, changed_by_name, note
  )
  VALUES (
    v_inserted.id, NULL, 'new', v_uid, TRIM(p_full_name), 'Enquiry submitted'
  );

  RETURN jsonb_build_object(
    'duplicate', false,
    'id', v_inserted.id,
    'enquiry_ref', v_inserted.enquiry_ref,
    'plan_name_snapshot', v_inserted.plan_name_snapshot,
    'plan_price_snapshot', v_inserted.plan_price_snapshot,
    'plan_currency_snapshot', v_inserted.plan_currency_snapshot,
    'billing_preference', v_inserted.billing_preference,
    'status', v_inserted.status,
    'created_at', v_inserted.created_at
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

GRANT EXECUTE ON FUNCTION public.submit_membership_enquiry(TEXT, TEXT, TEXT, UUID, TEXT, TEXT, TEXT) TO anon, authenticated;

-- 5. Server-Side RPC: Student Reads Own Enquiries (Strips admin_notes & assigned_to)
CREATE OR REPLACE FUNCTION public.get_my_membership_enquiries()
RETURNS TABLE (
  id UUID,
  enquiry_ref TEXT,
  full_name TEXT,
  email TEXT,
  phone TEXT,
  plan_id UUID,
  plan_name_snapshot TEXT,
  plan_price_snapshot NUMERIC,
  plan_currency_snapshot TEXT,
  billing_preference TEXT,
  college_or_company TEXT,
  message TEXT,
  status TEXT,
  created_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ
) AS $$
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN;
  END IF;

  RETURN QUERY
  SELECT
    me.id,
    me.enquiry_ref,
    me.full_name,
    me.email,
    me.phone,
    me.plan_id,
    me.plan_name_snapshot,
    me.plan_price_snapshot,
    me.plan_currency_snapshot,
    me.billing_preference,
    me.college_or_company,
    me.message,
    me.status,
    me.created_at,
    me.updated_at
  FROM public.membership_enquiries me
  WHERE me.user_id = auth.uid()
  ORDER BY me.created_at DESC;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE SET search_path = public;

GRANT EXECUTE ON FUNCTION public.get_my_membership_enquiries() TO authenticated;

-- 6. Server-Side RPC: Admin Updates Enquiry Status, Notes, Assignment & History
CREATE OR REPLACE FUNCTION public.update_membership_enquiry_admin(
  p_enquiry_id UUID,
  p_status TEXT,
  p_admin_notes TEXT DEFAULT NULL,
  p_assigned_to UUID DEFAULT NULL,
  p_assigned_to_name TEXT DEFAULT NULL,
  p_note TEXT DEFAULT NULL
)
RETURNS public.membership_enquiries AS $$
DECLARE
  v_admin_id UUID := auth.uid();
  v_admin_name TEXT;
  v_current public.membership_enquiries%ROWTYPE;
  v_updated public.membership_enquiries%ROWTYPE;
BEGIN
  IF NOT public.is_admin_user() THEN
    RAISE EXCEPTION 'Admin privileges required.';
  END IF;

  IF p_status NOT IN ('new', 'reviewing', 'contacted', 'interested', 'not_interested', 'converted', 'closed') THEN
    RAISE EXCEPTION 'Invalid enquiry status.';
  END IF;

  SELECT * INTO v_current FROM public.membership_enquiries WHERE id = p_enquiry_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Enquiry not found.';
  END IF;

  SELECT COALESCE(full_name, email, 'Admin') INTO v_admin_name FROM public.profiles WHERE id = v_admin_id;

  UPDATE public.membership_enquiries
  SET
    status = p_status,
    admin_notes = COALESCE(p_admin_notes, admin_notes),
    assigned_to = p_assigned_to,
    assigned_to_name = p_assigned_to_name,
    contacted_at = CASE WHEN p_status = 'contacted' AND contacted_at IS NULL THEN now() ELSE contacted_at END,
    resolved_at = CASE WHEN p_status IN ('converted', 'not_interested', 'closed') THEN COALESCE(resolved_at, now()) ELSE NULL END,
    updated_at = now()
  WHERE id = p_enquiry_id
  RETURNING * INTO v_updated;

  IF v_current.status <> p_status OR (p_note IS NOT NULL AND TRIM(p_note) <> '') THEN
    INSERT INTO public.membership_enquiry_history (
      enquiry_id, previous_status, new_status, changed_by, changed_by_name, note
    )
    VALUES (
      p_enquiry_id, v_current.status, p_status, v_admin_id, v_admin_name, NULLIF(TRIM(COALESCE(p_note, '')), '')
    );
  END IF;

  RETURN v_updated;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

GRANT EXECUTE ON FUNCTION public.update_membership_enquiry_admin(UUID, TEXT, TEXT, UUID, TEXT, TEXT) TO authenticated;
