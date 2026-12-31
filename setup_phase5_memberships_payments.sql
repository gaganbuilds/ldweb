-- ============================================================================
-- PHASE 5: LEARNDEPTH ACADEMY — PLANS, MEMBERSHIPS, PAYMENTS & SUBSCRIPTIONS
-- Safe, idempotent migration extending Phases 1–4.
-- Run this in your Supabase SQL Editor.
-- ============================================================================

-- 1. Membership Plans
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

CREATE INDEX IF NOT EXISTS idx_membership_plans_active ON public.membership_plans (is_active, display_order);

ALTER TABLE public.membership_plans ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Anyone reads active membership plans" ON public.membership_plans;
CREATE POLICY "Anyone reads active membership plans"
  ON public.membership_plans FOR SELECT TO anon, authenticated
  USING (is_active = true OR public.is_admin_user());

DROP POLICY IF EXISTS "Admins manage membership plans" ON public.membership_plans;
CREATE POLICY "Admins manage membership plans"
  ON public.membership_plans FOR ALL TO authenticated
  USING (public.is_admin_user()) WITH CHECK (public.is_admin_user());

-- 2. Membership Plan Courses (for selected_courses plans)
CREATE TABLE IF NOT EXISTS public.membership_plan_courses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  plan_id UUID NOT NULL REFERENCES public.membership_plans(id) ON DELETE CASCADE,
  course_id UUID NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (plan_id, course_id)
);

ALTER TABLE public.membership_plan_courses ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Anyone reads membership plan courses" ON public.membership_plan_courses;
CREATE POLICY "Anyone reads membership plan courses"
  ON public.membership_plan_courses FOR SELECT TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "Admins manage membership plan courses" ON public.membership_plan_courses;
CREATE POLICY "Admins manage membership plan courses"
  ON public.membership_plan_courses FOR ALL TO authenticated
  USING (public.is_admin_user()) WITH CHECK (public.is_admin_user());

-- 3. Student Memberships
CREATE TABLE IF NOT EXISTS public.student_memberships (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  plan_id UUID NOT NULL REFERENCES public.membership_plans(id) ON DELETE RESTRICT,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (
    status IN ('pending', 'active', 'past_due', 'cancelled', 'expired', 'halted')
  ),
  razorpay_subscription_id TEXT UNIQUE,
  cancel_at_period_end BOOLEAN NOT NULL DEFAULT false,
  started_at TIMESTAMPTZ,
  current_period_start TIMESTAMPTZ,
  current_period_end TIMESTAMPTZ,
  next_billing_at TIMESTAMPTZ,
  cancelled_at TIMESTAMPTZ,
  ended_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_student_memberships_user ON public.student_memberships (user_id, status);
CREATE INDEX IF NOT EXISTS idx_student_memberships_rzp_sub ON public.student_memberships (razorpay_subscription_id);

ALTER TABLE public.student_memberships ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Students read own memberships" ON public.student_memberships;
CREATE POLICY "Students read own memberships"
  ON public.student_memberships FOR SELECT TO authenticated
  USING (auth.uid() = user_id OR public.is_admin_user());

DROP POLICY IF EXISTS "Admins manage memberships" ON public.student_memberships;
CREATE POLICY "Admins manage memberships"
  ON public.student_memberships FOR ALL TO authenticated
  USING (public.is_admin_user()) WITH CHECK (public.is_admin_user());

-- 4. Coupons & Redemptions
CREATE TABLE IF NOT EXISTS public.coupons (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT UNIQUE NOT NULL,
  description TEXT DEFAULT '',
  discount_type TEXT NOT NULL DEFAULT 'percentage' CHECK (discount_type IN ('percentage', 'fixed')),
  discount_value NUMERIC(10, 2) NOT NULL CHECK (discount_value > 0),
  max_discount_amount NUMERIC(10, 2),
  minimum_order_amount NUMERIC(10, 2) NOT NULL DEFAULT 0,
  applicable_to TEXT NOT NULL DEFAULT 'both' CHECK (applicable_to IN ('courses', 'memberships', 'both')),
  usage_limit INTEGER,
  per_user_limit INTEGER NOT NULL DEFAULT 1,
  used_count INTEGER NOT NULL DEFAULT 0,
  valid_from TIMESTAMPTZ NOT NULL DEFAULT now(),
  valid_until TIMESTAMPTZ,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.coupons ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Admins manage coupons" ON public.coupons;
CREATE POLICY "Admins manage coupons"
  ON public.coupons FOR ALL TO authenticated
  USING (public.is_admin_user()) WITH CHECK (public.is_admin_user());

-- 5. Course Orders (Individual Purchases)
CREATE TABLE IF NOT EXISTS public.course_orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  course_id UUID NOT NULL REFERENCES public.courses(id) ON DELETE RESTRICT,
  amount NUMERIC(10, 2) NOT NULL,
  currency TEXT NOT NULL DEFAULT 'INR',
  coupon_id UUID REFERENCES public.coupons(id) ON DELETE SET NULL,
  discount_amount NUMERIC(10, 2) NOT NULL DEFAULT 0,
  final_amount NUMERIC(10, 2) NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (
    status IN ('pending', 'paid', 'failed', 'cancelled', 'partially_refunded', 'refunded')
  ),
  razorpay_order_id TEXT UNIQUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  paid_at TIMESTAMPTZ,
  refunded_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_course_orders_user ON public.course_orders (user_id, status);
CREATE INDEX IF NOT EXISTS idx_course_orders_rzp ON public.course_orders (razorpay_order_id);

ALTER TABLE public.course_orders ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Students read own orders" ON public.course_orders;
CREATE POLICY "Students read own orders"
  ON public.course_orders FOR SELECT TO authenticated
  USING (auth.uid() = user_id OR public.is_admin_user());

DROP POLICY IF EXISTS "Admins manage orders" ON public.course_orders;
CREATE POLICY "Admins manage orders"
  ON public.course_orders FOR ALL TO authenticated
  USING (public.is_admin_user()) WITH CHECK (public.is_admin_user());

CREATE TABLE IF NOT EXISTS public.coupon_redemptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  coupon_id UUID NOT NULL REFERENCES public.coupons(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  order_id UUID REFERENCES public.course_orders(id) ON DELETE SET NULL,
  membership_id UUID REFERENCES public.student_memberships(id) ON DELETE SET NULL,
  discount_amount NUMERIC(10, 2) NOT NULL DEFAULT 0,
  redeemed_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (coupon_id, order_id)
);

ALTER TABLE public.coupon_redemptions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Students read own redemptions" ON public.coupon_redemptions;
CREATE POLICY "Students read own redemptions"
  ON public.coupon_redemptions FOR SELECT TO authenticated
  USING (auth.uid() = user_id OR public.is_admin_user());

-- 6. Payment Transactions
CREATE TABLE IF NOT EXISTS public.payment_transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  order_id UUID REFERENCES public.course_orders(id) ON DELETE SET NULL,
  membership_id UUID REFERENCES public.student_memberships(id) ON DELETE SET NULL,
  razorpay_payment_id TEXT UNIQUE,
  razorpay_order_id TEXT,
  amount NUMERIC(10, 2) NOT NULL,
  currency TEXT NOT NULL DEFAULT 'INR',
  status TEXT NOT NULL DEFAULT 'created' CHECK (
    status IN ('created', 'authorized', 'captured', 'failed', 'refunded')
  ),
  payment_method TEXT,
  gateway TEXT NOT NULL DEFAULT 'razorpay',
  gateway_response JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_payment_tx_user ON public.payment_transactions (user_id, created_at DESC);

ALTER TABLE public.payment_transactions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Students read own transactions" ON public.payment_transactions;
CREATE POLICY "Students read own transactions"
  ON public.payment_transactions FOR SELECT TO authenticated
  USING (auth.uid() = user_id OR public.is_admin_user());

DROP POLICY IF EXISTS "Admins read all transactions" ON public.payment_transactions;
CREATE POLICY "Admins read all transactions"
  ON public.payment_transactions FOR ALL TO authenticated
  USING (public.is_admin_user()) WITH CHECK (public.is_admin_user());

-- 7. Payment Webhook Events (Idempotent Event Log)
CREATE TABLE IF NOT EXISTS public.payment_webhook_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  gateway TEXT NOT NULL DEFAULT 'razorpay',
  event_id TEXT NOT NULL,
  event_type TEXT NOT NULL,
  payload JSONB NOT NULL DEFAULT '{}'::jsonb,
  processing_status TEXT NOT NULL DEFAULT 'processed' CHECK (
    processing_status IN ('processed', 'ignored', 'failed')
  ),
  processed_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  error_message TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (gateway, event_id)
);

ALTER TABLE public.payment_webhook_events ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Admins read webhook events" ON public.payment_webhook_events;
CREATE POLICY "Admins read webhook events"
  ON public.payment_webhook_events FOR SELECT TO authenticated
  USING (public.is_admin_user());

-- 8. Payment Refunds & Billing Receipts
CREATE TABLE IF NOT EXISTS public.payment_refunds (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  order_id UUID REFERENCES public.course_orders(id) ON DELETE SET NULL,
  transaction_id UUID REFERENCES public.payment_transactions(id) ON DELETE SET NULL,
  razorpay_refund_id TEXT UNIQUE,
  amount NUMERIC(10, 2) NOT NULL,
  reason TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'requested' CHECK (
    status IN ('requested', 'processed', 'failed', 'rejected')
  ),
  requested_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  processed_at TIMESTAMPTZ,
  processed_by UUID REFERENCES auth.users(id) ON DELETE SET NULL
);

ALTER TABLE public.payment_refunds ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Students read own refunds" ON public.payment_refunds;
CREATE POLICY "Students read own refunds"
  ON public.payment_refunds FOR SELECT TO authenticated
  USING (auth.uid() = user_id OR public.is_admin_user());

DROP POLICY IF EXISTS "Students request refund" ON public.payment_refunds;
CREATE POLICY "Students request refund"
  ON public.payment_refunds FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id AND status = 'requested');

DROP POLICY IF EXISTS "Admins manage refunds" ON public.payment_refunds;
CREATE POLICY "Admins manage refunds"
  ON public.payment_refunds FOR ALL TO authenticated
  USING (public.is_admin_user()) WITH CHECK (public.is_admin_user());

CREATE SEQUENCE IF NOT EXISTS public.billing_receipt_seq START 1001;

CREATE TABLE IF NOT EXISTS public.billing_invoices (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  receipt_number TEXT UNIQUE NOT NULL DEFAULT ('LDA-RCPT-' || to_char(now(), 'YYYY') || '-' || LPAD(nextval('public.billing_receipt_seq')::text, 5, '0')),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  order_id UUID REFERENCES public.course_orders(id) ON DELETE SET NULL,
  membership_id UUID REFERENCES public.student_memberships(id) ON DELETE SET NULL,
  transaction_id UUID REFERENCES public.payment_transactions(id) ON DELETE SET NULL,
  description TEXT NOT NULL DEFAULT '',
  billing_name TEXT,
  billing_email TEXT,
  currency TEXT NOT NULL DEFAULT 'INR',
  total_amount NUMERIC(10, 2) NOT NULL,
  issued_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.billing_invoices ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Students read own invoices" ON public.billing_invoices;
CREATE POLICY "Students read own invoices"
  ON public.billing_invoices FOR SELECT TO authenticated
  USING (auth.uid() = user_id OR public.is_admin_user());

CREATE TABLE IF NOT EXISTS public.payment_audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id UUID,
  details JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.payment_audit_logs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Admins read payment audit logs" ON public.payment_audit_logs;
CREATE POLICY "Admins read payment audit logs"
  ON public.payment_audit_logs FOR ALL TO authenticated
  USING (public.is_admin_user()) WITH CHECK (public.is_admin_user());

-- 9. Extend student_enrollments with access_source (free | purchased | membership | admin)
ALTER TABLE public.student_enrollments
  ADD COLUMN IF NOT EXISTS access_source TEXT NOT NULL DEFAULT 'free';

DO $$
DECLARE
  r RECORD;
BEGIN
  FOR r IN
    SELECT conname
    FROM pg_constraint
    WHERE conrelid = 'public.student_enrollments'::regclass
      AND contype = 'c'
      AND pg_get_constraintdef(oid) ILIKE '%access_source%'
  LOOP
    EXECUTE format('ALTER TABLE public.student_enrollments DROP CONSTRAINT IF EXISTS %I', r.conname);
  END LOOP;

  ALTER TABLE public.student_enrollments
    ADD CONSTRAINT student_enrollments_access_source_check
    CHECK (access_source IN ('free', 'purchased', 'membership', 'admin'));
END $$;

-- 10. Upgrade can_access_course() with Hybrid Entitlements (Paid Ownership + Active Membership + Free)
CREATE OR REPLACE FUNCTION public.can_access_course(p_course_id UUID)
RETURNS boolean AS $$
DECLARE
  v_uid UUID := auth.uid();
BEGIN
  IF v_uid IS NULL THEN
    RETURN false;
  END IF;

  IF public.is_admin_user() THEN
    RETURN true;
  END IF;

  -- 1. Permanent individual paid course ownership
  IF EXISTS (
    SELECT 1 FROM public.course_orders co
    WHERE co.user_id = v_uid AND co.course_id = p_course_id AND co.status = 'paid'
  ) THEN
    RETURN true;
  END IF;

  -- 2. Valid free, purchased, or admin-granted enrollment
  IF EXISTS (
    SELECT 1 FROM public.student_enrollments se
    WHERE se.user_id = v_uid
      AND se.course_id = p_course_id
      AND se.access_source IN ('free', 'purchased', 'admin')
      AND se.status <> 'cancelled'
  ) THEN
    RETURN true;
  END IF;

  -- 3. Active (or cancelled-at-period-end within paid window) membership covering this course
  IF EXISTS (
    SELECT 1
    FROM public.student_memberships sm
    JOIN public.membership_plans mp ON mp.id = sm.plan_id
    WHERE sm.user_id = v_uid
      AND sm.status IN ('active', 'cancelled')
      AND (sm.current_period_end IS NULL OR sm.current_period_end > now())
      AND (
        mp.course_access_type = 'all_eligible_courses'
        OR EXISTS (
          SELECT 1 FROM public.membership_plan_courses mpc
          WHERE mpc.plan_id = mp.id AND mpc.course_id = p_course_id
        )
      )
  ) THEN
    RETURN true;
  END IF;

  RETURN false;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE SET search_path = public;

-- 11. Server-side Coupon Validation Helper (called by Edge Functions)
CREATE OR REPLACE FUNCTION public.validate_coupon_server(
  p_code TEXT,
  p_user_id UUID,
  p_amount NUMERIC,
  p_target_type TEXT DEFAULT 'courses'
)
RETURNS JSONB AS $$
DECLARE
  v_coupon public.coupons%ROWTYPE;
  v_user_uses INTEGER := 0;
  v_discount NUMERIC := 0;
  v_final NUMERIC := 0;
BEGIN
  SELECT * INTO v_coupon
  FROM public.coupons
  WHERE UPPER(TRIM(code)) = UPPER(TRIM(p_code))
  LIMIT 1;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('valid', false, 'message', 'Invalid coupon code.');
  END IF;

  IF NOT v_coupon.is_active THEN
    RETURN jsonb_build_object('valid', false, 'message', 'This coupon is currently inactive.');
  END IF;

  IF v_coupon.valid_from > now() OR (v_coupon.valid_until IS NOT NULL AND v_coupon.valid_until < now()) THEN
    RETURN jsonb_build_object('valid', false, 'message', 'This coupon has expired.');
  END IF;

  IF v_coupon.applicable_to <> 'both' AND v_coupon.applicable_to <> p_target_type THEN
    RETURN jsonb_build_object('valid', false, 'message', 'This coupon is not applicable to this purchase.');
  END IF;

  IF p_amount < v_coupon.minimum_order_amount THEN
    RETURN jsonb_build_object('valid', false, 'message', 'Order does not meet minimum amount of ' || v_coupon.minimum_order_amount || '.');
  END IF;

  IF v_coupon.usage_limit IS NOT NULL AND v_coupon.used_count >= v_coupon.usage_limit THEN
    RETURN jsonb_build_object('valid', false, 'message', 'Coupon usage limit reached.');
  END IF;

  SELECT COUNT(*) INTO v_user_uses
  FROM public.coupon_redemptions
  WHERE coupon_id = v_coupon.id AND user_id = p_user_id;

  IF v_user_uses >= v_coupon.per_user_limit THEN
    RETURN jsonb_build_object('valid', false, 'message', 'You have already used this coupon the maximum number of times.');
  END IF;

  IF v_coupon.discount_type = 'percentage' THEN
    v_discount := ROUND((p_amount * v_coupon.discount_value) / 100.0, 2);
  ELSE
    v_discount := v_coupon.discount_value;
  END IF;

  IF v_coupon.max_discount_amount IS NOT NULL AND v_discount > v_coupon.max_discount_amount THEN
    v_discount := v_coupon.max_discount_amount;
  END IF;

  v_discount := LEAST(p_amount, GREATEST(0, v_discount));
  v_final := GREATEST(0, p_amount - v_discount);

  RETURN jsonb_build_object(
    'valid', true,
    'coupon_id', v_coupon.id,
    'code', v_coupon.code,
    'discount_amount', v_discount,
    'final_amount', v_final,
    'message', 'Coupon applied successfully!'
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;
